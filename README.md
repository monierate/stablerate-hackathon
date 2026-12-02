# Stablerate

Stablecoin-to-local-currency exchange rates: which exchange is cheapest to buy or sell USDT, USDC and other stablecoins in every market Monierate covers.

SvelteKit 3 · Svelte 5 · Vite 8 · Tailwind 4 · Node 22.17+. Dependencies are kept on their latest releases by Dependabot (`.github/dependabot.yml`), which opens pull requests into `dev`. Import shared code with `#lib/...` (the `$lib` alias was removed in SvelteKit 3). Design rules live in [design.md](design.md); read it before adding or changing UI.

## Run it

```sh
npm install
cp .env.example .env   # add your keys
npm run dev
```

Without `MONIERATE_API_KEY`, development uses built-in sample data and shows a "Sample data" banner. Set `SAMPLE_DATA=false` to call the real APIs anyway.

## Data

| Source | Used for | Code |
|---|---|---|
| Monierate | Coverage (which countries and coins), live quotes per exchange, pair summaries, daily history, spreads, volatility, exchange profiles | `src/lib/server/monierate.ts` |
| CoinGecko | Stablecoin prices in USD, market cap, supply, chains, peg history | `src/lib/server/coingecko.ts` |
| `src/lib/data/stablecoins.json` | Issuer, where it's based, peg, type, backing, links (checked against issuer websites) | maintained by us |
| `src/lib/data/exchanges.json` | Exchange type, payment methods, extra FAQ | maintained by us |
| `src/content/blog/*.md` | Blog posts (front matter documented in `src/lib/server/blog.ts`) | maintained by us |

Pages only call `src/lib/server/data.ts`, which caches every upstream response (`src/lib/server/cache.ts`). With `DATABASE_URL` set, the cache, daily candles and every rate snapshot are saved in Postgres (tables are created automatically), so each day of history is paid for once and restarts don't refetch. Browsers cache pages for 60 seconds.

Cache lifetimes are in `TTL` in `src/lib/server/cache.ts`. Monierate bills per request (history per day returned), so change them with care.

## Ads

Booked ads go in `src/lib/data/ads.json` (slot, brand, text, link, optional banner images in `static/ads/`, start and end dates). Slots: `sticky-header`, `sponsored-link`, `banner-home-top`, `banner-home-bottom`, `banner-converter-top`, `banner-converter-bottom`. Add `?ad=<slot>` to a page URL to preview a slot with a sample ad; the Advertise page links to each preview.

## Deploy (Railway)

The app runs on SvelteKit 3 with `@sveltejs/adapter-node` (Node 22.17 or newer); `railway.json` sets the build, the start command (`node build`) and a health check at `/healthz`.

1. Create a project called `stablerate` with this repo as a service and add a **Postgres** database.
2. Set the service variables:
   - `MONIERATE_API_KEY`, `COINGECKO_API_KEY`, `COINGECKO_PLAN`
   - `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`
   - `PROTOCOL_HEADER=x-forwarded-proto` and `HOST_HEADER=x-forwarded-host`, so form submissions pass SvelteKit's origin check behind Railway's proxy (or set `paths.origin` in `vite.config.ts` once the domain is fixed)
   - email for form requests (sent to `LEADS_EMAIL_TO`, default hello@monierate.com, with Reply-To set to the sender), one of:
     - `RESEND_API_KEY` and `MAIL_FROM` on a domain verified in Resend, or
     - `SMTP_URL`, e.g. `smtps://hello%40monierate.com:APP_PASSWORD@smtp.gmail.com:465`, and `MAIL_FROM`
   - optional: `LEADS_WEBHOOK_URL`, `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`
3. Deploy. Tables are created on first use.

Advertising and listing requests are emailed and also saved in the `leads` table, so none are lost if email fails:

```sql
select kind, data->>'email' as email, data, created_at from leads order by created_at desc;
```
