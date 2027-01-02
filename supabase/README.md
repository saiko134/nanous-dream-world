# Online leaderboard and backups

A build made with the three values below shows every real player. Without them
the leaderboard only shows the player on the device and nothing is sent
anywhere. There are no made-up players.

**Changes on Supabase and new published versions always need the owner's
explicit approval first.**

## What is here

`setup.sql` is the whole server: tables, the `leaderboard` view, the access
rules, the function `submit_score()` that checks every result, and the facts
per level (625 levels) those checks need. Running it twice is safe and never
deletes players or results.

`npm test` runs this script in a local in-memory Postgres
(`tests/leaderboard.test.ts`) and checks that the facts still match the levels
(`tests/server-facts.test.ts`). On December 22, 2026 it also ran on the real
Supabase project, where signing in, sending results and refusing impossible
ones were tested.

## How it works

* A player is somebody who chose a name in the game. The game signs them in
  automatically with Supabase **anonymous sign-in**: no e-mail, no password.
  The account lives in the browser. Clearing the browser data or switching phones
  starts a new one; with the dream code the player goes on as the same person
  (`player_devices` remembers which accounts belong to which player).
* The browser only gets the public **publishable key**. It can read the board but
  cannot write to any table; results go through `submit_score()`.
* The game never sends a trophy total. The server works it out from the results
  per level and ignores impossible times or move counts.
* Per level only the best result counts (40 trophies at most).
* Dream Blocks, Dream Wars and Dudley Jump are endless: their points become
  trophies, up to 5000 each until London 2027 begins and up to 10000 from then on. Stored points grow only as fast as somebody could really play, on
  top of at most 60,000 points from before the first submit.

* `completion` in the view is the way to 100% in hundredths of a percent, the same
  sum as in `src/core/moon.ts` (`tests/moon.test.ts` compares them). Three quarters
  of it come from the results. The rest is what the game says about Dudley's house
  and the collection (`about.dream`), never more than there is to get.
  `dream_peak` keeps the highest value, so nobody loses a rank.

### Backups (dream codes)

* `dream_backups` holds one save per dream, with a SHA-256 fingerprint of its
  code. The code itself is never stored, and no client can read the table:
  everything goes through `save_backup()` and `open_backup()`.
* A dream is awake on one device. `open_backup(code, 'take')` moves it; the old
  device hears `moved` at its next save and asks what to do. When a player keeps
  the other version, the replaced save stays in `save_before`.
* Twenty wrong codes per hour and account, five dreams per player, 400,000
  characters per save.
* `leave_board()` takes a player off the leaderboard when they start over. The
  backup stays, so the old code still works.
* Lost codes cannot be recovered, not even by the owner of the server.

Known limit: a determined player can still fake *plausible* results, as in any
game that runs in the browser. The checks stop impossible scores and spam.

## Step plan for a new project (only after approval)

1. Create a Supabase project (the free tier is enough) and choose a database
   password yourself. Region: Frankfurt or another EU region.
2. Authentication → Sign In / Providers → enable **Anonymous sign-ins**.
3. SQL Editor → paste `setup.sql` → Run.
4. Copy the project URL and the **publishable** key (never a secret or
   `service_role` key) into `.env.local`:
   ```
   VITE_LEADERBOARD_MODE=online
   VITE_SUPABASE_URL=https://<project-ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<publishable key>
   ```
5. `npm run build` and test locally with `npm run preview`.
6. For the published game, set the same three values in the build step of
   `.github/workflows/deploy.yml`.

After changing levels, `npm test` fails until the facts are written again:

```powershell
$env:UPDATE_FACTS = "1"; npx vitest run tests/server-facts.test.ts; Remove-Item Env:UPDATE_FACTS
```

Then run `setup.sql` again (only with approval).

**Version 1.4.0 (Doomsday pass)** adds the `podium` column (stickers on your
leaderboard block) and the new outfits and accessories to the allowed lists.
Run `setup.sql` once more before 1.4.0 goes online. Until then the old server
keeps working and scores still count, but the board shows the new outfits as
plain Dudley and leaves out the stickers.

