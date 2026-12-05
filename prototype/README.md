# Jammie Duel

A phone-first copy duel. Make a duel with two or three ad lines, share the public link, and keep the separate results link. A guest picks a line and a reason chip, gets a taste card, and can share the same duel.

## Run locally

With Node.js 24+ and pnpm:

```sh
pnpm install
pnpm start
```

Open http://127.0.0.1:4173. Use a private window or another browser profile for a second vote. The app uses a guest cookie to count one vote per browser per duel.

`pnpm dev` restarts the server when its modules change. Copy `.env.example` to `.env` for optional settings. Local duels, votes, and event counts are stored in `.data/duel.sqlite`.

## Prototype settings

- The reason chip is required. A written reason is optional and must contain 20–30 words when supplied. Set `REQUIRE_REASON=1` to require it.
- Local text rules run immediately. Set both `GEMINI_API_KEY` and `GEMINI_MODEL` for optional Gemini moderation and cached summaries. Moderation can add up to three seconds. Rules and reason chip counts remain available when Gemini is missing, unavailable, or capped. Summaries start at five written reasons and refresh after three more. Keep the key server-side.
- The native share sheet can attach the PNG where the device supports it. WhatsApp and LinkedIn buttons open a tracked duel link. The card can also be saved separately. Open Graph previews require a reachable site.
- `result_made`, `share_clicked`, and `waitlist_clicked` are stored locally. These are interaction counts, not confirmed messages or signups.
- For a hosted build use a persistent database and set `SITE_URL` to the deployed HTTPS origin. This checkout uses a local SQLite file and a standalone Node server. A Git push alone does not configure a Vercel deployment.
