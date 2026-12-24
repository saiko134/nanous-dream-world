-- ============================================================================
-- Nanou's Dream world — online leaderboard (Supabase / Postgres)
--
-- One script: paste it into the SQL editor of the Supabase project and run it.
-- Running it again is safe; it never deletes players or results.
-- Run it only after the owner has approved going online (see README.md).
--
-- Design:
--   * Players are signed in automatically under the name they chose in the game
--     (Supabase anonymous sign-in): no e-mail, no password.
--   * Everybody can read the board. Nobody can write to a table: results go
--     through submit_score(), which works out the trophies itself and ignores
--     impossible claims. The game never sends a trophy total.
--   * Per level only the best result counts: 30 for finishing + 5 per
--     challenge = max 40: 5000 for the 125 levels of Dream Rooms, 10000 for the 250
--     of Color Sort and of Fridge Dreams.
--   * Dream Blocks, Dream Wars and Dudley Jump are endless: every point ever
--     scored becomes trophies (17, 350 and 295 points each since 2.1.2), with
--     a ceiling of 5000.
--   * Jewel Dreams left the game in 2.1.0. Results of it that were sent before
--     stay in the table, but nothing counts or shows them any more.
-- ============================================================================

create table if not exists public.players (
  id           uuid primary key references auth.users (id) on delete cascade,
  name         text not null check (char_length(name) between 3 and 16),
  skin         text not null default 'original' check (char_length(skin) <= 32),
  accessories  jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
-- the stickers on their podium block (added in 1.4.0)
alter table public.players add column if not exists podium jsonb not null default '[]'::jsonb;
-- what others see on their profile: collection, pass tier and stats (added in 1.5.0)
alter table public.players add column if not exists about jsonb;

-- what is possible in each level (filled at the end of this script)
create table if not exists public.level_facts (
  level_id   text primary key,
  min_ms     integer not null,
  par_ms     integer,
  min_moves  integer,
  par_moves  integer
);

create table if not exists public.level_results (
  player_id   uuid not null references public.players (id) on delete cascade,
  level_id    text not null references public.level_facts (level_id),
  trophies    smallint not null check (trophies between 30 and 40),
  time_ms     integer check (time_ms is null or time_ms > 0),
  moves       integer check (moves is null or moves > 0),
  updated_at  timestamptz not null default now(),
  primary key (player_id, level_id)
);

-- Dream Blocks: one row per player
create table if not exists public.blocks_results (
  player_id   uuid primary key references public.players (id) on delete cascade,
  points      bigint not null default 0 check (points >= 0),
  best        integer not null default 0 check (best >= 0 and best <= points),
  updated_at  timestamptz not null default now()
);

-- Dream Wars: the same (added in 1.5.0)
create table if not exists public.wars_results (
  player_id   uuid primary key references public.players (id) on delete cascade,
  points      bigint not null default 0 check (points >= 0),
  best        integer not null default 0 check (best >= 0 and best <= points),
  updated_at  timestamptz not null default now()
);

-- Dudley Jump: the same (added in 2.1.0)
create table if not exists public.jump_results (
  player_id   uuid primary key references public.players (id) on delete cascade,
  points      bigint not null default 0 check (points >= 0),
  best        integer not null default 0 check (best >= 0 and best <= points),
  updated_at  timestamptz not null default now()
);

-- Backups (added in 1.8.0): one row per dream, which is what a save is called
-- in the game. Whoever has the code of a dream can wake it up on any device,
-- so the code itself is not stored, only its hash. Nobody can read this table;
-- the functions further down are the only way in.
create table if not exists public.dream_backups (
  dream_id     uuid primary key,
  player_id    uuid not null references auth.users (id) on delete cascade,
  device_id    uuid not null,          -- the device the dream is played on now
  code_hash    bytea not null unique,
  save         jsonb not null,
  saved_at     timestamptz not null default now(),
  moved_at     timestamptz not null default now(),
  save_before  jsonb                   -- what another device had, the last time one took over with its own save
);
create index if not exists dream_backups_player on public.dream_backups (player_id);

-- devices that play as a player who began on another device
create table if not exists public.player_devices (
  device_id  uuid primary key references auth.users (id) on delete cascade,
  player_id  uuid not null references auth.users (id) on delete cascade
);
create index if not exists player_devices_player on public.player_devices (player_id);

-- wrong codes, to stop somebody who keeps guessing
create table if not exists public.code_misses (
  device_id  uuid primary key references auth.users (id) on delete cascade,
  misses     integer not null,
  since      timestamptz not null
);

-- Visiting each other (added in 2.0.0): the houses whose door is open, and who came by.
-- Nobody can read or write these tables; see the functions further down.
create table if not exists public.houses (
  player_id   uuid primary key references public.players (id) on delete cascade,
  home        jsonb not null,
  pets        bigint not null default 0,
  updated_at  timestamptz not null default now()
);
create table if not exists public.house_visits (
  n      bigint generated always as identity primary key,
  host   uuid not null references public.players (id) on delete cascade,
  guest  uuid not null references public.players (id) on delete cascade,
  day    date not null,
  kind   text not null check (kind in ('pet', 'gift')),
  gift   text,
  note   smallint,
  at     timestamptz not null default now(),
  unique (host, guest, day, kind)
);
create index if not exists house_visits_guest on public.house_visits (guest, day);

-- Ranking view. security_invoker makes it respect the read rules below.
-- The points-to-trophies rule mirrors src/config/rewards.ts (a test checks it).
-- (a view holds no data of its own: it is made afresh every time)
drop view if exists public.leaderboard;
create view public.leaderboard
with (security_invoker = true) as
select
  p.id                                                              as player_id,
  p.name,
  p.skin,
  p.accessories,
  p.podium,
  p.about,
  p.created_at                                                      as joined_at,
  coalesce(r.dr, 0)::int                                            as dr_trophies,
  coalesce(r.cs, 0)::int                                            as cs_trophies,
  coalesce(r.fd, 0)::int                                            as fd_trophies,
  least(5000, coalesce(b.points, 0) / 17)::int                      as db_trophies,
  least(5000, coalesce(w.points, 0) / 350)::int                     as dw_trophies,
  least(5000, coalesce(j.points, 0) / 295)::int                     as dj_trophies,
  (coalesce(r.dr, 0) + coalesce(r.cs, 0) + coalesce(r.fd, 0)
    + least(5000, coalesce(b.points, 0) / 17) + least(5000, coalesce(w.points, 0) / 350)
    + least(5000, coalesce(j.points, 0) / 295))::int                as total_trophies,
  coalesce(b.best, 0)                                               as db_best,
  coalesce(w.best, 0)                                               as dw_best,
  coalesce(j.best, 0)                                               as dj_best,
  coalesce(r.dr_n, 0)::int                                          as dr_completed,
  coalesce(r.cs_n, 0)::int                                          as cs_completed,
  coalesce(r.fd_n, 0)::int                                          as fd_completed
from public.players p
left join (
  select
    player_id,
    sum(trophies) filter (where level_id like 'dr-%') as dr,
    sum(trophies) filter (where level_id like 'cs-%') as cs,
    sum(trophies) filter (where level_id like 'fd-%') as fd,
    count(*) filter (where level_id like 'dr-%') as dr_n,
    count(*) filter (where level_id like 'cs-%') as cs_n,
    count(*) filter (where level_id like 'fd-%') as fd_n
  from public.level_results
  group by player_id
) r on r.player_id = p.id
left join public.blocks_results b on b.player_id = p.id
left join public.wars_results w on w.player_id = p.id
left join public.jump_results j on j.player_id = p.id;

-- ---------------------------------------------------------------------------
-- Everyone may read the board, nobody may write to a table directly.
-- ---------------------------------------------------------------------------
alter table public.players        enable row level security;
alter table public.level_facts    enable row level security;
alter table public.level_results  enable row level security;
alter table public.blocks_results enable row level security;
alter table public.wars_results   enable row level security;
alter table public.jump_results   enable row level security;
-- no rules at all for these five: closed to everybody
alter table public.dream_backups  enable row level security;
alter table public.player_devices enable row level security;
alter table public.code_misses    enable row level security;
alter table public.houses         enable row level security;
alter table public.house_visits   enable row level security;

drop policy if exists "players are public" on public.players;
create policy "players are public" on public.players for select to anon, authenticated using (true);
drop policy if exists "results are public" on public.level_results;
create policy "results are public" on public.level_results for select to anon, authenticated using (true);
drop policy if exists "blocks are public" on public.blocks_results;
create policy "blocks are public" on public.blocks_results for select to anon, authenticated using (true);
drop policy if exists "wars are public" on public.wars_results;
create policy "wars are public" on public.wars_results for select to anon, authenticated using (true);
drop policy if exists "jumps are public" on public.jump_results;
create policy "jumps are public" on public.jump_results for select to anon, authenticated using (true);

revoke all on public.players, public.level_facts, public.level_results, public.blocks_results, public.wars_results, public.jump_results, public.leaderboard from anon, authenticated;
revoke all on public.dream_backups, public.player_devices, public.code_misses, public.houses, public.house_visits from anon, authenticated;
grant select on public.players, public.level_results, public.blocks_results, public.wars_results, public.jump_results, public.leaderboard to anon, authenticated;

-- which player a device plays as: itself, unless it woke up a dream from another device
create or replace function public.player_of(device uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select d.player_id from public.player_devices d where d.device_id = device), device);
$$;
revoke all on function public.player_of(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- The only way in for scores. Runs with the rights of the owner of these
-- tables, but only ever writes rows of the player who is calling.
-- ---------------------------------------------------------------------------
create or replace function public.submit_score(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- everything there is to wear and to stick (tests/server-facts checks these)
  all_skins    constant text[] := array['original', 'cozy', 'dreamer', 'strawberry', 'angel', 'royal', 'celestial', 'crimsonHex', 'pantherPrincess', 'drDuddley',
                                        'sundaeBest', 'tidalKing', 'frostPrince', 'captainCosmo', 'sakuraShogun', 'sunPharaoh', 'captainBlackpaw', 'moonwing', 'finalBoss'];
  all_wear     constant text[] := array['pinkBow', 'bellCollar', 'bowTie', 'heartGlasses', 'flowerCrown', 'pearlNecklace',
                                        'villainMonocle', 'emeraldCowl', 'hexHalo', 'portalGoggles', 'stormHelm', 'moonclaw', 'starVisor', 'ironCrown',
                                        'propellerCap', 'rubberDuck', 'butterflies', 'captainHat', 'toadstool', 'rainCloud', 'pixelShades', 'snorkel',
                                        'roseForYou', 'rainbowScarf', 'goldenCatch', 'fairyLights', 'partyHat',
                                        'friendLocket', 'goldenKey', 'sleepMask', 'chefHat', 'builderHat'];
  all_stickers constant text[] := array['kaboom', 'portal', 'hexHeart', 'meow', 'thunder', 'clawMarks', 'nightPaw', 'doomPlanet', 'badFish', 'ironMask',
                                        'blossom', 'bigWave', 'donut', 'rocketCat', 'snowGlobe', 'goldenAnkh', 'rainbow', 'sushiCat', 'ufo', 'treasure',
                                        'ghostCat', 'zoomies'];
  all_stats    constant text[] := array['objects', 'lines', 'groceries', 'coins', 'combo', 'runs', 'timeMs',
                                        'meteors', 'bosses', 'wave', 'tubes', 'height', 'stomps', 'twinkles'];
  card       jsonb;
  uid        uuid := auth.uid();
  clean      text;
  flat       text;
  before     timestamptz;
  look       text;
  extras     jsonb;
  stuck      jsonb;
  claim      numeric;
  claim_best numeric;
  had        public.blocks_results%rowtype;
  flown      public.wars_results%rowtype;
  jumped     public.jump_results%rowtype;
  roof       bigint;
  total      bigint;
begin
  if uid is null then
    raise exception 'sign in first' using errcode = '28000';
  end if;
  if payload is null or jsonb_typeof(payload) <> 'object' or length(payload::text) > 120000 then
    raise exception 'bad payload' using errcode = '22023';
  end if;

  -- when the dream has moved on to another device, this one is behind: it changes nothing
  uid := public.player_of(uid);
  if exists (select 1 from public.dream_backups b where b.player_id = uid)
    and not exists (select 1 from public.dream_backups b where b.player_id = uid and b.device_id = auth.uid()) then
    return jsonb_build_object('ok', false, 'reason', 'moved', 'player', uid);
  end if;

  -- the name: same rules as in the game
  clean := btrim(regexp_replace(normalize(coalesce(payload ->> 'name', ''), NFC), '\s+', ' ', 'g'));
  if char_length(clean) not between 3 and 16 or clean !~ '^[[:alnum:] _.''-]+$' or clean !~ '[[:alpha:]]' then
    raise exception 'bad name' using errcode = '22023';
  end if;
  flat := regexp_replace(lower(clean), '[^a-z]', '', 'g');
  if flat ~ '(fuck|shit|bitch|cunt|nigg|fag|whore|slut|dick|pussy|rape|nazi|hitler|kanker|kut|hoer|tering|admin|moderator|anthropic|supabase)' then
    raise exception 'bad name' using errcode = '22023';
  end if;

  -- a short pause between two submits
  select updated_at into before from public.players where id = uid for update;
  if before is not null and now() - before < interval '3 seconds' then
    raise exception 'slow down' using errcode = '54000';
  end if;

  look := payload ->> 'skin';
  if look is null or look <> all (all_skins) then
    look := 'original';
  end if;
  select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) into extras
  from jsonb_each_text(case when jsonb_typeof(payload -> 'accessories') = 'object' then payload -> 'accessories' else '{}'::jsonb end) e
  where e.key in ('head', 'neck', 'face')
    and e.value = any (all_wear);

  -- the podium: at most six known stickers, each on the block and of a normal
  -- size. An older version of the game does not send it: then nothing changes.
  if jsonb_typeof(payload -> 'podium') = 'array' then
    select coalesce(jsonb_agg(jsonb_build_object('s', q.s, 'x', q.x, 'y', q.y, 'r', q.r, 'z', q.z) order by q.n), '[]'::jsonb) into stuck
    from (
      select
        t.n,
        t.e ->> 's' as s,
        case when jsonb_typeof(t.e -> 'x') = 'number' then round(least(100, greatest(0, (t.e ->> 'x')::numeric))) else 50 end as x,
        case when jsonb_typeof(t.e -> 'y') = 'number' then round(least(100, greatest(0, (t.e ->> 'y')::numeric))) else 50 end as y,
        case when jsonb_typeof(t.e -> 'r') = 'number' then round(least(180, greatest(-180, (t.e ->> 'r')::numeric))) else 0 end as r,
        case when jsonb_typeof(t.e -> 'z') = 'number' then round(least(170, greatest(60, (t.e ->> 'z')::numeric))) else 100 end as z
      from jsonb_array_elements(payload -> 'podium') with ordinality as t(e, n)
      where jsonb_typeof(t.e) = 'object'
        and t.e ->> 's' = any (all_stickers)
      order by t.n
      limit 6
    ) q;
  end if;

  -- the profile: only for show (no trophies come from it), but still only known
  -- items and plain numbers. An older version of the game does not send it.
  if jsonb_typeof(payload -> 'about') = 'object' then
    card := payload -> 'about';
    select jsonb_build_object(
      'tier', case when jsonb_typeof(card -> 'tier') = 'number' then trunc(least(30, greatest(0, (card ->> 'tier')::numeric))) else 0 end,
      'skins', (
        select coalesce(jsonb_agg(k order by n), '[]'::jsonb) from unnest(all_skins) with ordinality as a(k, n)
        where k = 'original' or (jsonb_typeof(card -> 'skins') = 'array' and card -> 'skins' ? k)
      ),
      'wear', (
        select coalesce(jsonb_agg(k order by n), '[]'::jsonb) from unnest(all_wear) with ordinality as a(k, n)
        where jsonb_typeof(card -> 'wear') = 'array' and card -> 'wear' ? k
      ),
      'stickers', (
        select coalesce(jsonb_agg(k order by n), '[]'::jsonb) from unnest(all_stickers) with ordinality as a(k, n)
        where jsonb_typeof(card -> 'stickers') = 'array' and card -> 'stickers' ? k
      ),
      'stats', (
        select jsonb_object_agg(k, case when jsonb_typeof(card -> 'stats' -> k) = 'number' then trunc(least(1000000000000, greatest(0, (card -> 'stats' ->> k)::numeric))) else 0 end)
        from unnest(all_stats) as a(k)
      )
    ) into card;
  end if;

  insert into public.players as cur (id, name, skin, accessories, podium, about, updated_at)
  values (uid, clean, look, extras, coalesce(stuck, '[]'::jsonb), card, now())
  on conflict (id) do update
    set name = excluded.name, skin = excluded.skin, accessories = excluded.accessories,
        podium = coalesce(stuck, cur.podium), about = coalesce(card, cur.about), updated_at = now();

  -- levels: skip impossible claims, work out the trophies, keep improvements
  insert into public.level_results as cur (player_id, level_id, trophies, time_ms, moves, updated_at)
  select uid, x.level_id, x.trophies, x.ms::int, x.mv::int, now()
  from (
    select distinct on (f.level_id)
      f.level_id,
      c.ms,
      c.mv,
      (30
        + case when c.first then 5 else 0 end
        + case
            when not c.second then 0
            when f.par_ms is not null and c.ms <= f.par_ms then 5
            when f.par_ms is null and f.par_moves is null then 5 -- Dream Rooms: a streak, nothing to check it with
            when f.par_ms is null and c.mv <= f.par_moves then 5
            else 0
          end) as trophies
    from (
      select
        e ->> 'level_id' as lid,
        coalesce(e -> 'challenges' ->> 0 = 'true', false) as first,
        coalesce(e -> 'challenges' ->> 1 = 'true', false) as second,
        case when jsonb_typeof(e -> 'time_ms') = 'number' then round((e ->> 'time_ms')::numeric) end as ms,
        case when jsonb_typeof(e -> 'moves') = 'number' then round((e ->> 'moves')::numeric) end as mv
      from jsonb_array_elements(case when jsonb_typeof(payload -> 'results') = 'array' then payload -> 'results' else '[]'::jsonb end) e
      where jsonb_typeof(e) = 'object'
    ) c
    join public.level_facts f on f.level_id = c.lid and f.level_id not like 'jd-%'
    where (c.ms is null or c.ms between f.min_ms and 86400000)
      and (c.mv is null or c.mv between coalesce(f.min_moves, 1) and 100000)
    order by f.level_id, 4 desc
  ) x
  on conflict (player_id, level_id) do update
    set trophies = excluded.trophies, time_ms = excluded.time_ms, moves = excluded.moves, updated_at = now()
    where excluded.trophies > cur.trophies;

  -- Dream Blocks: points grow only as fast as somebody can really play
  -- (60 a second), plus what may have been collected before the first submit
  if jsonb_typeof(payload -> 'blocks' -> 'points') = 'number' and jsonb_typeof(payload -> 'blocks' -> 'best') = 'number' then
    claim := trunc((payload -> 'blocks' ->> 'points')::numeric);
    claim_best := trunc((payload -> 'blocks' ->> 'best')::numeric);
    if claim > 0 and claim_best >= 0 then
      select * into had from public.blocks_results where player_id = uid;
      if had.player_id is null then
        roof := 60000;
      else
        roof := had.points + floor(extract(epoch from now() - had.updated_at) * 60)::bigint;
      end if;
      total := greatest(coalesce(had.points, 0), least(claim, roof)::bigint);
      insert into public.blocks_results (player_id, points, best, updated_at)
      values (uid, total, greatest(coalesce(had.best, 0), least(claim_best, total, 2000000000)::int), now())
      on conflict (player_id) do update
        set points = excluded.points, best = excluded.best, updated_at = now()
        where excluded.points > public.blocks_results.points or excluded.best > public.blocks_results.best;
    end if;
  end if;

  -- Dream Wars: the same, at 250 points a second
  if jsonb_typeof(payload -> 'wars' -> 'points') = 'number' and jsonb_typeof(payload -> 'wars' -> 'best') = 'number' then
    claim := trunc((payload -> 'wars' ->> 'points')::numeric);
    claim_best := trunc((payload -> 'wars' ->> 'best')::numeric);
    if claim > 0 and claim_best >= 0 then
      select * into flown from public.wars_results where player_id = uid;
      if flown.player_id is null then
        roof := 250000;
      else
        roof := flown.points + floor(extract(epoch from now() - flown.updated_at) * 250)::bigint;
      end if;
      total := greatest(coalesce(flown.points, 0), least(claim, roof)::bigint);
      insert into public.wars_results (player_id, points, best, updated_at)
      values (uid, total, greatest(coalesce(flown.best, 0), least(claim_best, total, 2000000000)::int), now())
      on conflict (player_id) do update
        set points = excluded.points, best = excluded.best, updated_at = now()
        where excluded.points > public.wars_results.points or excluded.best > public.wars_results.best;
    end if;
  end if;

  -- Dudley Jump: the same, at 500 points a second
  if jsonb_typeof(payload -> 'jump' -> 'points') = 'number' and jsonb_typeof(payload -> 'jump' -> 'best') = 'number' then
    claim := trunc((payload -> 'jump' ->> 'points')::numeric);
    claim_best := trunc((payload -> 'jump' ->> 'best')::numeric);
    if claim > 0 and claim_best >= 0 then
      select * into jumped from public.jump_results where player_id = uid;
      if jumped.player_id is null then
        roof := 500000;
      else
        roof := jumped.points + floor(extract(epoch from now() - jumped.updated_at) * 500)::bigint;
      end if;
      total := greatest(coalesce(jumped.points, 0), least(claim, roof)::bigint);
      insert into public.jump_results (player_id, points, best, updated_at)
      values (uid, total, greatest(coalesce(jumped.best, 0), least(claim_best, total, 2000000000)::int), now())
      on conflict (player_id) do update
        set points = excluded.points, best = excluded.best, updated_at = now()
        where excluded.points > public.jump_results.points or excluded.best > public.jump_results.best;
    end if;
  end if;

  return jsonb_build_object('ok', true, 'player', uid);
end;
$$;

revoke all on function public.submit_score(jsonb) from public, anon;
grant execute on function public.submit_score(jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- Backups. A dream is played on one device at a time: the last one that woke
-- it up. Any other device is told that it moved and cannot write over it.
-- ---------------------------------------------------------------------------

-- this device plays as that player from now on
create or replace function public.play_as(device uuid, player uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if device = player then
    delete from public.player_devices d where d.device_id = device;
    return;
  end if;
  insert into public.player_devices as cur (device_id, player_id) values (device, player)
  on conflict (device_id) do update set player_id = excluded.player_id;
  -- who it was before leaves the board, so nobody is on it twice (unless another device plays on as them)
  delete from public.players p
  where p.id = device
    and not exists (select 1 from public.player_devices d where d.player_id = device)
    and not exists (select 1 from public.dream_backups b where b.player_id = device and b.device_id <> device);
end;
$$;
revoke all on function public.play_as(uuid, uuid) from public, anon, authenticated;

-- Keeps the save of a dream. payload: { dream, code, save, take }
create or replace function public.save_backup(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me     uuid := auth.uid();
  mine   uuid;
  dream  uuid;
  fresh  jsonb;
  hash   bytea;
  had    public.dream_backups%rowtype;
begin
  if me is null then
    raise exception 'sign in first' using errcode = '28000';
  end if;
  if payload is null or jsonb_typeof(payload) <> 'object' or length(payload::text) > 400000
    or coalesce(payload ->> 'code', '') !~ '^[0-9A-HJKMNP-TV-Z]{12}$'
    or coalesce(payload ->> 'dream', '') !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
    or jsonb_typeof(payload -> 'save' -> 'state') is distinct from 'object' then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  dream := (payload ->> 'dream')::uuid;
  fresh := payload -> 'save';
  hash := sha256(convert_to(payload ->> 'code', 'UTF8'));

  select * into had from public.dream_backups b where b.dream_id = dream for update;
  if had.dream_id is null then
    mine := public.player_of(me);
    insert into public.dream_backups (dream_id, player_id, device_id, code_hash, save) values (dream, mine, me, hash, fresh);
    -- five dreams per player is plenty
    delete from public.dream_backups b
    where b.dream_id in (select o.dream_id from public.dream_backups o where o.player_id = mine order by o.saved_at desc, o.dream_id = dream desc offset 5);
    return jsonb_build_object('ok', true, 'player', mine);
  end if;

  if had.device_id = me then
    update public.dream_backups b set save = fresh, saved_at = now(), code_hash = hash where b.dream_id = dream;
  elsif had.code_hash <> hash then
    return jsonb_build_object('ok', false, 'reason', 'code');
  elsif payload -> 'take' is distinct from 'true'::jsonb then
    return jsonb_build_object('ok', false, 'reason', 'moved');
  else
    update public.dream_backups b
    set save = fresh, save_before = had.save, saved_at = now(), moved_at = now(), device_id = me
    where b.dream_id = dream;
    perform public.play_as(me, had.player_id);
  end if;
  return jsonb_build_object('ok', true, 'player', had.player_id);
end;
$$;

-- Finds a dream by its code. how: 'check' (is it still here?), 'look' (what is
-- in it?) or 'take' (wake it up on this device)
create or replace function public.open_backup(code text, how text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me     uuid := auth.uid();
  tried  public.code_misses%rowtype;
  had    public.dream_backups%rowtype;
begin
  if me is null then
    raise exception 'sign in first' using errcode = '28000';
  end if;
  if how is null or how not in ('check', 'look', 'take') then
    raise exception 'bad request' using errcode = '22023';
  end if;
  select * into tried from public.code_misses m where m.device_id = me for update;
  if tried.misses >= 20 and now() - tried.since < interval '1 hour' then
    return jsonb_build_object('ok', false, 'reason', 'wait');
  end if;

  select * into had from public.dream_backups b where b.code_hash = sha256(convert_to(coalesce(open_backup.code, ''), 'UTF8')) for update;
  if had.dream_id is null then
    -- (a refusal and not an error: an error would forget that this was a miss)
    insert into public.code_misses as cur (device_id, misses, since) values (me, 1, now())
    on conflict (device_id) do update
      set misses = case when now() - cur.since < interval '1 hour' then cur.misses + 1 else 1 end,
          since = case when now() - cur.since < interval '1 hour' then cur.since else now() end;
    return jsonb_build_object('ok', false, 'reason', 'unknown');
  end if;

  if how = 'take' then
    update public.dream_backups b
    set device_id = me, moved_at = case when b.device_id = me then b.moved_at else now() end
    where b.dream_id = had.dream_id;
    perform public.play_as(me, had.player_id);
  end if;
  return jsonb_build_object('ok', true, 'dream', had.dream_id, 'here', had.device_id = me, 'saved_at', had.saved_at)
    || case when how = 'check' then '{}'::jsonb else jsonb_build_object('save', had.save) end
    || case when how = 'take' then jsonb_build_object('player', had.player_id) else '{}'::jsonb end;
end;
$$;

-- "Reset progress": the player leaves the board. The backup stays, for whoever still has the code.
create or replace function public.leave_board()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me    uuid := auth.uid();
  mine  uuid;
begin
  if me is null then
    raise exception 'sign in first' using errcode = '28000';
  end if;
  mine := public.player_of(me);
  delete from public.player_devices d where d.device_id = me;
  -- not when the dream lives on somewhere else
  delete from public.players p
  where p.id = mine
    and not exists (select 1 from public.dream_backups b where b.player_id = mine and b.device_id <> me);
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.save_backup(jsonb), public.open_backup(text, text), public.leave_board() from public, anon;
grant execute on function public.save_backup(jsonb), public.open_backup(text, text), public.leave_board() to authenticated;

-- ---------------------------------------------------------------------------
-- Visiting each other. Everybody may look inside a house whose door is open,
-- stroke its cat and leave a present, once a day each. No free text: a present
-- is one of a list, and so is what is written on it.
-- ---------------------------------------------------------------------------

-- the day of a visit, by the clock of most players
create or replace function public.visit_day()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Europe/Amsterdam')::date;
$$;
revoke all on function public.visit_day() from public, anon, authenticated;

-- Shows the house of the caller to others; without a house the door closes again.
create or replace function public.save_house(house jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid     uuid := auth.uid();
  before  timestamptz;
begin
  if uid is null then
    raise exception 'sign in first' using errcode = '28000';
  end if;
  uid := public.player_of(uid);
  -- when the dream has moved on to another device, this one is behind: it changes nothing
  if exists (select 1 from public.dream_backups b where b.player_id = uid)
    and not exists (select 1 from public.dream_backups b where b.player_id = uid and b.device_id = auth.uid()) then
    return jsonb_build_object('ok', false, 'reason', 'moved', 'player', uid);
  end if;
  if house is null or jsonb_typeof(house) = 'null' then
    delete from public.houses h where h.player_id = uid;
    return jsonb_build_object('ok', true, 'player', uid);
  end if;
  if jsonb_typeof(house) <> 'object' or length(house::text) > 60000
    or jsonb_typeof(house -> 'stuff') is distinct from 'array' or jsonb_array_length(house -> 'stuff') > 400
    or jsonb_typeof(house -> 'placed') is distinct from 'object'
    or jsonb_typeof(house -> 'cosy') is distinct from 'number'
    or jsonb_typeof(house -> 'house') is distinct from 'number'
    or jsonb_typeof(house -> 'hearts') is distinct from 'number' then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  if not exists (select 1 from public.players p where p.id = uid) then
    -- not on the board yet: that comes first
    return jsonb_build_object('ok', false, 'reason', 'first', 'player', uid);
  end if;
  select h.updated_at into before from public.houses h where h.player_id = uid for update;
  if before is not null and now() - before < interval '3 seconds' then
    raise exception 'slow down' using errcode = '54000';
  end if;
  insert into public.houses as cur (player_id, home)
  values (uid, jsonb_build_object('stuff', house -> 'stuff', 'placed', house -> 'placed', 'cosy', house -> 'cosy', 'house', house -> 'house', 'hearts', house -> 'hearts'))
  on conflict (player_id) do update set home = excluded.home, updated_at = now();
  return jsonb_build_object('ok', true, 'player', uid);
end;
$$;

-- The street: whose door is open, the ones that were busy last first.
create or replace function public.open_doors()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me  uuid := auth.uid();
begin
  if me is null then
    raise exception 'sign in first' using errcode = '28000';
  end if;
  me := public.player_of(me);
  return jsonb_build_object('ok', true, 'doors', coalesce((
    select jsonb_agg(d.door order by d.updated_at desc)
    from (
      select h.updated_at, jsonb_build_object(
        'id', p.id, 'name', p.name, 'skin', p.skin, 'accessories', p.accessories,
        'cosy', h.home -> 'cosy', 'hearts', h.home -> 'hearts', 'pets', h.pets,
        'petted', exists (select 1 from public.house_visits v where v.host = p.id and v.guest = me and v.day = public.visit_day() and v.kind = 'pet'),
        'gifted', exists (select 1 from public.house_visits v where v.host = p.id and v.guest = me and v.day = public.visit_day() and v.kind = 'gift')) as door
      from public.houses h
      join public.players p on p.id = h.player_id
      where p.id <> me
      order by h.updated_at desc
      limit 60
    ) d), '[]'::jsonb));
end;
$$;

-- Inside somebody's house.
create or replace function public.visit_house(host uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me   uuid := auth.uid();
  out  jsonb;
begin
  if me is null then
    raise exception 'sign in first' using errcode = '28000';
  end if;
  me := public.player_of(me);
  select jsonb_build_object(
    'ok', true, 'id', p.id, 'name', p.name, 'skin', p.skin, 'accessories', p.accessories, 'home', h.home, 'pets', h.pets,
    'petted', exists (select 1 from public.house_visits v where v.host = p.id and v.guest = me and v.day = public.visit_day() and v.kind = 'pet'),
    'gifted', exists (select 1 from public.house_visits v where v.host = p.id and v.guest = me and v.day = public.visit_day() and v.kind = 'gift'))
  into out
  from public.houses h
  join public.players p on p.id = h.player_id
  where p.id = visit_house.host;
  return coalesce(out, jsonb_build_object('ok', false, 'reason', 'closed'));
end;
$$;

-- A stroke or a present, once a day each. what: 'pet' or 'gift'
create or replace function public.be_nice(host uuid, what text, gift text default null, note integer default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- (tests/visits checks these against the game)
  all_gifts  constant text[] := array['fish', 'cookie', 'popsicle', 'cake', 'coins'];
  all_notes  constant integer := 6;
  me    uuid := auth.uid();
  made  bigint;
begin
  if me is null then
    raise exception 'sign in first' using errcode = '28000';
  end if;
  if what is null or what not in ('pet', 'gift')
    or (what = 'gift' and (gift is null or gift <> all (all_gifts) or note is null or note not between 0 and all_notes - 1)) then
    raise exception 'bad request' using errcode = '22023';
  end if;
  me := public.player_of(me);
  if host = me then
    return jsonb_build_object('ok', false, 'reason', 'own');
  end if;
  if not exists (select 1 from public.players p where p.id = me) then
    return jsonb_build_object('ok', false, 'reason', 'first');
  end if;
  perform 1 from public.houses h where h.player_id = be_nice.host for update;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'closed');
  end if;
  -- enough is enough: nobody buries a house, and nobody runs through all of them
  if (select count(*) from public.house_visits v where v.guest = me and v.day = public.visit_day() and v.kind = what) >= 60
    or (select count(*) from public.house_visits v where v.host = be_nice.host and v.day = public.visit_day() and v.kind = what) >= 40 then
    return jsonb_build_object('ok', false, 'reason', 'enough');
  end if;
  insert into public.house_visits (host, guest, day, kind, gift, note)
  values (be_nice.host, me, public.visit_day(), what, case when what = 'gift' then be_nice.gift end, case when what = 'gift' then be_nice.note end)
  on conflict do nothing
  returning n into made;
  if made is null then
    return jsonb_build_object('ok', false, 'reason', 'today');
  end if;
  if what = 'pet' then
    update public.houses h set pets = h.pets + 1 where h.player_id = be_nice.host;
  end if;
  -- the guest book goes back three months
  delete from public.house_visits v where v.host = be_nice.host and v.at < now() - interval '90 days';
  return jsonb_build_object('ok', true);
end;
$$;

-- The guest book of the caller, the newest first.
create or replace function public.guest_book()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me  uuid := auth.uid();
begin
  if me is null then
    raise exception 'sign in first' using errcode = '28000';
  end if;
  me := public.player_of(me);
  return jsonb_build_object('ok', true, 'lines', coalesce((
    select jsonb_agg(l.line order by l.n desc)
    from (
      select v.n, jsonb_build_object('n', v.n, 'kind', v.kind, 'gift', v.gift, 'note', v.note, 'at', v.at,
        'id', p.id, 'name', p.name, 'skin', p.skin, 'accessories', p.accessories) as line
      from public.house_visits v
      join public.players p on p.id = v.guest
      where v.host = me
      order by v.n desc
      limit 120
    ) l), '[]'::jsonb));
end;
$$;

revoke all on function public.save_house(jsonb), public.open_doors(), public.visit_house(uuid), public.be_nice(uuid, text, text, integer), public.guest_book() from public, anon;
grant execute on function public.save_house(jsonb), public.open_doors(), public.visit_house(uuid), public.be_nice(uuid, text, text, integer), public.guest_book() to authenticated;

-- ---------------------------------------------------------------------------
-- What is possible in each level: made from the game's own levels.
-- Regenerate with UPDATE_FACTS=1 (see tests/server-facts.test.ts).
-- ---------------------------------------------------------------------------
-- facts:begin
insert into public.level_facts (level_id, min_ms, par_ms, min_moves, par_moves) values
  ('dr-001',15750,null,null,null), ('dr-002',13050,null,null,null), ('dr-003',13050,null,null,null), ('dr-004',13950,null,null,null), ('dr-005',15750,null,null,null),
  ('dr-006',14400,null,null,null), ('dr-007',13500,null,null,null), ('dr-008',15750,null,null,null), ('dr-009',14850,null,null,null), ('dr-010',13950,null,null,null),
  ('dr-011',14850,null,null,null), ('dr-012',15750,null,null,null), ('dr-013',13950,null,null,null), ('dr-014',11700,null,null,null), ('dr-015',14850,null,null,null),
  ('dr-016',13500,null,null,null), ('dr-017',14850,null,null,null), ('dr-018',15300,null,null,null), ('dr-019',14850,null,null,null), ('dr-020',13950,null,null,null),
  ('dr-021',13500,null,null,null), ('dr-022',14850,null,null,null), ('dr-023',14850,null,null,null), ('dr-024',16650,null,null,null), ('dr-025',16200,null,null,null),
  ('dr-026',23400,null,null,null), ('dr-027',22500,null,null,null), ('dr-028',17100,null,null,null), ('dr-029',22950,null,null,null), ('dr-030',25200,null,null,null),
  ('dr-031',20700,null,null,null), ('dr-032',20700,null,null,null), ('dr-033',18450,null,null,null), ('dr-034',20700,null,null,null), ('dr-035',22950,null,null,null),
  ('dr-036',21600,null,null,null), ('dr-037',19350,null,null,null), ('dr-038',22500,null,null,null), ('dr-039',21600,null,null,null), ('dr-040',22500,null,null,null),
  ('dr-041',19800,null,null,null), ('dr-042',21150,null,null,null), ('dr-043',24300,null,null,null), ('dr-044',22500,null,null,null), ('dr-045',18900,null,null,null),
  ('dr-046',23400,null,null,null), ('dr-047',24300,null,null,null), ('dr-048',22050,null,null,null), ('dr-049',24300,null,null,null), ('dr-050',21600,null,null,null),
  ('dr-051',30150,null,null,null), ('dr-052',23850,null,null,null), ('dr-053',36900,null,null,null), ('dr-054',24300,null,null,null), ('dr-055',31050,null,null,null),
  ('dr-056',24750,null,null,null), ('dr-057',31050,null,null,null), ('dr-058',23400,null,null,null), ('dr-059',31950,null,null,null), ('dr-060',25200,null,null,null),
  ('dr-061',34650,null,null,null), ('dr-062',19800,null,null,null), ('dr-063',28350,null,null,null), ('dr-064',22950,null,null,null), ('dr-065',33750,null,null,null),
  ('dr-066',22050,null,null,null), ('dr-067',31950,null,null,null), ('dr-068',25200,null,null,null), ('dr-069',33750,null,null,null), ('dr-070',27000,null,null,null),
  ('dr-071',27900,null,null,null), ('dr-072',35550,null,null,null), ('dr-073',32400,null,null,null), ('dr-074',38700,null,null,null), ('dr-075',28800,null,null,null),
  ('dr-076',44100,null,null,null), ('dr-077',30150,null,null,null), ('dr-078',51750,null,null,null), ('dr-079',29250,null,null,null), ('dr-080',44550,null,null,null),
  ('dr-081',31050,null,null,null), ('dr-082',43650,null,null,null), ('dr-083',31500,null,null,null), ('dr-084',48150,null,null,null), ('dr-085',28350,null,null,null),
  ('dr-086',49950,null,null,null), ('dr-087',28350,null,null,null), ('dr-088',48150,null,null,null), ('dr-089',33300,null,null,null), ('dr-090',44550,null,null,null),
  ('dr-091',33750,null,null,null), ('dr-092',52200,null,null,null), ('dr-093',23400,null,null,null), ('dr-094',41850,null,null,null), ('dr-095',43200,null,null,null),
  ('dr-096',27450,null,null,null), ('dr-097',47700,null,null,null), ('dr-098',47250,null,null,null), ('dr-099',34200,null,null,null), ('dr-100',34650,null,null,null),
  ('dr-101',57150,null,null,null), ('dr-102',38250,null,null,null), ('dr-103',62550,null,null,null), ('dr-104',58500,null,null,null), ('dr-105',33750,null,null,null),
  ('dr-106',58500,null,null,null), ('dr-107',59850,null,null,null), ('dr-108',57150,null,null,null), ('dr-109',40050,null,null,null), ('dr-110',59400,null,null,null),
  ('dr-111',65250,null,null,null), ('dr-112',39150,null,null,null), ('dr-113',60300,null,null,null), ('dr-114',60750,null,null,null), ('dr-115',31950,null,null,null),
  ('dr-116',63450,null,null,null), ('dr-117',42750,null,null,null), ('dr-118',55800,null,null,null), ('dr-119',58050,null,null,null), ('dr-120',38250,null,null,null),
  ('dr-121',61650,null,null,null), ('dr-122',55800,null,null,null), ('dr-123',40950,null,null,null), ('dr-124',58500,null,null,null), ('dr-125',64800,null,null,null),
  ('cs-001',1750,null,7,10), ('cs-002',2250,null,9,12), ('cs-003',2250,null,9,11), ('cs-004',2000,null,8,11), ('cs-005',3250,null,13,17),
  ('cs-006',3250,null,13,17), ('cs-007',3250,null,13,18), ('cs-008',3500,null,14,18), ('cs-009',4000,null,16,21), ('cs-010',3000,null,12,16),
  ('cs-011',4250,null,17,21), ('cs-012',4000,null,16,20), ('cs-013',4000,null,16,21), ('cs-014',4250,null,17,21), ('cs-015',4000,null,16,20),
  ('cs-016',5000,null,20,26), ('cs-017',5250,null,21,28), ('cs-018',4000,null,16,21), ('cs-019',4500,null,18,24), ('cs-020',4000,null,16,21),
  ('cs-021',4500,null,18,22), ('cs-022',4000,null,16,20), ('cs-023',4750,null,19,26), ('cs-024',5250,null,21,28), ('cs-025',5750,null,23,28),
  ('cs-026',4250,null,17,21), ('cs-027',4500,null,18,24), ('cs-028',4250,null,17,21), ('cs-029',4250,null,17,24), ('cs-030',4000,null,16,21),
  ('cs-031',4000,null,16,20), ('cs-032',4750,null,19,24), ('cs-033',4000,null,16,21), ('cs-034',4250,null,17,24), ('cs-035',5000,null,20,25),
  ('cs-036',4750,null,19,24), ('cs-037',5500,null,22,31), ('cs-038',5000,null,20,26), ('cs-039',5250,null,21,27), ('cs-040',5000,null,20,27),
  ('cs-041',4500,null,18,22), ('cs-042',5250,null,21,27), ('cs-043',5500,null,22,29), ('cs-044',6000,null,24,35), ('cs-045',5250,null,21,27),
  ('cs-046',5750,null,23,29), ('cs-047',6250,null,25,31), ('cs-048',5250,null,21,27), ('cs-049',6000,null,24,29), ('cs-050',6500,null,26,36),
  ('cs-051',4500,null,18,24), ('cs-052',5000,null,20,26), ('cs-053',5750,null,23,29), ('cs-054',4500,null,18,26), ('cs-055',5000,null,20,27),
  ('cs-056',5250,null,21,28), ('cs-057',6000,null,24,29), ('cs-058',4750,null,19,24), ('cs-059',6000,null,24,34), ('cs-060',5750,null,23,32),
  ('cs-061',5500,null,22,28), ('cs-062',6000,null,24,30), ('cs-063',5500,null,22,27), ('cs-064',6500,null,26,34), ('cs-065',6000,null,24,34),
  ('cs-066',6000,null,24,30), ('cs-067',6250,null,25,34), ('cs-068',6000,null,24,29), ('cs-069',6250,null,25,34), ('cs-070',7500,null,30,37),
  ('cs-071',6250,null,25,30), ('cs-072',7250,null,29,38), ('cs-073',7500,null,30,38), ('cs-074',7000,null,28,36), ('cs-075',6750,null,27,34),
  ('cs-076',5750,null,23,30), ('cs-077',5000,null,20,26), ('cs-078',6750,null,27,38), ('cs-079',5750,null,23,31), ('cs-080',6000,null,24,29),
  ('cs-081',6500,null,26,35), ('cs-082',6500,null,26,31), ('cs-083',6250,null,25,30), ('cs-084',7250,null,29,40), ('cs-085',6000,null,24,34),
  ('cs-086',6250,null,25,31), ('cs-087',7500,null,30,40), ('cs-088',6000,null,24,31), ('cs-089',7500,null,30,40), ('cs-090',6750,null,27,32),
  ('cs-091',6500,null,26,36), ('cs-092',7250,null,29,38), ('cs-093',6000,null,24,31), ('cs-094',7000,null,28,38), ('cs-095',7250,null,29,36),
  ('cs-096',8250,null,33,39), ('cs-097',8250,null,33,40), ('cs-098',7250,null,29,36), ('cs-099',7500,null,30,41), ('cs-100',7750,null,31,37),
  ('cs-101',6750,null,27,34), ('cs-102',6250,null,25,35), ('cs-103',7500,null,30,37), ('cs-104',6500,null,26,34), ('cs-105',7000,null,28,34),
  ('cs-106',6500,null,26,34), ('cs-107',7000,null,28,34), ('cs-108',7250,null,29,38), ('cs-109',7750,null,31,38), ('cs-110',7500,null,30,41),
  ('cs-111',6500,null,26,32), ('cs-112',8250,null,33,39), ('cs-113',6750,null,27,37), ('cs-114',9000,null,36,46), ('cs-115',8000,null,32,44),
  ('cs-116',8000,null,32,43), ('cs-117',8000,null,32,39), ('cs-118',6750,null,27,39), ('cs-119',7750,null,31,38), ('cs-120',8000,null,32,38),
  ('cs-121',7500,null,30,39), ('cs-122',8000,null,32,39), ('cs-123',7250,null,29,40), ('cs-124',8250,null,33,40), ('cs-125',8500,null,34,46),
  ('cs-126',6750,null,27,35), ('cs-127',6750,null,27,37), ('cs-128',7250,null,29,36), ('cs-129',6000,null,24,32), ('cs-130',7500,null,30,37),
  ('cs-131',7250,null,29,37), ('cs-132',8250,null,33,43), ('cs-133',6750,null,27,32), ('cs-134',7250,null,29,37), ('cs-135',7250,null,29,36),
  ('cs-136',8000,null,32,43), ('cs-137',7750,null,31,40), ('cs-138',7000,null,28,40), ('cs-139',8500,null,34,40), ('cs-140',7750,null,31,43),
  ('cs-141',7250,null,29,39), ('cs-142',7250,null,29,37), ('cs-143',7500,null,30,37), ('cs-144',6750,null,27,36), ('cs-145',7500,null,30,37),
  ('cs-146',8500,null,34,47), ('cs-147',7250,null,29,41), ('cs-148',8500,null,34,41), ('cs-149',8750,null,35,46), ('cs-150',9000,null,36,43),
  ('cs-151',6500,null,26,32), ('cs-152',7750,null,31,37), ('cs-153',7250,null,29,39), ('cs-154',7250,null,29,39), ('cs-155',7750,null,31,43),
  ('cs-156',7750,null,31,41), ('cs-157',9000,null,36,47), ('cs-158',6750,null,27,34), ('cs-159',7750,null,31,39), ('cs-160',8500,null,34,44),
  ('cs-161',9250,null,37,48), ('cs-162',7750,null,31,41), ('cs-163',7250,null,29,40), ('cs-164',8250,null,33,44), ('cs-165',8750,null,35,46),
  ('cs-166',9000,null,36,47), ('cs-167',9500,null,38,48), ('cs-168',7750,null,31,43), ('cs-169',7750,null,31,40), ('cs-170',8750,null,35,43),
  ('cs-171',8250,null,33,45), ('cs-172',8750,null,35,43), ('cs-173',7500,null,30,39), ('cs-174',8500,null,34,44), ('cs-175',8750,null,35,44),
  ('cs-176',7000,null,28,35), ('cs-177',7000,null,28,38), ('cs-178',9500,null,38,48), ('cs-179',7250,null,29,41), ('cs-180',7750,null,31,43),
  ('cs-181',9000,null,36,43), ('cs-182',9500,null,38,48), ('cs-183',8000,null,32,41), ('cs-184',9500,null,38,49), ('cs-185',8500,null,34,43),
  ('cs-186',7750,null,31,40), ('cs-187',8750,null,35,47), ('cs-188',10750,null,43,55), ('cs-189',8250,null,33,45), ('cs-190',9000,null,36,44),
  ('cs-191',9000,null,36,47), ('cs-192',8250,null,33,40), ('cs-193',8000,null,32,41), ('cs-194',8500,null,34,48), ('cs-195',7500,null,30,36),
  ('cs-196',10000,null,40,52), ('cs-197',7250,null,29,39), ('cs-198',10250,null,41,53), ('cs-199',8500,null,34,45), ('cs-200',8500,null,34,45),
  ('cs-201',8000,null,32,40), ('cs-202',8000,null,32,45), ('cs-203',8750,null,35,41), ('cs-204',8250,null,33,45), ('cs-205',8000,null,32,38),
  ('cs-206',9500,null,38,47), ('cs-207',8500,null,34,43), ('cs-208',9500,null,38,46), ('cs-209',8750,null,35,48), ('cs-210',8500,null,34,45),
  ('cs-211',8750,null,35,43), ('cs-212',10750,null,43,55), ('cs-213',8000,null,32,43), ('cs-214',8000,null,32,43), ('cs-215',9500,null,38,52),
  ('cs-216',8000,null,32,43), ('cs-217',10250,null,41,52), ('cs-218',8500,null,34,41), ('cs-219',8000,null,32,44), ('cs-220',8250,null,33,41),
  ('cs-221',11500,null,46,58), ('cs-222',8500,null,34,45), ('cs-223',11250,null,45,57), ('cs-224',8250,null,33,45), ('cs-225',8500,null,34,44),
  ('cs-226',7750,null,31,39), ('cs-227',8750,null,35,46), ('cs-228',10500,null,42,52), ('cs-229',8500,null,34,48), ('cs-230',8250,null,33,43),
  ('cs-231',11750,null,47,58), ('cs-232',8750,null,35,48), ('cs-233',10250,null,41,54), ('cs-234',7500,null,30,43), ('cs-235',9000,null,36,50),
  ('cs-236',9000,null,36,46), ('cs-237',11750,null,47,58), ('cs-238',7750,null,31,44), ('cs-239',11500,null,46,55), ('cs-240',9000,null,36,46),
  ('cs-241',12250,null,49,60), ('cs-242',8750,null,35,47), ('cs-243',11500,null,46,56), ('cs-244',8500,null,34,48), ('cs-245',12250,null,49,62),
  ('cs-246',8250,null,33,40), ('cs-247',12750,null,51,60), ('cs-248',11500,null,46,56), ('cs-249',8500,null,34,47), ('cs-250',14500,null,58,75),
  ('fd-001',2700,90000,null,null), ('fd-002',3000,95000,null,null), ('fd-003',2100,75000,null,null), ('fd-004',2400,80000,null,null), ('fd-005',2100,75000,null,null),
  ('fd-006',2100,75000,null,null), ('fd-007',2700,90000,null,null), ('fd-008',2700,90000,null,null), ('fd-009',2700,90000,null,null), ('fd-010',2400,80000,null,null),
  ('fd-011',2700,90000,null,null), ('fd-012',3600,110000,null,null), ('fd-013',2400,80000,null,null), ('fd-014',3600,110000,null,null), ('fd-015',3900,120000,null,null),
  ('fd-016',2400,80000,null,null), ('fd-017',2700,90000,null,null), ('fd-018',3000,95000,null,null), ('fd-019',3300,105000,null,null), ('fd-020',3600,110000,null,null),
  ('fd-021',3900,120000,null,null), ('fd-022',3600,110000,null,null), ('fd-023',3600,110000,null,null), ('fd-024',3000,95000,null,null), ('fd-025',3900,120000,null,null),
  ('fd-026',3900,130000,null,null), ('fd-027',3300,110000,null,null), ('fd-028',3300,110000,null,null), ('fd-029',3300,110000,null,null), ('fd-030',3600,120000,null,null),
  ('fd-031',3900,130000,null,null), ('fd-032',3600,120000,null,null), ('fd-033',4200,140000,null,null), ('fd-034',3300,110000,null,null), ('fd-035',3900,130000,null,null),
  ('fd-036',3600,120000,null,null), ('fd-037',3600,120000,null,null), ('fd-038',3900,130000,null,null), ('fd-039',4200,140000,null,null), ('fd-040',4800,155000,null,null),
  ('fd-041',4200,140000,null,null), ('fd-042',4200,140000,null,null), ('fd-043',3900,130000,null,null), ('fd-044',5100,165000,null,null), ('fd-045',5100,165000,null,null),
  ('fd-046',3900,130000,null,null), ('fd-047',5700,180000,null,null), ('fd-048',5100,165000,null,null), ('fd-049',4800,155000,null,null), ('fd-050',4200,140000,null,null),
  ('fd-051',4200,150000,null,null), ('fd-052',3600,130000,null,null), ('fd-053',5400,185000,null,null), ('fd-054',5400,185000,null,null), ('fd-055',3900,140000,null,null),
  ('fd-056',5400,185000,null,null), ('fd-057',5700,195000,null,null), ('fd-058',4800,170000,null,null), ('fd-059',4500,160000,null,null), ('fd-060',5700,195000,null,null),
  ('fd-061',6000,205000,null,null), ('fd-062',6300,215000,null,null), ('fd-063',5100,180000,null,null), ('fd-064',5100,180000,null,null), ('fd-065',4200,150000,null,null),
  ('fd-066',5700,195000,null,null), ('fd-067',5700,195000,null,null), ('fd-068',5400,185000,null,null), ('fd-069',5700,195000,null,null), ('fd-070',5700,195000,null,null),
  ('fd-071',6600,225000,null,null), ('fd-072',5700,195000,null,null), ('fd-073',6000,205000,null,null), ('fd-074',4800,170000,null,null), ('fd-075',5400,185000,null,null),
  ('fd-076',5400,205000,null,null), ('fd-077',7500,275000,null,null), ('fd-078',6000,225000,null,null), ('fd-079',5700,215000,null,null), ('fd-080',6000,225000,null,null),
  ('fd-081',6000,225000,null,null), ('fd-082',6000,225000,null,null), ('fd-083',6000,225000,null,null), ('fd-084',5700,215000,null,null), ('fd-085',5400,205000,null,null),
  ('fd-086',6300,235000,null,null), ('fd-087',6900,255000,null,null), ('fd-088',5400,205000,null,null), ('fd-089',6900,255000,null,null), ('fd-090',6000,225000,null,null),
  ('fd-091',5700,215000,null,null), ('fd-092',6300,235000,null,null), ('fd-093',7800,285000,null,null), ('fd-094',7200,265000,null,null), ('fd-095',6300,235000,null,null),
  ('fd-096',6900,255000,null,null), ('fd-097',6000,225000,null,null), ('fd-098',5400,205000,null,null), ('fd-099',8100,295000,null,null), ('fd-100',8100,295000,null,null),
  ('fd-101',7500,300000,null,null), ('fd-102',6900,275000,null,null), ('fd-103',7500,300000,null,null), ('fd-104',6600,265000,null,null), ('fd-105',6600,265000,null,null),
  ('fd-106',6900,275000,null,null), ('fd-107',6600,265000,null,null), ('fd-108',6900,275000,null,null), ('fd-109',6300,255000,null,null), ('fd-110',8700,340000,null,null),
  ('fd-111',7500,300000,null,null), ('fd-112',6900,275000,null,null), ('fd-113',8100,320000,null,null), ('fd-114',9000,355000,null,null), ('fd-115',7500,300000,null,null),
  ('fd-116',7800,310000,null,null), ('fd-117',7500,300000,null,null), ('fd-118',7200,285000,null,null), ('fd-119',9600,375000,null,null), ('fd-120',7500,300000,null,null),
  ('fd-121',7500,300000,null,null), ('fd-122',9600,375000,null,null), ('fd-123',7200,285000,null,null), ('fd-124',6300,255000,null,null), ('fd-125',8100,320000,null,null),
  ('fd-126',5400,220000,null,null), ('fd-127',6000,240000,null,null), ('fd-128',6600,265000,null,null), ('fd-129',6000,240000,null,null), ('fd-130',5100,210000,null,null),
  ('fd-131',5700,230000,null,null), ('fd-132',6600,265000,null,null), ('fd-133',6000,240000,null,null), ('fd-134',5100,210000,null,null), ('fd-135',6600,265000,null,null),
  ('fd-136',5400,220000,null,null), ('fd-137',5400,220000,null,null), ('fd-138',6000,240000,null,null), ('fd-139',6300,255000,null,null), ('fd-140',6900,275000,null,null),
  ('fd-141',6600,265000,null,null), ('fd-142',6600,265000,null,null), ('fd-143',7800,310000,null,null), ('fd-144',7500,300000,null,null), ('fd-145',8400,330000,null,null),
  ('fd-146',6300,255000,null,null), ('fd-147',6300,255000,null,null), ('fd-148',8100,320000,null,null), ('fd-149',6000,240000,null,null), ('fd-150',6300,255000,null,null),
  ('fd-151',4800,200000,null,null), ('fd-152',6300,255000,null,null), ('fd-153',5700,230000,null,null), ('fd-154',6900,275000,null,null), ('fd-155',5700,230000,null,null),
  ('fd-156',5400,220000,null,null), ('fd-157',6000,240000,null,null), ('fd-158',4800,200000,null,null), ('fd-159',6300,255000,null,null), ('fd-160',7800,310000,null,null),
  ('fd-161',6000,240000,null,null), ('fd-162',7500,300000,null,null), ('fd-163',6000,240000,null,null), ('fd-164',5400,220000,null,null), ('fd-165',7200,285000,null,null),
  ('fd-166',6300,255000,null,null), ('fd-167',6300,255000,null,null), ('fd-168',7800,310000,null,null), ('fd-169',6000,240000,null,null), ('fd-170',8100,320000,null,null),
  ('fd-171',6900,275000,null,null), ('fd-172',8100,320000,null,null), ('fd-173',8100,320000,null,null), ('fd-174',8400,330000,null,null), ('fd-175',6900,275000,null,null),
  ('fd-176',4800,200000,null,null), ('fd-177',5700,230000,null,null), ('fd-178',6300,255000,null,null), ('fd-179',4800,200000,null,null), ('fd-180',5400,220000,null,null),
  ('fd-181',6300,255000,null,null), ('fd-182',6600,265000,null,null), ('fd-183',5700,230000,null,null), ('fd-184',6600,265000,null,null), ('fd-185',6600,265000,null,null),
  ('fd-186',7200,285000,null,null), ('fd-187',7500,300000,null,null), ('fd-188',7200,285000,null,null), ('fd-189',6900,275000,null,null), ('fd-190',6300,255000,null,null),
  ('fd-191',7500,300000,null,null), ('fd-192',6000,240000,null,null), ('fd-193',8400,330000,null,null), ('fd-194',7500,300000,null,null), ('fd-195',7500,300000,null,null),
  ('fd-196',7500,300000,null,null), ('fd-197',7500,300000,null,null), ('fd-198',7500,300000,null,null), ('fd-199',8400,330000,null,null), ('fd-200',7200,285000,null,null),
  ('fd-201',6000,240000,null,null), ('fd-202',6300,255000,null,null), ('fd-203',6000,240000,null,null), ('fd-204',6300,255000,null,null), ('fd-205',7200,285000,null,null),
  ('fd-206',6600,265000,null,null), ('fd-207',6300,255000,null,null), ('fd-208',7200,285000,null,null), ('fd-209',7200,285000,null,null), ('fd-210',5400,220000,null,null),
  ('fd-211',6900,275000,null,null), ('fd-212',6300,255000,null,null), ('fd-213',7500,300000,null,null), ('fd-214',6900,275000,null,null), ('fd-215',6600,265000,null,null),
  ('fd-216',6600,265000,null,null), ('fd-217',8100,320000,null,null), ('fd-218',7200,285000,null,null), ('fd-219',8700,340000,null,null), ('fd-220',7500,300000,null,null),
  ('fd-221',6000,240000,null,null), ('fd-222',7800,310000,null,null), ('fd-223',6900,275000,null,null), ('fd-224',8100,320000,null,null), ('fd-225',6600,265000,null,null),
  ('fd-226',6300,255000,null,null), ('fd-227',6300,255000,null,null), ('fd-228',6900,275000,null,null), ('fd-229',6300,255000,null,null), ('fd-230',5400,220000,null,null),
  ('fd-231',6300,255000,null,null), ('fd-232',6000,240000,null,null), ('fd-233',6300,255000,null,null), ('fd-234',6000,240000,null,null), ('fd-235',6600,265000,null,null),
  ('fd-236',6600,265000,null,null), ('fd-237',5400,220000,null,null), ('fd-238',6900,275000,null,null), ('fd-239',8400,330000,null,null), ('fd-240',7200,285000,null,null),
  ('fd-241',7500,300000,null,null), ('fd-242',8400,330000,null,null), ('fd-243',6900,275000,null,null), ('fd-244',7200,285000,null,null), ('fd-245',8700,340000,null,null),
  ('fd-246',7500,300000,null,null), ('fd-247',8100,320000,null,null), ('fd-248',6900,275000,null,null), ('fd-249',7800,310000,null,null), ('fd-250',7200,285000,null,null)
on conflict (level_id) do update
  set min_ms = excluded.min_ms, par_ms = excluded.par_ms, min_moves = excluded.min_moves, par_moves = excluded.par_moves;
-- facts:end
