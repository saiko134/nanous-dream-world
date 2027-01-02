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
--     challenge = max 40: 10000 for the 250 levels of Color Sort and of Fridge
--     Dreams, 6000 for Dudley Golf.
--   * Dudley Golf took the place of Dream Rooms in 3.3.0. What was earned there
--     counts for Dudley Golf from then on, up to the same ceiling: 6000 trophies
--     and 450 stars, which is what its 150 courses will be worth.
--   * Dream Blocks, Dream Wars and Dudley Jump are endless: every point ever
--     scored becomes trophies (17, 350 and 295 points each since 2.1.2), with
--     a ceiling of 5000 until London 2027 begins and of 10000 from then on.
--   * Completion (added in 2.6.0) is how far somebody is on the way to 100%, in
--     hundredths of a percent. Levels and endless games count for 75% of it and
--     come from the results above; the rest is what the game says about
--     Dudley's house and the collection, never more than there is to get.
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
-- the highest completion ever, 0 to 10000: a rank stays, also when new levels make 100% further away (added in 2.6.0)
alter table public.players add column if not exists dream_peak integer not null default 0;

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

-- A player who earns trophies at another pace (added in 2.4.1). Only the owner
-- sets this, in the SQL editor: select public.set_pace('name', 0.5);
-- "start" holds, per game, what was earned and what the board showed at that
-- moment, so only what comes after it counts at the new pace.
create table if not exists public.trophy_pace (
  player_id  uuid primary key references auth.users (id) on delete cascade,
  rate       numeric not null check (rate > 0 and rate <= 1),
  start      jsonb not null,
  since      timestamptz not null default now()
);

create or replace function public.paced(player uuid, game text, earned bigint)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select case
      -- (a game that came later: from nothing)
      when earned <= coalesce((t.start -> game ->> 0)::bigint, 0) then least(earned, coalesce((t.start -> game ->> 1)::bigint, 0))
      else coalesce((t.start -> game ->> 1)::bigint, 0) + floor((earned - coalesce((t.start -> game ->> 0)::bigint, 0)) * t.rate)::bigint
    end
    from public.trophy_pace t where t.player_id = player
  ), earned);
$$;
revoke all on function public.paced(uuid, text, bigint) from public;
grant execute on function public.paced(uuid, text, bigint) to anon, authenticated;

create or replace function public.set_pace(who text, pace numeric)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  uid   uuid;
  found_n integer;
  now_at jsonb;
begin
  select count(*) into found_n from public.players p where p.name = who;
  if found_n <> 1 then
    raise exception '% players have this name', found_n;
  end if;
  select p.id into uid from public.players p where p.name = who;
  select jsonb_object_agg(g.game, jsonb_build_array(g.earned, public.paced(uid, g.game, g.earned))) into now_at
  from (
    select 'dr' as game, coalesce(sum(trophies), 0)::bigint as earned from public.level_results where player_id = uid and level_id like 'dr-%'
    union all select 'pg', coalesce(sum(trophies), 0)::bigint from public.level_results where player_id = uid and level_id like 'pg-%'
    union all select 'cs', coalesce(sum(trophies), 0)::bigint from public.level_results where player_id = uid and level_id like 'cs-%'
    union all select 'fd', coalesce(sum(trophies), 0)::bigint from public.level_results where player_id = uid and level_id like 'fd-%'
    union all select 'db', coalesce(max(points), 0) / 17 from public.blocks_results where player_id = uid
    union all select 'dw', coalesce(max(points), 0) / 350 from public.wars_results where player_id = uid
    union all select 'dj', coalesce(max(points), 0) / 295 from public.jump_results where player_id = uid
  ) g;
  insert into public.trophy_pace (player_id, rate, start) values (uid, pace, now_at)
  on conflict (player_id) do update set rate = excluded.rate, start = excluded.start, since = now();
  return jsonb_build_object('rate', pace, 'start', now_at);
end;
$$;
revoke all on function public.set_pace(text, numeric) from public, anon, authenticated;

-- A present for one player (added in 2.5.0): every piece of the first painting
-- that is still missing, in the next chest that is opened. Only the owner gives
-- it, in the SQL editor: select public.give_pieces('name');
-- Every player gets it once at most: the game remembers the id of the present
-- it has unpacked, and giving it again gives the same present.
create table if not exists public.chest_presents (
  player_id  uuid primary key references auth.users (id) on delete cascade,
  id         uuid not null default gen_random_uuid(),
  since      timestamptz not null default now()
);

create or replace function public.give_pieces(who text)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  found_n integer;
  present uuid;
begin
  select count(*) into found_n from public.players p where p.name = who;
  if found_n <> 1 then
    raise exception '% players have this name', found_n;
  end if;
  insert into public.chest_presents (player_id) select p.id from public.players p where p.name = who
  on conflict (player_id) do nothing;
  select c.id into present from public.chest_presents c join public.players p on p.id = c.player_id where p.name = who;
  return present;
end;
$$;
revoke all on function public.give_pieces(text) from public, anon, authenticated;

-- Coins as a present for one player (added in 3.2.0). Only the owner gives
-- them, in the SQL editor: select public.give_coins('name', 500);
-- In the game Dudley brings them. The game remembers the id of every present it
-- has opened, so each one pays once; giving again is a new present.
create table if not exists public.coin_gifts (
  id         uuid primary key default gen_random_uuid(),
  player_id  uuid not null references auth.users (id) on delete cascade,
  coins      integer not null check (coins between 1 and 20000),
  since      timestamptz not null default now(),
  opened_at  timestamptz
);
create index if not exists coin_gifts_player on public.coin_gifts (player_id);

create or replace function public.give_coins(who text, amount integer)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  found_n integer;
  present uuid;
begin
  select count(*) into found_n from public.players p where p.name = who;
  if found_n <> 1 then
    raise exception '% players have this name', found_n;
  end if;
  insert into public.coin_gifts (player_id, coins) select p.id, amount from public.players p where p.name = who returning id into present;
  return present;
end;
$$;
revoke all on function public.give_coins(text, integer) from public, anon, authenticated;

