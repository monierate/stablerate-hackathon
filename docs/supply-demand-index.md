# Stablerate USDT Supply & Demand Index: design (not built)

**Status:** design only, 2026-12-05. **Nothing here is built.** The page is drawn on the design canvas (page "Supply & Demand", boards `Demand*.dc.html`) with sample data. Several inputs assume data we don't have yet; they are marked **[needs data]**. Come back to this document before building anything.

Related: [fear-greed-index.md](fear-greed-index.md). See [How it fits with Fear & Greed](#how-it-fits-with-fear--greed) before building; the two overlap today.

## The question it answers

"Is USDT scarce or plentiful in my country right now?" A daily score per local market from **0 (plenty of USDT: sellers outnumber buyers)** to **100 (USDT is scarce: buyers outnumber sellers)**, with 50 meaning balanced.

Why it matters to visitors: when USDT is scarce, buyers pay more above the official rate and spreads widen; when it is plentiful, it's a better time to buy and a worse time to sell. Nobody else publishes this per market, so it's original data for search, citations and the API.

## Bands

| Score | Label | Meaning |
|---|---|---|
| 0–24 | Heavy supply | Many more sellers than buyers. USDT is cheap to buy. |
| 25–44 | More sellers | Supply runs ahead of demand. |
| 45–55 | Balanced | Buyers and sellers roughly even. |
| 56–75 | More buyers | Demand runs ahead of supply. Prices drift up. |
| 76–100 | Heavy demand | USDT is scarce. Premiums and spreads widen. |

Colours follow the site rule (never red/green): supply side in blue (`--chart-buy`), demand side in orange (`--chart-sell`), neutral grey between.

## Inputs (per market)

Each input is one number per day for one market (USDT against the local currency), scored 0–100 against that market's own last 90 days (percentile, as in the Fear & Greed method), pointed so that **high = demand > supply**.

| # | Input | Raw daily value | Source | Weight | Data today |
|---|---|---|---|---|---|
| 1 | Order flow | Buy volume ÷ (buy + sell volume), USDT traded over the last 7 days across exchanges and P2P desks | Monierate | 25% | **[needs data]** trade volumes by side |
| 2 | Order book depth | USDT offered for sale within 1% of the market rate ÷ local currency bid for USDT within 1%, inverted (thin offers = scarce) | Monierate | 15% | **[needs data]** order books or ad depth |
| 3 | Premium | USDT price over the official (or mid-market) rate, minus its own 30-day average | Monierate | 20% | Available: Nigeria (CBN); other markets once our saved mid-market rates are 120 days old |
| 4 | Buyers chasing | 7-day change in the average buy price minus 7-day change in the average sell price | Monierate | 10% | Available from history; Monierate keeps no buy/sell history, so we would start saving daily averages ourselves |
| 5 | Spread | Average spread as % of the market rate (`src/lib/spread.ts`) | Monierate | 10% | Available (since 2026-06-15) |
| 6 | Sell-side liquidity | Share of exchanges quoting a sell price (0 means no sell quote), inverted | Monierate | 10% | Available live; history must be saved daily (snapshots are pruned after 3 days) |
| 7 | Global stablecoin issuance | 30-day change in total stablecoin supply, inverted (net minting = more supply) | CoinGecko | 10% | Available |

Weights: order flow and depth together 40% because they measure quantities directly; price-based signals (3–6) 50%; global supply 10% as background. Like Fear & Greed, these are a judgement call to state openly, with a review once there is history (see [Before building](#before-building)).

Formula and rules (same as Fear & Greed): `index = Σ(weight × input score) ÷ Σ(weights of inputs present)`; more than two inputs missing → no score that day, keep the previous one with its date; round only at the end.

## What the page shows (board)

1. Heading "USDT Supply & Demand Index", market picker (per market), range buttons 30D / 90D / 1Y / All.
2. **Today:** gauge with score and label, "More buyers for 6 days in a row", yesterday / last week / last month.
3. **Headline figures:** buy volume and sell volume (24h), buy/sell ratio, premium over the official rate, order book depth (USDT within 1%), exchanges quoting a sell price.
4. **What's driving it today:** each input's score today as a bar, with its weight and how much it adds to the score.
5. **Timeline:** the index, daily buy and sell volume (bars), and the premium, on one time axis with a shared crosshair (the Fear & Greed `StackedTimeline` component would need a bar pane).
6. **Across markets:** every market's score and label, premium, buy/sell ratio, 7-day change and trend. "Where USDT is scarcest" sorted by score.
7. How to read it, how we calculate it (inputs, sources, weights, which need data), FAQ, source line.

SEO (when built): no live score in titles, descriptions, structured data or `llms.txt`; live blocks in `data-nosnippet`.

## Data to ask Monierate for

1. **Daily traded volume per pair, split by side** (USDT bought vs sold), across the exchanges and P2P desks they track. Even counts of trades or completed P2P orders would do. This is the single most important input.
2. **Order book or ad depth** per pair: USDT on offer and local currency bid within 1% (or 2%) of the market rate, at least a daily snapshot.
3. **Daily average buy and sell prices per pair** (history), so input 4 doesn't have to wait for our own saved history.
4. **Official-rate history** for markets other than Nigeria (or a mid-market history), for input 3.
5. Confirmation of the spread analysis unit and the date it became a percentage.

Without 1 and 2, the index can still be built from inputs 3–7 as a "USDT demand pressure" index (price signals only). If built that way, say so on the page and don't call it supply and demand.

## How it fits with Fear & Greed

Fear & Greed v1.2 already uses each market's premium and spreads (inputs 5 and 6 there). With this index live, the clean split is:

- **Fear & Greed:** global crypto mood only (volatility, momentum, volume, stablecoin dominance). Drop the local inputs, so its mood table measures a real relationship.
- **Supply & Demand:** the local dollar market, per country. Show the Fear & Greed score as context on this page.

That changes the Fear & Greed method (a v2), so decide it together with building this.

## Before building

- Get answers on [Data to ask Monierate for](#data-to-ask-monierate-for); decide the name (supply & demand vs demand pressure) from what data exists.
- Start saving the daily series we'd need ourselves now (average buy and sell price, share of exchanges quoting a sell price), so history exists by launch.
- Decide the Fear & Greed split above.
- Schedule a weights review six months after launch, as for Fear & Greed.
- Follow design.md's new-page checklist and keep the board as the spec.
