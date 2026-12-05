# src/lib/server

the working backend behind `/api/*`. routes stay thin; the rules live here.

- `duel.ts`: create duel, vote, results, rewrites, adopt/hide, leaderboard, points and referrals
- `rules.ts`: word counts (20–30), links/emails/phones, mashing, repeats, abuse and brand lists
- `ai.ts`: gemini moderation and summary; daily cap; falls back to counting reason tags
- `db.ts`: storage. **supabase over rest** when `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` are set, otherwise a json file at `.data/db.json`
- `guard.ts`, `http.ts`: hashed ips, in-memory rate limits, the `{ error, code }` error shape

## run it
no env needed: `npm run build && npm start`. data goes to `.data/` (git-ignored).

## production (vercel)
the json file does not survive between requests there, so set up supabase:
1. run `supabase/schema.sql`, then `supabase/migrations/001_api_additions.sql`
2. set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `IP_HASH_SALT` (and `GEMINI_API_KEY` for ai) in vercel
