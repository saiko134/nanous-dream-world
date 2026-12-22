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
  (coalesce(r.dr, 0) + coalesce(r.jd, 0) + coalesce(r.fd, 0) + least(5000, coalesce(b.points, 0) / 60))::int as total_trophies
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
  if look is null or look not in ('original', 'cozy', 'dreamer', 'strawberry', 'angel', 'royal', 'celestial') then
    look := 'original';
  end if;
  select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) into extras
  from jsonb_each_text(case when jsonb_typeof(payload -> 'accessories') = 'object' then payload -> 'accessories' else '{}'::jsonb end) e
  where e.key in ('head', 'neck', 'face')
    and e.value in ('pinkBow', 'bellCollar', 'bowTie', 'heartGlasses', 'flowerCrown', 'pearlNecklace');

  insert into public.players (id, name, skin, accessories, updated_at)
  values (uid, clean, look, extras, now())
  on conflict (id) do update
    set name = excluded.name, skin = excluded.skin, accessories = excluded.accessories, updated_at = now();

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
  ('dr-001',6300,135000,null,null), ('dr-002',5850,120000,null,null), ('dr-003',6300,125000,null,null), ('dr-004',6300,120000,null,null), ('dr-005',6750,120000,null,null),
  ('dr-006',5850,105000,null,null), ('dr-007',6300,105000,null,null), ('dr-008',6300,100000,null,null), ('dr-009',5850,90000,null,null), ('dr-010',5850,85000,null,null),
  ('dr-011',5400,80000,null,null), ('dr-012',6300,90000,null,null), ('dr-013',6300,90000,null,null), ('dr-014',6300,90000,null,null), ('dr-015',6750,95000,null,null),
  ('dr-016',5850,85000,null,null), ('dr-017',5850,85000,null,null), ('dr-018',6300,90000,null,null), ('dr-019',6300,90000,null,null), ('dr-020',6300,90000,null,null),
  ('dr-021',6300,90000,null,null), ('dr-022',6300,90000,null,null), ('dr-023',6750,95000,null,null), ('dr-024',6750,95000,null,null), ('dr-025',6750,95000,null,null),
  ('dr-026',10800,135000,null,null), ('dr-027',10350,130000,null,null), ('dr-028',9900,125000,null,null), ('dr-029',11250,140000,null,null), ('dr-030',9450,120000,null,null),
  ('dr-031',9000,115000,null,null), ('dr-032',8550,110000,null,null), ('dr-033',9450,120000,null,null), ('dr-034',10350,130000,null,null), ('dr-035',9000,115000,null,null),
  ('dr-036',10350,130000,null,null), ('dr-037',10350,130000,null,null), ('dr-038',9450,120000,null,null), ('dr-039',10350,130000,null,null), ('dr-040',10800,135000,null,null),
  ('dr-041',9000,115000,null,null), ('dr-042',9900,125000,null,null), ('dr-043',10350,130000,null,null), ('dr-044',11250,140000,null,null), ('dr-045',11250,140000,null,null),
  ('dr-046',10800,135000,null,null), ('dr-047',11250,140000,null,null), ('dr-048',10800,135000,null,null), ('dr-049',11250,140000,null,null), ('dr-050',11250,140000,null,null),
  ('dr-051',13950,165000,null,null), ('dr-052',14400,165000,null,null), ('dr-053',17100,195000,null,null), ('dr-054',13950,165000,null,null), ('dr-055',14400,165000,null,null),
  ('dr-056',13500,155000,null,null), ('dr-057',13500,155000,null,null), ('dr-058',14400,165000,null,null), ('dr-059',13950,165000,null,null), ('dr-060',13050,155000,null,null),
  ('dr-061',14400,165000,null,null), ('dr-062',13500,155000,null,null), ('dr-063',14850,175000,null,null), ('dr-064',15750,180000,null,null), ('dr-065',15750,180000,null,null),
  ('dr-066',15750,180000,null,null), ('dr-067',15300,175000,null,null), ('dr-068',14400,165000,null,null), ('dr-069',16650,190000,null,null), ('dr-070',16200,185000,null,null),
  ('dr-071',17100,195000,null,null), ('dr-072',17550,200000,null,null), ('dr-073',17550,200000,null,null), ('dr-074',15750,180000,null,null), ('dr-075',17100,195000,null,null),
  ('dr-076',21600,230000,null,null), ('dr-077',24300,260000,null,null), ('dr-078',20700,220000,null,null), ('dr-079',21600,230000,null,null), ('dr-080',23400,250000,null,null),
  ('dr-081',20250,220000,null,null), ('dr-082',20700,220000,null,null), ('dr-083',20250,220000,null,null), ('dr-084',20700,220000,null,null), ('dr-085',21600,230000,null,null),
  ('dr-086',22050,235000,null,null), ('dr-087',22500,240000,null,null), ('dr-088',22050,235000,null,null), ('dr-089',20250,220000,null,null), ('dr-090',23400,250000,null,null),
  ('dr-091',23850,250000,null,null), ('dr-092',22950,245000,null,null), ('dr-093',24300,260000,null,null), ('dr-094',23850,250000,null,null), ('dr-095',25200,265000,null,null),
  ('dr-096',25650,270000,null,null), ('dr-097',26100,275000,null,null), ('dr-098',26100,275000,null,null), ('dr-099',26550,280000,null,null), ('dr-100',27000,285000,null,null),
  ('dr-101',27900,280000,null,null), ('dr-102',29250,290000,null,null), ('dr-103',27450,275000,null,null), ('dr-104',27450,275000,null,null), ('dr-105',28350,280000,null,null),
  ('dr-106',28800,285000,null,null), ('dr-107',29250,290000,null,null), ('dr-108',27450,275000,null,null), ('dr-109',29700,295000,null,null), ('dr-110',30150,300000,null,null),
  ('dr-111',31500,315000,null,null), ('dr-112',31950,315000,null,null), ('dr-113',29250,290000,null,null), ('dr-114',32850,325000,null,null), ('dr-115',33750,335000,null,null),
  ('dr-116',28350,280000,null,null), ('dr-117',30150,300000,null,null), ('dr-118',34200,335000,null,null), ('dr-119',35550,350000,null,null), ('dr-120',35100,345000,null,null),
  ('dr-121',32850,325000,null,null), ('dr-122',31500,315000,null,null), ('dr-123',31950,315000,null,null), ('dr-124',32400,320000,null,null), ('dr-125',31950,315000,null,null),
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
  ('fd-001',2100,45000,null,null), ('fd-002',3000,60000,null,null), ('fd-003',2400,50000,null,null), ('fd-004',2700,55000,null,null), ('fd-005',3000,60000,null,null),
  ('fd-006',2700,55000,null,null), ('fd-007',3000,60000,null,null), ('fd-008',3300,65000,null,null), ('fd-009',3600,70000,null,null), ('fd-010',2400,50000,null,null),
  ('fd-011',3000,60000,null,null), ('fd-012',3300,65000,null,null), ('fd-013',3000,60000,null,null), ('fd-014',3000,60000,null,null), ('fd-015',3300,65000,null,null),
  ('fd-016',4200,80000,null,null), ('fd-017',4200,80000,null,null), ('fd-018',3300,65000,null,null), ('fd-019',3600,70000,null,null), ('fd-020',4200,80000,null,null),
  ('fd-021',3900,75000,null,null), ('fd-022',4500,85000,null,null), ('fd-023',6000,110000,null,null), ('fd-024',4500,85000,null,null), ('fd-025',5400,100000,null,null),
  ('fd-026',3900,85000,null,null), ('fd-027',4200,90000,null,null), ('fd-028',3600,80000,null,null), ('fd-029',4500,95000,null,null), ('fd-030',4200,90000,null,null),
  ('fd-031',3300,75000,null,null), ('fd-032',4200,90000,null,null), ('fd-033',5100,105000,null,null), ('fd-034',4200,90000,null,null), ('fd-035',4500,95000,null,null),
  ('fd-036',4200,90000,null,null), ('fd-037',3600,80000,null,null), ('fd-038',4200,90000,null,null), ('fd-039',4200,90000,null,null), ('fd-040',3900,85000,null,null),
  ('fd-041',5100,105000,null,null), ('fd-042',5100,105000,null,null), ('fd-043',3900,85000,null,null), ('fd-044',4800,100000,null,null), ('fd-045',5400,115000,null,null),
  ('fd-046',5100,105000,null,null), ('fd-047',4800,100000,null,null), ('fd-048',4500,95000,null,null), ('fd-049',4200,90000,null,null), ('fd-050',4500,95000,null,null),
  ('fd-051',3300,80000,null,null), ('fd-052',4800,110000,null,null), ('fd-053',3900,95000,null,null), ('fd-054',4800,110000,null,null), ('fd-055',5100,115000,null,null),
  ('fd-056',4500,105000,null,null), ('fd-057',4200,100000,null,null), ('fd-058',5400,125000,null,null), ('fd-059',5100,115000,null,null), ('fd-060',5100,115000,null,null),
  ('fd-061',4800,110000,null,null), ('fd-062',4800,110000,null,null), ('fd-063',4800,110000,null,null), ('fd-064',4500,105000,null,null), ('fd-065',5400,125000,null,null),
  ('fd-066',4800,110000,null,null), ('fd-067',6300,140000,null,null), ('fd-068',4800,110000,null,null), ('fd-069',6300,140000,null,null), ('fd-070',5700,130000,null,null),
  ('fd-071',6300,140000,null,null), ('fd-072',4800,110000,null,null), ('fd-073',6600,150000,null,null), ('fd-074',6300,140000,null,null), ('fd-075',5400,125000,null,null),
  ('fd-076',5100,130000,null,null), ('fd-077',4500,115000,null,null), ('fd-078',4200,105000,null,null), ('fd-079',4800,120000,null,null), ('fd-080',5700,140000,null,null),
  ('fd-081',4800,120000,null,null), ('fd-082',6000,150000,null,null), ('fd-083',6000,150000,null,null), ('fd-084',5100,130000,null,null), ('fd-085',6000,150000,null,null),
  ('fd-086',5400,135000,null,null), ('fd-087',5700,140000,null,null), ('fd-088',5700,140000,null,null), ('fd-089',7200,175000,null,null), ('fd-090',5700,140000,null,null),
  ('fd-091',6900,170000,null,null), ('fd-092',6600,160000,null,null), ('fd-093',7200,175000,null,null), ('fd-094',6600,160000,null,null), ('fd-095',6900,170000,null,null),
  ('fd-096',5400,135000,null,null), ('fd-097',7500,180000,null,null), ('fd-098',6600,160000,null,null), ('fd-099',7800,190000,null,null), ('fd-100',6900,170000,null,null),
  ('fd-101',6300,165000,null,null), ('fd-102',6300,165000,null,null), ('fd-103',4800,130000,null,null), ('fd-104',6600,175000,null,null), ('fd-105',6900,180000,null,null),
  ('fd-106',6600,175000,null,null), ('fd-107',6000,160000,null,null), ('fd-108',7500,195000,null,null), ('fd-109',6600,175000,null,null), ('fd-110',8100,210000,null,null),
  ('fd-111',9300,240000,null,null), ('fd-112',7800,205000,null,null), ('fd-113',7200,190000,null,null), ('fd-114',8700,225000,null,null), ('fd-115',8400,220000,null,null),
  ('fd-116',8700,225000,null,null), ('fd-117',9000,235000,null,null), ('fd-118',8100,210000,null,null), ('fd-119',9900,255000,null,null), ('fd-120',8400,220000,null,null),
  ('fd-121',6900,180000,null,null), ('fd-122',8100,210000,null,null), ('fd-123',10200,265000,null,null), ('fd-124',9000,235000,null,null), ('fd-125',9000,235000,null,null)
on conflict (level_id) do update
  set min_ms = excluded.min_ms, par_ms = excluded.par_ms, min_moves = excluded.min_moves, par_moves = excluded.par_moves;
-- facts:end
