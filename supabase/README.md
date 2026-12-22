# Online leaderboard (prepared, NOT active)

The game ships with a **local test leaderboard**: everything runs on the
device, and the sample players are clearly marked **TEST**. Nothing is sent
anywhere.

This folder contains everything needed to switch to a real online
leaderboard later. **Do not run any of these steps until the owner has
explicitly approved going online.** Creating a Supabase project, running the
SQL and deploying the function are all actions that publish or create things
outside this machine.

## What is here

| File | Purpose |
| --- | --- |
| `schema.sql` | Tables `players`, `level_results` and `blocks_results`, the `leaderboard` view, row level security (public read, no client writes). |
| `functions/submit-score/index.ts` | Edge function: checks the caller (anonymous auth), validates every level result against `levels.json`, recomputes trophies (max 40 per level) and stores only improvements. Includes a small rate limit and origin check. |
| `functions/submit-score/levels.json` | Per-level facts for all 375 levels (125 in Dream Rooms, Jewel Dreams and Fridge Dreams), generated from the game's own levels: minimum plausible time, par time (Dream Rooms, Fridge Dreams), and minimum plausible moves plus move goal (Jewel Dreams). A test keeps it in step with the levels. |

## How the security works

* Players sign in with Supabase **anonymous auth**. No e-mail or password.
* The browser only ever gets the public **anon key**. It can read the
  leaderboard but cannot write to any table (RLS + revoked grants).
* Scores go through the edge function, which uses the **service role key**
  (stored as a function secret on Supabase, never in the app or the repo).
* The client never sends a trophy total; the server recomputes it from the
  per-level results and rejects impossible times or move counts.
* Per level only the best result counts; each game is capped at 5000 trophies.
* Dream Blocks is endless: its points become trophies (60 points each, same cap
  of 5000). The server lets the stored points grow only as fast as somebody
  could really play; anything above that is trimmed, not rejected.

Known limits: a determined player can still fake *plausible* results (any
client-side game can be scripted). The checks stop impossible scores, totals
above the cap and spam, which is the right level for a casual game.

## Step plan (only after approval)

1. Create a Supabase project (free tier is enough).
2. Authentication → Providers → enable **Anonymous sign-ins**.
3. SQL editor → run `schema.sql`.
4. Install the Supabase CLI, then from the project root:
   ```bash
   supabase link --project-ref <your-project-ref>
   supabase secrets set ALLOWED_ORIGIN=https://<user>.github.io
   supabase functions deploy submit-score
   ```
   (`SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are
   provided to functions automatically.)
5. Copy `.env.example` to `.env.local` and fill in:
   ```
   VITE_LEADERBOARD_MODE=online
   VITE_SUPABASE_URL=https://<project-ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon public key>
   ```
6. `npm run build` and test locally with `npm run preview` before publishing.
7. After changing levels, `npm test` fails until `levels.json` is regenerated:
   ```powershell
   $env:UPDATE_FACTS = "1"; npx vitest run tests/server-facts.test.ts; Remove-Item Env:UPDATE_FACTS
   ```
   then redeploy the function (again only with approval).

To turn the online board off again, set `VITE_LEADERBOARD_MODE=local` and
rebuild; the game falls back to the on-device test board.
