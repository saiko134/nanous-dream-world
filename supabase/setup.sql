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
--     challenge = max 40, so each game is capped at 125 x 40 = 5000.
--   * Dream Blocks is endless: every point ever scored becomes trophies
--     (60 points each), with the same ceiling of 5000.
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

-- Ranking view. security_invoker makes it respect the read rules below.
-- The points-to-trophies rule mirrors src/config/rewards.ts (a test checks it).
create or replace view public.leaderboard
with (security_invoker = true) as
select
  p.id                                                              as player_id,
  p.name,
  p.skin,
  p.accessories,
  coalesce(r.dr, 0)::int                                            as dr_trophies,
  coalesce(r.jd, 0)::int                                            as jd_trophies,
  coalesce(r.fd, 0)::int                                            as fd_trophies,
  least(5000, coalesce(b.points, 0) / 60)::int                      as db_trophies,
  coalesce(b.best, 0)                                               as db_best,
  coalesce(r.dr_n, 0)::int                                          as dr_completed,
  coalesce(r.jd_n, 0)::int                                          as jd_completed,
  coalesce(r.fd_n, 0)::int                                          as fd_completed,
  (coalesce(r.dr, 0) + coalesce(r.jd, 0) + coalesce(r.fd, 0) + least(5000, coalesce(b.points, 0) / 60))::int as total_trophies,
  -- new columns go at the end, so that this script can be run again
  p.podium
from public.players p
left join (
  select
    player_id,
    sum(trophies) filter (where level_id like 'dr-%') as dr,
    sum(trophies) filter (where level_id like 'jd-%') as jd,
    sum(trophies) filter (where level_id like 'fd-%') as fd,
    count(*) filter (where level_id like 'dr-%') as dr_n,
    count(*) filter (where level_id like 'jd-%') as jd_n,
    count(*) filter (where level_id like 'fd-%') as fd_n
  from public.level_results
  group by player_id
) r on r.player_id = p.id
left join public.blocks_results b on b.player_id = p.id;

-- ---------------------------------------------------------------------------
-- Everyone may read the board, nobody may write to a table directly.
-- ---------------------------------------------------------------------------
alter table public.players        enable row level security;
alter table public.level_facts    enable row level security;
alter table public.level_results  enable row level security;
alter table public.blocks_results enable row level security;

drop policy if exists "players are public" on public.players;
create policy "players are public" on public.players for select to anon, authenticated using (true);
drop policy if exists "results are public" on public.level_results;
create policy "results are public" on public.level_results for select to anon, authenticated using (true);
drop policy if exists "blocks are public" on public.blocks_results;
create policy "blocks are public" on public.blocks_results for select to anon, authenticated using (true);

revoke all on public.players, public.level_facts, public.level_results, public.blocks_results, public.leaderboard from anon, authenticated;
grant select on public.players, public.level_results, public.blocks_results, public.leaderboard to anon, authenticated;

