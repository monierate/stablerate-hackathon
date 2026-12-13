/**
 * Everything pages need, assembled from Monierate, CoinGecko and our maintained
 * files. All upstream calls go through `cached()` (saved in Postgres when
 * a database is configured), and daily history is stored permanently in `candles`,
 * so each day of history is paid for once.
 */
import { SAMPLE_DATA, MONIERATE_API_KEY, COINGECKO_PLAN } from '$app/env/private';
import { dev } from '$app/env';
import * as realMr from './monierate';
import * as realCg from './coingecko';
import { contractSupplies, type ContractSupply } from './supply.ts';
import { monierate as sampleMr, coingecko as sampleCg } from './sample';
import { cached, TTL } from './cache';
import { cacheGet, cacheSet, candlesGet, candlesPut, snapshotPut, snapshotsAgo, snapshotsPrune, viewsByProvider, type Candle } from './db';
import { iconUrl } from './monierate';
import { later } from './scope';
import coinFile from '#lib/data/stablecoins.json';
import exchangeFile from '#lib/data/exchanges.json';
import { computeIndex } from './feargreed';
import { METHOD_VERSION } from '#lib/feargreed.ts';
import type { Board, CoinFacts, CoinRow, Coverage, HomeRow, MarketRow, Point, ProviderRow, Reference } from '#lib/types.ts';
import { CURRENCIES, currencyMeta } from '#lib/currencies.ts';
import { ASSETS, monierateCode, splitMonieratePair } from '#lib/identity.ts';
import { NETWORKS, networkBySlug, type Network, type NetworkSlug } from '#lib/networks.ts';
import { heldIds } from './identity.ts';

export function usingSample() {
	return SAMPLE_DATA === 'true' || dev && !MONIERATE_API_KEY && SAMPLE_DATA !== 'false';
}
const mr = () => usingSample() ? sampleMr : realMr;
const cg = () => usingSample() ? sampleCg : realCg;
const k = (key: string) => (usingSample() ? 'sample:' : '') + key;

// ---------- maintained facts ----------

export const COINS: CoinFacts[] = coinFile.coins.map((c) => ({
	symbol: c.symbol,
	display: (c as { display?: string }).display ?? c.symbol,
	name: c.name,
	coingeckoId: c.ids.coingecko,
	issuer: c.issuer,
	issuerHq: c.issuerHq,
	issuerRegion: c.issuerRegion,
	peg: c.peg,
	type: c.type,
	launched: c.launched,
	reserves: c.reserves,
	website: c.website,
	transparency: c.transparency,
	verified: c.verified,
	quotedAsLocal: (c as { quotedAsLocal?: CoinFacts['quotedAsLocal'] }).quotedAsLocal,
	manualSupply: (c as { manualSupply?: CoinFacts['manualSupply'] }).manualSupply
}));

/**
 * Supply and market cap: CoinGecko's; else the daily reading of the coin's
 * token contracts (src/lib/server/supply.ts); else the registry's hand-read
 * manualSupply. The last two are valued at the peg.
 */
function supplyAndCap(f: CoinFacts, m: realCg.CgMarket | null, pegValue: number | null, read: Record<string, ContractSupply>) {
	const own = m?.circulating_supply == null ? read[f.symbol]?.amount ?? f.manualSupply?.amount ?? null : null;
	return {
		supply: m?.circulating_supply ?? own,
		marketCap: m?.market_cap ?? (own != null && pegValue ? own * pegValue : null)
	};
}
const STABLE = new Set(COINS.map((c) => c.symbol));
/** A platform's support for one blockchain (exchanges.json → networks; docs/networks-review.md). */
export interface NetworkSupport {
	coins: string[];
	deposit: boolean | null;
	withdraw: boolean | null;
	source: string;
	checked: string;
}
const EXCHANGES = exchangeFile.exchanges as Record<string, { kind: string; p2pQuotes?: boolean; paymentMethods: string[]; faq: { q: string; a: string }[]; networks?: Record<string, NetworkSupport> }>;

export const coinFacts = (symbol: string) => COINS.find((c) => c.symbol === symbol.toUpperCase()) ?? null;
export const displaySymbol = (symbol: string) => coinFacts(symbol)?.display ?? symbol.toUpperCase();
export const exchangeExtras = (code: string) => EXCHANGES[code] ?? { kind: 'Exchange', paymentMethods: [], faq: [] };

const today = () => new Date().toISOString().slice(0, 10);
const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
/** Non-stablecoins offered in the homepage rates table (after the stablecoins), where Monierate quotes them. */
const OTHER_COINS = ['BTC'];

/** Monierate's pair code for two of our symbols (USDT + CNGN → usdtcngn), through the registry's Monierate codes. */
const tickerOf = (coin: string, local: string) => (monierateCode(coin) + monierateCode(local)).toLowerCase();

/**
 * A local-currency stablecoin offered in that currency's homepage table (cNGN
 * under NGN). Monierate has no cNGN/NGN pair, so its table is each exchange's
 * USDT → cNGN quote: how many cNGN one USDT costs.
 */
export const isLocalCoin = (coin: string, local: string) => STABLE.has(coin) && coinFacts(coin)?.peg === local;
/** The Monierate pair behind a homepage table: USDT/cNGN for cNGN under NGN, else the coin against the currency. */
const tableTicker = (coin: string, local: string) => (isLocalCoin(coin, local) ? tickerOf('USDT', coin) : tickerOf(coin, local));

// ---------- coverage ----------

export function coverage(): Promise<Coverage> {
	return cached(k('mr:coverage:v4'), TTL.coverage, async () => {
		const markets = await mr().markets();
		const parallel = markets.find((m) => m.market === 'parallel' && m.available);
		const pairs = parallel?.pairs ?? {};
		const coinsByLocal: Record<string, string[]> = {};
		const localsByCoin: Record<string, string[]> = {};
		const otherCoinsByLocal: Record<string, string[]> = {};
		const localCoinsByLocal: Record<string, string[]> = {};
		for (const [base, quotes] of Object.entries(pairs)) {
			if (OTHER_COINS.includes(base)) {
				for (const q of quotes) if (!STABLE.has(q) && q !== 'USD' && !OTHER_COINS.includes(q)) (otherCoinsByLocal[q] ??= []).push(base);
				continue;
			}
			if (!STABLE.has(base)) continue;
			for (const q of quotes) {
				if (STABLE.has(q) || q === 'BTC' || q === 'USD') continue;
				(coinsByLocal[q] ??= []).push(base);
				(localsByCoin[base] ??= []).push(q);
			}
		}
		const order = ['NGN', 'GHS', 'KES', 'ZAR', 'TZS', 'UGX', 'XOF', 'XAF'];
		const locals = Object.keys(coinsByLocal).sort((a, b) => {
			const ia = order.indexOf(a), ib = order.indexOf(b);
			return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
		});
		for (const l of locals) coinsByLocal[l].sort((a, b) => a === 'USDT' ? -1 : b === 'USDT' ? 1 : a.localeCompare(b));
		// A stablecoin pegged to a local currency (cNGN), where Monierate quotes
		// USDT → it, goes in that currency's table after the dollar stablecoins.
		for (const c of pairs.USDT ?? []) {
			const peg = coinFacts(c)?.peg;
			if (!STABLE.has(c) || !peg || !coinsByLocal[peg] || peg === 'USD') continue;
			otherCoinsByLocal[peg] = [c, ...(otherCoinsByLocal[peg] ?? []).filter((x) => x !== c)];
			(localCoinsByLocal[peg] ??= []).push(c);
		}
		return { locals, coinsByLocal, localsByCoin, otherCoinsByLocal, localCoinsByLocal };
	});
}

// ---------- live quotes ----------

function summaries() {
	return cached(k('mr:pairs'), TTL.summary, () => mr().pairs());
}

async function summary(ticker: string) {
	const all = await summaries().catch(() => []);
	return all.find((p) => p.code === ticker) ?? null;
}

/**
 * Platforms Stablerate doesn't show anywhere (Monierate codes): left out of
 * every quote list, so no rates table, best buy/sell, exchange count, "best
 * via" list or sitemap includes them, and their exchange page is a 404.
 * Monierate's own market composite (the average rate) still counts them.
 * NoOnes (closed 2026-08-22) and CoinEx (winding down, withdrawals until
 * 2026-12-22) were removed on 2026-12-11; see docs/networks-review.md.
 */
export const HIDDEN_PROVIDERS = new Set(['blockradar', 'noones', 'coinex']);
const shown = <T extends { provider_id: string }>(list: T[]) => list.filter((p) => !HIDDEN_PROVIDERS.has(p.provider_id));

/** A pair's per-exchange quotes, hidden platforms left out. `ttl` lets secondary views accept older copies. */
function pairProviders(ticker: string, ttl: number = TTL.rates) {
	return pairProvidersAll(ticker, ttl).then(shown);
}
function pairProvidersAll(ticker: string, ttl: number) {
	return cached(k(`mr:pp:${ticker}`), ttl, async () => {
		const list = await mr().pairProviders(ticker);
		if (!usingSample()) {
			later(snapshotPut(ticker, list.map((p) => ({ provider: p.provider_id, buy: p.rate_buy, sell: p.rate_sell }))));
			if (Math.random() < 0.01) later(snapshotsPrune());
		}
		return list;
	});
}

function midRates() {
	return cached(k('mr:latest:USD:mid'), TTL.reference, () => mr().latest('USD', 'mid'));
}

export async function reference(local: string): Promise<Reference> {
	if (local === 'NGN') {
		const official = await pairProviders('usdngn', TTL.reference)
			.then((l) => l.find((p) => p.provider_id === 'cbn'))
			.catch(() => undefined);
		const rate = official?.rate_mid ?? official?.rate_sell ?? null;
		if (rate) return { rate, label: 'Official rate (CBN)', short: 'official' };
	}
	const mid = await midRates().catch(() => null);
	return { rate: mid?.rates?.[local] ?? null, label: 'Mid-market rate', short: 'mid-market' };
}

