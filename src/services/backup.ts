/**
 * Keeps a copy of the save on the server, all by itself, and brings it back
 * with the code of the dream: after losing a phone, on a new one, or to play
 * on somewhere else.
 *
 * A dream is awake on one device at a time. When it was woken up elsewhere,
 * this device says so (screens/MovedGate) and fetches the newest one, so two
 * devices never write over each other.
 */
import { create } from 'zustand';
import { LEVEL_GAMES } from '../config/games';
import { SKIN_MAP, type SkinId, type Worn } from '../config/cosmetics';
import { isCode, makeCode } from '../core/dreamCode';
import { SAVE_VERSION, completedCount, exportSave, importSave, saveStorage, totalTrophies, useGame, type SaveState, type SavedDream } from '../core/store';
import { hashString } from '../core/util';
import { vault, type Refusal } from './vault';

/** what this device remembers about the backup; not a part of the save, so the code never travels along with it */
interface Memo {
  dream: string;
  code: string;
  /** the last time the server had everything (0: never) */
  savedAt: number;
  /** what the save looked like at that time */
  mark: number;
}

/** What is in a dream, in a few words. */
export interface DreamCard {
  name: string;
  skin: SkinId;
  accessories: Worn;
  levels: number;
  trophies: number;
  coins: number;
}

export interface Moved {
  card: DreamCard;
  savedAt: number;
  /** something was played here as well that the server does not have */
  both: boolean;
}

interface BackupState {
  code: string | null;
  savedAt: number;
  state: 'idle' | 'busy' | 'failed';
  /** the dream is awake on another device */
  moved: Moved | null;
}
export const useBackup = create<BackupState>()(() => ({ code: null, savedAt: 0, state: 'idle', moved: null }));

/** does this build make backups at all? */
export const HAS_BACKUP = !!vault;
/** `flags` in the save: the player has seen the code */
export const CODE_SEEN = 'backup:code-seen';

/* ---------------- what this device remembers ---------------- */

const MEMO = 'ndw-backup';
function readMemo(): Memo | null {
  try {
    const m = JSON.parse(saveStorage().getItem(MEMO) ?? 'null');
    return m && typeof m.dream === 'string' && isCode(m.code) ? { dream: m.dream, code: m.code, savedAt: Number(m.savedAt) || 0, mark: Number(m.mark) || 0 } : null;
  } catch {
    return null;
  }
}
function writeMemo(m: Memo | null) {
  try {
    if (m) saveStorage().setItem(MEMO, JSON.stringify(m));
    else saveStorage().removeItem(MEMO);
  } catch {
    /* storage full or unavailable */
  }
  useBackup.setState({ code: m?.code ?? null, savedAt: m?.savedAt ?? 0 });
}
/** the memo of the dream that is played now; a new dream gets a code of its own */
function memo(): Memo | null {
  const id = useGame.getState().profile?.id;
  if (!id) return null;
  let m = readMemo();
  if (m?.dream !== id) m = { dream: id, code: makeCode(), savedAt: 0, mark: 0 };
  if (useBackup.getState().code !== m.code) writeMemo(m);
  return m;
}

/** Everything of value in a save as one number: is there something the server does not have? */
export function markOf(s: SaveState): number {
  const { profile, coins, records, blocks, wars, jump, ownedSkins, ownedAccessories, ownedStickers, equippedSkin, equipped, ownedStyle, looks, podium, favs, pass, road, home, profileBackground, ben } = s;
  const parts = [profile, coins, records, blocks, wars, jump, ownedSkins, ownedAccessories, ownedStickers, equippedSkin, equipped, podium, favs, profileBackground, ...(looks?.length ? [looks] : []), ...(ownedStyle?.length ? [ownedStyle] : []), ...(ben?.cogs || ben?.opened.length ? [ben.cogs, ben.opened] : [])];
  // (not what changes by itself when a new day begins)
  return hashString(JSON.stringify([...parts, pass.energy, pass.claimed, road.steps, road.opened, road.pics, road.prizes, home.owned, home.extra, home.stuff, home.placed, home.house, home.wishes, home.hearts, home.pantry, home.stamps]));
}

