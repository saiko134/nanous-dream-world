-- ============================================================================
-- Nanou's Dream world — online leaderboard (Supabase / Postgres)
--
-- NOT ACTIVE. Run this only after the owner has explicitly approved going
-- online (see supabase/README.md). Nothing in the app talks to Supabase until
-- the build is configured with VITE_LEADERBOARD_MODE=online.
--
-- Design:
--   * Players sign in anonymously (Supabase anonymous auth) — no e-mail, no
--     password, no personal data besides the chosen display name.
--   * Clients can only READ. All writes go through the `submit-score` edge
--     function, which recomputes trophies from per-level results and rejects
--     impossible values. Clients never send a trophy total.
--   * Per level only the best result counts: 30 for completing + 5 per
--     challenge = max 40, so each game is capped at 125 × 40 = 5000.
--   * Dream Blocks is endless: all points ever scored become trophies
--     (60 points each), with the same ceiling of 5000.
-- ============================================================================

create table if not exists public.players (
  id           uuid primary key references auth.users (id) on delete cascade,
  name         text not null check (char_length(name) between 2 and 16),
  skin         text not null default 'original' check (char_length(skin) <= 32),
  accessories  jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.level_results (
  player_id   uuid not null references public.players (id) on delete cascade,
  -- dr-001 … dr-125, jd-001 … jd-125 and fd-001 … fd-125
  level_id    text not null check (level_id ~ '^(dr|jd|fd)-(0(0[1-9]|[1-9][0-9])|1([01][0-9]|2[0-5]))$'),
  trophies    smallint not null check (trophies between 30 and 40),
  time_ms     integer check (time_ms is null or time_ms > 0),
  moves       integer check (moves is null or moves > 0),
  updated_at  timestamptz not null default now(),
  primary key (player_id, level_id)
);

create index if not exists level_results_level_idx on public.level_results (level_id);

-- Dream Blocks: one row per player
create table if not exists public.blocks_results (
  player_id   uuid primary key references public.players (id) on delete cascade,
  points      bigint not null default 0 check (points >= 0),
  best        integer not null default 0 check (best >= 0 and best <= points),
  updated_at  timestamptz not null default now()
);

-- Ranking view. security_invoker makes it respect the RLS policies below.
-- The points-to-trophies rule mirrors src/config/rewards.ts (a test checks it).
create or replace view public.leaderboard
with (security_invoker = true) as
select
  p.id                                                              as player_id,
  p.name,
  p.skin,
  p.accessories,
  coalesce(sum(r.trophies) filter (where r.level_id like 'dr-%'), 0) as dr_trophies,
  coalesce(sum(r.trophies) filter (where r.level_id like 'jd-%'), 0) as jd_trophies,
  coalesce(sum(r.trophies) filter (where r.level_id like 'fd-%'), 0) as fd_trophies,
  least(5000, coalesce(b.points, 0) / 60)                            as db_trophies,
  coalesce(b.best, 0)                                                as db_best,
  count(r.level_id) filter (where r.level_id like 'dr-%')            as dr_completed,
  count(r.level_id) filter (where r.level_id like 'jd-%')            as jd_completed,
  count(r.level_id) filter (where r.level_id like 'fd-%')            as fd_completed,
  coalesce(sum(r.trophies), 0) + least(5000, coalesce(b.points, 0) / 60) as total_trophies,
  greatest(max(r.updated_at), b.updated_at)                          as last_played
from public.players p
left join public.level_results r on r.player_id = p.id
left join public.blocks_results b on b.player_id = p.id
group by p.id, b.points, b.best, b.updated_at;

-- ---------------------------------------------------------------------------
-- Row level security: everyone may read, nobody may write directly.
-- The edge function uses the service role key (server-side only) to write.
-- ---------------------------------------------------------------------------
alter table public.players       enable row level security;
alter table public.level_results enable row level security;
alter table public.blocks_results enable row level security;

drop policy if exists "players are public" on public.players;
create policy "players are public" on public.players
  for select to anon, authenticated using (true);

drop policy if exists "results are public" on public.level_results;
create policy "results are public" on public.level_results
  for select to anon, authenticated using (true);

drop policy if exists "blocks are public" on public.blocks_results;
create policy "blocks are public" on public.blocks_results
  for select to anon, authenticated using (true);

-- No insert / update / delete policies on purpose.
revoke insert, update, delete on public.players       from anon, authenticated;
revoke insert, update, delete on public.level_results from anon, authenticated;
revoke insert, update, delete on public.blocks_results from anon, authenticated;
grant select on public.players, public.level_results, public.blocks_results, public.leaderboard to anon, authenticated;