-- One game of one player back to an earlier level (added in 2.6.1). Only the
-- owner does this, in the SQL editor: select public.put_back('name', 'fd', 2);
-- makes level 2 of Fridge Dreams (pg, dr, cs or fd) the next one to play. The
-- trophies of the levels after it go along; everything else stays.
-- The results also live in the save on the device of the player. As long as
-- that save has not followed (submit_score tells it to), results of those
-- levels are not taken in. "before" keeps what there was, so it can be undone.
create table if not exists public.put_backs (
  id           uuid primary key default gen_random_uuid(),
  player_id    uuid not null references auth.users (id) on delete cascade,
  game         text not null check (game in ('pg', 'dr', 'cs', 'fd')),
  level        integer not null check (level >= 1),
  before       jsonb not null,
  since        timestamptz not null default now(),
  followed_at  timestamptz
);
create index if not exists put_backs_player on public.put_backs (player_id);
-- (a table from before 3.3.0 does not know Dudley Golf yet)
alter table public.put_backs drop constraint if exists put_backs_game_check;
alter table public.put_backs add constraint put_backs_game_check check (game in ('pg', 'dr', 'cs', 'fd'));

create or replace function public.put_back(who text, what text, to_level integer)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  uid      uuid;
  found_n  integer;
  had      jsonb;
  kept     bigint;
  key      uuid;
begin
  select count(*) into found_n from public.players p where p.name = who;
  if found_n <> 1 then
    raise exception '% players have this name', found_n;
  end if;
  select p.id into uid from public.players p where p.name = who;

  select jsonb_build_object(
    'results', (
      select coalesce(jsonb_agg(to_jsonb(r) - 'player_id' order by r.level_id), '[]'::jsonb) from public.level_results r
      where r.player_id = uid and r.level_id like what || '-%' and right(r.level_id, 3)::int >= to_level
    ),
    'pace', (select t.start -> what from public.trophy_pace t where t.player_id = uid),
    'saves', (select coalesce(jsonb_agg(jsonb_build_object('dream', b.dream_id, 'saved_at', b.saved_at, 'save', b.save)), '[]'::jsonb) from public.dream_backups b where b.player_id = uid)
  ) into had;
  insert into public.put_backs (player_id, game, level, before) values (uid, what, to_level, had) returning id into key;

  delete from public.level_results r
  where r.player_id = uid and r.level_id like what || '-%' and right(r.level_id, 3)::int >= to_level;

  -- who earns at another pace goes on at that pace from here
  select coalesce(sum(r.trophies), 0) into kept from public.level_results r where r.player_id = uid and r.level_id like what || '-%';
  update public.trophy_pace t set start = jsonb_set(t.start, array[what], jsonb_build_array(kept, public.paced(uid, what, kept))) where t.player_id = uid;

  return jsonb_build_object('id', key, 'levels', jsonb_array_length(had -> 'results'), 'left', kept);
end;
$$;
revoke all on function public.put_back(text, text, integer) from public, anon, authenticated;

-- Wake Big Ben (added in 2.7.0): one clock that everybody turns together.
-- The cogs of all players count together; the hours, and the present that comes
-- with each of them, are in src/config/bigben.ts. The owner can change the clock
-- in the SQL editor, before it starts or while it runs:
--   update public.great_clocks set goal = 3000 where id = 'bigben2027';
-- (that is why running this script again leaves a clock that is there alone).
create table if not exists public.great_clocks (
  id      text primary key check (char_length(id) <= 40),
  starts  timestamptz not null,
  ends    timestamptz not null check (ends > starts),
  goal    integer not null check (goal between 100 and 10000000)
);
insert into public.great_clocks (id, starts, ends, goal) values
  ('bigben2027', '2026-12-27 10:00:00+00', '2027-01-06 19:00:00+00', 2500)
on conflict (id) do nothing;

create table if not exists public.clock_cogs (
  player_id   uuid not null references public.players (id) on delete cascade,
  clock       text not null references public.great_clocks (id) on delete cascade,
  cogs        integer not null check (cogs >= 0),
  updated_at  timestamptz not null default now(),
  primary key (player_id, clock)
);

-- The clock as everybody sees it, with what every single player has turned.
create or replace function public.clock_now(me uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', c.id,
    'starts', floor(extract(epoch from c.starts) * 1000)::bigint,
    'ends', floor(extract(epoch from c.ends) * 1000)::bigint,
    'goal', c.goal,
    'total', (select coalesce(sum(k.cogs), 0) from public.clock_cogs k where k.clock = c.id),
    'mine', coalesce((select k.cogs from public.clock_cogs k where k.clock = c.id and k.player_id = me), 0),
    'helpers', coalesce((
      select jsonb_agg(h.helper order by h.cogs desc, h.name)
      from (
        select k.cogs, p.name, jsonb_build_object('id', p.id, 'name', p.name, 'skin', p.skin, 'accessories', p.accessories, 'cogs', k.cogs) as helper
        from public.clock_cogs k join public.players p on p.id = k.player_id
        where k.clock = c.id and k.cogs > 0
        order by k.cogs desc, p.name
        limit 100
      ) h), '[]'::jsonb)
  )
  from public.great_clocks c
  order by c.starts desc
  limit 1;
$$;
revoke all on function public.clock_now(uuid) from public, anon, authenticated;

-- Ranking view. security_invoker makes it respect the read rules below.
-- The points-to-trophies rule mirrors src/config/rewards.ts (a test checks it).
-- (a view holds no data of its own: it is made afresh every time)
-- A new version can make 100% a little further away. Whoever has not played
-- since then keeps the rank everybody could see until now.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'leaderboard' and column_name = 'dream_peak'
  ) then
    update public.players p set dream_peak = l.dream_peak
    from public.leaderboard l
    where l.player_id = p.id and l.dream_peak > p.dream_peak;
  end if;
