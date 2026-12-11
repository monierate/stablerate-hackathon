# Networks page

`/networks/<network>` shows the stablecoins on one blockchain. Solana opens first (`/networks` redirects there). The networks, their CoinGecko platform ids and their GeckoTerminal ids are in `src/lib/networks.ts`. The page is built from the canvas page "Networks". The code is `buildNetwork` and `networkPage` in `src/lib/server/data.ts`.

## Where the figures come from

The hourly cron (`/internal/onchain-refresh`) refreshes every coin's on-chain data (`refreshOnchainAll`), then rebuilds each network's snapshot (`refreshNetworksAll`). The snapshot is saved under `net:<network>:v1`. The page reads that copy, and builds one itself only when none is younger than 2 hours. Exchange prices and platform quotes are added on each request from the usual 2-minute rate cache.

Only coins with a full profile in `stablecoins.json` count, through the token contract recorded for that network in `ids.contracts`. Coins are never matched by symbol (see docs/asset-identity.md).

| Figure | How |
|---|---|
| Stablecoin supply | Each coin's total supply on the network (CoinGecko on-chain token info), times its CoinGecko price (or its peg value when CoinGecko has no price), summed |
| Change | The same total from the daily copies the cron saves per coin and chain (`oc:<SYMBOL>:<network>`), today against 30 days ago. While fewer than 30 days are saved, against the first saved day; the label then gives the number of days. Coins with no saved days count in today's total but not in the change or the chart |
| Share of all stablecoins | Network supply ÷ the market cap of every reviewed stablecoin on CoinGecko. Not shown if it would come out above 100% |
| DEX volume · 24H | 24-hour volume of every pool found for the network's stablecoins whose tokens are both listed on CoinGecko, each pool counted once. Only each coin's top pools come back from the API, so this undercounts small pools |
| Share of coin's supply | The coin's supply on the network ÷ its market cap |
| Buy share · 24H | Trades that bought the coin ÷ all its trades, in its pools on this network, counted from the coin's side (the same rule as the stablecoin page, docs/stablecoin-onchain.md) |
| Price in pools | 1 coin in another stablecoin with the same peg, in the busiest such pool on this network |
| Exchanges vs network | For a local-currency stablecoin (cNGN, ZARP, BRZ…): its deepest pool against USDC with at least $50K liquidity gives how many of it 1 USDC buys. The coin is 1:1 with its currency, so that is the on-chain price of 1 USDC in the currency. It is shown next to the cheapest exchange buy price for USDC in that currency (Monierate). A row whose gap is over 20% is left out, as that pool isn't a usable price |
| Top stablecoin pools | Pools with both tokens listed on CoinGecko and at least $50K traded in 24 hours, by liquidity, top 5 |
| Platforms | `exchanges.json` → `networks.<network>`: coins, deposit and withdraw (null when the platform's page doesn't say), the source page and the check date. Best price is the platform's cheapest buy price for USDT or USDC in the visitor's currency. The review and the platforms still to check are in docs/networks-review.md |

## What the page may claim

The figures cover reviewed coins only, so supply on a network is a floor, not every token on the chain. Exchange and DEX prices are for 1 USDC: a large trade gets a worse price on a DEX than the pool price shown. Platform support comes from each platform's own pages on the date shown, and platforms change networks without notice, so the page tells people to check before sending.
