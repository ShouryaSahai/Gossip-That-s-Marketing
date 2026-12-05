# jammie duel — core & teammate scaffold

Foundation for **jammie duel** (`The Next Bet x Jammie`), built against `https://design.jammie.ai/agents.md` and `https://design.jammie.ai/tokens/jammie.css`.

## What is already working (`feat/core` — Vibhor)

- **Next.js 15 + Tailwind v3 scaffold** using Jammie's `tailwind.preset.js`, `src/styles/jammie.css`, and `src/styles/faces.css`.
- **Self-hosted Jammie fonts & brand assets** in `public/fonts/` and `public/jammie/` (Hanken Grotesk, Sofia Sans Extra Condensed, JetBrains Mono, Fraunces, light/dark O1 lockup, favicon, mascot jars).
- **Central config & helpers** (`src/lib/config.ts`):
  - `TOOL_NAME = 'jammie-duel'`
  - `getJammieWaitlistUrl()` -> `https://jammie.ai/?utm_source=viralhack&utm_campaign=jammie-duel`
  - `buildDuelShareUrl()` -> `https://SITE/d/SLUG?ref=share&r=CODE`
  - `TASTE_BY_CHIP`, `DUEL_CATEGORIES`, `REASON_CHIPS`, `DUEL_LIMITS`, `POINTS_RULES`, `RATE_LIMITS`
- **Shared API & domain contracts** (`src/lib/contracts.ts`) and typed mock fixtures (`src/lib/mock-data.ts`).
- **Analytics** (`src/lib/analytics.ts`, `src/components/AnalyticsScript.tsx`):
  - Supports GA4 (`G-...`) or Umami via `NEXT_PUBLIC_ANALYTICS_ID`.
  - Tracks `result_made`, `share_clicked`, `waitlist_clicked`, `duel_created`, `vote_submitted`, `share_landing`.
- **Server-side PNG image routes**:
  - `GET /api/card/[voteId]` — `1080x1350` PNG share card (never queries or reveals ad options).
  - `GET /api/og/[slug]` — `1200x630` PNG Open Graph link preview for WhatsApp and LinkedIn.
- **Shared Jammie brand components**: `JammieLockup`, `JammieBadge`, `WaitlistLink`.

## Teammate scaffolds (branch off `main`)

- **Shourya (`feat/voter`)**:
  - `src/app/d/[slug]/page.tsx` (already includes Open Graph metadata pointing to `/api/og/[slug]`).
  - Use `MOCK_PUBLIC_DUEL`, `MOCK_VOTE_RESULT`, `REASON_CHIPS`, `TASTE_BY_CHIP`, `DUEL_LIMITS`, `buildDuelShareUrl`, `trackEvent`, `JammieBadge`, `WaitlistLink`.
- **Shambhavi (`feat/maker`)**:
  - `src/app/make/page.tsx` and `src/app/r/[adminToken]/page.tsx`.
  - Use `DUEL_CATEGORIES`, `DUEL_LIMITS`, `MOCK_DUEL_RESULTS`, `WaitlistLink`, `JammieBadge`.
- **Sujay (`feat/api`)**:
  - `supabase/schema.sql` (Postgres schema for `duels`, `guests`, `votes`, `rewrites`, `points_ledger`).
  - API route stubs ready to implement:
    - `POST /api/duels` (`src/app/api/duels/route.ts`)
    - `GET /api/duels/[slug]` (`src/app/api/duels/[slug]/route.ts`)
    - `POST /api/votes` (`src/app/api/votes/route.ts`)
    - `GET /api/results/[adminToken]` (`src/app/api/results/[adminToken]/route.ts`)
    - P1 stubs: `/api/rewrites`, `/api/adopt`, `/api/leaderboard/[slug]`

## Scripts & Environment

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

Copy `.env.example` to `.env.local` for local testing. Never commit `.env*` files and never prefix secret keys with `NEXT_PUBLIC_`.