end $$;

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
  t.dr::int                                                         as dr_trophies,
  t.cs::int                                                         as cs_trophies,
  t.fd::int                                                         as fd_trophies,
  t.db::int                                                         as db_trophies,
  t.dw::int                                                         as dw_trophies,
  t.dj::int                                                         as dj_trophies,
  (g.trophies + t.cs + t.fd + t.db + t.dw + t.dj)::int              as total_trophies,
  coalesce(b.best, 0)                                               as db_best,
  coalesce(w.best, 0)                                               as dw_best,
  coalesce(j.best, 0)                                               as dj_best,
  coalesce(r.dr_n, 0)::int                                          as dr_completed,
  coalesce(r.cs_n, 0)::int                                          as cs_completed,
  coalesce(r.fd_n, 0)::int                                          as fd_completed,
  coalesce(r.dr_s, 0)::int                                          as dr_stars,
  coalesce(r.cs_s, 0)::int                                          as cs_stars,
  coalesce(r.fd_s, 0)::int                                          as fd_stars,
  -- Dudley Golf, with what was earned in Dream Rooms (the dr columns are for who still has an older version open)
  g.trophies::int                                                   as pg_trophies,
  coalesce(r.pg_n, 0)::int                                          as pg_completed,
  g.stars::int                                                      as pg_stars,
  m.completion,
  greatest(p.dream_peak, m.completion)                              as dream_peak
from public.players p
left join (
  select
    player_id,
    sum(trophies) filter (where level_id like 'pg-%') as pg,
    count(*) filter (where level_id like 'pg-%') as pg_n,
    sum((trophies - 25) / 5) filter (where level_id like 'pg-%') as pg_s,
    sum(trophies) filter (where level_id like 'dr-%') as dr,
    sum(trophies) filter (where level_id like 'cs-%') as cs,
    sum(trophies) filter (where level_id like 'fd-%') as fd,
    count(*) filter (where level_id like 'dr-%') as dr_n,
    count(*) filter (where level_id like 'cs-%') as cs_n,
    count(*) filter (where level_id like 'fd-%') as fd_n,
    -- one star for finishing and one per challenge
    sum((trophies - 25) / 5) filter (where level_id like 'dr-%') as dr_s,
    sum((trophies - 25) / 5) filter (where level_id like 'cs-%') as cs_s,
    sum((trophies - 25) / 5) filter (where level_id like 'fd-%') as fd_s
  from public.level_results
  group by player_id
) r on r.player_id = p.id
left join public.blocks_results b on b.player_id = p.id
left join public.wars_results w on w.player_id = p.id
left join public.jump_results j on j.player_id = p.id
cross join lateral (
  select
    public.paced(p.id, 'pg', coalesce(r.pg, 0)) as pg,
    public.paced(p.id, 'dr', coalesce(r.dr, 0)) as dr,
    public.paced(p.id, 'cs', coalesce(r.cs, 0)) as cs,
    public.paced(p.id, 'fd', coalesce(r.fd, 0)) as fd,
    least(c.top, public.paced(p.id, 'db', coalesce(b.points, 0) / 17)) as db,
    least(c.top, public.paced(p.id, 'dw', coalesce(w.points, 0) / 350)) as dw,
    least(c.top, public.paced(p.id, 'dj', coalesce(j.points, 0) / 295)) as dj
  -- London 2027 begins at midnight in Amsterdam (LONDON_STARTS in src/config/seasons.ts)
  from (select case when now() >= timestamptz '2026-12-26 23:00:00+00' then 10000 else 5000 end as top) c
) t
-- 150 courses: 6000 trophies and 450 stars; 375 stars in Dream Rooms were all of them
cross join lateral (
  select
    least(6000, t.pg + t.dr) as trophies,
    least(450, coalesce(r.pg_s, 0) + ceil(coalesce(r.dr_s, 0) * 450 / 375.0))::bigint as stars
) g
-- completion: the same sum as in src/core/moon.ts (tests/moon compares them)
cross join lateral (
  select case when bool_and(x.have >= x.whole) then 10000 else least(9999, floor(sum(x.weight * least(x.have, x.whole)::numeric / x.whole) * 100 + 0.000001))::int end as completion
  from (values
    (20, g.stars, 450),
    (20, coalesce(r.cs_s, 0)::bigint + coalesce((p.about -> 'dream' ->> 'extra')::int, 0), 828),
    (20, coalesce(r.fd_s, 0)::bigint + coalesce((p.about -> 'dream' ->> 'notes')::int, 0), 800),
    (5, t.db, 10000),
    (5, t.dw, 10000),
    (5, t.dj, 10000),
    (5, coalesce((p.about -> 'dream' ->> 'hearts')::int, 0), 2320),
    (5, coalesce((p.about -> 'dream' ->> 'cosy')::int, 0), 2230),
    (5, coalesce((p.about -> 'dream' ->> 'wishes')::int, 0) + coalesce((p.about -> 'dream' ->> 'plushes')::int, 0), 33),
    -- (the outfit he starts with is not a find)
    (10, coalesce(jsonb_array_length(p.about -> 'skins') - 1, 0) + coalesce(jsonb_array_length(p.about -> 'wear'), 0)
       + coalesce(jsonb_array_length(p.about -> 'stickers'), 0) + coalesce((p.about -> 'dream' ->> 'style')::int, 0), 75)
  ) as x (weight, have, whole)
) m;

