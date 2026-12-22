# Online leaderboard (prepared, NOT active)

Until this is switched on, the leaderboard only shows the player on the device
and nothing is sent anywhere. There are no made-up players.

**Do not run any of these steps until the owner has explicitly approved going
online.** Creating a Supabase project and running the script create things
outside this machine.

## What is here

`setup.sql` is the whole server: tables, the `leaderboard` view, the access
rules, the function `submit_score()` that checks every result, and the facts
per level (375 levels) those checks need. Running it twice is safe and never
deletes players or results.

`npm test` runs this script in a local in-memory Postgres
(`tests/leaderboard.test.ts`) and checks that the facts still match the levels
(`tests/server-facts.test.ts`). It has not run on Supabase itself yet.

## How it works

* A player is somebody who chose a name in the game. The game signs them in
  automatically with Supabase **anonymous sign-in**: no e-mail, no password.
  The account lives in the browser, so clearing the browser data or switching
  phones starts a new one.
* The browser only gets the public **anon key**. It can read the board but
  cannot write to any table; results go through `submit_score()`.
* The game never sends a trophy total. The server works it out from the results
  per level and ignores impossible times or move counts.
* Per level only the best result counts; each game is capped at 5000 trophies.
* Dream Blocks is endless: its points become trophies (60 points each, same cap
  of 5000). Stored points grow only as fast as somebody could really play, on
  top of at most 60,000 points from before the first submit.

Known limit: a determined player can still fake *plausible* results, as in any
game that runs in the browser. The checks stop impossible scores and spam.

## Step plan (only after approval)

1. Create a Supabase project (the free tier is enough) and choose a database
   password yourself. Region: Frankfurt or another EU region.
2. Authentication → Sign In / Providers → enable **Anonymous sign-ins**.
3. SQL Editor → paste `setup.sql` → Run.
4. Copy the project URL and the public **anon** key (never the `service_role`
   key) into `.env.local`:
   ```
   VITE_LEADERBOARD_MODE=online
   VITE_SUPABASE_URL=https://<project-ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon public key>
   ```
5. `npm run build` and test locally with `npm run preview`.
6. For the published game, set the same three values in the build step of
   `.github/workflows/deploy.yml`.

After changing levels, `npm test` fails until the facts are written again:

```powershell
$env:UPDATE_FACTS = "1"; npx vitest run tests/server-facts.test.ts; Remove-Item Env:UPDATE_FACTS
```

Then run `setup.sql` again (only with approval).

To switch the online board off, set `VITE_LEADERBOARD_MODE=offline` and rebuild.