-- ---------------------------------------------------------------------------
-- The only way in. Runs with the rights of the owner of these tables, but only
-- ever writes rows of the player who is calling.
-- ---------------------------------------------------------------------------
create or replace function public.submit_score(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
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
  roof       bigint;
  total      bigint;
begin
  if uid is null then
    raise exception 'sign in first' using errcode = '28000';
  end if;
  if payload is null or jsonb_typeof(payload) <> 'object' or length(payload::text) > 120000 then
    raise exception 'bad payload' using errcode = '22023';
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
  if look is null or look not in ('original', 'cozy', 'dreamer', 'strawberry', 'angel', 'royal', 'celestial', 'crimsonHex', 'pantherPrincess', 'drDuddley') then
    look := 'original';
  end if;
  select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) into extras
  from jsonb_each_text(case when jsonb_typeof(payload -> 'accessories') = 'object' then payload -> 'accessories' else '{}'::jsonb end) e
  where e.key in ('head', 'neck', 'face')
    and e.value in ('pinkBow', 'bellCollar', 'bowTie', 'heartGlasses', 'flowerCrown', 'pearlNecklace',
                    'villainMonocle', 'emeraldCowl', 'hexHalo', 'portalGoggles', 'stormHelm', 'moonclaw', 'starVisor', 'ironCrown');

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
        and t.e ->> 's' in ('kaboom', 'portal', 'hexHeart', 'meow', 'thunder', 'clawMarks', 'nightPaw', 'doomPlanet', 'badFish', 'ironMask')
      order by t.n
      limit 6
    ) q;
  end if;

  insert into public.players as cur (id, name, skin, accessories, podium, updated_at)
  values (uid, clean, look, extras, coalesce(stuck, '[]'::jsonb), now())
  on conflict (id) do update
    set name = excluded.name, skin = excluded.skin, accessories = excluded.accessories,
        podium = coalesce(stuck, cur.podium), updated_at = now();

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
    join public.level_facts f on f.level_id = c.lid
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

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.submit_score(jsonb) from public, anon;
grant execute on function public.submit_score(jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- What is possible in each level: made from the game's own levels.
-- Regenerate with UPDATE_FACTS=1 (see tests/server-facts.test.ts).
-- ---------------------------------------------------------------------------
-- facts:begin
insert into public.level_facts (level_id, min_ms, par_ms, min_moves, par_moves) values
  ('dr-001',16200,null,null,null), ('dr-002',15750,null,null,null), ('dr-003',14400,null,null,null), ('dr-004',16650,null,null,null), ('dr-005',16650,null,null,null),
  ('dr-006',14400,null,null,null), ('dr-007',16200,null,null,null), ('dr-008',16200,null,null,null), ('dr-009',14850,null,null,null), ('dr-010',15300,null,null,null),
  ('dr-011',13950,null,null,null), ('dr-012',14400,null,null,null), ('dr-013',14850,null,null,null), ('dr-014',15750,null,null,null), ('dr-015',15750,null,null,null),
  ('dr-016',14400,null,null,null), ('dr-017',14850,null,null,null), ('dr-018',14400,null,null,null), ('dr-019',15750,null,null,null), ('dr-020',14850,null,null,null),
  ('dr-021',14850,null,null,null), ('dr-022',14400,null,null,null), ('dr-023',14850,null,null,null), ('dr-024',15300,null,null,null), ('dr-025',15300,null,null,null),
  ('dr-026',25200,null,null,null), ('dr-027',24300,null,null,null), ('dr-028',23400,null,null,null), ('dr-029',26100,null,null,null), ('dr-030',22500,null,null,null),
  ('dr-031',22050,null,null,null), ('dr-032',21150,null,null,null), ('dr-033',23400,null,null,null), ('dr-034',23850,null,null,null), ('dr-035',20700,null,null,null),
  ('dr-036',22500,null,null,null), ('dr-037',24300,null,null,null), ('dr-038',22500,null,null,null), ('dr-039',23400,null,null,null), ('dr-040',24750,null,null,null),
  ('dr-041',22050,null,null,null), ('dr-042',22950,null,null,null), ('dr-043',23400,null,null,null), ('dr-044',24750,null,null,null), ('dr-045',27000,null,null,null),
  ('dr-046',23400,null,null,null), ('dr-047',24300,null,null,null), ('dr-048',23400,null,null,null), ('dr-049',25200,null,null,null), ('dr-050',25650,null,null,null),
  ('dr-051',31950,null,null,null), ('dr-052',32850,null,null,null), ('dr-053',37800,null,null,null), ('dr-054',31050,null,null,null), ('dr-055',32400,null,null,null),
  ('dr-056',32400,null,null,null), ('dr-057',32400,null,null,null), ('dr-058',32850,null,null,null), ('dr-059',31950,null,null,null), ('dr-060',27900,null,null,null),
  ('dr-061',32850,null,null,null), ('dr-062',30600,null,null,null), ('dr-063',31950,null,null,null), ('dr-064',33750,null,null,null), ('dr-065',34200,null,null,null),
  ('dr-066',33750,null,null,null), ('dr-067',33300,null,null,null), ('dr-068',32850,null,null,null), ('dr-069',35550,null,null,null), ('dr-070',34650,null,null,null),
  ('dr-071',36900,null,null,null), ('dr-072',37800,null,null,null), ('dr-073',37800,null,null,null), ('dr-074',33750,null,null,null), ('dr-075',36900,null,null,null),
  ('dr-076',46350,null,null,null), ('dr-077',54450,null,null,null), ('dr-078',46350,null,null,null), ('dr-079',46350,null,null,null), ('dr-080',52200,null,null,null),
  ('dr-081',43200,null,null,null), ('dr-082',44550,null,null,null), ('dr-083',43200,null,null,null), ('dr-084',44550,null,null,null), ('dr-085',46350,null,null,null),
  ('dr-086',47250,null,null,null), ('dr-087',48150,null,null,null), ('dr-088',47250,null,null,null), ('dr-089',43200,null,null,null), ('dr-090',49950,null,null,null),
  ('dr-091',50850,null,null,null), ('dr-092',49050,null,null,null), ('dr-093',49500,null,null,null), ('dr-094',50850,null,null,null), ('dr-095',54000,null,null,null),
  ('dr-096',54900,null,null,null), ('dr-097',55800,null,null,null), ('dr-098',55800,null,null,null), ('dr-099',56700,null,null,null), ('dr-100',57600,null,null,null),
  ('dr-101',59400,null,null,null), ('dr-102',62550,null,null,null), ('dr-103',59400,null,null,null), ('dr-104',58500,null,null,null), ('dr-105',60750,null,null,null),
  ('dr-106',61650,null,null,null), ('dr-107',62550,null,null,null), ('dr-108',58500,null,null,null), ('dr-109',63000,null,null,null), ('dr-110',64350,null,null,null),
  ('dr-111',67050,null,null,null), ('dr-112',68400,null,null,null), ('dr-113',62550,null,null,null), ('dr-114',70200,null,null,null), ('dr-115',72000,null,null,null),
  ('dr-116',60750,null,null,null), ('dr-117',64350,null,null,null), ('dr-118',72900,null,null,null), ('dr-119',71550,null,null,null), ('dr-120',74700,null,null,null),
  ('dr-121',70200,null,null,null), ('dr-122',67050,null,null,null), ('dr-123',68400,null,null,null), ('dr-124',69300,null,null,null), ('dr-125',68400,null,null,null),
  ('jd-001',1250,null,5,18), ('jd-002',1500,null,6,39), ('jd-003',2500,null,10,44), ('jd-004',2250,null,9,52), ('jd-005',2000,null,8,55),
  ('jd-006',2000,null,8,47), ('jd-007',2500,null,10,68), ('jd-008',2000,null,8,60), ('jd-009',2500,null,10,61), ('jd-010',2250,null,9,55),
  ('jd-011',2000,null,8,48), ('jd-012',2250,null,9,53), ('jd-013',2750,null,11,58), ('jd-014',3000,null,12,64), ('jd-015',2250,null,9,45),
  ('jd-016',2750,null,11,55), ('jd-017',2750,null,11,63), ('jd-018',2750,null,11,66), ('jd-019',2500,null,10,48), ('jd-020',2250,null,9,53),
  ('jd-021',2500,null,10,50), ('jd-022',2750,null,11,47), ('jd-023',3000,null,12,60), ('jd-024',3250,null,13,68), ('jd-025',2750,null,11,64),
  ('jd-026',3250,null,13,63), ('jd-027',3000,null,12,63), ('jd-028',3500,null,14,71), ('jd-029',3250,null,13,77), ('jd-030',3250,null,13,80),
  ('jd-031',2750,null,11,51), ('jd-032',3000,null,12,59), ('jd-033',2250,null,9,51), ('jd-034',3250,null,13,53), ('jd-035',2750,null,11,66),
  ('jd-036',2750,null,11,66), ('jd-037',3000,null,12,66), ('jd-038',3250,null,13,75), ('jd-039',4000,null,16,74), ('jd-040',3500,null,14,75),
  ('jd-041',3000,null,12,50), ('jd-042',3750,null,15,63), ('jd-043',2750,null,11,60), ('jd-044',3750,null,15,66), ('jd-045',4250,null,17,63),
  ('jd-046',3500,null,14,71), ('jd-047',3750,null,15,59), ('jd-048',3500,null,14,62), ('jd-049',3500,null,14,56), ('jd-050',4000,null,16,62),
  ('jd-051',4000,null,16,114), ('jd-052',4000,null,16,120), ('jd-053',3250,null,13,86), ('jd-054',3500,null,14,86), ('jd-055',3750,null,15,77),
  ('jd-056',3750,null,15,97), ('jd-057',3250,null,13,73), ('jd-058',4000,null,16,81), ('jd-059',3750,null,15,64), ('jd-060',4000,null,16,83),
  ('jd-061',4500,null,18,93), ('jd-062',4250,null,17,77), ('jd-063',4250,null,17,71), ('jd-064',4250,null,17,69), ('jd-065',4500,null,18,98),
  ('jd-066',4750,null,19,96), ('jd-067',4500,null,18,80), ('jd-068',5000,null,20,97), ('jd-069',4250,null,17,60), ('jd-070',4500,null,18,74),
  ('jd-071',4250,null,17,81), ('jd-072',4750,null,19,89), ('jd-073',4500,null,18,66), ('jd-074',4250,null,17,90), ('jd-075',3250,null,13,70),
  ('jd-076',4250,null,17,113), ('jd-077',4000,null,16,82), ('jd-078',5250,null,21,117), ('jd-079',5000,null,20,143), ('jd-080',4750,null,19,111),
  ('jd-081',5000,null,20,94), ('jd-082',5000,null,20,78), ('jd-083',5250,null,21,97), ('jd-084',5000,null,20,81), ('jd-085',4750,null,19,89),
  ('jd-086',4500,null,18,77), ('jd-087',5500,null,22,113), ('jd-088',5750,null,23,120), ('jd-089',5000,null,20,86), ('jd-090',6000,null,24,98),
  ('jd-091',5000,null,20,77), ('jd-092',6250,null,25,145), ('jd-093',4000,null,16,64), ('jd-094',5250,null,21,68), ('jd-095',4500,null,18,75),
  ('jd-096',5750,null,23,134), ('jd-097',5500,null,22,90), ('jd-098',4500,null,18,70), ('jd-099',5250,null,21,62), ('jd-100',6000,null,24,89),
  ('jd-101',6500,null,26,136), ('jd-102',6000,null,24,115), ('jd-103',5750,null,23,146), ('jd-104',6000,null,24,111), ('jd-105',6250,null,25,119),
  ('jd-106',5500,null,22,105), ('jd-107',5250,null,21,88), ('jd-108',6250,null,25,135), ('jd-109',5000,null,20,88), ('jd-110',5750,null,23,96),
  ('jd-111',6000,null,24,181), ('jd-112',5250,null,21,110), ('jd-113',7000,null,28,163), ('jd-114',6250,null,25,139), ('jd-115',6000,null,24,113),
  ('jd-116',7000,null,28,172), ('jd-117',7250,null,29,134), ('jd-118',6500,null,26,134), ('jd-119',6250,null,25,138), ('jd-120',7000,null,28,177),
  ('jd-121',10500,null,42,235), ('jd-122',10500,null,42,213), ('jd-123',11000,null,44,238), ('jd-124',10250,null,41,234), ('jd-125',10000,null,40,246),
  ('fd-001',3600,110000,null,null), ('fd-002',3900,120000,null,null), ('fd-003',4500,135000,null,null), ('fd-004',3600,110000,null,null), ('fd-005',4500,135000,null,null),
  ('fd-006',4200,125000,null,null), ('fd-007',4500,135000,null,null), ('fd-008',3900,120000,null,null), ('fd-009',4200,125000,null,null), ('fd-010',4200,125000,null,null),
  ('fd-011',4500,135000,null,null), ('fd-012',4500,135000,null,null), ('fd-013',4500,135000,null,null), ('fd-014',3900,120000,null,null), ('fd-015',5400,155000,null,null),
  ('fd-016',4800,140000,null,null), ('fd-017',5100,150000,null,null), ('fd-018',5400,155000,null,null), ('fd-019',5100,150000,null,null), ('fd-020',5400,155000,null,null),
  ('fd-021',5700,165000,null,null), ('fd-022',5100,150000,null,null), ('fd-023',5100,150000,null,null), ('fd-024',4800,140000,null,null), ('fd-025',5100,150000,null,null),
  ('fd-026',5400,170000,null,null), ('fd-027',5100,165000,null,null), ('fd-028',5400,170000,null,null), ('fd-029',4800,155000,null,null), ('fd-030',4800,155000,null,null),
  ('fd-031',5100,165000,null,null), ('fd-032',5400,170000,null,null), ('fd-033',5400,170000,null,null), ('fd-034',5700,180000,null,null), ('fd-035',5100,165000,null,null),
  ('fd-036',5400,170000,null,null), ('fd-037',6000,190000,null,null), ('fd-038',5700,180000,null,null), ('fd-039',5700,180000,null,null), ('fd-040',5100,165000,null,null),
  ('fd-041',6300,195000,null,null), ('fd-042',6000,190000,null,null), ('fd-043',5400,170000,null,null), ('fd-044',6000,190000,null,null), ('fd-045',6900,215000,null,null),
  ('fd-046',6600,205000,null,null), ('fd-047',6300,195000,null,null), ('fd-048',6600,205000,null,null), ('fd-049',6000,190000,null,null), ('fd-050',6300,195000,null,null),
  ('fd-051',6600,225000,null,null), ('fd-052',6300,215000,null,null), ('fd-053',6000,205000,null,null), ('fd-054',6600,225000,null,null), ('fd-055',6000,205000,null,null),
  ('fd-056',6600,225000,null,null), ('fd-057',6300,215000,null,null), ('fd-058',6900,235000,null,null), ('fd-059',6300,215000,null,null), ('fd-060',5400,185000,null,null),
  ('fd-061',7200,245000,null,null), ('fd-062',6900,235000,null,null), ('fd-063',6600,225000,null,null), ('fd-064',7500,255000,null,null), ('fd-065',6300,215000,null,null),
  ('fd-066',7500,255000,null,null), ('fd-067',7500,255000,null,null), ('fd-068',6900,235000,null,null), ('fd-069',8100,270000,null,null), ('fd-070',7800,260000,null,null),
  ('fd-071',8100,270000,null,null), ('fd-072',7800,260000,null,null), ('fd-073',8400,280000,null,null), ('fd-074',6600,225000,null,null), ('fd-075',7200,245000,null,null),
  ('fd-076',7800,285000,null,null), ('fd-077',7200,265000,null,null), ('fd-078',7500,275000,null,null), ('fd-079',7500,275000,null,null), ('fd-080',8100,295000,null,null),
  ('fd-081',7200,265000,null,null), ('fd-082',7800,285000,null,null), ('fd-083',7500,275000,null,null), ('fd-084',8100,295000,null,null), ('fd-085',7500,275000,null,null),
  ('fd-086',8100,295000,null,null), ('fd-087',7800,285000,null,null), ('fd-088',6900,255000,null,null), ('fd-089',9600,345000,null,null), ('fd-090',9000,325000,null,null),
  ('fd-091',8100,295000,null,null), ('fd-092',8400,305000,null,null), ('fd-093',8700,315000,null,null), ('fd-094',8700,315000,null,null), ('fd-095',8400,305000,null,null),
  ('fd-096',8400,305000,null,null), ('fd-097',8400,305000,null,null), ('fd-098',9000,325000,null,null), ('fd-099',9300,335000,null,null), ('fd-100',8400,305000,null,null),
  ('fd-101',9000,355000,null,null), ('fd-102',7500,300000,null,null), ('fd-103',8100,320000,null,null), ('fd-104',8700,340000,null,null), ('fd-105',9300,365000,null,null),
  ('fd-106',8700,340000,null,null), ('fd-107',9000,355000,null,null), ('fd-108',9600,375000,null,null), ('fd-109',9000,355000,null,null), ('fd-110',9000,355000,null,null),
  ('fd-111',9300,365000,null,null), ('fd-112',8700,340000,null,null), ('fd-113',8700,340000,null,null), ('fd-114',9300,365000,null,null), ('fd-115',8700,340000,null,null),
  ('fd-116',9600,375000,null,null), ('fd-117',9900,385000,null,null), ('fd-118',9000,355000,null,null), ('fd-119',10200,395000,null,null), ('fd-120',8100,320000,null,null),
  ('fd-121',9000,355000,null,null), ('fd-122',9300,365000,null,null), ('fd-123',9300,365000,null,null), ('fd-124',9300,365000,null,null), ('fd-125',8400,330000,null,null)
on conflict (level_id) do update
  set min_ms = excluded.min_ms, par_ms = excluded.par_ms, min_moves = excluded.min_moves, par_moves = excluded.par_moves;
-- facts:end