/** Monierate sends 0 when an exchange has no quote on that side; treat it as missing. */
const quote = (v: number | null | undefined) => (v != null && v > 0 ? v : null);

function toRow(p: realMr.PairProvider): ProviderRow {
	const buy = quote(p.rate_buy);
	const sell = quote(p.rate_sell);
	return {
		code: p.provider_id,
		name: p.name ?? p.provider_id.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
		icon: iconUrl(p.icon),
		kind: exchangeExtras(p.provider_id).kind,
		p2p: exchangeExtras(p.provider_id).kind === 'P2P' || !!exchangeExtras(p.provider_id).p2pQuotes,
		buy,
		sell,
		mid: quote(p.rate_mid),
		// Only meaningful when both sides are quoted.
		spread: buy !== null && sell !== null ? (p.spread ?? buy - sell) : null,
		updated: p.timestamp,
		inIndex: p.index_contributor
	};
}

export async function board(coin: string, local: string): Promise<Board> {
	const ticker = tableTicker(coin, local);
	const [list, sum, ref] = await Promise.all([
		pairProviders(ticker).catch(() => []),
		summary(ticker),
		reference(local)
	]);
	const providers = list
		.filter((p) => p.provider_id !== 'cbn' && (p.rate_buy || p.rate_sell))
		.map(toRow);
	const buys = providers.filter((p) => p.buy && p.buy > 0);
	const sells = providers.filter((p) => p.sell && p.sell > 0);
	const bestBuy = buys.length ? buys.reduce((a, b) => b.buy! < a.buy! ? b : a) : null;

	const bestSell = sells.length
		? sells.reduce((a, b) => b.sell! > a.sell! ? b : a)
		: null;

	const avgOf = (xs: number[]) => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
	const buy = sum?.price?.buy ?? avgOf(buys.map((p) => p.buy!));
	const sell = sum?.price?.sell ?? avgOf(sells.map((p) => p.sell!));
	const avg = sum?.price?.average ?? (buy && sell ? (buy + sell) / 2 : null);
	return {
		coin,
		local,
		ticker,
		base: isLocalCoin(coin, local) ? 'USDT' : coin,
		unit: isLocalCoin(coin, local) ? coin : local,
		stats: {
			buy,
			sell,
			avg,
			change24h: sum?.price_change_percent_24hr ?? null,
			change30d: sum?.price_change_percent_30d ?? null,
			updatedAt: sum?.updatedAt ?? providers[0]?.updated ?? null
		},
		providers,
		reference: ref,
		bestBuy,
		bestSell,
		premium: avg && ref.rate ? (avg / ref.rate - 1) * 100 : null
	};
}

/** The same coin across every local currency that quotes it. */
export async function acrossMarkets(coin: string): Promise<MarketRow[]> {
	const cov = await coverage();
	const locals = cov.localsByCoin[coin] ?? [];
	const [all, mid] = await Promise.all([summaries().catch(() => []), midRates().catch(() => null)]);
	const rows = await Promise.all(
		locals.map(async (local) => {
			const s = all.find((p) => p.code === tickerOf(coin, local));
			const ref = local === 'NGN' ? (await reference('NGN')).rate : mid?.rates?.[local] ?? null;
			const avg = s?.price?.average ?? null;
			return {
				local,
				buy: s?.price?.buy ?? null,
				sell: s?.price?.sell ?? null,
				avg,
				reference: ref,
				premium: avg && ref ? (avg / ref - 1) * 100 : null,
				change24h: s?.price_change_percent_24hr ?? null,
				change30d: s?.price_change_percent_30d ?? null,
				trend: (await pairHistory(coin, local, 14)).map((h) => h.close)
			};
		})
	);
	return rows.sort((a, b) => currencyMeta(a.local).country.localeCompare(currencyMeta(b.local).country));
}

/** Number of exchanges quoting a pair (accepts a copy up to 30 minutes old). */
export async function exchangeCount(coin: string, local: string) {
	const l = await pairProviders(tableTicker(coin, local), 1800).catch(() => null);
	return l ? l.filter((p) => p.provider_id !== 'cbn' && (p.rate_buy || p.rate_sell)).length : null;
}

// ---------- homepage rates table ----------

/** Last 7 daily closes of every exchange on a pair (one Monierate request, kept 6 hours). */
function weekCloses(ticker: string) {
	return cached(k(`mr:cmp7:${ticker}`), 6 * 3600, async () => {
		const r = await mr().providerComparison(ticker, daysAgo(7), daysAgo(1));
		const out: Record<string, number[]> = {};
		for (const day of r.series)
			for (const [code, v] of Object.entries(day.providers)) if (typeof v.close === 'number') (out[code] ??= []).push(v.close);
		return out;
	}).catch((e) => {
		console.error('[data] weekCloses', ticker, (e as Error).message);
		return {} as Record<string, number[]>;
	});
}

/** Quotes as they stood 24 hours ago, from our own snapshots (made up in sample mode). */
async function dayAgo(ticker: string, rows: ProviderRow[]) {
	if (!usingSample()) return snapshotsAgo(ticker, 24);
	const out: Record<string, { buy: number | null; sell: number | null }> = {};
	for (const r of rows) {
		let h = 0;
		for (const c of r.code + ticker) h = (h * 31 + c.charCodeAt(0)) % 1000;
		const f = 1 + ((h % 200) - 100) / 20000; // within ±0.5%
		const g = f * (1 + (((h * 7) % 40) - 20) / 100000); // sell moves with buy, so spreads change modestly
		out[r.code] = { buy: r.buy ? r.buy / f : null, sell: r.sell ? r.sell / g : null };
	}
	return out;
}

const changePct = (now: number | null, then: number | null | undefined) => (now && then ? (now / then - 1) * 100 : null);

/** Rows for the homepage table: each exchange's quote, its 24h change and last 7 days. */
export async function homeRows(coin: string, local: string): Promise<HomeRow[]> {
	const b = await board(coin, local);
	const [week, before, views] = await Promise.all([weekCloses(b.ticker), dayAgo(b.ticker, b.providers), viewsByProvider(30)]);
	return b.providers.map((r) => {
		const then = before[r.code];
		const spreadThen = then?.buy && then?.sell ? then.buy - then.sell : null;
		return {
			...r,
			coin,
			buyChange: changePct(r.buy, then?.buy),
			sellChange: changePct(r.sell, then?.sell),
			spreadChange: changePct(r.spread, spreadThen),
			week: week[r.code] ?? [],
			views: views[r.code] ?? 0
		};
	});
}

// ---------- history (stored permanently, fetched once per day) ----------

