---
title: How Stablerate gets its rates, and why prices differ between platforms
description: Where Stablerate's stablecoin rates come from, how often they update, how the best rate, average and premium are worked out, and why the same coin has different prices on different platforms.
date: 2026-12-07
category: Guides
author: Stablerate Desk
cover: /blog/how-stablerate-gets-its-rates.jpg
coverAlt: Puzzled man with raised eyebrows beside the words Same coin, new price?
summary: Stablerate's local rates are the live buy and sell quotes of exchanges, P2P markets, fintech apps and remittance services, collected by Monierate and refreshed every 2 minutes. Prices differ between platforms because each one sets its own, based on its customers, payment methods, fees and risk.
---

**Stablerate's local stablecoin rates are the buy and sell prices that exchanges, P2P markets, fintech apps and remittance services are quoting right now, collected by Monierate and refreshed on Stablerate every 2 minutes.** Each platform's price is shown as it quotes it, side by side, so you can see who charges least to buy and who pays most when you sell.

This guide explains where each number on Stablerate comes from, how often it changes, and why one stablecoin can have several prices in the same country at the same moment.

## Where the rates come from

Stablerate uses two data sources, each for what it does best.

| Data | Source | How often Stablerate refreshes it |
|---|---|---|
| Buy and sell prices on each local platform | Monierate | Every 2 minutes |
| Market average and 24-hour and 30-day change | Monierate | Every 2 minutes |
| Mid-market exchange rate | Monierate | Every 15 minutes |
| Stablecoin price in US dollars, market cap, supply | CoinGecko | Every 10 minutes |
| Peg history, chains, issuer links | CoinGecko | Every 6 to 24 hours |

**Monierate** collects quotes from the platforms people actually use to buy and sell stablecoins in each market: crypto exchanges, P2P marketplaces, fintech apps and remittance services. Every quote carries the time the platform last updated it.

**CoinGecko** supplies the global picture of each stablecoin: its price in US dollars, how many coins are in circulation, which blockchains it runs on, and how well it has held its peg.

## How often the rates update

Local rates are refreshed **every 2 minutes**. That is often enough to follow a fast market without showing quotes that change faster than anyone could trade on them.

Because prices move through the day, the current rate always lives on the site, on the page for your pair such as [stablerate.co/USDT-NGN](/USDT-NGN). A rate copied into an article, a screenshot or a search result is already out of date within minutes.

For the longer view, each pair's [Markets](/markets) page charts its price history, the premium and the spread over time.

## How the numbers on a rate page are worked out

### Buy price and sell price

The **buy price** is what a platform charges you, in local currency, for one stablecoin. The **sell price** is what it pays you for one. If a platform only quotes one side, Stablerate shows only that side and leaves the other blank rather than guessing.

### Best place to buy and best place to sell

The **best place to buy** is the platform with the lowest buy price. The **best place to sell** is the platform with the highest sell price. They are often different platforms, and Stablerate marks each one.

### Spread

The **spread** is a platform's buy price minus its sell price: roughly what you would lose by buying and selling straight back on the same platform. It is shown only when both sides are quoted.

### Market average

The headline buy, sell and average prices for a pair come from Monierate's market rate for that pair, which combines the quotes of the platforms that contribute to it. It gives one figure for the market as a whole, while the table below shows each platform's own price.

### Reference rate and premium

Each pair is compared with a **reference rate** for the local currency:

- In Nigeria, the reference is the **official rate** of the Central Bank of Nigeria.
- Everywhere else, it is the **mid-market rate**, the midpoint between buying and selling dollars on the global currency market.

The **premium** is how far the stablecoin's market average sits above or below that reference, as a percentage. A positive premium means people are paying more for a digital dollar than the reference rate suggests.

## Why the same stablecoin has different prices

USDT is built to be worth one US dollar, but there is no single local price for it. Each platform sets its own, and several things push those prices apart:

- **Who trades there.** A platform with many sellers and few buyers will quote differently from one where buyers crowd in.
- **Payment methods.** Bank transfer, mobile money and card payments carry different costs and different risks of reversal, and platforms price that in.
- **Fees.** Some platforms build their fee into the rate instead of charging it separately, which makes their quoted price look worse but the total cost the same or better.
- **Access to dollars.** Where dollars are hard to get through banks, demand for dollar stablecoins pushes local prices above the official rate, and each platform feels that pressure differently.
- **Speed and risk.** A platform that pays out instantly or holds less risk may charge more for it.
- **Timing.** Platforms update their quotes at different moments, so in a fast market one may still show a price the others have already moved past.

This is why comparing platforms matters. The gap between the best and worst price in one market can be bigger than the fee you would ever notice. See our guide to [reading buy and sell rates](/blog/how-to-read-buy-and-sell-rates) for how to use the table.

## How Stablerate keeps the data accurate

- **Every coin is checked by identity, not by ticker.** Different coins can share a symbol, so Stablerate matches each coin to its official contracts and listings. When a source's listing stops matching, that coin's data is held back instead of shown wrong.
- **Empty quotes are treated as missing.** A platform that quotes nothing on one side is not counted as offering a price of zero.
- **Rates that disagree badly are not trusted blindly.** In the converter, if a local rate between two stablecoins is far out of line with their global prices, Stablerate uses the global price instead and records the mismatch.
- **Each quote keeps its own time.** The rates table shows when each platform last updated its price, so an old quote never passes as a fresh one.

## How to get these rates in your own app

The same real-time local stablecoin rates are available by API: per-platform prices, market averages, history and spreads. If you are building a wallet, payment app or dashboard, the [API page](/api) explains how to get access.

Run a platform that quotes stablecoin prices and want it on Stablerate? Use [List your platform](/list-your-platform).

## Frequently asked questions

### Where does Stablerate get its stablecoin rates?

Local buy and sell rates come from Monierate, which collects live quotes from exchanges, P2P marketplaces, fintech apps and remittance services in each market. Global stablecoin data, such as US dollar price, market cap and supply, comes from CoinGecko.

### How often does Stablerate update its rates?

Local stablecoin rates on Stablerate are refreshed every 2 minutes. The current rate is always on the site, because any figure copied elsewhere goes out of date within minutes.

### Why is the price of USDT different on each exchange?

Each platform sets its own price based on its mix of buyers and sellers, the payment methods it accepts, how it charges fees, how hard dollars are to get locally, and how much risk it takes on. Platforms also update their quotes at different times.

### What is the premium on Stablerate?

The premium is how far a stablecoin's market average price in local currency sits above or below a reference rate: the Central Bank of Nigeria's official rate for the naira, and the mid-market rate for other currencies. It is shown as a percentage.

### How does Stablerate pick the best rate?

The best place to buy is the platform with the lowest buy price, and the best place to sell is the platform with the highest sell price, among all the platforms quoting that pair right now.

### Is Stablerate's rate the price I will actually get?

Stablerate shows each platform's quoted price. The amount you receive can still depend on that platform's fees, limits and payment method, so check the final amount on the platform before you trade.

### Can I get Stablerate's rates by API?

Yes. Real-time local stablecoin rates, including per-platform prices, averages, history and spreads, are available by API. See the API page on Stablerate.
