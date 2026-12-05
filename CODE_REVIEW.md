# Independent Code Review — `jammie-duel` (`feat/core` + teammate scaffolds)

## 1. Review Summary
Multiple independent review passes were completed by separate read-only `research` reviewer agents across `/Users/vibhoryadav/jammie-duel-core`:
- **Pass 1 (Initial review)**: Identified 3 HIGH and 8 MEDIUM findings (query-parameter spoofing on image routes, banned word `"stale"`, `crowdAgreed` hardcoded `null`, missing `shadow-lift-*` Tailwind utilities, missing ESLint config, unvalidated `SITE_URL`, lockup/wordmark aspect-ratio mismatch, dark-mode lockup contrast, missing fetch timeouts/`try-catch`, permanent error caching in `getOgAssets()`, and lack of tests).
- **Pass 2 & Final Pass (Post-fix + teammate scaffolds)**: Verified all 3 HIGH and 8 MEDIUM findings resolved without regressions, and audited the added teammate scaffolds (`/make`, `/d/[slug]`, `/r/[adminToken]`, all `/api/*` stubs, `supabase/schema.sql`, `src/lib/mock-data.ts`). Follow-up LOW items (`eslint.config.mjs` ignores, `robots: noindex` on `/r/[adminToken]`, `available_at` on `PointsLedgerRecord`, `idx_rewrites_duel_status`, strict `RARITY_REGEX`, and `null` when parent `duel` is missing) were also applied and verified.

---

## 2. Files Inspected
- Config & docs: `package.json`, `next.config.ts`, `tailwind.config.ts`, `tailwind.preset.js`, `tsconfig.json`, `postcss.config.mjs`, `eslint.config.mjs`, `.env.example`, `.gitignore`, `README.md`
- Database & tests: `supabase/schema.sql`, `tests/core.test.mjs`
- Core libraries: `src/lib/config.ts`, `src/lib/contracts.ts`, `src/lib/card-data.ts`, `src/lib/mock-data.ts`, `src/lib/og-assets.ts`, `src/lib/analytics.ts`
- Styles & components: `src/styles/jammie.css`, `src/styles/faces.css`, `src/styles/globals.css`, `src/components/AnalyticsScript.tsx`, `src/components/JammieLockup.tsx`, `src/components/JammieBadge.tsx`, `src/components/WaitlistLink.tsx`
- App & API routes: `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/make/page.tsx`, `src/app/d/[slug]/page.tsx`, `src/app/r/[adminToken]/page.tsx`, `src/app/api/card/[voteId]/route.tsx`, `src/app/api/og/[slug]/route.tsx`, `src/app/api/duels/route.ts`, `src/app/api/duels/[slug]/route.ts`, `src/app/api/votes/route.ts`, `src/app/api/results/[adminToken]/route.ts`, `src/app/api/rewrites/route.ts`, `src/app/api/adopt/route.ts`, `src/app/api/leaderboard/[slug]/route.ts`
- Assets: `public/fonts/*` (37 woff2 files), `src/assets/fonts/*` (4 OG ttf files), `public/jammie/*`

---

## 3. Tests and Tools Actually Executed
- `npm run typecheck` (`tsc --noEmit`): **Passed** (0 errors).
- `npm run lint` (`next lint`): **Passed** (`No ESLint warnings or errors`).
- `./node_modules/.bin/eslint .`: **Passed** (0 errors, 0 warnings).
- `npm test` (`node --test tests/*.test.mjs`): **Passed** (7/7 tests passed: waitlist UTM URL, `?ref=share` & `r=CODE` link builder, `normalizeSiteUrl`, `formatRarityText`, spoof-resistant payload resolution & option non-disclosure, category constraints, and banned-words scan).
- `npm run build` (`next build`, Next.js 15.5.29): **Passed** (compiled in 599ms, 9/9 static/dynamic routes generated).

---

## 4. Findings Grouped by Severity

### CRITICAL
None.

### HIGH
None remaining (all 3 from Pass 1 resolved and verified).

### MEDIUM
None remaining (all 8 from Pass 1 resolved and verified).

### LOW (Accepted / Deferred)
1. **PostgREST 1000-row cap in `computeCrowdAgreed`** (`src/lib/card-data.ts`): `limit=5000` is capped at 1000 rows by PostgREST's default `max-rows`; for duels exceeding 1000 votes, Sujay can replace this with a Postgres RPC count aggregate in `feat/api`.
2. **Missing `import 'server-only'` guard** (`src/lib/card-data.ts`, `src/lib/og-assets.ts`): Both files already use server-only modules/env vars (`node:fs/promises`, non-`NEXT_PUBLIC_` keys), and omitting the extra `server-only` package keeps standalone `node --test` compilation lightweight.
3. **Default `TOOL_NAME` in `trackEvent`** (`src/lib/analytics.ts`): `JammieBadge` and `WaitlistLink` pass `toolName` from server config; future client-only callers default to `'jammie-duel'`.

---

## 5. Recommended Fixes
No blocking fixes remain for the scaffold. Teammates should implement `feat/voter`, `feat/maker`, and `feat/api` against `src/lib/contracts.ts` and `supabase/schema.sql`.

---

## 6. Remaining Risks
- `/api/card/[voteId]` and `/api/og/[slug]` Supabase queries assume `votes(id, duel_id, chip, choice, reason_status)` and `duels(id, slug, category, option_c, vote_count)` match Sujay's final `feat/api` deployment in Supabase.
- Live PNG rendering in a browser/WhatsApp preview has not yet been executed locally (`next dev` / `next start` deferred per user request).

---

## 7. Final Review Status
**APPROVED** — All CRITICAL, HIGH, and MEDIUM findings resolved; `typecheck`, `lint`, `eslint .`, `test` (7/7), and `build` (9/9 routes) pass after the final edit.