async function syncCandles(series: string, days: number, fetchRange: (start: string, end: string) => Promise<Candle[]>) {
	const end = daysAgo(1); // candles cover completed UTC days only
	const start = daysAgo(days);
	const key = k(`chk:${series}`);
	const checked = (await cacheGet<{ from: string; to: string }>(key))?.value;
	const ranges: [string, string][] = [];
	if (!checked) ranges.push([start, end]);
	else {
		if (checked.to < end) ranges.push([next(checked.to), end]);
		if (checked.from > start) ranges.push([start, prev(checked.from)]);
	}
	for (const [a, b] of ranges) {
		if (a > b) continue;
		const got = await fetchRange(a, b);
		await candlesPut(k(series), got);
	}
	if (ranges.length) await cacheSet(key, { from: checked && checked.from < start ? checked.from : start, to: end });
	return candlesGet(k(series), start, end);
}
const next = (d: string) => new Date(Date.parse(d + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10);
const prev = (d: string) => new Date(Date.parse(d + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10);

export async function pairHistory(coin: string, local: string, days: number): Promise<Point[]> {
	const ticker = tableTicker(coin, local);
	try {
		return await syncCandles(`pair:${ticker}`, days, async (start, end) => {
			const out: Candle[] = [];
			for (let page = 1; page < 20; page++) {
				const r = await mr().pairHistory(ticker, start, end, page, 500);
				out.push(...r.entries.map((e) => ({ date: e.date.slice(0, 10), open: e.open, high: e.high, low: e.low, close: e.close, avg: e.avg_composite_rate })));
				if (r.entries.length < 500) break;
			}
			return out;
		});
	} catch (e) {
		console.error('[data] pairHistory', ticker, (e as Error).message);
		return [];
	}
}

export async function providerHistory(code: string, ticker: string, days: number): Promise<Point[]> {
	try {
		return await syncCandles(`prov:${code}:${ticker}`, days, async (start, end) => {
			const out: Candle[] = [];
			for (let page = 1; page < 40; page++) {
				const r = await mr().providerHistory(code, ticker, start, end, page, 100);
				out.push(...r.snapshots.map((s) => ({ date: s.date.slice(0, 10), open: s.open, high: s.high, low: s.low, close: s.close })));
				if (r.snapshots.length < 100) break;
			}
			return out;
		});
	} catch (e) {
		console.error('[data] providerHistory', code, ticker, (e as Error).message);
		return [];
	}
}

/** A history for a flipped pair (EURUSDT → USDT/EUR): every value inverted, high and low swapped. */
export function invertHistory(points: Point[]): Point[] {
	const inv = (v: number) => (v ? 1 / v : v);
	return points.map((p) => ({ ...p, open: inv(p.open), close: inv(p.close), high: inv(p.low), low: inv(p.high) }));
}

/** Official-rate history where Monierate has one (CBN for naira). */
export async function referenceHistory(local: string, days: number): Promise<Point[]> {
	if (local !== 'NGN') return [];
	return providerHistory('cbn', 'usdngn', days);
}

export async function volatility(coin: string, local: string, days = 30) {
	const ticker = tableTicker(coin, local);
	return cached(k(`mr:vol:${ticker}:${days}`), TTL.analytics, () => mr().volatility(ticker, days)).catch(() => null);
}

export async function spreadTrend(coin: string, local: string, days: number) {
	const ticker = tableTicker(coin, local);
	const d = Math.min(365, Math.max(7, days));
	return cached(k(`mr:spread:${ticker}:${d}`), TTL.analytics, () => mr().spreadAnalysis(ticker, d, d > 120 ? 'week' : 'day'))
		.then((r) => ({ ...r, by_provider: shown(r.by_provider) }))
		.catch(() => null);
}

// ---------- exchanges ----------

export function exchangeProfiles() {
	return cached(k('mr:providers'), TTL.profiles, async () => {
		const out: realMr.ProviderProfile[] = [];
		for (let page = 1; page < 10; page++) {
			const r = await mr().providers(page, 200);
			out.push(...r.providers);
			if (r.providers.length < 200) break;
		}
		return out;
	}).then((all) => all.filter((p) => !HIDDEN_PROVIDERS.has(p.code)));
}

export async function exchange(code: string) {
	if (HIDDEN_PROVIDERS.has(code)) return null;
	try {
		const d = await cached(k(`mr:provider:${code}`), TTL.rates, () => mr().provider(code));
		// Monierate sends 0 when a side isn't quoted: treat it as missing.
		const clean = (r: realMr.ProviderRate) => ({ ...r, rate_buy: quote(r.rate_buy), rate_sell: quote(r.rate_sell) });
		// Pair codes are read through the registry, with Monierate's own pair list
		// settling codes that read two ways (usdcngn: USDC + NGN, not USD + CNGN).
		const listed = (await cached(k('mr:markets'), TTL.coverage, () => mr().markets()).catch(() => [] as realMr.MarketCoverage[])).find((m) => m.market === 'parallel' && m.available)?.pairs ?? {};
		const split = (t: string) => splitMonieratePair(t, listed);
		// Stablecoin → local currency (USDT/NGN): the pairs the page can select, with the coin and currency they're for.
		const rates = d.latest_rates.flatMap((r) => {
			const p = split(r.pair);
			return p && STABLE.has(p.base) && !STABLE.has(p.quote) ? [{ ...clean(r), coin: p.base, local: p.quote, invertedFrom: undefined as string | undefined }] : [];
		});
		// Some exchanges quote a currency in a stablecoin (EURUSDT: 1 EUR in USDT).
		// Flip those into the stablecoin → currency form every other pair uses
		// (USDT/EUR). Buying 1 USDT means selling euros, so the new buy price is
		// 1 / the old sell price, and the new sell price 1 / the old buy price.
		const inv = (v: number | null) => (v ? 1 / v : null);
		for (const r of d.latest_rates) {
			const p = split(r.pair);
			const fiat = p?.base ?? '';
			const coin = p?.quote ?? '';
			if (!CURRENCIES[fiat] || !STABLE.has(coin) || coinFacts(coin)?.peg !== 'USD') continue;
			const pair = (coin + fiat).toLowerCase();
			if (rates.some((x) => x.pair === pair)) continue; // quoted directly too
			const c = clean(r);
			const buy = inv(c.rate_sell), sell = inv(c.rate_buy);
			rates.push({ ...c, pair, coin, local: fiat, rate_buy: buy, rate_sell: sell, rate_mid: inv(c.rate_mid), spread: buy !== null && sell !== null ? buy - sell : null, invertedFrom: r.pair });
		}
		// Stablecoin → non-dollar stablecoin (USDC/cNGN): listed, not selectable.
		const crossRates = d.latest_rates.flatMap((r) => {
			const p = split(r.pair);
			const base = p && STABLE.has(p.base) && STABLE.has(p.quote) ? p.base : null;
			const to = base ? p!.quote : null;
			if (!base || !to || to === base || coinFacts(to)?.peg === 'USD') return [];
			return [{ coin: base, quote: to, rate: clean(r) }];
		});
		// A local stablecoin this platform prices the same as the local currency
		// (Blockradar: cNGN at its naira rates): its USDT/NGN quote is its USDT/cNGN quote.
		for (const f of COINS) {
			const q = f.quotedAsLocal;
			if (!q || !q.providers.includes(code)) continue;
			for (const r of rates) {
				const { coin, local } = r;
				if (local !== q.local || crossRates.some((x) => x.coin === coin && x.quote === f.symbol)) continue;
				crossRates.push({ coin, quote: f.symbol, rate: { ...r, pair: (coin + f.symbol).toLowerCase() } });
			}
		}
		// BTC → local currency (BTC/NGN), listed like the homepage's BTC table.
		const btcRates = d.latest_rates.flatMap((r) => {
			const p = split(r.pair);
			return p && OTHER_COINS.includes(p.base) && CURRENCIES[p.quote] ? [{ coin: p.base, quote: p.quote, rate: clean(r) }] : [];
		});
		return { profile: d.provider, rates, crossRates, btcRates, extras: exchangeExtras(code), icon: iconUrl(d.provider.icon) };
	} catch (e) {
		const status = (e as { status?: number }).status;
		if (status === 404) return null;
		throw e;
	}
}

// CoinGecko's Bitcoin logo (BTC isn't in the stablecoin list the other logos come from).
const BTC_IMAGE = 'https://coin-images.coingecko.com/coins/images/1/large/bitcoin.png';

/** Logo URLs by symbol for our profiled stablecoins (from CoinGecko) and BTC. */
export async function coinImages(): Promise<Record<string, string>> {
	const markets = await cgMarkets();
	const out: Record<string, string> = { BTC: BTC_IMAGE };
	for (const f of COINS) {
		const m = matchMarket(markets, f);
		if (m?.image) out[f.symbol] = m.image;
	}
	return out;
}


// ---------- stablecoin market data (CoinGecko) ----------

/** CoinGecko ids filed under stablecoins that aren't stablecoins (see stablecoins.json → excluded). */
const EXCLUDED = new Set((coinFile.excluded ?? []).map((e) => e.coingeckoId));
/** Reviewed CoinGecko stablecoins without a full profile, with their peg (stablecoins.json → listed). */
const LISTED = new Map((coinFile.listed ?? []).map((l) => [l.coingeckoId, l]));
/**
 * Facts for a coin on the reviewed list: CoinGecko's name and symbol, plus the
 * peg and backing (type and reserves) recorded in stablecoins.json → listed.
 */
function listedFacts(m: realCg.CgMarket): CoinFacts {
	const l = LISTED.get(m.id) as { peg?: string; type?: string; reserves?: string } | undefined;
	const sym = m.symbol.toUpperCase();
	return { symbol: sym, display: sym, name: m.name, coingeckoId: m.id, issuer: null, issuerHq: null, issuerRegion: null, peg: l?.peg ?? null, type: l?.type ?? null, launched: null, reserves: l?.reserves ?? null, website: null, transparency: null, verified: false };
}
/** The only CoinGecko coins the site shows: full profiles plus the reviewed list. */
const ALLOWED = new Set([...coinFile.coins.map((c) => c.ids.coingecko).filter(Boolean), ...LISTED.keys()]);

/**
 * CoinGecko's stablecoin category, cut to the coins we have reviewed (a coin
 * CoinGecko adds stays off the site until it is profiled or listed), without
 * excluded coins and without coins the identity check holds.
 */
async function cgMarkets() {
	const [list, held] = await Promise.all([
		cached(k('cg:stable'), TTL.market, () => cg().stablecoinMarkets()).catch(() => [] as realCg.CgMarket[]),
		heldIds()
	]);
	return list.filter((m) => ALLOWED.has(m.id) && !EXCLUDED.has(m.id) && !held.has(m.id));
}
/** A profiled coin's CoinGecko id, or null when it has none or the identity check holds it. */
async function usableCgId(id: string | null | undefined) {
	return id && !(await heldIds()).has(id) ? id : null;
}

/** CoinGecko ids of every coin in the registry (stablecoins and crypto), less those the identity check holds. */
export async function coingeckoIds(): Promise<Record<string, string>> {
	const held = await heldIds();
	return Object.fromEntries(ASSETS.flatMap((a) => (a.ids.coingecko && !held.has(a.ids.coingecko) ? [[a.symbol, a.ids.coingecko]] : [])));
}

/** A profiled coin's row in CoinGecko's list: by its registry id only, never by symbol (docs/asset-identity.md). */
function matchMarket(markets: realCg.CgMarket[], f: CoinFacts) {
	return (f.coingeckoId && markets.find((m) => m.id === f.coingeckoId)) || null;
}

function pegUsd(peg: string | null, mid: Record<string, number> | undefined) {
	if (!peg) return null;
	if (peg === 'USD') return 1;
	if (peg === 'Gold') return null;
	const r = mid?.[peg];
	return r ? 1 / r : null;
}

/** All stablecoins: maintained ones first, then the rest of CoinGecko's category. */
export async function stablecoinDirectory(local: string): Promise<CoinRow[]> {
	const [markets, mid, cov, sums, read] = await Promise.all([
		cgMarkets(),
		midRates().catch(() => null),
		coverage(),
		summaries().catch(() => []),
		contractSupplies().catch(() => ({}))
	]);
	const quoted = new Set(cov.coinsByLocal[local] ?? []);
	const counts = Object.fromEntries(
		await Promise.all([...quoted].map(async (c) => [c, await exchangeCount(c, local)] as const))
	);
	const rows: CoinRow[] = COINS.map((f) => row(f, matchMarket(markets, f)));
	const registryIds = new Set(ASSETS.map((a) => a.ids.coingecko).filter(Boolean));
	const known = new Set(rows.map((r) => r.symbol));
	for (const m of markets) {
		const sym = m.symbol.toUpperCase();
		// A coin in the registry is only ever its own row, whatever symbol CoinGecko shows.
		if (known.has(sym) || registryIds.has(m.id) || !m.market_cap) continue;
		known.add(sym);
		rows.push(
			row(
				listedFacts(m),
				m
			)
		);
	}
	return rows.sort((a, b) => (b.marketCap ?? -1) - (a.marketCap ?? -1));

	function row(f: CoinFacts, m: realCg.CgMarket | null): CoinRow {
		const pv = pegUsd(f.peg, mid?.rates);
		const price = m?.current_price ?? null;
		const s = sums.find((p) => p.code === tickerOf(f.symbol, local));
		return {
			...f,
			image: m?.image || null,
			price,
			pegValue: pv,
			deviation: price && pv ? (price / pv - 1) * 100 : null,
			...supplyAndCap(f, m, pv, read),
			change24h: m?.price_change_percentage_24h ?? null,
			spark: (m?.sparkline_in_7d?.price ?? []).filter((_, i) => i % 6 === 0),
			localPrice: quoted.has(f.symbol) ? s?.price?.average ?? null : null,
			localExchanges: quoted.has(f.symbol) ? counts[f.symbol] ?? null : null
		};
	}
}

/** A point's label: the UTC date, or date and time (YYYY-MM-DDTHH:MM) for intraday data. */
const stamp = (t: number, intraday: boolean) => new Date(t).toISOString().slice(0, intraday ? 16 : 10);

/** Groups [time ms, value] points into candles of `hours` hours (UTC), oldest first. */
function toCandles(points: [number, number][], hours: number) {
	const size = hours * 3600000;
	const groups = new Map<number, number[]>();
	for (const [t, v] of points) {
		if (!(v > 0)) continue;
		const key = Math.floor(t / size);
		(groups.get(key) ?? groups.set(key, []).get(key)!).push(v);
	}
	return [...groups.entries()]
		.sort((a, b) => a[0] - b[0])
		.map(([key, vs]) => ({ date: stamp(key * size, hours < 24), o: vs[0], h: Math.max(...vs), l: Math.min(...vs), c: vs[vs.length - 1] }));
}

/**
 * A coin's top pools on one network, shared by the stablecoin and Networks pages.
 *
 * CoinGecko's own order counts liquidity, and scam tokens paired with USDC on
 * Solana report billions of it, so they can fill the page and push out the real
 * pools (2026-12-13). When fewer than half of a full page pairs two tokens listed
 * on CoinGecko, the busiest pools by 24h volume are added. Callers still skip
 * pools with an unlisted token.
 */
const coinPools = (network: string, address: string) =>
	cached(k(`cg:pools2:${network}:${address}`), TTL.pools, async (): ReturnType<typeof realCg.tokenPools> => {
		const top: Awaited<ReturnType<typeof realCg.tokenPools>> = await cg().tokenPools(network, address);
		if (top.data.length < 20) return top; // every pool is already here
		const listed = new Set((top.included ?? []).filter((i) => i.type === 'token' && i.attributes.coingecko_coin_id).map((i) => i.id));
		const real = top.data.filter((p) => listed.has(p.relationships?.base_token?.data?.id ?? '') && listed.has(p.relationships?.quote_token?.data?.id ?? ''));
		if (real.length >= 10) return top;
		const busy: typeof top | null = await cg().tokenPools(network, address, true).catch(() => null);
		if (!busy) return top;
		const merge = <T extends { id: string }>(a: T[], b: T[]) => [...new Map([...a, ...b].map((x) => [x.id, x])).values()];
		return { data: merge(top.data, busy.data), included: merge(top.included ?? [], busy.included ?? []) };
	});

// CoinGecko platform ids → GeckoTerminal network ids and names, in the order
// we look for liquidity (the chains where stablecoins trade most).
const DEX_NETWORKS: [platform: string, network: string, name: string][] = [
	['ethereum', 'eth', 'Ethereum'],
	['tron', 'tron', 'Tron'],
	['binance-smart-chain', 'bsc', 'BNB Chain'],
	['solana', 'solana', 'Solana'],
	['base', 'base', 'Base'],
	['arbitrum-one', 'arbitrum', 'Arbitrum'],
	['polygon-pos', 'polygon_pos', 'Polygon'],
	['avalanche', 'avax', 'Avalanche'],
	['optimistic-ethereum', 'optimism', 'Optimism']
];

export interface DexPool {
	dex: string;
	network: string;
	pair: string;
	liquidity: number;
	volume24h: number | null;
	url: string;
}

/**
 * The 5 DEX pools with the most liquidity for a coin, across its main chains
 * (up to 5), counting only pools whose tokens are both listed on CoinGecko and
 * that traded at least $50k in the last 24 hours.
 */
async function dexPools(detail: realCg.CgCoin | null): Promise<DexPool[]> {
	const platforms = detail?.detail_platforms ?? {};
	const chains = DEX_NETWORKS.filter(([p]) => platforms[p]?.contract_address).slice(0, 5);
	const lists = await Promise.all(
		chains.map(async ([p, network, name]) => {
			const address = platforms[p].contract_address!;
			const res = await coinPools(network, address).catch(() => null);
			if (!res) return [];
			const dexName = new Map((res.included ?? []).filter((i) => i.type === 'dex').map((i) => [i.id, i.attributes.name ?? i.id]));
			// Tokens listed on CoinGecko. Pools pairing with an unlisted token are
			// often fake or have inflated liquidity figures, so they're skipped.
			const listed = new Set((res.included ?? []).filter((i) => i.type === 'token' && i.attributes.coingecko_coin_id).map((i) => i.id));
			const real = (pool: realCg.CgPool) =>
				listed.has(pool.relationships?.base_token?.data?.id ?? '') &&
				listed.has(pool.relationships?.quote_token?.data?.id ?? '') &&
				Number(pool.attributes.volume_usd?.h24 ?? 0) >= 50_000;
			return res.data.filter(real).map((pool) => ({
				dex: dexName.get(pool.relationships?.dex?.data?.id ?? '') ?? pool.relationships?.dex?.data?.id ?? 'DEX',
				network: name,
				pair: pool.attributes.name,
				liquidity: Number(pool.attributes.reserve_in_usd) || 0,
				volume24h: pool.attributes.volume_usd?.h24 != null ? Number(pool.attributes.volume_usd.h24) : null,
				url: `https://www.geckoterminal.com/${network}/pools/${pool.attributes.address}`
			}));
		})
	);
	return lists
		.flat()
		.filter((p) => p.liquidity > 0)
		.sort((a, b) => b.liquidity - a.liquidity)
		.slice(0, 5);
}

// ---------- Supply and demand on-chain (docs/stablecoin-onchain.md) ----------

export interface OnchainPool {
	pair: string;
	dex: string;
	network: string;
	/** Trades that bought or sold the coin in 24 hours, counted from the coin's side. */
	bought: number;
	sold: number;
	/** 1 coin in the other stablecoin, for pools against a stablecoin with the same peg. */
	price: number | null;
	peer: string | null;
	url: string;
}

export interface Onchain {
	bought: number;
	sold: number;
	buyers: number | null;
	sellers: number | null;
	pools: OnchainPool[];
	chains: { network: string; usd: number; change30: number | null }[];
	chainsTotal: number;
	supply30: number | null;
	supply7: number | null;
	created30: number | null;
	holders: { count: number; change30: number | null; chains: number } | null;
	history: { date: string; share: number }[];
	since: string | null;
}

/**
 * Buying and selling of a coin on DEXes over 24 hours (top pools on each of its
 * main chains), its supply per chain and 30-day change, and holders. Pool trade
 * counts are of each pool's base token, so they're flipped where the coin is
 * the quote token; pools of three or more tokens are left out (their counts
 * aren't from the coin's side). Today's totals are saved daily so the page can
 * show history CoinGecko doesn't keep.
 */
async function onchain(f: CoinFacts, id: string | null, detail: realCg.CgCoin | null, price: number | null): Promise<Onchain | null> {
	const platforms = detail?.detail_platforms ?? {};
	const chains = DEX_NETWORKS.filter(([p]) => platforms[p]?.contract_address);
	if (!chains.length) return null;
	return cached(k(`oc:${f.symbol}:v1`), TTL.pools, async () => {
		const peg = f.peg;
		const peers = new Map(COINS.filter((c) => c.coingeckoId && c.peg && c.peg === peg && c.symbol !== f.symbol).map((c) => [c.coingeckoId!, c.display]));
		const paid = usingSample() || realCg.paidPlan();
		const perChain = await Promise.all(
			chains.map(async ([p, network, name]) => {
				const address = platforms[p].contract_address!;
				const [pools, info, holders] = await Promise.all([
					coinPools(network, address).catch(() => null),
					cached(k(`cg:tok:${network}:${address}`), TTL.pegHistory, () => cg().tokenInfo(network, address)).catch(() => null),
					paid ? cached(k(`cg:holders:${network}:${address}`), TTL.pegHistory, () => cg().tokenHolders(network, address)).catch(() => null) : null
				]);
				return { network, name, address, pools, info, holders };
			})
		);

		let bought = 0, sold = 0, buyers = 0, sellers = 0, wallets = false;
		const pools: (OnchainPool & { volume: number })[] = [];
		for (const c of perChain) {
			if (!c.pools) continue;
			const inc = c.pools.included ?? [];
			const dexName = new Map(inc.filter((i) => i.type === 'dex').map((i) => [i.id, i.attributes.name ?? i.id]));
			const token = new Map(inc.filter((i) => i.type === 'token').map((i) => [i.id, i.attributes]));
			const mine = `${c.network}_${c.address}`.toLowerCase();
			for (const pool of c.pools.data) {
				const a = pool.attributes, r = pool.relationships;
				const base = r?.base_token?.data?.id ?? '', quote = r?.quote_token?.data?.id ?? '';
				if (r?.quote_tokens?.data?.length) continue;
				// Same rule as the DEX pools table: both tokens listed on CoinGecko.
				if (!token.get(base)?.coingecko_coin_id || !token.get(quote)?.coingecko_coin_id) continue;
				const isBase = base.toLowerCase() === mine, isQuote = quote.toLowerCase() === mine;
				if (!isBase && !isQuote) continue;
				const tx = a.transactions?.h24 ?? {};
				const b = Number((isBase ? tx.buys : tx.sells) ?? 0), s = Number((isBase ? tx.sells : tx.buys) ?? 0);
				const by = isBase ? tx.buyers : tx.sellers, sl = isBase ? tx.sellers : tx.buyers;
				bought += b;
				sold += s;
				if (by != null && sl != null) {
					buyers += Number(by);
					sellers += Number(sl);
					wallets = true;
				}
				const other = token.get(isBase ? quote : base);
				const peer = other?.coingecko_coin_id ? peers.get(other.coingecko_coin_id) ?? null : null;
				const px = Number(isBase ? a.base_token_price_quote_token : a.quote_token_price_base_token);
				pools.push({
					pair: a.name,
					dex: dexName.get(r?.dex?.data?.id ?? '') ?? r?.dex?.data?.id ?? 'DEX',
					network: c.name,
					bought: b,
					sold: s,
					price: peer && px > 0 ? px : null,
					peer,
					url: `https://www.geckoterminal.com/${c.network}/pools/${a.address}`,
					volume: Number(a.volume_usd?.h24 ?? 0)
				});
			}
		}
		if (!bought && !sold) return null;

		// Supply per chain in US dollars, today and (from our saved copies) 30 days ago.
		const day = today();
		const supplies = perChain
			.map((c) => ({ c, tokens: Number(c.info?.data?.attributes?.normalized_total_supply) }))
			.filter((x) => x.tokens > 0);
		const chainRows = await Promise.all(
			supplies.map(async ({ c, tokens }) => {
				const series = k(`oc:${f.symbol}:${c.network}`);
				later(candlesPut(series, [{ date: day, open: tokens, high: tokens, low: tokens, close: tokens }]));
				const old = (await candlesGet(series, daysAgo(35), daysAgo(28)).catch(() => []))[0];
				return { network: c.name, usd: tokens * (price ?? 1), change30: old?.close ? (tokens / old.close - 1) * 100 : null };
			})
		);
		chainRows.sort((a, b) => b.usd - a.usd);

		// Total supply change from CoinGecko's daily market cap and price.
		const chart = id ? await cached(k(`cg:chart:${id}:30`), TTL.pegHistory, () => cg().marketChart(id, 30)).catch(() => null) : null;
		const supply = (chart?.market_caps ?? []).map(([t, cap], i) => [t, cap / (chart!.prices[i]?.[1] || NaN)] as [number, number]).filter(([, v]) => v > 0);
		const last = supply.at(-1), first = supply[0];
		const week = supply.findLast(([t]) => t <= (last?.[0] ?? 0) - 7 * 86400000);

		// Holders: the sum over chains, now and 30 days back (a wallet on two chains counts twice).
		const lists = perChain.map((c) => c.holders?.data?.attributes?.token_holders_list ?? []).filter((l) => l.length > 1);
		const holders = lists.length
			? { count: lists.reduce((s, l) => s + Number(l.at(-1)![1]), 0), change30: (() => { const a = lists.reduce((s, l) => s + Number(l[0][1]), 0); const b = lists.reduce((s, l) => s + Number(l.at(-1)![1]), 0); return a ? (b / a - 1) * 100 : null; })(), chains: lists.length }
			: null;

		// Save today's trade counts (the last save of the day stands), then read the history.
		const flow = k(`oc:${f.symbol}`);
		await candlesPut(flow, [{ date: day, open: bought, high: sold, low: wallets ? buyers : 0, close: wallets ? sellers : 0 }]).catch(() => {});
		const saved = await candlesGet(flow, daysAgo(90), day).catch(() => [] as Candle[]);

		return {
			bought,
			sold,
			buyers: wallets ? buyers : null,
			sellers: wallets ? sellers : null,
			pools: pools.sort((a, b) => b.volume - a.volume).slice(0, 5).map(({ volume: _, ...p }) => p),
			chains: chainRows,
			chainsTotal: chainRows.reduce((s, c) => s + c.usd, 0),
			supply30: last && first ? (last[1] / first[1] - 1) * 100 : null,
			supply7: last && week ? (last[1] / week[1] - 1) * 100 : null,
			created30: last && first ? (last[1] - first[1]) * (price ?? 1) : null,
			holders,
			history: saved.filter((c) => c.open + c.high > 0).map((c) => ({ date: c.date, share: (c.open / (c.open + c.high)) * 100 })),
			since: saved[0]?.date ?? null
		};
	}).catch(() => null);
}

/**
 * Refreshes every tracked coin's on-chain figures, so the daily copies are
 * saved even on days nobody opens a coin's page. Run hourly by the Worker's
 * cron (scripts/add-cron.js → /internal/onchain-refresh). Coins go one at a
 * time to keep the run's outgoing requests well under the Worker's limit.
 */
export async function refreshOnchainAll() {
	const markets = await cgMarkets();
	const done: string[] = [];
	for (const f of COINS) {
		const m = matchMarket(markets, f);
		const id = m?.id ?? (await usableCgId(f.coingeckoId));
		if (!id) continue;
		const detail = await cached(k(`cg:coin:${id}`), TTL.coinDetail, () => cg().coin(id)).catch(() => null);
		if (await onchain(f, id, detail, m?.current_price ?? null)) done.push(f.symbol);
	}
	return done;
}

/** The coin's social accounts from CoinGecko, as links. */
function socialLinks(detail: realCg.CgCoin | null): { kind: 'x' | 'telegram' | 'discord' | 'reddit' | 'github' | 'facebook'; url: string }[] {
	const l = detail?.links;
	if (!l) return [];
	const out: { kind: 'x' | 'telegram' | 'discord' | 'reddit' | 'github' | 'facebook'; url: string }[] = [];
	if (l.twitter_screen_name) out.push({ kind: 'x', url: `https://x.com/${l.twitter_screen_name}` });
	if (l.telegram_channel_identifier) out.push({ kind: 'telegram', url: `https://t.me/${l.telegram_channel_identifier}` });
	const discord = l.chat_url?.find((u) => /discord\.(gg|com)/.test(u));
	if (discord) out.push({ kind: 'discord', url: discord });
	if (l.subreddit_url && /reddit\.com\/r\/[^/]+/.test(l.subreddit_url)) out.push({ kind: 'reddit', url: l.subreddit_url });
	const gh = l.repos_url?.github?.find(Boolean);
	if (gh) out.push({ kind: 'github', url: gh });
	if (l.facebook_username) out.push({ kind: 'facebook', url: `https://www.facebook.com/${l.facebook_username}` });
	return out;
}

/**
 * For a coin Monierate doesn't quote against the local currency (cNGN), one
 * list per active Monierate pair that sells it (USDT→cNGN, USDC→cNGN, …): the
 * exchanges that give the most of it per unit paid. Empty when there is none.
 */
async function bestVia(symbol: string): Promise<{ via: string; rows: { code: string; name: string; icon: string | null; amount: number }[] }[]> {
	const markets = await cached(k('mr:markets'), TTL.coverage, () => mr().markets()).catch(() => [] as realMr.MarketCoverage[]);
	const pairs = markets.find((m) => m.market === 'parallel' && m.available)?.pairs ?? {};
	const order = (c: string) => (c === 'USDT' ? 0 : c === 'USDC' ? 1 : 2);
	// Platforms that support the coin at their local-currency rates (cNGN at NGN rates).
	const asLocal = coinFacts(symbol)?.quotedAsLocal;
	const vias = [...new Set([...Object.keys(pairs).filter((via) => via !== symbol && pairs[via]?.includes(symbol)), ...(asLocal ? ['USDT', 'USDC'] : [])])]
		.sort((a, b) => order(a) - order(b) || a.localeCompare(b));
	const lists = await Promise.all(
		vias.map(async (via) => {
			const [direct, local] = await Promise.all([
				pairs[via]?.includes(symbol) ? pairProviders(tickerOf(via, symbol), 1800).catch(() => []) : [],
				asLocal ? pairProviders(tickerOf(via, asLocal.local), 1800).catch(() => []) : []
			]);
			const listed = new Set(direct.map((p) => p.provider_id));
			const list = [...direct, ...local.filter((p) => asLocal!.providers.includes(p.provider_id) && !listed.has(p.provider_id))];
			// Selling one unit of `via` on the exchange gives you `rate_sell` of the coin: more is better.
			const rows = list
				.map(toRow)
				.filter((r) => r.sell !== null)
				.sort((a, b) => b.sell! - a.sell!)
				.slice(0, 5)
				.map((r) => ({ code: r.code, name: r.name, icon: r.icon, amount: r.sell! }));
			return { via, rows };
		})
	);
	return lists.filter((l) => l.rows.length);
}

/** Chart ranges on stablecoin pages, and the days of history each asks CoinGecko for. */
export const CHART_RANGES = ['24H', '7D', '30D', '90D', '1Y', 'ALL'] as const;
export type ChartRange = (typeof CHART_RANGES)[number];
export const isChartRange = (r: string | null): r is ChartRange => !!r && (CHART_RANGES as readonly string[]).includes(r);
export function chartDays(range: ChartRange) {
	// CoinGecko's free Demo plan serves one year of history; paid plans go back further.
	const paid = !!COINGECKO_PLAN && !/^(demo|free)\b/i.test(COINGECKO_PLAN.trim());
	return { '24H': 1, '7D': 7, '30D': 30, '90D': 90, '1Y': 365, ALL: paid ? 3650 : 365 }[range];
}

/** The CoinGecko id behind a stablecoin page's symbol (maintained profile or CoinGecko's list). */
async function coinIdFor(symbol: string) {
	const facts = coinFacts(symbol);
	const markets = await cgMarkets();
	const m = facts ? matchMarket(markets, facts) : (markets.find((x) => x.symbol.toUpperCase() === symbol.toUpperCase()) ?? null);
	return m?.id ?? (await usableCgId(facts?.coingeckoId));
}

/** Price and market-cap series (lines and candles) for one coin and range. */
async function chartData(id: string | null, days: number) {
	const [chart, ohlc, hourly] = await Promise.all([
		id ? cached(k(`cg:chart:${id}:${days}`), TTL.pegHistory, () => cg().marketChart(id, days)).catch(() => null) : null,
		id ? cached(k(`cg:ohlc:${id}:${days}`), TTL.pegHistory, () => cg().ohlc(id, days)).catch(() => null) : null,
		id && days <= 90 ? cached(k(`cg:chartH:${id}:${days}`), TTL.pegHistory, () => cg().marketChartHourly(id, days)).catch(() => null) : null
	]);
	const intraday = days <= 7;
	return {
		pegHistory: (chart?.prices ?? []).map(([t, p]) => ({ date: stamp(t, intraday), price: p })),
		// Timestamps are candle close times: label each candle with its start
		// (a daily candle closing at 00:00 belongs to the day before).
		candles: (ohlc ?? []).map(([t, o, h, l, c], i, all) => {
			const step = all.length > 1 ? (i ? t - all[i - 1][0] : all[1][0] - t) : 86400000;
			return { date: stamp(t - step, intraday), o, h, l, c };
		}),
		// Market cap has no OHLC endpoint: 24H hourly candles from 5-minute values,
		// 7D 4-hourly and up to 90D daily from hourly values, 4-day candles beyond.
		capCandles: hourly?.market_caps?.length ? toCandles(hourly.market_caps, days <= 1 ? 1 : days <= 7 ? 4 : 24) : toCandles(chart?.market_caps ?? [], 96),
		marketCaps: (chart?.market_caps ?? []).filter(([, v]) => v > 0).map(([t, v]) => ({ date: stamp(t, intraday), value: v }))
	};
}
export type ChartData = Awaited<ReturnType<typeof chartData>>;

/** Chart data for a stablecoin page's range switcher (null if the coin is unknown). */
export async function coinChart(symbol: string, range: ChartRange): Promise<ChartData | null> {
	const id = await coinIdFor(symbol);
	return id ? chartData(id, chartDays(range)) : null;
}

export async function stablecoinDetail(symbol: string, local: string, days: number) {
	const facts = coinFacts(symbol);
	const markets = await cgMarkets();
	const m = facts ? matchMarket(markets, facts) : markets.find((x) => x.symbol.toUpperCase() === symbol.toUpperCase()) ?? null;
	const f: CoinFacts | null =
		facts ??
		(m
			? listedFacts(m)
			: null);
	if (!f) return null;
	const id = m?.id ?? (facts ? await usableCgId(facts.coingeckoId) : f.coingeckoId);
	const [detail, series, mid, cov, news, read] = await Promise.all([
		id ? cached(k(`cg:coin:${id}`), TTL.coinDetail, () => cg().coin(id)).catch(() => null) : null,
		chartData(id, days),
		midRates().catch(() => null),
		coverage(),
		id ? cached(k(`cg:news:${id}`), TTL.news, () => cg().news(id)).catch(() => [] as realCg.CgNews[]) : ([] as realCg.CgNews[]),
		contractSupplies().catch(() => ({}))
	]);
	const pv = pegUsd(f.peg, mid?.rates);
	const chains = Object.keys(detail?.detail_platforms ?? {})
		.filter(Boolean)
		.map((c) => c.replace(/-/g, ' ').replace(/\b\w/g, (x) => x.toUpperCase()));
	const quotedHere = (cov.localsByCoin[f.symbol] ?? []).includes(local);
	return {
		facts: f,
		image: m?.image || null,
		price: m?.current_price ?? null,
		pegValue: pv,
		deviation: m?.current_price && pv ? (m.current_price / pv - 1) * 100 : null,
		...supplyAndCap(f, m, pv, read),
		rank: m?.market_cap_rank ?? null,
		change24h: m?.price_change_percentage_24h ?? null,
		chains,
		homepage: detail?.links?.homepage?.find(Boolean) ?? f.website,
		socials: socialLinks(detail),
		coingeckoUrl: id ? `https://www.coingecko.com/en/coins/${detail?.web_slug || id}` : null,
		news: news.filter((n) => n.title && n.url).slice(0, 6).map((n) => ({ title: n.title, url: n.url, image: n.image || null, source: n.source_name, date: n.posted_at })),
		altBest: quotedHere ? [] : await bestVia(f.symbol),
		dexPools: await dexPools(detail),
		onchain: await onchain(f, id, detail, m?.current_price ?? null),
		...series,
		markets: (cov.localsByCoin[f.symbol] ?? []).length ? await acrossMarkets(f.symbol) : [],
		board: quotedHere ? await board(f.symbol, local) : null,
		...(await marketBests(f.symbol)),
		peers: await dollarPeers(f.symbol, local, markets)
	};
}

/**
 * Best buy and sell in every market that quotes a coin, and how many distinct
 * exchanges quote it worldwide (copies up to 30 minutes old are fine here).
 */
async function marketBests(coin: string) {
	const cov = await coverage();
	const rows = await Promise.all(
		(cov.localsByCoin[coin] ?? []).map(async (local) => {
			const list = (await pairProviders(tickerOf(coin, local), 1800).catch(() => [])).filter((p) => p.provider_id !== 'cbn' && (p.rate_buy || p.rate_sell));
			const buys = list.map((p) => p.rate_buy).filter((v): v is number => !!v && v > 0);
			const sells = list.map((p) => p.rate_sell).filter((v): v is number => !!v && v > 0);
			return { local, bestBuy: buys.length ? Math.min(...buys) : null, bestSell: sells.length ? Math.max(...sells) : null, exchanges: list.length, codes: list.map((p) => p.provider_id) };
		})
	);
	return {
		bests: Object.fromEntries(rows.map((r) => [r.local, { bestBuy: r.bestBuy, bestSell: r.bestSell, exchanges: r.exchanges }])),
		exchangesWorldwide: new Set(rows.flatMap((r) => r.codes)).size
	};
}

/** This coin and the largest other dollar stablecoins, with their spread and exchange count in `local`. */
async function dollarPeers(symbol: string, local: string, markets: realCg.CgMarket[]) {
	const cov = await coverage();
	const dollar = COINS.filter((c) => c.peg === 'USD');
	const withCap = dollar
		.map((f) => ({ f, m: matchMarket(markets, f) }))
		.sort((a, b) => (b.m?.market_cap ?? 0) - (a.m?.market_cap ?? 0));
	const mine = withCap.find((x) => x.f.symbol === symbol.toUpperCase());
	const list = [...(mine ? [mine] : []), ...withCap.filter((x) => x !== mine)].slice(0, 4);
	return Promise.all(
		list.map(async ({ f, m }) => {
			const quoted = (cov.localsByCoin[f.symbol] ?? []).includes(local);
			const b = quoted ? await board(f.symbol, local).catch(() => null) : null;
			return {
				symbol: f.symbol,
				display: f.display,
				type: f.type,
				price: m?.current_price ?? null,
				deviation: m?.current_price ? (m.current_price - 1) * 100 : null,
				spread: b?.stats.buy && b?.stats.sell ? b.stats.buy - b.stats.sell : null,
				exchanges: b ? b.providers.length : null
			};
		})
	);
}

/** Light market data for comparing coins (peg health). */
export async function pegSnapshot(symbols: string[]) {
	const [markets, mid] = await Promise.all([cgMarkets(), midRates().catch(() => null)]);
	return symbols.map((s) => {
		const f = coinFacts(s);
		const m = f ? matchMarket(markets, f) : null;
		const pv = pegUsd(f?.peg ?? 'USD', mid?.rates);
		const price = m?.current_price ?? null;
		return { symbol: s, display: f?.display ?? s, price, deviation: price && pv ? (price / pv - 1) * 100 : null, spark: (m?.sparkline_in_7d?.price ?? []).filter((_, i) => i % 4 === 0) };
	});
}

export { today };

/** Ticker strip: average price and 24h change for every stablecoin pair. */
export async function tickerStrip() {
	const [cov, all] = await Promise.all([coverage(), summaries().catch(() => [])]);
	const out: { coin: string; local: string; avg: number | null; change: number | null }[] = [];
	for (const local of cov.locals)
		for (const coin of cov.coinsByLocal[local]) {
			const s = all.find((p) => p.code === tickerOf(coin, local));
			if (s) out.push({ coin, local, avg: s.price?.average ?? null, change: s.price_change_percent_24hr ?? null });
		}
	return out;
}

// ---------- Stablerate Fear & Greed Index (docs/fear-greed-index.md) ----------

/** Days of daily data gathered for the index: two years shown, plus room for the 30- and 90-day windows. */
const FG_DAYS = 900;
/** Monierate's daily history starts here (see markets.ts). */
const MR_START = '2025-10-28';
/** How many of the largest stablecoins make up "stablecoin market cap" (they hold almost all of it). */
const FG_STABLES = 10;

/** CoinGecko's daily points are stamped 00:00 UTC, the close of the day before. */
function byDay(points: [number, number][] | undefined) {
	const out = new Map<string, number>();
	for (const [t, v] of points ?? []) if (v != null && isFinite(v)) out.set(new Date(t - 1).toISOString().slice(0, 10), v);
	return out;
}

/** The raw daily series the index is calculated from, one value per completed UTC day (oldest first). */
export function fearGreedRaw(): Promise<FearGreedRaw> {
	return cached(k('fg:raw:v1'), 6 * 3600, async () => {
		const dates: string[] = [];
		for (let i = FG_DAYS; i >= 1; i--) dates.push(daysAgo(i));
		const along = (m: Map<string, number>) => dates.map((d) => m.get(d) ?? null);

		const [btc, global, stableCaps, markets] = await Promise.all([
			cg().marketChart('bitcoin', FG_DAYS),
			cg().globalMarketCapChart(FG_DAYS).catch((e) => {
				console.error('[data] global market cap chart', (e as Error).message);
				return null;
			}),
			stablecoinCapHistory(),
			fearGreedMarkets()
		]);
		// Without CoinGecko's global chart, Bitcoin's own market cap and volume stand in.
		const mcap = byDay(global?.market_cap ?? btc.market_caps);
		const volume = byDay(global?.volume ?? btc.total_volumes);
		return {
			dates,
			btc: along(byDay(btc.prices)),
			mcap: along(mcap),
			volume: along(volume),
			stableCap: along(stableCaps),
			markets: markets.map((m) => ({ ...m, close: along(m.close), ref: along(m.ref), spread: along(m.spread) }))
		};
	});
}

export interface FearGreedRaw {
	dates: string[];
	btc: (number | null)[];
	mcap: (number | null)[];
	volume: (number | null)[];
	stableCap: (number | null)[];
	markets: { local: string; refLabel: 'official' | 'mid-market'; close: (number | null)[]; ref: (number | null)[]; spread: (number | null)[] }[];
}

/** Sum of the largest stablecoins' daily market caps (CoinGecko), by date. */
async function stablecoinCapHistory() {
	const top = (await cgMarkets()).filter((m) => m.market_cap).slice(0, FG_STABLES);
	const charts = await Promise.all(top.map((m) => cg().marketChart(m.id, FG_DAYS).catch(() => null)));
	const sum = new Map<string, number>();
	for (const c of charts) for (const [d, v] of byDay(c?.market_caps)) sum.set(d, (sum.get(d) ?? 0) + v);
	return sum;
}

/**
 * Each market's USDT daily close, reference rate and spread, by date. The
 * reference is the CBN official rate for naira; for other markets Monierate has
 * no history, so we save today's mid-market rate every day and use what we have.
 * Spreads are saved too, as Monierate's spread analysis only reaches back a year.
 */
async function fearGreedMarkets() {
	const cov = await coverage();
	const locals = cov.localsByCoin['USDT'] ?? [];
	const mrDays = Math.ceil((Date.now() - Date.parse(MR_START + 'T00:00:00Z')) / 86400000);
	const mid = await midRates().catch(() => null);
	return Promise.all(
		locals.map(async (local) => {
			const ticker = tickerOf('USDT', local);
			const toMap = (pts: { date: string; close: number }[]) => new Map(pts.map((p) => [p.date, p.close]));
			const close = toMap(await pairHistory('USDT', local, mrDays));
			let ref: Map<string, number>;
			let refLabel: 'official' | 'mid-market' = 'mid-market';
			if (local === 'NGN') {
				ref = toMap(await referenceHistory('NGN', mrDays));
				refLabel = 'official';
			} else {
				const rate = mid?.rates?.[local];
				if (rate) await candlesPut(k(`mid:${local}`), [{ date: today(), open: rate, high: rate, low: rate, close: rate }]).catch(() => {});
				ref = toMap(await candlesGet(k(`mid:${local}`), MR_START, today()).catch(() => []));
			}
			const spread = await spreadHistory(ticker);
			return { local, refLabel, close, ref, spread };
		})
	);
}

/** Daily average spread for a pair: the last year from Monierate, kept permanently in `candles`. */
async function spreadHistory(ticker: string) {
	const series = k(`spr:${ticker}`);
	try {
		await cached(k(`mr:spreadday:${ticker}`), 12 * 3600, async () => {
			const r = await mr().spreadAnalysis(ticker, 365, 'day');
			const rows = r.trend.map((t) => ({ date: t.period.slice(0, 10), open: t.avg_spread, high: t.max_spread, low: t.min_spread, close: t.avg_spread }));
			await candlesPut(series, rows);
			return rows.length;
		});
	} catch (e) {
		console.error('[data] spreadHistory', ticker, (e as Error).message);
	}
	const rows = await candlesGet(series, MR_START, today()).catch(() => []);
	return new Map(rows.map((r) => [r.date, r.close]));
}

/** The index with everything the /fear-and-greed page shows (recalculated every 3 hours). */
export function fearGreedIndex() {
	return cached(k(`fg:index:${METHOD_VERSION}`), 3 * 3600, async () => computeIndex(await fearGreedRaw()));
}

/** Today's index and a little history for the homepage card, in the visitor's market (or Nigeria's where the market has no USDT rates). Never makes the homepage wait for a recalculation: a stale copy is shown while a fresh one is worked out in the background. */
export async function fearGreedSummary(local: string): Promise<FearGreedSummary | null> {
	const key = k(`fg:summary:${METHOD_VERSION}`);
	const refresh = async () => {
		const fg = await fearGreedIndex();
		const out: Record<string, FearGreedSummary> = {};
		for (const m of fg.markets) {
			let L = m.index.length - 1;
			while (L >= 0 && m.index[L] === null) L--;
			if (L < 0) continue;
			const at = (i: number) => (i >= 0 && m.index[i] !== null ? Math.round(m.index[i]!) : null);
			out[m.local] = { market: m.local, value: Math.round(m.index[L]!), yesterday: at(L - 1), week: at(L - 7), month: at(L - 30) };
		}
		await cacheSet(key, out);
		return out;
	};
	const pick = (all: Record<string, FearGreedSummary> | null) => (all ? (all[local] ?? all['NGN'] ?? Object.values(all)[0] ?? null) : null);
	const hit = await cacheGet<Record<string, FearGreedSummary>>(key).catch(() => null);
	if (hit) {
		if (Date.now() - hit.at > 3 * 3600 * 1000) later(refresh().catch((e) => console.error('[data] fearGreedSummary', (e as Error).message)));
		return pick(hit.value);
	}
	// First time: wait a little, but never hold the homepage up for long.
	return Promise.race([refresh().then(pick), new Promise<null>((r) => setTimeout(() => r(null), 8000))]).catch(() => null);
}
export interface FearGreedSummary {
	market: string;
	value: number;
	yesterday: number | null;
	week: number | null;
	month: number | null;
}

// ---------- Networks: one blockchain's stablecoins (/networks/solana) ----------

/** Each profiled coin's token contracts, by CoinGecko platform id (stablecoins.json → ids.contracts). */
const CONTRACTS: Record<string, Record<string, string>> = Object.fromEntries(
	coinFile.coins.map((c) => [c.symbol, ((c.ids as unknown as { contracts?: Record<string, string> }).contracts ?? {})])
);
/** A pool must hold this much (US dollars) to count for a price (Exchanges vs network, top pools). */
const POOL_MIN_LIQUIDITY = 50_000;

export interface NetworkCoin {
	symbol: string;
	display: string;
	name: string;
	image: string | null;
	type: string | null;
	peg: string | null;
	/** Supply on this network, in US dollars. */
	usd: number;
	/** Change in that supply over the snapshot's change window (see NetworkSnapshot.change). */
	change: number | null;
	/** Share of the coin's whole supply that is on this network. */
	share: number | null;
	/** Share of the coin's DEX trades on this network in 24 hours that bought it. */
	buyShare: number | null;
	/** 1 coin in another stablecoin with the same peg, in its busiest pool here. */
	pegPrice: { price: number; peer: string } | null;
}
export interface NetworkPool {
	pair: string;
	dex: string;
	liquidity: number;
	volume24h: number | null;
	url: string;
}
/** A local-currency stablecoin's pool against USDC: what 1 USDC costs in it, which is the local currency at 1:1. */
export interface NetworkFx {
	local: string;
	coin: string;
	display: string;
	dexPrice: number;
	dex: string;
	liquidity: number;
	url: string;
}
export interface NetworkSnapshot {
	slug: NetworkSlug;
	name: string;
	built: string;
	/** All tracked stablecoins on this network, in US dollars. */
	supply: number;
	/** Change in that supply: over 30 days, or since Stablerate started saving it when that's shorter. */
	change: { pct: number; usd: number; since: string; days: number } | null;
	/** Every stablecoin on every chain (CoinGecko market caps), for the network's share. */
	totalAll: number | null;
	/** 24-hour volume of the stablecoin pools found on this network. */
	dexVolume: number;
	coins: NetworkCoin[];
	pools: NetworkPool[];
	fx: NetworkFx[];
	/** Daily stablecoin supply on this network (US dollars), oldest first, up to a year. */
	history: { date: string; usd: number }[];
}

/**
 * One network's stablecoin snapshot, built from the same CoinGecko on-chain
 * data as the stablecoin pages (cached under the same keys, so the hourly
 * cron's refresh of every coin warms it) and from the daily supply per chain
 * that the cron saves. Method: docs/networks.md.
 */
async function buildNetwork(n: Network): Promise<NetworkSnapshot> {
	const [markets, mid] = await Promise.all([cgMarkets(), midRates().catch(() => null)]);
	const totalAll = markets.reduce((s, m) => s + (m.market_cap ?? 0), 0) || null;
	const on = COINS.filter((f) => CONTRACTS[f.symbol]?.[n.platform]);
	const per = await Promise.all(
		on.map(async (f) => {
			const address = CONTRACTS[f.symbol][n.platform];
			const [pools, info] = await Promise.all([
				coinPools(n.gt, address).catch(() => null),
				cached(k(`cg:tok:${n.gt}:${address}`), TTL.pegHistory, () => cg().tokenInfo(n.gt, address)).catch(() => null)
			]);
			return { f, address, m: matchMarket(markets, f), pools, info };
		})
	);

	const allPools = new Map<string, NetworkPool & { listed: boolean }>();
	const fx: NetworkFx[] = [];
	const coins: (NetworkCoin & { price: number | null })[] = [];
	for (const { f, address, m, pools, info } of per) {
		const price = m?.current_price ?? pegUsd(f.peg, mid?.rates);
		const tokens = Number(info?.data?.attributes?.normalized_total_supply);
		const usd = tokens > 0 && price ? tokens * price : 0;
		const peers = new Map(COINS.filter((c) => c.coingeckoId && c.peg && c.peg === f.peg && c.symbol !== f.symbol).map((c) => [c.coingeckoId!, c.display]));
		const localPeg = !!f.peg && f.peg !== 'USD' && !!CURRENCIES[f.peg];
		let bought = 0, sold = 0, pegBest: { price: number; peer: string; volume: number } | null = null, fxBest: NetworkFx | null = null;
		if (pools) {
			const inc = pools.included ?? [];
			const dexName = new Map(inc.filter((i) => i.type === 'dex').map((i) => [i.id, i.attributes.name ?? i.id]));
			const token = new Map(inc.filter((i) => i.type === 'token').map((i) => [i.id, i.attributes]));
			const mine = `${n.gt}_${address}`.toLowerCase();
			for (const pool of pools.data) {
				const a = pool.attributes, r = pool.relationships;
				const base = r?.base_token?.data?.id ?? '', quote = r?.quote_token?.data?.id ?? '';
				const dex = dexName.get(r?.dex?.data?.id ?? '') ?? r?.dex?.data?.id ?? 'DEX';
				const liquidity = Number(a.reserve_in_usd) || 0;
				const volume = a.volume_usd?.h24 != null ? Number(a.volume_usd.h24) : null;
				const url = `https://www.geckoterminal.com/${n.gt}/pools/${a.address}`;
				// Same rule as the stablecoin pages: both tokens listed on CoinGecko, two-token pools only.
				const listed = !r?.quote_tokens?.data?.length && !!token.get(base)?.coingecko_coin_id && !!token.get(quote)?.coingecko_coin_id;
				if (!allPools.has(a.address)) allPools.set(a.address, { pair: a.name, dex, liquidity, volume24h: volume, url, listed });
				if (!listed) continue;
				const isBase = base.toLowerCase() === mine, isQuote = quote.toLowerCase() === mine;
				if (!isBase && !isQuote) continue;
				const tx = a.transactions?.h24 ?? {};
				bought += Number((isBase ? tx.buys : tx.sells) ?? 0);
				sold += Number((isBase ? tx.sells : tx.buys) ?? 0);
				const other = token.get(isBase ? quote : base)?.coingecko_coin_id ?? null;
				// 1 of this coin in the other token: the base's price in the quote, or the other way round.
				const px = Number(isBase ? a.base_token_price_quote_token : a.quote_token_price_base_token);
				const peer = other ? peers.get(other) ?? null : null;
				if (peer && px > 0 && (!pegBest || (volume ?? 0) > pegBest.volume)) pegBest = { price: px, peer, volume: volume ?? 0 };
				// A local stablecoin against USDC: 1 USDC in the local coin, which is 1:1 with the currency.
				if (localPeg && other === 'usd-coin' && px > 0 && liquidity >= POOL_MIN_LIQUIDITY && (!fxBest || liquidity > fxBest.liquidity)) {
					fxBest = { local: f.peg!, coin: f.symbol, display: f.display, dexPrice: 1 / px, dex, liquidity, url };
				}
			}
		}
		if (fxBest) fx.push(fxBest);
		if (!usd) continue;
		const total = m?.market_cap ?? null;
		coins.push({
			symbol: f.symbol,
			display: f.display,
			name: f.name,
			image: m?.image || null,
			type: f.type,
			peg: f.peg,
			usd,
			change: null,
			share: total ? Math.min(100, (usd / total) * 100) : null,
			buyShare: bought + sold ? (bought / (bought + sold)) * 100 : null,
			pegPrice: pegBest ? { price: pegBest.price, peer: pegBest.peer } : null,
			price
		});
	}

	// Daily supply on this network from the cron's saved copies (oc:SYMBOL:network,
	// token amounts), valued at today's price. Coins without saved copies count in
	// today's total but not in the history or the change.
	const series = await Promise.all(
		coins.map(async (c) => ({ c, days: await candlesGet(k(`oc:${c.symbol}:${n.gt}`), daysAgo(366), today()).catch(() => [] as Candle[]) }))
	);
	const tracked = series.filter((s) => s.days.length);
	const start = tracked.reduce((d, s) => (s.days[0].date > d ? s.days[0].date : d), '');
	const dates = [...new Set(tracked.flatMap((s) => s.days.map((d) => d.date)))].filter((d) => d >= start).sort();
	const history = dates.map((date) => ({
		date,
		usd: tracked.reduce((sum, s) => {
			const last = s.days.findLast((d) => d.date <= date);
			return sum + (last ? last.close * (s.c.price ?? 0) : 0);
		}, 0)
	}));
	const valueOn = (days: Candle[], date: string) => days.findLast((d) => d.date <= date)?.close ?? null;
	const end = dates.at(-1) ?? null;
	const from = end ? dates.findLast((d) => d <= new Date(Date.parse(end) - 30 * 86400000).toISOString().slice(0, 10)) ?? dates[0] : null;
	for (const s of tracked) {
		const a = from ? valueOn(s.days, from) : null, b = end ? valueOn(s.days, end) : null;
		s.c.change = a && b && from !== end ? (b / a - 1) * 100 : null;
	}
	const first = history.find((h) => h.date === from), last = history.at(-1);
	const change = first && last && from !== end && first.usd ? { pct: (last.usd / first.usd - 1) * 100, usd: last.usd - first.usd, since: from!, days: Math.round((Date.parse(end!) - Date.parse(from!)) / 86400000) } : null;

	const pools = [...allPools.values()];
	return {
		slug: n.slug,
		name: n.name,
		built: new Date().toISOString(),
		supply: coins.reduce((s, c) => s + c.usd, 0),
		change,
		totalAll,
		dexVolume: pools.filter((p) => p.listed).reduce((s, p) => s + (p.volume24h ?? 0), 0),
		coins: coins.sort((a, b) => b.usd - a.usd).map(({ price: _, ...c }) => c),
		pools: pools
			.filter((p) => p.listed && p.liquidity > 0 && (p.volume24h ?? 0) >= POOL_MIN_LIQUIDITY)
			.sort((a, b) => b.liquidity - a.liquidity)
			.slice(0, 5)
			.map(({ listed: _, ...p }) => p),
		fx: fx.sort((a, b) => b.liquidity - a.liquidity),
		history
	};
}

const networkKey = (slug: string) => k(`net:${slug}:v2`);

/** Rebuilds every network's snapshot. Run hourly by the cron, after refreshOnchainAll has refreshed each coin. */
export async function refreshNetworksAll() {
	const done: string[] = [];
	for (const n of NETWORKS) {
		const snap = await buildNetwork(n).catch((e) => (console.error('[data] network', n.slug, (e as Error).message), null));
		if (!snap) continue;
		await cacheSet(networkKey(n.slug), snap);
		done.push(n.slug);
	}
	return done;
}

export interface NetworkPlatform {
	code: string;
	name: string;
	icon: string | null;
	kind: string;
	support: NetworkSupport;
	/** The platform's cheapest buy price for USDT or USDC in the visitor's currency, if it quotes one. */
	price: number | null;
}

/**
 * Everything the Networks page shows for one network and currency: the saved
 * snapshot (rebuilt hourly by the cron; built here only when there is none),
 * plus today's exchange prices and the platforms that support the network.
 */
export async function networkPage(slug: string, local: string) {
	const n = networkBySlug(slug);
	if (!n) return null;
	const [snap, profiles, usdt, usdc] = await Promise.all([
		cached(networkKey(n.slug), 2 * 3600, () => buildNetwork(n)),
		exchangeProfiles().catch(() => [] as realMr.ProviderProfile[]),
		pairProviders(tickerOf('USDT', local)).catch(() => [] as realMr.PairProvider[]),
		pairProviders(tickerOf('USDC', local)).catch(() => [] as realMr.PairProvider[])
	]);

	// Exchanges vs network: the cheapest exchange price for 1 USDC in each local
	// currency, next to the pool's. A gap over 20% means the pool isn't a usable
	// price (a mispriced or wrong pool), so the row is left out.
	const fx = (
		await Promise.all(
			snap.fx.map(async (r) => {
				const list = r.local === local ? usdc : await pairProviders(tickerOf('USDC', r.local)).catch(() => [] as realMr.PairProvider[]);
				const buys = list.filter((p) => p.provider_id !== 'cbn').map((p) => quote(p.rate_buy)).filter((v): v is number => v !== null);
				const ex = buys.length ? Math.min(...buys) : null;
				const diff = ex ? (r.dexPrice / ex - 1) * 100 : null;
				return ex && diff !== null && Math.abs(diff) <= 20 ? { ...r, ex, diff } : null;
			})
		)
	).filter((r) => r !== null);

	const byCode = new Map(profiles.map((p) => [p.code, p]));
	const priceOf = (code: string) => {
		const v = [...usdt, ...usdc].filter((p) => p.provider_id === code).map((p) => quote(p.rate_buy)).filter((x): x is number => x !== null);
		return v.length ? Math.min(...v) : null;
	};
	const platforms: NetworkPlatform[] = Object.entries(EXCHANGES)
		.filter(([code, e]) => e.networks?.[n.slug] && !HIDDEN_PROVIDERS.has(code))
		.map(([code, e]) => {
			const p = byCode.get(code);
			return {
				code,
				name: p?.name ?? code.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
				icon: p?.icon ? iconUrl(p.icon) : null,
				kind: e.kind,
				support: e.networks![n.slug],
				price: priceOf(code)
			};
		})
		.sort((a, b) => (a.price === null ? 1 : 0) - (b.price === null ? 1 : 0) || (a.price ?? 0) - (b.price ?? 0) || a.name.localeCompare(b.name));

	return { network: { slug: n.slug, name: n.name }, local, snap, fx, platforms };
}
export type NetworkPageData = NonNullable<Awaited<ReturnType<typeof networkPage>>>;
