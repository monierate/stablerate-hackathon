---
title: What is Stablerate's Crypto Fear & Greed Index, and how is it calculated?
description: Stablerate's Crypto Fear & Greed Index scores market mood from 0 to 100 for each local market, using six inputs, from Bitcoin volatility to local USDT premiums. Here is how it works and how to read it.
date: 2026-12-07
category: Guides
author: Stablerate Desk
cover: /blog/what-is-the-fear-and-greed-index.jpg
coverAlt: A worried man holding his head labelled Fear, next to an excited man labelled Greed
summary: The Crypto Fear & Greed Index is a daily score from 0 (extreme fear) to 100 (extreme greed), calculated by Stablerate for each local market from six inputs. Three come from the global crypto market, and three from stablecoins and local dollar markets, so each country gets its own reading.
---

**Stablerate's Crypto Fear & Greed Index is a daily score from 0 to 100 that measures the mood of the crypto market, where 0 is extreme fear and 100 is extreme greed.** Stablerate calculates it once a day for each local market, from six inputs: three that describe the global crypto market and three that come from stablecoins and that market's own USDT rates.

That last part is what makes it different. Most fear and greed indexes give one number for the whole world. Stablerate's gives each market its own reading, because a market where people are rushing into dollar stablecoins is under different stress from one where the local dollar market is calm.

Today's score for your market is on the [Fear & Greed page](/fear-and-greed), updated daily.

## How to read the score

| Score | Mood | What it usually means |
|---|---|---|
| 0 to 24 | Extreme fear | Prices falling, volatility high, money moving into stablecoins, local dollar markets under stress |
| 25 to 44 | Fear | More caution than usual |
| 45 to 55 | Neutral | A normal day for most inputs |
| 56 to 75 | Greed | Prices rising, more buying than usual |
| 76 to 100 | Extreme greed | Strong rally, heavy buying, calm stablecoin markets |

The score describes mood. It does not predict prices, and it is not a signal to buy or sell.

## The six inputs

Each input is one number per day, calculated from the previous day's closing data.

| Input | What it measures | Source | Weight | Higher value means |
|---|---|---|---|---|
| Volatility | How much Bitcoin's price has swung day to day over the last 30 days | CoinGecko | 20% | Fear |
| Momentum | Total crypto market cap compared with its own 30-day average | CoinGecko | 20% | Greed |
| Trading volume | How much of the last 14 days' trading happened on days the market rose | CoinGecko | 20% | Greed |
| Stablecoin dominance | The 14-day change in stablecoins' share of the whole crypto market | CoinGecko | 15% | Fear |
| Local USDT premium | How far USDT's local price sits above the reference rate, compared with that market's own 30-day average | Monierate | 15% | Fear |
| Local spreads | The gap between platforms' prices and the market rate in that market | Monierate | 10% | Fear |

The first three are shared by every market. The last two come from each market's own USDT rates, which is why scores differ from one country to the next.

### Why these inputs

- **Volatility, momentum and volume** are the classic measures of market mood. Sharp swings and falling prices mean fear; steady gains on rising volume mean greed.
- **Stablecoin dominance** rises when people sell crypto and park the money in stablecoins, a sign of fear. The index uses its change over 14 days rather than its level, because stablecoins' share of the market drifts up over the years.
- **The local USDT premium** jumps when people in a market rush to get dollars. It is compared with each market's own normal level, since some markets always carry a premium.
- **Local spreads** widen when platforms price in more risk or trading thins out.

## How the score is calculated

The six inputs are in different units, so each is first turned into a score from 0 to 100 by comparing today's value with its own last 90 days:

1. **Rank today against the last 90 days.** If today's volatility is higher than on 80 of the last 90 days, it sits at the 89th percentile or so.
2. **Point every input the same way.** For inputs where a high value means greed (momentum, volume), the score is the percentile. For inputs where a high value means fear (volatility, dominance, premium, spreads), the score is 100 minus the percentile.
3. **Weight and add.** Each input score is multiplied by its weight, and the results are added together and rounded to a whole number.

A score of 50 on any input means "a normal day for this input". Using percentiles means one extreme day can't swamp the index, and the score adjusts on its own as markets change.

### A worked example

These numbers are made up to show the maths:

| Input | Input score | Weight | Contribution |
|---|---|---|---|
| Volatility | 8 | 20% | 1.6 |
| Momentum | 10 | 20% | 2.0 |
| Trading volume | 18 | 20% | 3.6 |
| Stablecoin dominance | 5 | 15% | 0.75 |
| Local USDT premium | 15 | 15% | 2.25 |
| Local spreads | 30 | 10% | 3.0 |
| **Index** | | | **13.2, rounded to 13: Extreme fear** |

If an input is missing for a day, it is left out and the others are reweighted to make up 100%. If more than two are missing, no new score is published, and the page keeps showing the last one with its date.

## Why the weights are 60/40

The three crypto market inputs carry 60% of the score, so "fear and greed" still means crypto market mood, which is what most people want to know. The three stablecoin and local inputs carry 40%, adding the view of local dollar markets that only Stablerate's data can give.

Spreads get the smallest weight because they are the noisiest input, and they partly overlap with the premium: both rise when a local market is under stress.

The 60/40 split is a judgement call, not a calculation, and Stablerate says so openly. The weights are due for a data-based review in June 2027, and any change will be published with the method.

## What's on the Fear & Greed page

- **Today's score and mood** for your market, which you can switch with the market picker.
- **The figures behind it**, such as stablecoin dominance and your market's USDT premium, so you can see what is driving the reading.
- **The history** of the index over time.
- **What each mood has meant for stablecoins**: how stablecoin supply, dominance, the local premium and spreads behaved on days in each mood band. Three of the six inputs are stablecoin data, so part of those differences comes from how the score is built.
- **The full method**, published on the page.

## How Stablerate's index differs from other fear and greed indexes

- **It is calculated by Stablerate.** It is not a copy of anyone else's index.
- **It has a score for each market.** Global inputs are shared, and local inputs come from each market's own stablecoin rates.
- **It includes stablecoin data.** Dominance, the local USDT premium and spreads show where money is hiding and how hard people are reaching for dollars.
- **Its method is public**, including the weights and how each input is scored.

## Frequently asked questions

### What is the Crypto Fear & Greed Index?

It is a daily score from 0 to 100 that measures the mood of the crypto market. A score near 0 means extreme fear, and a score near 100 means extreme greed. Stablerate's version is calculated for each local market from six inputs.

### How is Stablerate's Fear & Greed Index calculated?

Each of six inputs (Bitcoin volatility, market momentum, trading volume, stablecoin dominance, the local USDT premium and local spreads) is scored from 0 to 100 against its own last 90 days. The scores are then weighted 20%, 20%, 20%, 15%, 15% and 10% and added together.

### How often is the Fear & Greed Index updated?

Once a day, at 00:00 UTC, using the previous day's closing data. Today's score for each market is on Stablerate's Fear & Greed page.

### Why does my country have a different score?

Three inputs come from the global crypto market and are the same everywhere. The local USDT premium and local spreads come from each market's own stablecoin rates, so a market where people are rushing into dollars will show more fear than a calm one.

### What does extreme fear mean?

A score from 0 to 24. It usually means prices are falling, volatility is high, money is moving into stablecoins and local dollar markets are under stress.

### Is the Fear & Greed Index a buy or sell signal?

No. It describes the market's mood, not where prices will go next. It is for information only and is not financial advice.

### Where does the data come from?

Global crypto market and stablecoin data come from CoinGecko. Local USDT rates, premiums and spreads come from Monierate. Stablerate calculates the index itself.