/** What is in this save? null when it is not one we can use. */
export function cardOfDream(d: SavedDream | undefined): DreamCard | null {
  const s = d?.state;
  if (!s || typeof s !== 'object' || typeof s.profile?.name !== 'string' || typeof s.profile.id !== 'string') return null;
  const got = { pace: s.pace ?? null, records: s.records ?? {}, blocks: s.blocks ?? { lifetime: 0 }, wars: s.wars ?? { lifetime: 0 }, jump: s.jump ?? { lifetime: 0 } } as SaveState;
  return {
    name: s.profile.name,
    skin: s.equippedSkin && SKIN_MAP[s.equippedSkin] ? s.equippedSkin : 'original',
    accessories: s.equipped ?? {},
    levels: LEVEL_GAMES.reduce((n, g) => n + completedCount(got, g), completedCount(got, 'dreamrooms')),
    trophies: totalTrophies(got),
    coins: Math.floor(Number(s.coins) || 0),
  };
}

/* ---------------- saving, all by itself ---------------- */

/** this long after a change, and never more often than once per GAP */
const SOON = 8_000;
const GAP = 60_000;
const RETRY = 90_000;

let busy: Promise<boolean> | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
/** a backup is on its way: more changes will simply travel along */
let planned = false;
let lastTry = 0;
/** while another save is being put in place nothing may be sent */
let swapping = false;

function plan(ms: number) {
  if (planned) return;
  planned = true;
  timer = setTimeout(() => void backupNow(), Math.max(ms, lastTry + GAP - Date.now()));
}
function unplan() {
  clearTimeout(timer);
  planned = false;
}

/** Sends the save if the server does not have it yet. True when everything is safe. */
export function backupNow(): Promise<boolean> {
  unplan();
  const m = memo();
  if (!vault || !m || swapping || useBackup.getState().moved) return Promise.resolve(false);
  busy ??= (async () => {
    const mark = markOf(useGame.getState());
    if (m.savedAt && m.mark === mark) return true;
    lastTry = Date.now();
    useBackup.setState({ state: 'busy' });
    const r = await vault.save({ dream: m.dream, code: m.code, save: exportSave() });
    // meanwhile somebody else may play here
    if (useGame.getState().profile?.id !== m.dream) return false;
    if (r.ok) {
      writeMemo({ ...m, savedAt: Date.now(), mark });
      useBackup.setState({ state: 'idle' });
      return true;
    }
    if (r.reason === 'moved') await lookWhereItIs(m);
    useBackup.setState({ state: r.reason === 'moved' ? 'idle' : 'failed' });
    return false;
  })()
    .catch(() => {
      useBackup.setState({ state: 'failed' });
      plan(RETRY);
      return false;
    })
    .finally(() => {
      busy = null;
    });
  return busy;
}

/** The dream is awake elsewhere: what does it look like there? */
async function lookWhereItIs(m: Memo) {
  const r = await vault!.open(m.code, 'look');
  const card = r.ok ? cardOfDream(r.save) : null;
  if (r.ok && !r.here && card && useGame.getState().profile?.id === m.dream) useBackup.setState({ moved: { card, savedAt: r.savedAt, both: m.mark !== markOf(useGame.getState()) } });
}

/** Has the dream been woken up on another device in the meantime? */
export async function checkMoved(): Promise<void> {
  const m = memo();
  if (!vault || !m || swapping || useBackup.getState().moved) return;
  // something to send: that asks the same question
  if (!m.savedAt || m.mark !== markOf(useGame.getState())) {
    lastTry = 0;
    return void (await backupNow());
  }
  try {
    const r = await vault.open(m.code, 'check');
    if (r.ok && !r.here) await lookWhereItIs(m);
    // the server does not know this dream (any more): send it again
    else if (!r.ok && r.reason === 'unknown') {
      writeMemo({ ...m, savedAt: 0 });
      await backupNow();
    }
  } catch {
    /* no internet: ask again later */
  }
}