**Version 1.5.0 (Dream Wars, Color Sort, player profiles)** adds the table
`wars_results`, the facts of the Color Sort levels, the trophies of both games
to the `leaderboard` view, and the columns behind a player's profile (`about`,
`joined_at`). Run `setup.sql` once more **before** 1.5.0 goes online: the new
filters ask for the new columns.

**Version 1.8.0 (dream codes)** adds the tables `dream_backups`,
`player_devices` and `code_misses`, the functions for the backups, and a new
`submit_score()`. Run `setup.sql` once more **before** 1.8.0 goes online.
Players on 1.7.1 keep working with the new script.

To switch the online board off, set `VITE_LEADERBOARD_MODE=offline` and rebuild.

**Version 2.0.0 (visiting each other)** adds the tables `houses` and
`house_visits` and the functions `save_house()`, `open_doors()`,
`visit_house()`, `be_nice()` and `guest_book()`, and teaches
`submit_score()` the new outfit and accessories. Run `setup.sql` once more
**before** 2.0.0 goes online; the previous version of the game keeps working
with it.

**Version 2.5.0 (London 2027)** teaches `submit_score()` the new outfits,
accessories and stickers and adds the table `chest_presents` with
`give_pieces()`. Run `setup.sql` once more **before** 2.5.0 goes online; the
previous version keeps working with it.

**Version 2.6.1** adds the table `put_backs` with `put_back()`, and teaches
`submit_score()` about it. Run `setup.sql` once more **before** 2.6.1 goes
online; the previous version keeps working with it.

**Version 2.7.0 (Big Ben)** adds the tables `great_clocks` and `clock_cogs`
with `great_clock()`, and teaches `submit_score()` to count cogs. Run
`setup.sql` once more **before** 2.7.0 goes online; the previous version keeps
working with it. Running it again never touches a clock that is there already.

**Version 2.8.0 (Dudley's notes)** teaches `submit_score()` and the
`leaderboard` view the 50 new stars of Fridge Dreams (`about.dream.notes`), and
renews the list of level facts. Run `setup.sql` once more **before** 2.8.0 goes
online; the previous version keeps working with it, and results of the levels
as they were stay valid.

**Version 2.9.0 (the Dudley Romanoff Bundle)** adds the Black Widow suit and its
five things to the lists of `submit_score()`, so other players see them on the
leaderboard. Run `setup.sql` once more **before** 2.9.0 goes online; nothing
else changes.

**Version 2.10.0 (the Peter Purrker Bundle)** does the same for the Spider-Man
suit and its five things. Run `setup.sql` once more **before** 2.10.0 goes
online; nothing else changes.

**Version 3.2.0 (stickers in the shop)** teaches `submit_score()` sixteen new
stickers, and adds the table `coin_gifts` with `give_coins()`: coins as a
present for one player, brought by Dudley. Run `setup.sql` once more **before**
3.2.0 goes online; older versions of the game keep working with it.

The days and the number of cogs of the clock are one row in `great_clocks`, and
every game follows it within a few minutes, without a new version:

- `update public.great_clocks set goal = 3000 where id = 'bigben2027';` more
  (or fewer) cogs until twelve o'clock. Hours that struck stay struck.
- `update public.great_clocks set ends = '2027-01-08 19:00+00' where id = 'bigben2027';`
  a few days longer. (`starts` can be moved the same way; only the entry in the
  update log keeps its own date.)
- `select p.name, k.cogs from public.clock_cogs k join public.players p on p.id = k.player_id order by k.cogs desc;`
  who turned how many.

Four functions are for the owner only, in the SQL Editor:

- `select public.set_pace('name', 0.5);` lets a player earn trophies at another
  pace from now on (1 = as usual).
- `select public.give_pieces('name');` puts every missing piece of the first
  painting in the next chest that player opens. Once per player; running it
  again changes nothing.
- `select public.give_coins('name', 500);` gives a player coins: Dudley brings
  them the next time the player is in the menu. Every call is a new present.
- `select public.put_back('name', 'fd', 2);` puts one game (`dr`, `cs` or
  `fd`) back to a level: that one is the next to play, and the trophies of the
  levels after it go along. The game on the player's device follows the next
  time it sends its scores (`followed_at`). What there was stays in `before`.
