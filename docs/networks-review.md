# Network support review: Solana

Which platforms in `src/lib/data/exchanges.json` let people deposit or withdraw stablecoins on Solana. This feeds the "Platforms that support Solana" section of the Networks page (`/networks/solana`, canvas page "Networks").

Checked 2026-12-11. A platform gets a `networks.solana` entry in `exchanges.json` only when its own pages or announcements say so. Everything else stays off the list until someone checks it. Recheck every 6 months, and whenever a platform announces a network change.

## Confirmed: in exchanges.json (14)

| Platform | USDT | USDC | Deposit | Withdraw | Evidence |
|---|---|---|---|---|---|
| Kraken | Yes | Yes | Yes | Yes | [Kraken support: stablecoins](https://support.kraken.com/hc/en-us/articles/stablecoins-supported-on-kraken) |
| VALR | Yes | Yes | Yes | Yes | [VALR support: USDC on Solana](https://support.valr.com/hc/en-us/articles/10810569257628-USDC-Deposits-Withdrawals-on-Solana-Avalanche-and-Ethereum); USDT on Solana from VALR's own 2024 review post |
| Busha | Yes | Yes | Yes | Yes | [Busha docs: supported currencies](https://docs.busha.io/guides/reference/supported-currencies) (USDT-SOL, USDC-SOL) |
| Bitnob | Yes | Yes | Yes | Not stated | [Bitnob docs: supported chains](https://docs.bitnob.com/docs/stablecoins/supported-chains) |
| Breet | Yes | Yes | Yes (sell) | Not stated | [Breet help: sell crypto](https://help.breet.io/en/articles/10792483-how-do-i-use-the-sell-crypto-feature-to-convert-crypto-to-cash) |
| Grey | No (TRC20, BEP20 only) | Yes | Yes | Yes | [Grey support: networks](https://support.grey.co/en/articles/13769164-supported-deposit-and-withdrawal-networks-for-cryptocurrency) (Grey Business page) |
| nsave | Yes | Yes | Yes | Not stated | [nsave help: deposit crypto](https://intercom.help/nsave_help_center/en/articles/14837598-how-to-deposit-crypto-to-your-nsave-account-in-app). An older nsave article says USDC only; the newer ones say both |
| Defosit | Yes | — | Yes | Not stated | Its own FAQ (in exchanges.json) |
| Palremit | Yes | Yes | Yes | Not stated | Its own FAQ (in exchanges.json) |
| Quickchain | Yes | Yes | Yes | Not stated | Its own FAQ (in exchanges.json) |
| Binance, Binance P2P | Yes | Yes | Yes | Yes | [Binance announcement, Oct 2025](https://www.binance.com/en/support/announcement/detail/847572c0248e49c695ef324776d73f1c) (USDC withdrawals on Solana). USDT on Solana was reopened in Nov 2022 per news reports; recheck in the app |
| OKX P2P | Yes | Yes | Yes | Yes | [OKX press release](https://www.fintechfutures.com/press-releases/flash-news-okx-now-supports-usdt-solana-and-usdc-solana) |
| Bitget P2P | Yes | Not confirmed | Yes | Yes | [Bitget wiki](https://www.bitget.com/wiki/usdc-network) and Bitget's deposit overview (Solana listed for USDT) |

## Not on Solana (2)

| Platform | Finding |
|---|---|
| HyperFX | Swaps stablecoins on EVM chains only: Arbitrum, Base, BNB Chain, Ethereum, Polygon ([app](https://app.hyperfx.finance/)) |
| Luno | USDT on Ethereum and Tron only ([Luno guide](https://guide.luno.com/hc/articles/24503097546141)). USDC network not found |

## Closing down: removed from the site 2026-12-11 (2)

Both are in `HIDDEN_PROVIDERS` in `src/lib/server/data.ts`.

| Platform | Finding |
|---|---|
| NoOnes | Announced it closed on 22 Aug 2026 and told users to withdraw; warned funds may be flagged for sanctions after 23 Aug ([Solana Compass](https://solanacompass.com/projects/noones), citing NoOnes' X account) |
| CoinEx | Wind-down notice dated 15 Sep 2026: withdrawals open until 22 Dec 2026 ([CoinEx announcement](https://www.coinex.com/en/announcements/detail/53539656293908)). Did support USDT and USDC on Solana |

## Likely, but not confirmed on the platform's own pages (8)

Only third-party sources, or the platform's page could not be read. Check the deposit screen in each app.

| Platform | What was found |
|---|---|
| Bybit | Widely reported support; a Nov 2022 suspension was later lifted. Bybit's status page timed out |
| Coinbase | USDC on Solana is widely used; Coinbase's help page refused automated reading (403). USDT on Solana not found |
| Gate | Gate's guide explains choosing Solana for USDT; no network list for USDC |
| HTX | A third-party 2026 review lists Solana for USDT |
| Bitstamp | Third-party: USDC on Solana since Sep 2025. USDT not found |
| Quidax | Circle's partner page lists Solana for Quidax |
| Blockroll | Third-party: USDC and USDT on Solana; a Stellar Community Fund page says Stellar instead |
| LINK (linkio) | Its FAQ says it "works on Stellar, Polygon, Solana and Base", without naming which coins |

## No information found (18)

Accrue, AltCoinTrader, Boundlesspay, Cedar Money, Divest, Doux, FastForex, Fivewest, Jackocoins, Mavapay, Ovex, Remitano, Ridima, Senjaropay, Spenda, Tapnob, Textile, Volume. Their websites don't list deposit networks, or couldn't be read. Ask them directly (the List your platform form is a natural place), or check in their apps.

## Not applicable (2)

CBN (official rate, not a platform) and Blockradar (hidden from the site).