-- ---------------------------------------------------------------------------
-- Everyone may read the board, nobody may write to a table directly.
-- ---------------------------------------------------------------------------
alter table public.players        enable row level security;
alter table public.level_facts    enable row level security;
alter table public.level_results  enable row level security;
alter table public.blocks_results enable row level security;
alter table public.wars_results   enable row level security;
alter table public.jump_results   enable row level security;
-- no rules at all for these eleven: closed to everybody
alter table public.great_clocks   enable row level security;
alter table public.clock_cogs     enable row level security;
alter table public.trophy_pace    enable row level security;
alter table public.put_backs      enable row level security;
alter table public.chest_presents enable row level security;
alter table public.coin_gifts     enable row level security;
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
revoke all on public.great_clocks, public.clock_cogs, public.trophy_pace, public.put_backs, public.chest_presents, public.coin_gifts, public.dream_backups, public.player_devices, public.code_misses, public.houses, public.house_visits from anon, authenticated;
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
  all_skins    constant text[] := array['original', 'cozy', 'dreamer', 'strawberry', 'angel', 'royal', 'celestial', 'gardenGnome', 'bumblebee',
                                        'rockStar', 'windUp', 'moonJelly', 'phoenix', 'palaceGuard', 'barnabyWick', 'juniperQuill', 'bigDudley', 'herMeowjesty',
                                        'crimsonHex', 'pantherPrincess', 'drDuddley', 'sundaeBest', 'tidalKing', 'frostPrince', 'captainCosmo', 'sakuraShogun', 'sunPharaoh',
                                        'captainBlackpaw', 'moonwing', 'finalBoss', 'dreamCatcher', 'dreamKeeper', 'dreamLegend', 'blackWidow',
                                        'spiderMan'];
  all_wear     constant text[] := array['pinkBow', 'bellCollar', 'bowTie', 'heartGlasses', 'flowerCrown', 'pearlNecklace', 'legWarmers', 'tailBow', 'rainBoots',
                                        'explorerPack', 'balloonBunch', 'tailRings', 'goldBangles', 'rollerSkates', 'midnightCape', 'tailLight', 'dragonWings', 'sunHat',
                                        'grandMoustache', 'flowerLei', 'cactusHat', 'starGlasses', 'firstPlace', 'holidayCamera', 'bunnySlippers', 'bubbleGum', 'ukulele',
                                        'headphones', 'snailShell', 'unicornHorn', 'tailRocket', 'littleUfo', 'villainMonocle', 'emeraldCowl', 'hexHalo', 'portalGoggles',
                                        'stormHelm', 'moonclaw', 'starVisor', 'ironCrown', 'propellerCap', 'pixelShades', 'rainbowScarf', 'toadstool', 'roseForYou',
                                        'rubberDuck', 'fairyLights', 'snorkel', 'butterflies', 'rainCloud', 'goldenCatch', 'captainHat', 'tailPinwheel', 'cucumberMask',
                                        'boxingGloves', 'jesterCap', 'paperWings', 'lavaLamp', 'hourglass', 'cloudShoes', 'littleOctopus', 'flagTail', 'unionBoots',
                                        'bowlerRose', 'unionScarf', 'unionShades', 'shinySpats', 'pocketWatch', 'timeForTea', 'magnifier', 'lampTail', 'percyPigeon',
                                        'bagpipes', 'grandRuff', 'stormBrolly', 'crownJewels', 'topDeck', 'friendLocket', 'sleepMask', 'chefHat', 'builderHat',
                                        'goldenKey', 'partyHat', 'roundSpecs', 'schoolScarf', 'practiceBroom', 'firstWand', 'postOwl', 'wizardHat',
                                        'potionTail', 'moonLantern', 'auroraWings', 'clockWings', 'widowHair', 'arrowNecklace',
                                        'twinBatons', 'widowsBite', 'littleWidow', 'spideyMask', 'webShooters', 'spiderSense', 'ironLegs',
                                        'spiderDrone'];
  all_stickers constant text[] := array['kaboom', 'portal', 'hexHeart', 'meow', 'thunder', 'clawMarks', 'nightPaw', 'doomPlanet', 'badFish',
                                        'ironMask', 'donut', 'rainbow', 'blossom', 'ghostCat', 'zoomies', 'bigWave', 'sushiCat', 'snowGlobe',
                                        'rocketCat', 'ufo', 'goldenAnkh', 'treasure', 'redBus', 'teaPot', 'rainyDay', 'cheerio', 'phoneBox',
                                        'nightBus', 'mindTheCat', 'fishAndChips', 'percy', 'potion', 'loveBus', 'spellBook', 'bigClock', 'riverBridge',
                                        'partyBus', 'guardCat', 'royalBus', 'crownPaw', 'goldTicket', 'teamCog',
                                        'yarnBall', 'toastCat', 'cactusHug', 'bobaCat', 'moonNap', 'boomBox', 'pizzaCat', 'dinoCat', 'balloonCat',
                                        'crystalBall', 'neonCat', 'goldDisc', 'blackOlives', 'dudleyPixel', 'dudleyVariant', 'daukey'];
  all_stats    constant text[] := array['objects', 'lines', 'groceries', 'coins', 'combo', 'runs', 'timeMs',
                                        'meteors', 'bosses', 'wave', 'tubes', 'height', 'stomps', 'twinkles'];
  -- what counts for completion and does not follow from the results, and how much of it there is
  all_dream    constant jsonb := '{"extra": 78, "notes": 50, "hearts": 2320, "cosy": 2230, "wishes": 27, "plushes": 6, "style": 27}';
  card       jsonb;
  done       jsonb;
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
  tower      public.great_clocks%rowtype;
  turned     public.clock_cogs%rowtype;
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
  where (e.key in ('head', 'neck', 'face', 'back', 'paws', 'tail') and e.value = any (all_wear))
    -- his own eyes, ears and tail: five short words with dots in between
    or (e.key = 'style' and e.value ~ '^[A-Za-z0-9]{0,14}([.][A-Za-z0-9]{0,14}){0,4}$' and e.value <> '');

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

  -- the profile: no trophies come from it, only a part of the completion. So
  -- only known items, and never a higher number than there is to get.
  -- An older version of the game does not send it.
  if jsonb_typeof(payload -> 'about') = 'object' then
    card := payload -> 'about';
    select jsonb_build_object(
      'tier', case when jsonb_typeof(card -> 'tier') = 'number' then trunc(least(100, greatest(0, (card ->> 'tier')::numeric))) else 0 end,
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
      ),
      -- (a version that does not know about completion leaves it as it was)
      'dream', case
        when jsonb_typeof(card -> 'dream') = 'object' then (
          select jsonb_object_agg(a.key, case when jsonb_typeof(card -> 'dream' -> a.key) = 'number' then trunc(least(a.value::numeric, greatest(0, (card -> 'dream' ->> a.key)::numeric))) else 0 end)
          from jsonb_each_text(all_dream) a
        )
        else (select p.about -> 'dream' from public.players p where p.id = uid)
      end
    ) into card;
  end if;

  insert into public.players as cur (id, name, skin, accessories, podium, about, updated_at)
  values (uid, clean, look, extras, coalesce(stuck, '[]'::jsonb), card, now())
  on conflict (id) do update
    set name = excluded.name, skin = excluded.skin, accessories = excluded.accessories,
        podium = coalesce(stuck, cur.podium), about = coalesce(card, cur.about), updated_at = now();

  -- a game that was put back to an earlier level: has this save followed?
  done := case when jsonb_typeof(payload -> 'followed') = 'array' then payload -> 'followed' else '[]'::jsonb end;
  update public.put_backs b set followed_at = now() where b.player_id = uid and b.followed_at is null and done ? b.id::text;

  -- presents with coins that this save has opened
  if jsonb_typeof(payload -> 'unpacked') = 'array' then
    update public.coin_gifts c set opened_at = now() where c.player_id = uid and c.opened_at is null and payload -> 'unpacked' ? c.id::text;
  end if;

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
      and not exists (
        select 1 from public.put_backs b
        where b.player_id = uid and not done ? b.id::text and f.level_id like b.game || '-%' and right(f.level_id, 3)::int >= b.level
      )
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

  -- Big Ben: cogs grow only as fast as somebody can really play (one in ten
  -- seconds, and never more than 300 for every day the clock has been running).
  -- What was turned in the last minutes may come in a little later.
  if jsonb_typeof(payload -> 'clock' -> 'cogs') = 'number' then
    select * into tower from public.great_clocks c where c.id = payload -> 'clock' ->> 'id' and now() >= c.starts and now() < c.ends + interval '12 hours';
    claim := trunc((payload -> 'clock' ->> 'cogs')::numeric);
    if tower.id is not null and claim > 0 then
      select * into turned from public.clock_cogs k where k.player_id = uid and k.clock = tower.id;
      roof := least(
        300 * ceil(extract(epoch from least(now(), tower.ends) - tower.starts) / 86400),
        coalesce(turned.cogs, 0) + 5 + floor(extract(epoch from now() - coalesce(turned.updated_at, tower.starts)) / 10)
      )::bigint;
      total := greatest(coalesce(turned.cogs, 0), least(claim, roof)::bigint);
      insert into public.clock_cogs (player_id, clock, cogs, updated_at) values (uid, tower.id, total, now())
      on conflict (player_id, clock) do update set cogs = excluded.cogs, updated_at = now()
        where excluded.cogs > public.clock_cogs.cogs;
    end if;
  end if;

  -- a rank somebody has reached stays
  update public.players p set dream_peak = l.completion
  from public.leaderboard l
  where l.player_id = uid and p.id = uid and l.completion > p.dream_peak;

  -- the game shows the same numbers as the board
  return jsonb_build_object('ok', true, 'player', uid, 'clock', public.clock_now(uid))
    || coalesce((select jsonb_build_object('pace', jsonb_build_object('rate', t.rate, 'start', t.start)) from public.trophy_pace t where t.player_id = uid), '{}'::jsonb)
    || coalesce((select jsonb_build_object('present', c.id) from public.chest_presents c where c.player_id = uid), '{}'::jsonb)
    || coalesce((
      select jsonb_build_object('put_back', jsonb_agg(jsonb_build_object('id', b.id, 'game', b.game, 'level', b.level) order by b.since))
      from public.put_backs b where b.player_id = uid having count(*) > 0
    ), '{}'::jsonb)
    || coalesce((
      select jsonb_build_object('gifts', jsonb_agg(jsonb_build_object('id', c.id, 'coins', c.coins) order by c.since))
      from public.coin_gifts c where c.player_id = uid and c.opened_at is null having count(*) > 0
    ), '{}'::jsonb);
