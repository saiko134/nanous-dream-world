// Supabase Edge Function (Deno): validates and stores a player's best results.
//
// NOT DEPLOYED. See supabase/README.md — deploy only after explicit approval.
//
// The client sends per-level results (which challenges it met, time, moves).
// This function never trusts a trophy number from the client: it checks every
// level against levels.json (generated from the game's own level data) and
// recomputes trophies itself. Only improvements are stored. Dream Blocks has
// no levels: its points can only grow as fast as somebody could really play.
import { createClient } from 'npm:@supabase/supabase-js@2';
import LEVELS from './levels.json' with { type: 'json' };

// regenerate with: UPDATE_FACTS=1 npx vitest run tests/server-facts.test.ts
type Facts = { minMs: number; parMs?: number; minMoves?: number; parMoves?: number };
const FACTS = LEVELS as Record<string, Facts>;

interface ResultIn {
  level_id: string;
  challenges: [boolean, boolean];
  time_ms: number | null;
  moves: number | null;
}

const SKINS = new Set(['original', 'cozy', 'dreamer', 'strawberry', 'angel', 'royal', 'celestial']);
const ACCESSORIES = new Set(['pinkBow', 'bellCollar', 'bowTie', 'heartGlasses', 'flowerCrown', 'pearlNecklace']);
const SLOTS = new Set(['head', 'neck', 'face']);
const MIN_SECONDS_BETWEEN_SUBMITS = 5;
/** Dream Blocks: more points per second than anybody reaches … */
const BLOCKS_POINTS_PER_SECOND = 60;
/** … plus what may have been collected offline before the first submit */
const BLOCKS_HEAD_START = 60_000;

const ALLOWED_ORIGIN = Deno.env.get('ALLOWED_ORIGIN') ?? '';
const cors = {
  'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

function cleanName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const n = raw.normalize('NFKC').replace(/[\u0000-\u001f\u007f<>]/g, '').trim();
  return n.length >= 2 && n.length <= 16 ? n : null;
}

/** Trophies for one level, or null if the claim is impossible. */
function trophiesFor(r: ResultIn): number | null {
  const f = FACTS[r.level_id];
  if (!f || !Array.isArray(r.challenges) || r.challenges.length !== 2) return null;
  if (r.time_ms !== null && (!Number.isFinite(r.time_ms) || r.time_ms < f.minMs || r.time_ms > 1000 * 60 * 60 * 24)) return null;
  const [first, second] = r.challenges.map(Boolean);
  let secondOk = false;
  if (f.parMs !== undefined) {
    // Dream Rooms and Fridge Dreams: the second challenge needs a time within par
    secondOk = second && r.time_ms !== null && r.time_ms <= f.parMs;
  } else {
    // Jewel Dreams: the second challenge is the move goal; the count must be plausible
    if (r.moves !== null && (!Number.isInteger(r.moves) || r.moves < (f.minMoves ?? 1))) return null;
    secondOk = second && r.moves !== null && r.moves <= (f.parMoves ?? 0);
  }
  return 30 + (first ? 5 : 0) + (secondOk ? 5 : 0);
}

/** The part of the claimed Dream Blocks points that is believable by now. */
function blocksFor(claim: unknown, before: { points: number; best: number; updated_at: string } | null) {
  if (!claim || typeof claim !== 'object') return null;
  const { points, best } = claim as { points?: unknown; best?: unknown };
  if (!Number.isInteger(points) || !Number.isInteger(best) || (points as number) < 0 || (best as number) < 0) return null;
  const seconds = before ? Math.max(0, (Date.now() - new Date(before.updated_at).getTime()) / 1000) : 0;
  const roof = before ? before.points + Math.floor(seconds * BLOCKS_POINTS_PER_SECOND) : BLOCKS_HEAD_START;
  const total = Math.max(before?.points ?? 0, Math.min(points as number, roof));
  const top = Math.max(before?.best ?? 0, Math.min(best as number, total));
  if (before && total === before.points && top === before.best) return null;
  return { points: total, best: top };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply(405, { error: 'method' });
  if (ALLOWED_ORIGIN && req.headers.get('origin') !== ALLOWED_ORIGIN) return reply(403, { error: 'origin' });

  const url = Deno.env.get('SUPABASE_URL')!;
  const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  // who is calling? (anonymous auth user from the app)
  const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const userClient = createClient(url, anon, { global: { headers: { Authorization: `Bearer ${jwt}` } } });
  const { data: userData, error: userErr } = await userClient.auth.getUser(jwt);
  if (userErr || !userData.user) return reply(401, { error: 'auth' });
  const uid = userData.user.id;

  let body: { name?: unknown; skin?: unknown; accessories?: unknown; results?: unknown; blocks?: unknown };
  try {
    body = await req.json();
  } catch {
    return reply(400, { error: 'json' });
  }
  const name = cleanName(body.name);
  if (!name) return reply(400, { error: 'name' });
  const skin = typeof body.skin === 'string' && SKINS.has(body.skin) ? body.skin : 'original';
  const accessories: Record<string, string> = {};
  if (body.accessories && typeof body.accessories === 'object') {
    for (const [slot, id] of Object.entries(body.accessories as Record<string, unknown>)) {
      if (SLOTS.has(slot) && typeof id === 'string' && ACCESSORIES.has(id)) accessories[slot] = id;
    }
  }
  // 125 levels in each of three games
  const results = Array.isArray(body.results) ? (body.results as ResultIn[]).slice(0, 375) : [];

  const db = createClient(url, service);

  // simple rate limit per player
  const { data: existingPlayer } = await db.from('players').select('updated_at').eq('id', uid).maybeSingle();
  if (existingPlayer && Date.now() - new Date(existingPlayer.updated_at).getTime() < MIN_SECONDS_BETWEEN_SUBMITS * 1000) {
    return reply(429, { error: 'slow down' });
  }

  const { error: pErr } = await db.from('players').upsert({ id: uid, name, skin, accessories, updated_at: new Date().toISOString() });
  if (pErr) return reply(500, { error: 'player' });

  // keep only improvements
  const { data: current } = await db.from('level_results').select('level_id, trophies').eq('player_id', uid);
  const best = new Map<string, number>((current ?? []).map((r: { level_id: string; trophies: number }) => [r.level_id, r.trophies]));
  const rows = [];
  const seen = new Set<string>();
  for (const r of results) {
    if (!r || typeof r.level_id !== 'string' || seen.has(r.level_id)) continue;
    seen.add(r.level_id);
    const t = trophiesFor(r);
    if (t === null) continue;
    if ((best.get(r.level_id) ?? 0) >= t) continue;
    rows.push({ player_id: uid, level_id: r.level_id, trophies: t, time_ms: r.time_ms, moves: r.moves, updated_at: new Date().toISOString() });
  }
  if (rows.length) {
    const { error: rErr } = await db.from('level_results').upsert(rows);
    if (rErr) return reply(500, { error: 'results' });
  }
  const { data: had } = await db.from('blocks_results').select('points, best, updated_at').eq('player_id', uid).maybeSingle();
  const blocks = blocksFor(body.blocks, had);
  if (blocks) {
    const { error: bErr } = await db.from('blocks_results').upsert({ player_id: uid, ...blocks, updated_at: new Date().toISOString() });
    if (bErr) return reply(500, { error: 'blocks' });
  }
  return reply(200, { ok: true, updated: rows.length + (blocks ? 1 : 0) });
});
