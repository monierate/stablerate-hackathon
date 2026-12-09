---
title: "Stablecoin price API: how to get real-time USDT and USDC rates in local currencies"
description: How to get the real-time stablecoin price data behind Stablerate by API, including USDT, USDC and other stablecoins against local currencies, per exchange, with history, spreads and global market data. Which API to use, example requests and how to start free.
date: 2026-12-07
category: Guides
author: Stablerate Desk
cover: /blog/stablecoin-price-api.jpg
coverAlt: Smiling man with crossed arms beside an API request for USDT/NGN providers and the words Rates API, real-time
summary: The stablecoin prices on Stablerate come from two APIs. Monierate gives real-time USDT, USDC and other stablecoin rates against local currencies, per exchange, with history. CoinGecko gives global data such as US dollar price, market cap and supply. Both can be started free.
---

**To get real-time stablecoin prices in local currencies by API, use the Monierate API, the same source behind every local rate on Stablerate.** It returns USDT, USDC and other stablecoin prices against local currencies, for each exchange, P2P market and fintech app, along with market averages, history, spreads and volatility. For global stablecoin data, such as price in US dollars, market cap and supply, add the CoinGecko API.

Stablerate doesn't run its own API yet. It is built on these two, so signing up with them gives your app the same data you see on the site. The [API page](/api) has the sign-up links and plans for both.

## Which API do you need?

| You want | Use | Example |
|---|---|---|
| A stablecoin's price in a local currency | Monierate | What does USDT cost in naira, cedi or rand right now? |
| Each exchange's buy and sell price | Monierate | Which platform pays most for USDC in Kenya? |
| Price history, spreads and volatility for a local pair | Monierate | How has USDT/NGN moved over the last 90 days? |
| Official, mid-market and parallel exchange rates | Monierate | How far does the street rate sit above the official one? |
| A stablecoin's price in US dollars and its peg | CoinGecko | Is USDC trading at $1.00? |
| Market cap, supply and chains | CoinGecko | How much USDT is in circulation? |
| On-chain DEX pools and trades | CoinGecko | Where is a stablecoin traded on-chain? |

Many apps only need Monierate. Add CoinGecko when you also want the global picture.

## What the Monierate API gives you

Monierate collects live buy and sell quotes from more than 90 banks, fintechs and crypto exchanges, across the local markets it covers. Its API includes:

- **Stablecoin pairs** such as USDT/NGN or USDC/KES, priced the way people actually trade them.
- **Per-platform rates:** each exchange's buy price, sell price and spread for a pair, with the time it was last updated.
- **Market averages:** one rate for each pair, with 24-hour and 30-day change.
- **Official, mid-market and parallel rates** for local currencies.
- **History:** daily candles for each pair and each platform.
- **Analytics:** volatility, spread analysis, and platform-by-platform comparisons over time.


### Example: every platform's USDT price in naira

```bash
curl https://api.monierate.com/core/pairs/usdtngn/providers \
  -H "api_key: YOUR_API_KEY"
```

The response lists each platform with its buy rate, sell rate, spread and last update time. Swap `usdtngn` for any pair in `markets.json`, such as `usdckes` or `usdtghs`.

### Example: which pairs are available

```bash
curl https://api.monierate.com/core/rates/markets.json
```

This one needs no key. Read your list of pairs from it instead of hard-coding one, since Monierate adds markets over time.

The full reference is in the [Monierate API docs](https://docs.monierate.com).

## What the CoinGecko API gives you

CoinGecko covers stablecoins as global assets:

- **Market data:** price in US dollars, market cap, trading volume and circulating supply.
- **Long history:** daily price data going back years, which shows how well a coin has held its peg.
- **Categories:** ready-made lists, such as every stablecoin.
- **On-chain DEX data:** pools, tokens and trades across hundreds of networks, from GeckoTerminal.

Example, the market data of every stablecoin:

```bash
curl "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&category=stablecoins" \
  -H "x-cg-demo-api-key: YOUR_API_KEY"
```

## How to get started for free

1. **Monierate:** sign up for a free API key. New accounts get free credit and pay as they go, with no card needed. Monthly plans are there for higher volumes.
2. **CoinGecko:** sign up for the free Demo plan. Paid plans raise the limits.
3. **Make your first request** with one of the examples above.
4. **Cache the results.** Stablerate refreshes local rates every 2 minutes, which is a sensible rate for most apps and keeps your request count down.

Plans and prices are set by each provider and change from time to time. The [API page](/api) lists the current ones, with links to sign up.

## Tips for building with stablecoin rates

- **Show the time of each quote.** Local rates move through the day, and users should know how fresh a price is.
- **Treat a zero as missing.** A platform that quotes only one side may return zero on the other.
- **Match coins by identity, not ticker.** Different tokens can share a symbol. Use CoinGecko ids or contract addresses to be sure you have the right coin.
- **Keep your own history** if you need data at a finer grain than the daily candles.
- **Credit your sources** where your terms with each provider ask you to.

## Frequently asked questions

### Is there an API for stablecoin prices in local currencies?

Yes. The Monierate API returns real-time USDT, USDC and other stablecoin prices against local currencies, for each exchange, P2P market and fintech app, with history, spreads and volatility. It is the source behind Stablerate's local rates.

### Does Stablerate have its own API?

Not yet. Stablerate's data comes from Monierate and CoinGecko, so the quickest way to get the same data is a key from each provider. Stablerate's API page has the links.

### What is the best API for the USDT to naira rate?

The Monierate API gives the USDT to naira rate for every platform that quotes it, plus the market average, history and the official and parallel naira rates. Request the `usdtngn` pair.

### Can I get stablecoin prices by API for free?

Yes. Monierate gives free credit when you sign up and then charges per request, and CoinGecko has a free Demo plan.

### Do I need both Monierate and CoinGecko?

Only if you need both kinds of data. Use Monierate for local-currency prices and CoinGecko for global market data such as US dollar price, market cap and supply.

### How often should my app refresh stablecoin rates?

Every one to five minutes suits most apps. Stablerate refreshes local rates every 2 minutes.

### Where can I see the data before I build with it?

On Stablerate. Every pair page shows the same per-platform rates, market average and history you get from the API.