end;
$$;

revoke all on function public.submit_score(jsonb) from public, anon;
grant execute on function public.submit_score(jsonb) to authenticated;

-- Looking at Big Ben, without sending anything.
create or replace function public.great_clock()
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
  return jsonb_build_object('ok', true, 'player', me, 'clock', public.clock_now(me));
end;
$$;
revoke all on function public.great_clock() from public, anon;
grant execute on function public.great_clock() to authenticated;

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
  ('pg-001',500,null,1,2), ('pg-002',500,null,1,2), ('pg-003',500,null,1,2), ('pg-004',500,null,1,3), ('pg-005',500,null,1,2),
  ('pg-006',500,null,1,3), ('pg-007',500,null,1,2), ('pg-008',500,null,1,2), ('pg-009',500,null,1,3), ('pg-010',500,null,1,4),
  ('pg-011',500,null,1,2), ('pg-012',500,null,1,2), ('pg-013',500,null,1,3), ('pg-014',500,null,1,2), ('pg-015',500,null,1,2),
  ('pg-016',500,null,1,3), ('pg-017',500,null,1,3), ('pg-018',500,null,1,3), ('pg-019',500,null,1,3), ('pg-020',500,null,1,3),
  ('pg-021',500,null,1,2), ('pg-022',500,null,1,2), ('pg-023',500,null,1,2), ('pg-024',500,null,1,3), ('pg-025',500,null,1,4),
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
  ('cs-061',5500,null,22,28), ('cs-062',5750,null,23,30), ('cs-063',5500,null,22,27), ('cs-064',6000,null,24,34), ('cs-065',5500,null,22,34),
  ('cs-066',6000,null,24,30), ('cs-067',5750,null,23,34), ('cs-068',5750,null,23,29), ('cs-069',6250,null,25,34), ('cs-070',5750,null,23,37),
  ('cs-071',5500,null,22,30), ('cs-072',6250,null,25,38), ('cs-073',6000,null,24,38), ('cs-074',6000,null,24,36), ('cs-075',6250,null,25,34),
  ('cs-076',5250,null,21,30), ('cs-077',5000,null,20,26), ('cs-078',5250,null,21,38), ('cs-079',5750,null,23,31), ('cs-080',4500,null,18,29),
  ('cs-081',4250,null,17,35), ('cs-082',5250,null,21,31), ('cs-083',5500,null,22,30), ('cs-084',6000,null,24,40), ('cs-085',5500,null,22,34),
  ('cs-086',6250,null,25,34), ('cs-087',3750,null,15,40), ('cs-088',4500,null,18,31), ('cs-089',6500,null,26,40), ('cs-090',5500,null,22,32),
  ('cs-091',5250,null,21,36), ('cs-092',6750,null,27,38), ('cs-093',5500,null,22,31), ('cs-094',4500,null,18,38), ('cs-095',6000,null,24,36),
  ('cs-096',6250,null,25,39), ('cs-097',6500,null,26,40), ('cs-098',5500,null,22,36), ('cs-099',5750,null,23,41), ('cs-100',5000,null,20,37),
  ('cs-101',5750,null,23,34), ('cs-102',6250,null,25,35), ('cs-103',4500,null,18,37), ('cs-104',6250,null,25,34), ('cs-105',4750,null,19,34),
  ('cs-106',5000,null,20,34), ('cs-107',5500,null,22,34), ('cs-108',6750,null,27,38), ('cs-109',5250,null,21,38), ('cs-110',6250,null,25,41),
  ('cs-111',5000,null,20,32), ('cs-112',3750,null,15,39), ('cs-113',6000,null,24,37), ('cs-114',5500,null,22,46), ('cs-115',7000,null,28,44),
  ('cs-116',5750,null,23,43), ('cs-117',5250,null,21,39), ('cs-118',6000,null,24,39), ('cs-119',4500,null,18,38), ('cs-120',5750,null,23,38),
  ('cs-121',5750,null,23,39), ('cs-122',6500,null,26,39), ('cs-123',5750,null,23,40), ('cs-124',5750,null,23,40), ('cs-125',5250,null,21,46),
  ('cs-126',5750,null,23,35), ('cs-127',5500,null,22,37), ('cs-128',6500,null,26,36), ('cs-129',5000,null,20,32), ('cs-130',4750,null,19,37),
  ('cs-131',6750,null,27,37), ('cs-132',5500,null,22,43), ('cs-133',6250,null,25,35), ('cs-134',6500,null,26,37), ('cs-135',5750,null,23,36),
  ('cs-136',7500,null,30,43), ('cs-137',3750,null,15,40), ('cs-138',5500,null,22,40), ('cs-139',5500,null,22,40), ('cs-140',5500,null,22,43),
  ('cs-141',6750,null,27,39), ('cs-142',6000,null,24,37), ('cs-143',6000,null,24,37), ('cs-144',4750,null,19,36), ('cs-145',6500,null,26,37),
  ('cs-146',5250,null,21,47), ('cs-147',4750,null,19,41), ('cs-148',5750,null,23,41), ('cs-149',5750,null,23,46), ('cs-150',4250,null,17,43),
  ('cs-151',6500,null,26,37), ('cs-152',6750,null,27,37), ('cs-153',6250,null,25,39), ('cs-154',5750,null,23,39), ('cs-155',4000,null,16,43),
  ('cs-156',5750,null,23,41), ('cs-157',5750,null,23,47), ('cs-158',5000,null,20,34), ('cs-159',7500,null,30,39), ('cs-160',5000,null,20,44),
  ('cs-161',5750,null,23,48), ('cs-162',4250,null,17,41), ('cs-163',6500,null,26,40), ('cs-164',5750,null,23,44), ('cs-165',4250,null,17,46),
  ('cs-166',6250,null,25,47), ('cs-167',7750,null,31,48), ('cs-168',6250,null,25,43), ('cs-169',5250,null,21,40), ('cs-170',5500,null,22,43),
  ('cs-171',5500,null,22,45), ('cs-172',7000,null,28,43), ('cs-173',6250,null,25,39), ('cs-174',6000,null,24,44), ('cs-175',4250,null,17,44),
  ('cs-176',5250,null,21,35), ('cs-177',5000,null,20,38), ('cs-178',4250,null,17,48), ('cs-179',6250,null,25,41), ('cs-180',5000,null,20,43),
  ('cs-181',7000,null,28,43), ('cs-182',6250,null,25,48), ('cs-183',5750,null,23,41), ('cs-184',7500,null,30,49), ('cs-185',6250,null,25,43),
  ('cs-186',5500,null,22,40), ('cs-187',4750,null,19,47), ('cs-188',5250,null,21,55), ('cs-189',5750,null,23,45), ('cs-190',5500,null,22,44),
  ('cs-191',5750,null,23,47), ('cs-192',6500,null,26,40), ('cs-193',6500,null,26,41), ('cs-194',4000,null,16,48), ('cs-195',6000,null,24,36),
  ('cs-196',7000,null,28,52), ('cs-197',5250,null,21,39), ('cs-198',6250,null,25,53), ('cs-199',4750,null,19,45), ('cs-200',5000,null,20,45),
  ('cs-201',5750,null,23,40), ('cs-202',5750,null,23,45), ('cs-203',5500,null,22,41), ('cs-204',6750,null,27,45), ('cs-205',5000,null,20,38),
  ('cs-206',5500,null,22,47), ('cs-207',5000,null,20,43), ('cs-208',7750,null,31,46), ('cs-209',6250,null,25,48), ('cs-210',5750,null,23,45),
  ('cs-211',5750,null,23,43), ('cs-212',3750,null,15,55), ('cs-213',5000,null,20,43), ('cs-214',5750,null,23,43), ('cs-215',6000,null,24,52),
  ('cs-216',5750,null,23,43), ('cs-217',5000,null,20,52), ('cs-218',6750,null,27,41), ('cs-219',5250,null,21,44), ('cs-220',7000,null,28,41),
  ('cs-221',6250,null,25,58), ('cs-222',6250,null,25,45), ('cs-223',5250,null,21,57), ('cs-224',5250,null,21,45), ('cs-225',3750,null,15,44),
  ('cs-226',5750,null,23,39), ('cs-227',5750,null,23,46), ('cs-228',7000,null,28,52), ('cs-229',5500,null,22,48), ('cs-230',5000,null,20,43),
  ('cs-231',5000,null,20,58), ('cs-232',5750,null,23,48), ('cs-233',7250,null,29,54), ('cs-234',6750,null,27,43), ('cs-235',5500,null,22,50),
  ('cs-236',5250,null,21,46), ('cs-237',5250,null,21,58), ('cs-238',5500,null,22,44), ('cs-239',7500,null,30,55), ('cs-240',5000,null,20,46),
  ('cs-241',6000,null,24,60), ('cs-242',5000,null,20,47), ('cs-243',6250,null,25,56), ('cs-244',3750,null,15,48), ('cs-245',5000,null,20,62),
  ('cs-246',6250,null,25,40), ('cs-247',6250,null,25,60), ('cs-248',5750,null,23,56), ('cs-249',6250,null,25,47), ('cs-250',4750,null,19,75),
  ('fd-001',2700,90000,null,null), ('fd-002',3000,95000,null,null), ('fd-003',2100,75000,null,null), ('fd-004',2400,80000,null,null), ('fd-005',2100,75000,null,null),
  ('fd-006',2100,75000,null,null), ('fd-007',2700,90000,null,null), ('fd-008',2700,90000,null,null), ('fd-009',2700,90000,null,null), ('fd-010',2400,80000,null,null),
  ('fd-011',2700,90000,null,null), ('fd-012',3300,110000,null,null), ('fd-013',2400,80000,null,null), ('fd-014',3600,110000,null,null), ('fd-015',3900,120000,null,null),
  ('fd-016',2400,80000,null,null), ('fd-017',2700,90000,null,null), ('fd-018',3000,95000,null,null), ('fd-019',3300,105000,null,null), ('fd-020',3600,110000,null,null),
  ('fd-021',3900,120000,null,null), ('fd-022',3600,110000,null,null), ('fd-023',3600,110000,null,null), ('fd-024',3000,95000,null,null), ('fd-025',3900,120000,null,null),
  ('fd-026',3900,130000,null,null), ('fd-027',3300,110000,null,null), ('fd-028',3300,110000,null,null), ('fd-029',3300,110000,null,null), ('fd-030',3600,120000,null,null),
  ('fd-031',3900,130000,null,null), ('fd-032',3600,120000,null,null), ('fd-033',4200,140000,null,null), ('fd-034',3300,110000,null,null), ('fd-035',3900,130000,null,null),
  ('fd-036',3600,120000,null,null), ('fd-037',3600,120000,null,null), ('fd-038',3900,130000,null,null), ('fd-039',4200,140000,null,null), ('fd-040',4800,155000,null,null),
  ('fd-041',4200,140000,null,null), ('fd-042',4200,140000,null,null), ('fd-043',3900,130000,null,null), ('fd-044',5100,165000,null,null), ('fd-045',4200,165000,null,null),
  ('fd-046',3900,130000,null,null), ('fd-047',5700,180000,null,null), ('fd-048',5100,165000,null,null), ('fd-049',4800,155000,null,null), ('fd-050',4200,140000,null,null),
  ('fd-051',4200,150000,null,null), ('fd-052',3600,130000,null,null), ('fd-053',5400,185000,null,null), ('fd-054',5400,185000,null,null), ('fd-055',3900,140000,null,null),
  ('fd-056',5400,185000,null,null), ('fd-057',5700,195000,null,null), ('fd-058',4800,170000,null,null), ('fd-059',4500,160000,null,null), ('fd-060',5700,195000,null,null),
  ('fd-061',6000,205000,null,null), ('fd-062',6300,215000,null,null), ('fd-063',5100,180000,null,null), ('fd-064',5100,180000,null,null), ('fd-065',4200,150000,null,null),
  ('fd-066',5700,195000,null,null), ('fd-067',5700,195000,null,null), ('fd-068',5400,185000,null,null), ('fd-069',5700,195000,null,null), ('fd-070',5700,195000,null,null),
  ('fd-071',6600,225000,null,null), ('fd-072',5700,195000,null,null), ('fd-073',5100,205000,null,null), ('fd-074',4800,170000,null,null), ('fd-075',5400,185000,null,null),
  ('fd-076',5400,205000,null,null), ('fd-077',5100,275000,null,null), ('fd-078',4800,225000,null,null), ('fd-079',5700,215000,null,null), ('fd-080',6000,225000,null,null),
  ('fd-081',6000,225000,null,null), ('fd-082',4500,225000,null,null), ('fd-083',5100,225000,null,null), ('fd-084',4500,215000,null,null), ('fd-085',5100,205000,null,null),
  ('fd-086',5100,235000,null,null), ('fd-087',4200,255000,null,null), ('fd-088',5100,205000,null,null), ('fd-089',4500,255000,null,null), ('fd-090',5400,225000,null,null),
  ('fd-091',5700,215000,null,null), ('fd-092',4200,235000,null,null), ('fd-093',6600,285000,null,null), ('fd-094',5400,265000,null,null), ('fd-095',6300,235000,null,null),
  ('fd-096',6000,255000,null,null), ('fd-097',3600,225000,null,null), ('fd-098',5400,205000,null,null), ('fd-099',5700,295000,null,null), ('fd-100',5700,295000,null,null),
  ('fd-101',5700,300000,null,null), ('fd-102',4800,275000,null,null), ('fd-103',5100,300000,null,null), ('fd-104',5400,265000,null,null), ('fd-105',5700,265000,null,null),
  ('fd-106',5700,275000,null,null), ('fd-107',4800,265000,null,null), ('fd-108',6000,275000,null,null), ('fd-109',3900,255000,null,null), ('fd-110',6300,340000,null,null),
  ('fd-111',5100,300000,null,null), ('fd-112',5400,275000,null,null), ('fd-113',6000,320000,null,null), ('fd-114',5400,355000,null,null), ('fd-115',5100,300000,null,null),
  ('fd-116',5700,310000,null,null), ('fd-117',3900,300000,null,null), ('fd-118',5100,285000,null,null), ('fd-119',5100,375000,null,null), ('fd-120',6300,300000,null,null),
  ('fd-121',4500,300000,null,null), ('fd-122',5400,375000,null,null), ('fd-123',5100,285000,null,null), ('fd-124',3900,255000,null,null), ('fd-125',5100,320000,null,null),
  ('fd-126',5400,225000,null,null), ('fd-127',4500,240000,null,null), ('fd-128',6300,265000,null,null), ('fd-129',5400,240000,null,null), ('fd-130',5100,215000,null,null),
  ('fd-131',5400,245000,null,null), ('fd-132',4500,265000,null,null), ('fd-133',5700,265000,null,null), ('fd-134',4500,210000,null,null), ('fd-135',6000,265000,null,null),
  ('fd-136',5400,245000,null,null), ('fd-137',4800,220000,null,null), ('fd-138',5700,240000,null,null), ('fd-139',5700,255000,null,null), ('fd-140',6300,275000,null,null),
  ('fd-141',5400,265000,null,null), ('fd-142',4200,265000,null,null), ('fd-143',6000,310000,null,null), ('fd-144',5400,300000,null,null), ('fd-145',6900,330000,null,null),
  ('fd-146',5100,255000,null,null), ('fd-147',4500,255000,null,null), ('fd-148',5400,320000,null,null), ('fd-149',5400,240000,null,null), ('fd-150',4500,255000,null,null),
  ('fd-151',4500,225000,null,null), ('fd-152',4800,255000,null,null), ('fd-153',5400,230000,null,null), ('fd-154',6000,275000,null,null), ('fd-155',5400,245000,null,null),
  ('fd-156',5400,225000,null,null), ('fd-157',5400,240000,null,null), ('fd-158',4800,200000,null,null), ('fd-159',4800,255000,null,null), ('fd-160',6300,310000,null,null),
  ('fd-161',4800,240000,null,null), ('fd-162',4800,300000,null,null), ('fd-163',4800,240000,null,null), ('fd-164',4800,220000,null,null), ('fd-165',6900,285000,null,null),
  ('fd-166',5100,255000,null,null), ('fd-167',4500,255000,null,null), ('fd-168',6600,310000,null,null), ('fd-169',3900,240000,null,null), ('fd-170',6300,320000,null,null),
  ('fd-171',5400,275000,null,null), ('fd-172',5400,320000,null,null), ('fd-173',4500,320000,null,null), ('fd-174',5100,330000,null,null), ('fd-175',4200,275000,null,null),
  ('fd-176',4800,215000,null,null), ('fd-177',4800,230000,null,null), ('fd-178',6300,285000,null,null), ('fd-179',4500,205000,null,null), ('fd-180',5400,220000,null,null),
  ('fd-181',5400,255000,null,null), ('fd-182',4500,265000,null,null), ('fd-183',4800,230000,null,null), ('fd-184',5100,265000,null,null), ('fd-185',5700,265000,null,null),
  ('fd-186',6900,285000,null,null), ('fd-187',4800,300000,null,null), ('fd-188',6600,285000,null,null), ('fd-189',4800,275000,null,null), ('fd-190',4500,255000,null,null),
  ('fd-191',5700,300000,null,null), ('fd-192',3300,240000,null,null), ('fd-193',5700,330000,null,null), ('fd-194',4800,300000,null,null), ('fd-195',5700,300000,null,null),
  ('fd-196',5700,300000,null,null), ('fd-197',5100,300000,null,null), ('fd-198',5400,300000,null,null), ('fd-199',4800,330000,null,null), ('fd-200',5100,285000,null,null),
  ('fd-201',4500,240000,null,null), ('fd-202',4800,255000,null,null), ('fd-203',5400,245000,null,null), ('fd-204',5100,255000,null,null), ('fd-205',6000,285000,null,null),
  ('fd-206',4800,265000,null,null), ('fd-207',4500,255000,null,null), ('fd-208',4800,285000,null,null), ('fd-209',5400,285000,null,null), ('fd-210',5100,220000,null,null),
  ('fd-211',5100,275000,null,null), ('fd-212',5100,255000,null,null), ('fd-213',6000,300000,null,null), ('fd-214',4800,275000,null,null), ('fd-215',6600,265000,null,null),
  ('fd-216',4800,265000,null,null), ('fd-217',4200,320000,null,null), ('fd-218',4500,285000,null,null), ('fd-219',5700,340000,null,null), ('fd-220',5400,300000,null,null),
  ('fd-221',4800,240000,null,null), ('fd-222',4200,310000,null,null), ('fd-223',5400,275000,null,null), ('fd-224',5400,320000,null,null), ('fd-225',4500,265000,null,null),
  ('fd-226',5100,255000,null,null), ('fd-227',5100,255000,null,null), ('fd-228',5400,275000,null,null), ('fd-229',3900,255000,null,null), ('fd-230',5400,220000,null,null),
  ('fd-231',6300,255000,null,null), ('fd-232',4500,240000,null,null), ('fd-233',5400,255000,null,null), ('fd-234',4200,240000,null,null), ('fd-235',5700,265000,null,null),
  ('fd-236',5700,265000,null,null), ('fd-237',3600,220000,null,null), ('fd-238',5400,275000,null,null), ('fd-239',6000,330000,null,null), ('fd-240',4800,285000,null,null),
  ('fd-241',5700,300000,null,null), ('fd-242',4800,330000,null,null), ('fd-243',5700,275000,null,null), ('fd-244',5700,285000,null,null), ('fd-245',6600,340000,null,null),
  ('fd-246',5400,300000,null,null), ('fd-247',5100,320000,null,null), ('fd-248',4200,275000,null,null), ('fd-249',4800,310000,null,null), ('fd-250',4800,285000,null,null)
on conflict (level_id) do update
  set min_ms = excluded.min_ms, par_ms = excluded.par_ms, min_moves = excluded.min_moves, par_moves = excluded.par_moves;
-- facts:end
