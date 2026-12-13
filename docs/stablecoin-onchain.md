# Stablecoin supply and demand on-chain

**Status:** built 2026-12-06. The section is on every stablecoin page (`/stablecoins/<symbol>`), under "Buy on a DEX". The boards are on the design canvas, page "Stablecoins" (`Stablecoin*.dc.html`), and they are the spec.

Code: `onchain()` in `src/lib/server/data.ts`; the endpoints are `tokenPools`, `tokenInfo` and `tokenHolders` in `src/lib/server/coingecko.ts`; the UI is in `src/routes/stablecoins/[symbol]/+page.svelte` (`oc`).

Related: [supply-demand-index.md](supply-demand-index.md) is the per-country USDT index (designed, not built). The two answer different questions:

- **This section:** what's happening to one coin worldwide, on decentralised exchanges and on-chain.
- **That index:** whether USDT is scarce in one country, measured on P2P desks and local exchanges.

DEX data can't stand in for the per-country index, because DEX trading has no country and is mostly one stablecoin swapped for another.

## The question it answers

"Is this coin being bought or sold on-chain right now, and is its supply growing?" It's for one coin, worldwide, on decentralised exchanges (DEXes).

## What the section shows

| Block | Figure | How it's worked out |
|---|---|---|
| Buy pressure · 24H | Share of DEX trades that bought the coin, with counts | Sum of buys and sells across the coin's pools (see [Pools counted](#pools-counted)), counted from the coin's side. "More buying" at 52% or more, "More selling" at 48% or less, otherwise "Balanced". |
| Wallets · 24H | Wallets that bought vs sold | Sum of each pool's unique buyers and sellers, from the coin's side. A wallet trading in two pools counts twice. If no pool reports wallets, it shows "—". |
| Supply · 30 days | % change in supply, US dollars created or destroyed, and the 7-day change | CoinGecko `market_chart` (30 days): supply = market cap ÷ price on each day. Dollars = supply change × today's price. |
| Holders | Wallets holding the coin, and the 30-day change | GeckoTerminal `holders_chart` (`days=30`, paid plan, beta), summed over the chains that return it. A wallet on two chains counts twice. If no chain returns it, it shows "—". |
| Buy share by day | Daily buy share over up to 90 days, with a dashed 50% line | From our own saved daily figures (see [History we save](#history-we-save)). Until two days are saved, it shows the date saving started. |
| Supply by chain | The coin's US dollar value on each chain, its share of the total, and the 30-day change (change on desktop only) | GeckoTerminal token data `normalized_total_supply` per chain × the coin's price. The 30-day change comes from our saved copies, so it reads "—" until 30 days are saved. |
| By pool, last 24 hours | The 5 busiest pools by 24h volume: bought, sold, buy share, price in pool, and difference from 1:1 | Price in pool = 1 coin in the other token, shown only when the other token is a stablecoin with the same peg (from `stablecoins.json`). Below 1 means the coin is being sold into the pool. |

The whole section is wrapped in `data-nosnippet`, so no live figures go into search snippets.

## Pools counted

- **Which pools:** the top 20 pools (GeckoTerminal's default sort, liquidity and volume) on each of the coin's chains in `DEX_NETWORKS`. These are the same cached responses as the "Buy on a DEX" table (`cg:pools2:<network>:<address>`, 30 minutes). If fewer than 10 of a full page of 20 pair two listed tokens, the top 20 by 24h volume are added (`sort=h24_volume_usd_desc`, `coinPools` in `data.ts`). On 2026-12-13 scam tokens with false liquidity filled 19 of the 20 places for USDC on Solana.
- **Listed tokens only:** both tokens must be listed on CoinGecko. This is the same rule as the DEX table; pools against unlisted tokens are often fake.
- **No volume minimum:** unlike the DEX table, there is no $50k volume floor.
- **Pools of three or more tokens are skipped** (they have a `quote_tokens` relationship, e.g. Curve 3pool). Their buy and sell counts aren't from the coin's side.
- **Direction:** GeckoTerminal counts buys and sells of the pool's **base** token. When the coin is the quote token, buys and sells are swapped. For example, in "WETH / USDT" a buy is a USDT sell. Buyers and sellers are swapped the same way.

## History we save

CoinGecko keeps only 24-hour totals, so Stablerate saves daily copies in the `candles` table:

| Series | Fields | Contents |
|---|---|---|
| `oc:<SYMBOL>` | open = bought, high = sold, low = buyers, close = sellers | 0 when wallets aren't reported |
| `oc:<SYMBOL>:<network>` | close = tokens on that chain | Supply on one chain |

A copy is written whenever the section's cache refreshes (every 30 minutes, cache key `oc:<SYMBOL>:v1`), and the last write of the day stands.

So no day is missed, the Worker refreshes every coin hourly at :50 UTC (`triggers.crons` in `wrangler.jsonc`). The 23:50 run closes each day, so a day's figure is close to the 24 hours ending at midnight UTC.

How the cron is wired:

- The Cloudflare adapter only builds a `fetch` handler. `scripts/add-cron.js` runs after `vite build` and wraps it in `cron.js` with a `scheduled()` handler.
- `scheduled()` posts to `/internal/onchain-refresh` (which calls `refreshOnchainAll()` in `data.ts`) through the same Worker.
- The request carries a token that exists only inside the running Worker; anyone else gets a 404. The token is made on the first scheduled run, not when the Worker loads: Cloudflare refuses random values at load time and rejects the deploy (error 10021).
- The build command must stay `npm run build`, not a bare `vite build`, or the cron handler is left out.

Cron runs show in the Worker's logs as `[cron] on-chain refresh`.

## Data and plan

| Endpoint | Plan | Use |
|---|---|---|
| `/onchain/networks/{n}/tokens/{a}/pools` | Free | Buys, sells, buyers, sellers, volume, price in pool |
| `/onchain/networks/{n}/tokens/{a}` | Free | Supply on that chain |
| `/onchain/networks/{n}/tokens/{a}/holders_chart` | Paid (Analyst and up), beta | Holders. Only called on a paid plan (`paidPlan()`). |
| `/coins/{id}/market_chart?days=30` | Free | Total supply change |

What we looked at and didn't use:

- **Top traders:** CoinGecko excludes stablecoins.
- **Token trades and trades by range:** paid, and they need paging through thousands of trades a day. Counts give the same picture for the cost of the calls we already make.
- **Pool token balances:** this was the "pool balance" idea, i.e. a pool filling up with the coin. The pools API doesn't return token balances (checked 2026-12-06), so price in pool stands in for it.

Cost per coin per 30 minutes is at most 9 chains × (pools + token info + holders), all cached. Token info and holders are cached for 6 hours.

## What the page may claim

- It's DEX activity only. Centralised exchanges and P2P desks aren't included.
- Most DEX volume is one stablecoin swapped for another. A USDT buy can be a move out of USDC, not new demand for dollars.
- Trade counts include bots. Wallets are counted per pool, and holders per chain.
- It's not an index or a score. It shows the figures as they are.

The footnote on the page says all of this.

## Changelog

- **2026-12-06:** first version. Boards first, then built.
- **2026-12-06:** hourly cron refresh, so days nobody visits aren't missed.
