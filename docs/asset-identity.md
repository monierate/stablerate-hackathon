# Asset identity: one coin, many names

**Status:** built 2026-12-07. Registry: `src/lib/data/stablecoins.json` (`ids` on each coin) and `src/lib/data/crypto.json`. Resolver: `src/lib/identity.ts`. Daily check: `src/lib/server/identity.ts`, run by the cron through `/internal/identity-check`. Report: `/internal/identity`. Build-time check: `scripts/check-assets.js`.

## The problem

Every coin and currency has several names, and each data source uses its own:

| Asset | Our symbol | We show | Monierate | CoinGecko id | CoinGecko symbol |
|---|---|---|---|---|---|
| Compliant Naira | `CNGN` | cNGN | `CNGN`, inside pair codes like `usdtcngn` and `cngnusdt` | `compliant-naira` | `cngn` |
| Ethena USDe | `USDE` | USDe | (not quoted) | `ethena-usde` | `usde` |
| Tether | `USDT` | USDT | `USDT` | `tether` | `usdt` |
| Bitcoin | `BTC` | BTC | `BTC`, `btcngn` | `bitcoin` | `btc` |
| Nigerian naira | `NGN` | NGN | `NGN` | `ngn` (as a currency) | — |

Like a person who answers to a first name, a nickname and a surname, every one of these names must lead to the same coin, and **only** to that coin.

Today the code joins the sources in several places, and some of those joins guess:

1. **CoinGecko data is matched by symbol when the coin has no id** (`matchMarket` in `src/lib/server/data.ts`). cNGN had no id in `stablecoins.json`, so the Stablecoins page matched it by the symbol "CNGN", while the converter, which used ids only, found nothing. If CoinGecko ever lists a second token with the same symbol, the larger one wins silently. Small coins such as `U`, `USDG`, `OUSD` and `GHO` are the most at risk.
2. **Monierate pair codes are split by guessing** (`splitTicker` / `stableBase`). The code tries the longest known stablecoin symbol at the start of `usdtngn`, and otherwise takes the first four letters. That gives `btcngn` → `BTCN` + `GN`, which is wrong. It works today only because BTC pairs are handled on a separate path. Worse, codes are glued together with no separator, so some read two ways: `usdcngn` is USDC + NGN or USD + cNGN; `eurcngn`, `usdtusd` and `usdgousd` likewise.
3. **Coins outside our maintained list are keyed by symbol** (`stablecoinDirectory`). Two CoinGecko tokens with the same symbol become one row; the second is dropped.
4. **The same matching rules are written several times:** `coinImages`, `coingeckoIds`, the stablecoin pages, the converter and the on-chain refresh each match coins in their own way.
5. **Nothing checks a match.** When a CoinGecko id is right today but its listing later changes, or a symbol starts pointing elsewhere, nothing notices.

## The design

Three parts: **one registry** holding every name of every asset, **one resolver** that is the only code allowed to turn a source's name into an asset, and **checks** that prove each name still leads to the right asset.

### 1. The registry: every name, in one place

Each profiled stablecoin in `src/lib/data/stablecoins.json` gets an `ids` block. The crypto the converter offers moves from `CRYPTO` in `src/lib/currencies.ts` into a matching `src/lib/data/crypto.json`.

```json
{
  "symbol": "CNGN",
  "display": "cNGN",
  "name": "Compliant Naira",
  "website": "https://cngn.co",
  "ids": {
    "monierate": ["CNGN"],
    "coingecko": "compliant-naira",
    "symbols": ["CNGN"],
    "contracts": {
      "ethereum": "0x17cdb2a01e7a34cbb3dd4b83260b05d0274c8dab",
      "base": "0xc930784d6e14e2fc2a1f49be1068dc40f24762d3",
      "binance-smart-chain": "0xa8aea66b361a8d53e8865c62d142167af28af058",
      "solana": "3jiqwBQVRC5zRwHyqvnkQurebJ5RNxg3F5fXMwaxgkv8",
      "polygon-pos": "0x52828daa48c1a9a06f37500882b42daf0be04c3b",
      "celo": "0xf6829d7393dae24509eb1e52ee8e572e2e271a4f",
      "lisk": "0xc7ab2c35ea37236e644c24a4e4a1911c082887c0"
    },
    "domains": ["cngn.co"],
    "checked": "2026-12-07"
  }
}
```

