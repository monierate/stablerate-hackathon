# Stablerate

Stablecoin-to-local-currency exchange rates: which exchange is cheapest to buy or sell USDT, USDC and other stablecoins in every market Monierate covers.

SvelteKit 3 · Svelte 5 · Vite 8 · Tailwind 4 · Cloudflare Workers (Node 22.17+ to build). Dependencies are kept on their latest releases by Dependabot (`.github/dependabot.yml`), which opens pull requests into `dev`. Import shared code with `#lib/...` (the `$lib` alias was removed in SvelteKit 3). Design rules live in [design.md](design.md); read it before adding or changing UI.

## Coingecko Long Tail hackathon

Track: Long Tail: Analytics, Data & Media with Coingecko Data.

- Live app: https://stablerate.co
- Demo video (2 min 39 s): https://youtu.be/1eo8M4BHft4
- Screenshots: [below](#screenshots)

Stablerate shows what a stablecoin really costs in a local currency, and how healthy the coin is. A trader in Lagos, Nairobi or Accra can see which exchange is cheapest for USDT today, whether the coin is holding its peg, and whether money is flowing in or out of it on-chain.

### Built from 1 December 2026

Stablerate existed before the hackathon as a table of local exchange rates and had been mostly dormant in 2026. We rebuilt it for this hackathon from 2 December, with a new design. Everything that uses CoinGecko is new:

| Date | Feature |
|---|---|
| 2 Dec | CoinGecko client (`src/lib/server/coingecko.ts`) and the stablecoin directory: prices, market cap, supply, chains, peg history |
| 4 Dec | Stablecoin pages: price candlesticks, top 5 DEX pools by liquidity, coin news |
| 5 Dec | Crypto Fear & Greed Index: our own six-input score per local market ([method](docs/fear-greed-index.md)) |
| 6 Dec | On-chain supply and demand per stablecoin: 24h DEX buy pressure, supply per chain, holders, plus an hourly job that saves daily history ([method](docs/stablecoin-onchain.md)) |
| 7 Dec | Converter prices any stablecoin and major crypto through CoinGecko as well as Monierate |
| 7 Dec | Asset identity check: every coin joined to CoinGecko by id and contract, never by symbol, checked daily ([method](docs/asset-identity.md)) |
| 8–10 Dec | Reviewed stablecoin list (only operating coins with disclosed backing) and installable app |
| 11 Dec | Networks page ([/networks/solana](https://stablerate.co/networks/solana)): stablecoins on one blockchain, Solana first ([method](docs/networks.md)) |

### How Coingecko API is used

CoinGecko data drives the stablecoin directory, every stablecoin page, the Fear & Greed Index and part of the converter. All calls go through `src/lib/server/coingecko.ts` and are cached (`src/lib/server/cache.ts`, saved to Postgres), so each day of history is fetched only once.

| Endpoint | What it powers |
|---|---|
| `/coins/markets` | Stablecoin directory: price, market cap, supply, 24h change |
| `/coins/{id}` | Stablecoin pages: chains, contracts, links |
| `/coins/{id}/market_chart`, `/coins/{id}/ohlc` | Peg history, price candles, market cap chart |
| `/global/market_cap_chart` | Fear & Greed inputs: momentum, stablecoin dominance |
| `/exchange_rates` | Converting CoinGecko prices for the converter |
| `/news` | Coin news on stablecoin pages |
| `/onchain/networks/{network}/tokens/{address}/pools` | Top DEX pools, 24h DEX buys and sells, local stablecoin prices on each network (Networks page) |
| `/onchain/networks/{network}/tokens/{address}` | Supply per chain, and each network's stablecoin supply (Networks page) |
| `/onchain/networks/{network}/tokens/{address}/holders_chart` | Holder counts (paid plan) |

The insight comes from joining CoinGecko with local data from Monierate. CoinGecko's dollar price shows whether a coin is holding its peg. Monierate's local quotes show whether a market pays a premium for it. The Fear & Greed Index combines both into one score per country.

### How Solana is used

Solana is one of the chains read through CoinGecko's on-chain API (network `solana`). For each stablecoin issued on Solana (USDC, USDT, PYUSD, USDG and others), the stablecoin page shows:

- its Solana DEX pools, such as SOL/USDC on Orca, linked to GeckoTerminal;
- 24-hour buying and selling on Solana DEXs and how many wallets traded;
- supply on Solana, with its 30-day change, saved daily by the hourly job;
- holder counts.

The [Networks page](https://stablerate.co/networks/solana) puts Solana first and shows it on one page:

- every stablecoin's supply on Solana, its change, and the share of the coin's total supply that lives there;
- 24-hour buy share and price in pools for each coin, and the most liquid stablecoin pools;
- **Exchanges vs Solana:** what 1 USDC costs in a local currency through a local stablecoin pool on Solana (cNGN, ZARP, BRZ and others), next to the cheapest exchange price from Monierate;
- the exchanges and apps that support stablecoins on Solana, checked by hand on each platform's own pages ([review](docs/networks-review.md)).

The same page switches to Ethereum, Tron, BNB Chain, Base, Arbitrum, Polygon, Avalanche and Optimism.

SOL is also priced in the converter against every local currency.

### Screenshots

![Stablecoin page: supply and demand on-chain](docs/screenshots/onchain.png)
![Crypto Fear & Greed Index](docs/screenshots/fear-greed.png)
![Stablecoin directory](docs/screenshots/stablecoins.png)
![Rates table for USDT/NGN](docs/screenshots/rates.png)

## Run it

```sh
npm install
cp .env.example .env   # add your keys
npm run dev
```

Without `MONIERATE_API_KEY`, development uses built-in sample data and shows a "Sample data" banner. Set `SAMPLE_DATA=false` to call the real APIs anyway.

`npm run dev` runs in Node and keeps the cache in memory. `npm run preview` builds the real Worker and runs it in Cloudflare's local runtime, with the database at the Hyperdrive `localConnectionString` in `wrangler.jsonc` (falls back to memory if nothing is running there).

## Data

| Source | Used for | Code |
|---|---|---|
| Monierate | Coverage (which countries and coins), live quotes per exchange, pair summaries, daily history, spreads, volatility, exchange profiles | `src/lib/server/monierate.ts` |
| CoinGecko | Stablecoin prices in USD, market cap, supply, chains, peg history | `src/lib/server/coingecko.ts` |
| `src/lib/data/stablecoins.json` | Issuer, where it's based, peg, type, backing, links (checked against issuer websites) | maintained by us |
| `src/lib/data/exchanges.json` | Exchange type, payment methods, extra FAQ | maintained by us |
| `src/content/blog/*.md` | Blog posts (front matter documented in `src/lib/server/blog.ts`) | maintained by us |

Pages only call `src/lib/server/data.ts`, which caches every upstream response (`src/lib/server/cache.ts`). On Cloudflare the cache, daily candles and every rate snapshot are saved in Neon Postgres through Hyperdrive (tables are created automatically), so each day of history is paid for once. Workers can't share a database connection between requests, so each request opens its own and closes it once the response and any background saves are done (`src/lib/server/scope.ts`, wrapped around every request in `src/hooks.server.ts`). Browsers cache pages for 60 seconds.

Cache lifetimes are in `TTL` in `src/lib/server/cache.ts`. Monierate bills per request (history per day returned), so change them with care.

## Icons

UI icons live in `src/lib/components/Icon.svelte` and social/brand icons in `src/lib/components/SocialIcon.svelte`: 24×24 outline icons (stroke 1.8, round caps) stored as SVG path strings, so no icon package ships with the site. When an icon is missing, take it from [Tabler Icons](https://tabler.io/icons) (MIT; same outline style, brand icons under `icons/outline/brand-*.svg` in the `@tabler/icons` package) rather than drawing one.

## Reviewing stablecoins

The directory lists our profiles in `src/lib/data/stablecoins.json` plus everything in CoinGecko's "stablecoins" category, which also contains coins that aren't stablecoins or no longer work. When reviewing (adding a profile, or checking that listed coins are still active and holding their peg), check each coin against these sources:

| Source | Use it for |
|---|---|
| [DeFiLlama Stablecoins](https://defillama.com/stablecoins) | Supply, peg, and tokens that have ended |
| [Pharos Stablecoin Registry](https://pharos.watch) | Project status, risk classification, and failed stablecoins (its "cemetery") |
| [CoinGecko](https://www.coingecko.com/en/categories/stablecoins) | Market prices and trading activity |
| [CoinMarketCap](https://coinmarketcap.com/view/stablecoin/) | Market capitalization and exchange listings |
| [Sharpe Terminal](https://www.sharpe.ai/stablecoins) | Peg deviation |

Only reviewed coins appear on the site: those with a full profile in `coins`, and those in `listed` (CoinGecko id, symbol, name, peg and review date, for coins without a full profile). A coin CoinGecko adds to its category stays off the site until someone reviews it and adds it to one of the two.

Listed coins also carry their backing: `type` (Fiat-backed, Crypto-backed, Synthetic, Hybrid or Commodity), `reserves` (what backs it, in a short phrase that reads as its own sentence) and `backingSource` and `backingChecked` (the page and the date it was checked; usually the coin's Pharos page). The types follow Pharos: real-world-asset coins whose reserves are cash, Treasuries, money market funds or tokenised Treasury funds are Fiat-backed; crypto-collateralised coins are Crypto-backed, including coins backed by other stablecoins; delta-neutral hedged coins are Synthetic; a real mix (credit or bonds with crypto or hedged trading) is Hybrid. A coin whose issuer does not disclose its backing is not listed: it goes in `excluded` with the reason.

A coin is listed only if it is operating. It must:

- hold its peg within 2% (Mezo USD and Alchemix alUSD were kept at 2.6 to 2.8% under by decision, 2026-12-08);
- have a live price: CoinGecko updating it within the last 7 days;
- have a working issuer website with no shutdown, sunset, wind-down or withdrawal-only notice;
- be a stablecoin itself, not a yield-bearing, rebasing, wrapped, bridged, bond, vault or investment token, nor a legacy duplicate of a listed coin;
- not be tiny and untraded (well under $1M with almost no trading).

A coin is taken off the site by adding its CoinGecko id, symbol and reason to `excluded` in `stablecoins.json` (it then disappears from the directory, comparisons and its own page). Exclude coins that:

- aren't stablecoins (exchange-only balances, yield-bearing or savings tokens, liquidity-pool shares, floating "stable assets");
- have collapsed or lost their peg with no recovery;
- were discontinued or shut down by the issuer;
- are bridged or wrapped copies of another stablecoin.

Profiles get an attestation link to the issuer's own reserve or attestation page, opened and checked by hand.

For a profiled coin CoinGecko doesn't list, the hourly cron reads its supply once a day from the contracts in `ids.contracts` (`src/lib/server/supply.ts`; chains it can read are listed there) and the site values it at the peg. `manualSupply` is the fallback until the first reading.

Taken out and not to be re-added: **NGNm** (Mento Nigerian Naira, Celo `0xE2702Bd97ee33c88c8f6f92DA3B733608aa76F71`), discontinued by Mento (removed 2026-12-08), though DeFiLlama may still list it.

Each profile also has an `ids` block: every name the coin goes by in Monierate and CoinGecko, its official website domains and its token contracts. Data from a source is joined only through these names, never by symbol. `npm run check` (and every build) fails if any name or contract belongs to two coins. A daily check confirms each name still leads to the right coin, and holds a coin's CoinGecko data if not. The report is at `/internal/identity`, and a new problem emails hello@stablerate.co. When adding a coin, fill in `ids` from the review sources and set `checked` to the date. The method is in [docs/asset-identity.md](docs/asset-identity.md).

## Fear & Greed Index

Stablerate calculates its own Crypto Fear & Greed Index from six inputs: three crypto market inputs from CoinGecko, and three stablecoin and local-market inputs from CoinGecko and Monierate. The inputs, scoring, weights (method v1.2: 20/20/20/15/15/10, one score per market), edge cases and the weights review due on **2027-06-05** are in [docs/fear-greed-index.md](docs/fear-greed-index.md). Change that document before changing the index.

**Planned, not built:** a per-market USDT Supply & Demand Index, designed on the canvas (page "Supply & Demand") and written up in [docs/supply-demand-index.md](docs/supply-demand-index.md), including the data we'd need from Monierate first.

## Networks

`/networks/solana` (and the other networks in `src/lib/networks.ts`) shows the stablecoins on one blockchain: supply, pools, local stablecoin prices against exchange prices, and the platforms that support it. The hourly cron rebuilds each network's snapshot after refreshing every coin's on-chain data, so the page reads one saved snapshot. How each figure is worked out: [docs/networks.md](docs/networks.md). Which platforms support which network is in `exchanges.json` → `networks`, from the review in [docs/networks-review.md](docs/networks-review.md).

## Supply and demand on-chain

Each stablecoin page shows DEX buying and selling over 24 hours, supply per chain and holders, from CoinGecko's on-chain data, plus daily figures Stablerate saves itself. How each figure is worked out, which pools count and what the page may claim: [docs/stablecoin-onchain.md](docs/stablecoin-onchain.md).

## Ads

Booked ads go in `src/lib/data/ads.json` (slot, brand, text, link, optional banner images in `static/ads/`, start and end dates). Slots: `sticky-header`, `sponsored-link`, `banner-home-top`, `banner-home-bottom`, `banner-converter-top`, `banner-converter-bottom`. Add `?ad=<slot>` to a page URL to preview a slot with a sample ad; the Advertise page links to each preview.

## Deploy (Cloudflare Workers)

The app runs on Cloudflare Workers with `@sveltejs/adapter-cloudflare`. `wrangler.jsonc` holds the Worker's name, Node.js compatibility and the Hyperdrive binding to the database. `npm run deploy` builds and deploys from your machine; normally Cloudflare deploys from GitHub instead.

1. **Database.** A Neon Postgres project, connected through a Hyperdrive config (Storage & databases → Postgres & MySQL) using Neon's *direct* host, without `-pooler`. Its ID is in `wrangler.jsonc`.
2. **Worker.** Workers & Pages → Create → Import a repository → this repo. Build command `npm run build`, deploy command `npx wrangler deploy` (Node version from `.node-version`). Production branch `main`; enable builds for other branches so `dev` gets a preview link.
3. **Secrets.** In the Worker, Settings → **Runtime variables and secrets** (not the Builds section, which is only used while building), add as type *Secret* (`COINGECKO_PLAN`, `ZOHO_CPAAS_HOST` and `TURNSTILE_SITE_KEY` are plain settings kept in `wrangler.jsonc`):
   - `MONIERATE_API_KEY`, `COINGECKO_API_KEY`, and `COINGECKO_PLAN` (`demo` or `pro`)
   - email for form requests (sent to `LEADS_EMAIL_TO`, default hello@stablerate.co, with Reply-To set to the sender), one of:
     - Mailgun: `MAILGUN_API_KEY`, `MAILGUN_DOMAIN` (`stablerate.co`), `MAILGUN_REGION` (`eu` for an EU account)
     - Zoho CPaaS: `ZOHO_CPAAS_API_KEY` (the agent's API key)

     Mailgun wins when both are set. Mail is sent from `Stablerate <hello@stablerate.co>` (override with `MAIL_FROM`).
   - `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` from Cloudflare Turnstile (add `stablerate.co` and the Worker's `workers.dev` host to the widget's hostnames)
   - optional: `LEADS_WEBHOOK_URL`
4. **Domain.** Worker → Settings → Domains & Routes → add `stablerate.co` (and `www`) as a custom domain.

Advertising and listing requests are emailed and also saved in the `leads` table, so none are lost if email fails:

```sql
select kind, data->>'email' as email, data, created_at from leads order by created_at desc;
```