export function startBackups(): () => void {
  if (!vault) return () => {};
  memo();
  const first = setTimeout(() => void checkMoved(), 2500);
  const unsub = useGame.subscribe((s, prev) => {
    if (swapping || !s.profile) return;
    if (s.profile.id !== prev.profile?.id) lastTry = 0;
    plan(SOON);
  });
  let hiddenAt = 0;
  const seen = () => {
    if (document.visibilityState === 'hidden') {
      hiddenAt = Date.now();
      void backupNow(); // putting the phone away is the moment to be sure
    } else if (hiddenAt && Date.now() - hiddenAt > 45_000) void checkMoved();
  };
  document.addEventListener('visibilitychange', seen);
  return () => {
    clearTimeout(first);
    unplan();
    unsub();
    document.removeEventListener('visibilitychange', seen);
  };
}

/* ---------------- bringing one back ---------------- */

export type Trouble = Refusal | 'offline' | 'newer' | 'broken' | 'unsaved';
export type Found = { ok: true; card: DreamCard; savedAt: number; /** the dream that is played here right now */ same: boolean } | { ok: false; reason: Trouble };

async function open(code: string, how: 'look' | 'take') {
  if (!vault || !isCode(code)) return { ok: false as const, reason: 'unknown' as const };
  try {
    const r = await vault.open(code, how);
    if (!r.ok) return r;
    const card = cardOfDream(r.save);
    if (!card) return { ok: false as const, reason: 'broken' as const };
    if (r.save!.version > SAVE_VERSION) return { ok: false as const, reason: 'newer' as const };
    return { ok: true as const, card, savedAt: r.savedAt, dream: r.dream, save: r.save! };
  } catch {
    return { ok: false as const, reason: 'offline' as const };
  }
}

/** Which dream has this code? */
export async function findDream(code: string): Promise<Found> {
  const r = await open(code, 'look');
  return r.ok ? { ok: true, card: r.card, savedAt: r.savedAt, same: r.dream === useGame.getState().profile?.id } : r;
}

/** Wakes a dream up on this device: from now on it is played here. */
export async function wakeDream(code: string): Promise<{ ok: true } | { ok: false; reason: Trouble }> {
  // look first: what cannot be played here has to stay where it is
  const seen = await open(code, 'look');
  if (!seen.ok) return seen;
  // the one that is here now goes to its own backup first, so nothing is ever lost
  if (useGame.getState().profile && !useBackup.getState().moved) {
    const safe = await backupNow();
    const here = cardOfDream(exportSave());
    if (!safe && !useBackup.getState().moved && here && here.levels + here.trophies > 0) return { ok: false, reason: 'unsaved' };
  }
  swapping = true;
  try {
    const r = await open(code, 'take');
    if (!r.ok) return r;
    if (!importSave(r.save)) return { ok: false, reason: 'broken' };
    writeMemo({ dream: r.dream, code, savedAt: r.savedAt, mark: markOf(useGame.getState()) });
    useBackup.setState({ moved: null, state: 'idle' });
    return { ok: true };
  } finally {
    swapping = false;
  }
}

/** Two versions: go on with the one on this device; the other one makes room. */
export async function keepThisOne(): Promise<boolean> {
  const m = memo();
  if (!vault || !m) return false;
  try {
    const mark = markOf(useGame.getState());
    const r = await vault.save({ dream: m.dream, code: m.code, save: exportSave(), take: true });
    if (!r.ok) return false;
    writeMemo({ ...m, savedAt: Date.now(), mark });
    useBackup.setState({ moved: null, state: 'idle' });
    return true;
  } catch {
    return false;
  }
}

/** Before "Reset progress": one last backup, and off the leaderboard. Without internet the reset simply goes on. */
export async function sayGoodbye(): Promise<void> {
  if (!vault) return;
  const patience = new Promise<void>((r) => setTimeout(r, 7000));
  await Promise.race([
    patience,
    (async () => {
      const safe = useBackup.getState().moved ? true : await backupNow();
      if (safe) await vault.leave();
    })().catch(() => undefined),
  ]);
}
/** After it: this device knows nothing about the old dream any more. */
export function forgetDream() {
  writeMemo(null);
  useBackup.setState({ moved: null, state: 'idle' });
}