- **`symbol`** stays our own key: it's in addresses (`/stablecoins/cngn`, `/USDT-CNGN`) and never changes.
- **`monierate`**: the codes Monierate uses. Usually the symbol; listed anyway, so a rename on Monierate's side is a one-line change.
- **`coingecko`**: the CoinGecko id, or `null` with a `coingeckoReason` ("not listed on CoinGecko"). Never left out.
- **`symbols`**: other tickers the coin trades under, for search and display only. **Never used to join data.**
- **`domains`**: the coin's official website domains. Usually one; some coins have two official sites, for example DAI (sky.money, makerdao.com), PYUSD (paxos.com, paypal.com), GHO (aave.com, gho.xyz) and PAXG (paxos.com, paxg.com).
- **`contracts`**: the coin's token address on each chain, keyed by CoinGecko's chain id. This is the strongest proof of identity: two tokens can share a name or symbol, but never a contract address. The first fill (231 contracts) came from each coin's CoinGecko listing after the listing's symbol and homepage were matched to the coin. From then on, any change on CoinGecko's side is caught.
- **`checked`**: when a person last confirmed this block against the review sources (DeFiLlama, Pharos, CoinGecko, CoinMarketCap, the issuer's site).

Currencies need no block. Monierate and CoinGecko both use ISO 4217 codes (`NGN`; CoinGecko writes `ngn`), so the code is the identity. An exception would be listed in `currencies.ts` as `aliases`.

### 2. The resolver: the only door

`src/lib/server/identity.ts` is the only code that turns a source's name into an asset. Everything else asks it, and nothing else compares symbols or names.

| Function | Example | Notes |
|---|---|---|
| `fromMonierate(code)` | `CNGN` → cNGN | Unknown code → `null`, logged |
| `monierateCode(asset)` | cNGN → `CNGN` | |
| `splitMonieratePair(ticker, pairs)` | `usdtcngn` → USDT + cNGN; `btcngn` → BTC + NGN; `usdcngn` → USDC + NGN | Tries **every** split point; keeps splits where both halves are known names (registry codes, plus the currencies in `currencies.ts`). When a code reads two ways, Monierate's own pair list (`pairs`, from `/rates/markets.json`) decides: `usdcngn` is USDC + NGN because Monierate lists USDC → NGN, not USD → cNGN. Still none, or still several → `null`, logged. Replaces `splitTicker` and `stableBase`; exchange rates carry the coin and currency they're for. |
| `fromCoinGecko(id)` | `compliant-naira` → cNGN | By id only |
| `coingeckoId(asset)` | cNGN → `compliant-naira` | `null` when not listed: **no CoinGecko data for that coin, rather than a guess** |
| `lookup(text)` | `cngn`, `cNGN`, `Compliant Naira` → cNGN | For search boxes and old links only, never for joining data |

CoinGecko's stablecoin category also holds coins we don't profile; the Stablecoins page lists them. They keep their symbol addresses (`/stablecoins/usdx`), so where two unprofiled tokens share a symbol, the larger one has the page. A coin in the registry is never shown again as an unprofiled one, whatever symbol CoinGecko gives it. To give such a coin its own trusted page, profile it.

### 3. The checks: proving every name still points to the right coin

**a. Before every deploy** (part of `npm run check`, so the Cloudflare build fails on a mistake):

- Every profiled coin has a `coingecko` id or `null` with a reason, official `domains`, its own symbol among `symbols`, and a `checked` date.
- No CoinGecko id, Monierate code, symbol or contract address belongs to two assets, and no coin symbol is a currency code.
- Contract addresses are well formed: `0x` + 40 hex on EVM chains, base58 on Solana and Tron.
- Every pair code we could meet is listed if it reads two ways. Today those are `usdtusd`, `usdcngn`, `usdgousd` and `eurcngn`; Monierate's pair list settles them.

**b. Every day** (the existing cron, beside `/internal/onchain-refresh`, as `/internal/identity-check`):

- **Monierate:** every code in `/rates/markets.json` resolves to exactly one asset, and every listed pair reads back as listed. A new code, say Monierate adding `USDGO`, is reported, not guessed. If Monierate ever lists **both** readings of one code (USDC → NGN and USD → cNGN), that's reported too: their codes then can't tell the two apart.
- **CoinGecko**, for each profiled coin's id (`/coins/{id}`, about 30 calls a day):
  - its symbol is the coin's symbol or one of its `symbols`;
  - its homepage is on the same domain as our `website` (`cngn.co`);
  - every contract we hold appears in CoinGecko's list for that chain;
  - its price is near the peg (±5% for currency pegs, ±10% for gold). A miss here is reported as **"off peg"**, not as a wrong match: a depeg is news, not an identity error. A coin pegged to a local currency (cNGN, ZARP, BRZ, XSGD, EURC) is measured where it trades: CoinGecko's dollar price at Monierate's rate for that currency (the street rate where Monierate has one, else mid-market). CoinGecko's own naira price uses a rate near the official one, and flagged cNGN at 0.937 NGN on the first live run (7 Dec 2026), when the street rate was about 8% above it.
- **A vanished id:** a CoinGecko id that answers 404 (renamed or delisted) fails, so the coin is held. If CoinGecko is just unreachable, nothing is held and the check runs again the next day.

Warnings (off peg, a chain CoinGecko no longer lists, a code Monierate added) hold nothing.

**c. What happens on a failure:** the coin is **held**. Its CoinGecko data (price, market cap, chart, logo, converter price, "Both sources" box) stops showing, and the page shows Monierate's data alone, until a person fixes the registry. A wrong number is worse than a missing one. Results are kept in the database. The report is at `/internal/identity`, and a new failure emails hello@stablerate.co once.

## What changes in the code

| Today | After |
|---|---|
| `matchMarket` (id, else symbol) | `coingeckoId(asset)`, id only |
| `coingeckoIds()` (from today's cNGN fix) | the registry |
| `splitTicker`, `stableBase`, `STABLE_LONGEST` | `splitMonieratePair` |
| `stablecoinDirectory` re-adding a registry coin under another symbol | a registry id is never an unprofiled row |
| `CRYPTO` in `currencies.ts` | built from `crypto.json`, same `ids` block |
| `quotedAsLocal` on cNGN | stays, inside `ids` |
| Pages (converter, stablecoin pages, exchange pages, on-chain refresh) | call the resolver; no symbol comparisons |

Addresses don't change: `/stablecoins/cngn`, `/USDT-NGN` and `/converter/1000-cngn-to-usdt` stay as they are.

## First fill (2026-12-07)

All 26 profiled stablecoins were checked against their CoinGecko listings: the symbol matches, the homepage is an official domain, and the price is at the peg.
- cNGN was given `compliant-naira`: symbol cngn, homepage cngn.co, 7 contracts, ≈ ₦0.94.
- ZARP was given `zarp-stablecoin`: homepage zarpstablecoin.com, ≈ R0.99.
- The 8 crypto have ids only; contracts don't apply to native coins.
- CoinGecko now lists `the-open-network` as "Gram (prev. Toncoin)" with the symbol GRAM, so `GRAM` is listed among TON's tickers. We still show it as TON, Toncoin.

## Adding a coin later

1. Add it to `stablecoins.json` with a full `ids` block, after checking the review sources.
2. `npm run check` proves the names are unique and well formed.
3. The next daily check proves they lead to the right coin on CoinGecko and Monierate.
