# Stablerate Fear & Greed Index: methodology

The reference for how Stablerate's Crypto Fear & Greed Index is calculated. Change the index only by editing this file first, then the code, then the methodology text on the page. Record every change in the [changelog](#changelog).

**Status:** methodology v1.2 (2026-12-05), live at `/fear-and-greed`. Board: canvas page "Fear & Greed" (`Sentiment*.dc.html`). Code: [src/lib/feargreed.ts](../src/lib/feargreed.ts) (inputs, weights, scoring), [src/lib/server/feargreed.ts](../src/lib/server/feargreed.ts) (the calculation), `fearGreedRaw()` and `fearGreedIndex()` in [src/lib/server/data.ts](../src/lib/server/data.ts) (gathering the data).

**Weights review (option C) is due 2027-06-05.** See [Scheduled review](#scheduled-review-option-c-due-2027-06-05).

## What the index is

A daily score from **0 (extreme fear) to 100 (extreme greed)** for the mood of the crypto market, published by Stablerate **for each local market** (v1.2). Inputs 1–4 describe the global crypto market and are the same for every market; inputs 5 and 6 come from that market's own USDT rates. So Nigeria's and Kenya's scores share the global mood but differ where their local dollar markets are under different stress. The page and the homepage show the visitor's market by default.

- **Stablerate is the index provider.** We calculate the score from CoinGecko and Monierate data. We do not republish anyone else's index (alternative.me, CoinGecko, CNN).
- **Why our own index:** three of its inputs come from stablecoin and local-market data that only Stablerate shows. That makes it original data, which is easier to rank in search and to get cited by AI tools.
- **Credit line on the page:** "Fear & Greed Index calculated by Stablerate once a day from CoinGecko market data and Monierate local rates."

## Inputs

Six inputs, each one number per day, calculated at **00:00 UTC** from the previous UTC day's closing data.

| # | Input | Raw value | Source | High raw value means |
|---|---|---|---|---|
| 1 | Volatility | Standard deviation of Bitcoin's daily % price change over the last 30 days (Bitcoin only, decided in v1.1) | CoinGecko price history | Fear |
| 2 | Momentum | Total crypto market cap ÷ its own 30-day average − 1 | CoinGecko global market cap | Greed |
| 3 | Trading volume | Share of the last 14 days' trading volume that happened on days the market rose: volume on up days ÷ total volume | CoinGecko volume and price | Greed |
| 4 | Stablecoin dominance | Change over the last 14 days in stablecoins' share of total crypto market cap (percentage points). "Stablecoin market cap" is the sum of the 10 largest stablecoins in CoinGecko's category (they hold almost all of it). | CoinGecko | Fear |
| 5 | Local USDT premium | The market's (USDT daily close ÷ reference rate − 1) minus its own 30-day average of the same | Monierate | Fear |
| 6 | Local spreads | The market's daily average spread from Monierate's spread analysis, in % of the market rate | Monierate | Fear |

Why the formulas look like this:

- **Dominance uses the 14-day change, not the level.** Stablecoins' share of the market drifts upward over the years, so a level would slowly read as permanent fear.
- **The premium is compared with each market's own average.** Some markets (Argentina, Egypt) always carry a premium. Without this, those markets would count as permanent fear, and markets that are always calm would never count at all.
- **Inputs 5 and 6 belong to one market** (v1.2; v1.1 averaged them across markets). Each is scored against that market's own last 90 days. A market without enough history for an input simply scores on the inputs it has (see the missing-input rule), so every market that quotes USDT has a score. Which markets exist is read from Monierate coverage (`/rates/markets.json`), never hard-coded.

### What the data allows (checked against docs.monierate.com on 2026-12-05)

- **Monierate's daily history** used here starts on 2025-10-28 (the same start the Charts page uses). Inputs 5 and 6 have no values before that, so older days are scored on the other four inputs (see the missing-input rule).
- **Reference rates for input 5.** Monierate publishes no history of official rates (its `official` market returns `unsupported_market`), and its old historical-rates endpoint is deprecated. For naira we use the CBN official rate (`/providers/cbn/history`). For every other market we save Monierate's mid-market rate once a day ourselves (series `mid:<CURRENCY>` in `candles`) from launch. Each market joins input 5 once it has 30 + 90 days of saved rates.
- **Spreads for input 6.** Monierate keeps no history of buy and sell quotes; our own intraday snapshots are pruned after 3 days. So input 6 uses Monierate's spread analysis (`/index/spread-analysis`, daily, up to 365 days): the average gap between exchanges' prices and the market rate. Its unit changed in mid-2026: until then values were amounts in local currency (around 10–12 for naira, with junk days such as 1,353), since then they are percentages (around 0.15–0.5% for naira). We use only values from **2026-06-15** on and treat them as % of the market rate, dropping anything above 5% as junk (`SPREAD_PCT_FROM` and `SPREAD_MAX_PCT` in `src/lib/spread.ts`, also used by the Charts page). We save every day we fetch (series `spr:<pair>` in `candles`), so the history grows past Monierate's 365 days.
- **CoinGecko** daily points are stamped 00:00 UTC and are the close of the day before; we file them under that day. Total market cap and volume come from `/global/market_cap_chart`. If that call fails, Bitcoin's own market cap and volume stand in for the day's calculation.

## Scoring each input (0–100)

The raw values are in different units, so each one is turned into a **percentile against its own last 90 days**:

```
percentile = (days in the last 90 with a lower value + ½ × days with an equal value) ÷ 90 × 100
```

Then every input is pointed the same way, so that **0 = fear and 100 = greed**:

- High raw value means greed (momentum, volume): `score = percentile`
- High raw value means fear (volatility, dominance, premium, spreads): `score = 100 − percentile`

Why percentiles: they are always between 0 and 100, one outlier day can't swamp them, 50 always means "a normal day for this input", and they adjust on their own as markets change. Min–max scaling breaks on one outlier; z-scores aren't bounded.

## Weights (option B, since v1)

| Group | Input | Weight |
|---|---|---|
| Crypto market (60%) | Volatility | 20% |
| | Momentum | 20% |
| | Trading volume | 20% |
| Stablecoins and local markets (40%) | Stablecoin dominance | 15% |
| | Local USDT premium | 15% |
| | Local spreads | 10% |

```
index = Σ (weight × input score)        rounded to a whole number at the very end
```

Why these weights:

- **Market inputs carry 60%,** so "Fear & Greed" still means crypto market mood, which is what people search for. The stablecoin and local inputs (40%) add the angle that is ours alone.
- **Spreads get the least weight.** They are the noisiest input, and they partly count the same thing as the premium: both rise when a local market is under stress.
- **The 60/40 split is a judgement call, not a calculation.** The methodology section on the page says so openly.
- **Options considered:** A, equal weights (16.7% each). Rejected because half the score would then be local stablecoin stress, so it would no longer be a crypto mood index. C, data-driven weights. Not possible until there is history to look at; scheduled below.

## Mood bands

| Score | Mood |
|---|---|
| 0–24 | Extreme fear |
| 25–44 | Fear |
| 45–55 | Neutral |
| 56–75 | Greed |
| 76–100 | Extreme greed |

## Edge cases

- **Missing input** (an API fails, or a market has no rates that day): leave the input out and divide by the weights that remain. Example: without spreads, `index = Σ(weight × score) ÷ 0.90`. If more than two inputs are missing, don't publish a new score; keep showing the previous day's score, labelled with its date. (Code: `combine()` returns null; `computeIndex()` drops trailing days without a score.)
- **Warm-up:** an input needs 90 days of history before its percentile counts. Before launch, backfill the history from CoinGecko and Monierate's daily history. Calculate the past scores the same way and save them; they feed the charts and the mood table.
- **No smoothing** of the final score. The 14- and 30-day windows inside the inputs already smooth it.
- **Rounding:** keep full precision until the final score, then round to a whole number.
- **Saved data:** the raw inputs are kept permanently (`candles`: Monierate pair history, CBN history, `mid:*`, `spr:*`), and the index is recalculated from them every 3 hours (`fg:index:<version>` in the cache; the raw CoinGecko pull is cached 6 hours). Any day can be recalculated from these. For the review below, also export the six input scores per day (see `scores` in `computeIndex()`).
- **Publishing:** the page labels the score with the day after its last data day (the index is "updated daily at 00:00 UTC"). Bumping `METHOD_VERSION` in `src/lib/feargreed.ts` starts a fresh cache key, so a method change shows at once.

## Code sketch

```ts
const WEIGHTS = { volatility: 0.20, momentum: 0.20, volume: 0.20, dominance: 0.15, premium: 0.15, spread: 0.10 };
const GREED_WHEN_HIGH = new Set(['momentum', 'volume']); // the others are flipped

function percentile(today: number, last90: number[]) {
  const lower = last90.filter((v) => v < today).length;
  const equal = last90.filter((v) => v === today).length;
  return ((lower + equal / 2) / last90.length) * 100;
}

function fearGreed(raw: Record<string, number | null>, history: Record<string, number[]>) {
  let sum = 0, wsum = 0, missing = 0;
  for (const [k, w] of Object.entries(WEIGHTS)) {
    const v = raw[k];
    if (v == null || history[k].length < 90) { missing++; continue; }
    const p = percentile(v, history[k].slice(-90));
    sum += w * (GREED_WHEN_HIGH.has(k) ? p : 100 - p);
    wsum += w;
  }
  return missing > 2 ? null : Math.round(sum / wsum);
}
```

Worked example with sample numbers:

| Input | Percentile | Score | Weight | Contribution |
|---|---|---|---|---|
| Volatility | 92 | 8 | 20% | 1.60 |
| Momentum | 10 | 10 | 20% | 2.00 |
| Trading volume | 18 | 18 | 20% | 3.60 |
| Stablecoin dominance | 95 | 5 | 15% | 0.75 |
| Local USDT premium | 85 | 15 | 15% | 2.25 |
| Local spreads | 70 | 30 | 10% | 3.00 |
| **Index** | | | | **13.2 → 13, Extreme fear** |

## What the page may claim

- Three of the six inputs (dominance, premium, spreads) are stablecoin data. So the **mood table** ("What each mood has meant for stablecoins") must say that part of its differences comes from how the score is built. The board's wording: "Stablecoin dominance, the local premium and spreads are three of the index's six inputs, so part of these differences comes from how the score is built."
- The index describes mood. It doesn't predict prices. Every page showing it carries "For information only, not financial advice."
- SEO: titles, descriptions, structured data and `llms.txt` never contain the score. They say it is updated daily on the site (design.md, new-page checklist step 7).

## Scheduled review (option C), due 2027-06-05

Six months after this methodology was agreed, use the saved daily data (backfilled history plus live days) to check the weights. There is no "correct" index to fit them to, so this is a check that each input pulls its weight. It is not an optimisation.

1. **Correlation between inputs.** For every pair of input scores, calculate the correlation over all saved days. If two inputs correlate above about 0.8, they are measuring the same thing: lower one of them, or split one weight between the two.
2. **Inputs that do nothing.** If an input's score rarely leaves 40–60, or has almost no correlation with the final score, its weight isn't doing anything. Check its formula before changing its weight.
3. **Known events.** List the biggest market falls and rallies in the period. Check that the score dropped toward fear at each fall and rose toward greed at each rally. Where it didn't, find which input pulled the wrong way.
4. **Group balance.** Check that the stablecoin and local group (40%) isn't driving the score on its own, for example a fear reading on days the crypto market was calm.
5. **Decide.** Keep v1, or change the weights by small steps (5 points at a time). Write the decision and the numbers behind it in the changelog, bump the version, update the methodology text on the page, and recalculate past scores with the new weights so the charts stay consistent.

## Changelog

| Version | Date | Change |
|---|---|---|
| v1 | 2026-12-05 | First methodology: six inputs, percentile scoring over 90 days, option B weights (20/20/20/15/15/10). Option C review scheduled for 2027-06-05. |
| v1.2 | 2026-12-05 | One index per market: inputs 1–4 shared, inputs 5–6 from that market (v1.1 averaged them across markets, and its page listed only markets with an official-rate history, so only Nigeria). Spreads read as % of the market rate, from 2026-06-15 on, values above 5% dropped (Monierate's unit changed mid-2026). |
| v1.1 | 2026-12-05 | Built. Matched to the data that exists: volatility uses Bitcoin only; stablecoin market cap = 10 largest stablecoins; inputs 5 and 6 scored per market, then averaged; input 5 uses the CBN rate for naira and our own daily saved mid-market rate elsewhere; input 6 uses Monierate's spread analysis (no buy/sell history exists). Weights unchanged. |
