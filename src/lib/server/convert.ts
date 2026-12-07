// The converter: any currency Monierate or CoinGecko prices, to any other.
//
// - A stablecoin against a local currency that exchanges quote (USDT → NGN):
//   the average of those exchanges, and what each one would pay.
// - Anything else (TZS → USDC, NGN → GHS, EUR → USDT): Monierate's market rate,
//   crossed through the US dollar. The parallel (street) rate is used for a
//   currency where Monierate has one, the mid-market rate otherwise.
// - A coin Monierate doesn't price (DAI, ETH) takes CoinGecko's dollar price,
//   crossed with Monierate's rate for the other side (DAI → NGN).
// - A pair Monierate can't price at all, or while it's down: CoinGecko alone.
// - Wherever CoinGecko prices both sides, its own rate comes along too, so the
//   page can show both sources side by side.
import * as realMr from './monierate.ts';
import * as realCg from './coingecko.ts';
import { board, coinImages, coingeckoIds, coverage, usingSample, COINS } from './data.ts';
import { cached, TTL } from './cache.ts';
import { monierate as sampleMr, coingecko as sampleCg } from './sample.ts';
import { CRYPTO, CURRENCIES } from '#lib/currencies.ts';
import type { Board, Coverage } from '#lib/types.ts';

const mr = () => (usingSample() ? sampleMr : realMr);
const cg = () => (usingSample() ? sampleCg : realCg);
const k = (key: string) => (usingSample() ? 'sample:' : '') + key;

/**
 * CoinGecko's prices: the dollar price of each profiled stablecoin and each
 * crypto we offer (with their logos), and units of each currency per US dollar.
 */
async function cgRates() {
	return cached(k('cg:convert:v2'), TTL.rates, async () => {
		// Every coin in the registry (docs/asset-identity.md), less any the identity check holds.
		const wanted = Object.entries(await coingeckoIds().catch(() => ({}) as Record<string, string>));
		const [markets, fx] = await Promise.all([
			cg().marketsById([...new Set(wanted.map(([, id]) => id))]).catch(() => [] as realCg.CgMarket[]),
			cg().exchangeRates().catch(() => null)
		]);
		const coins: Record<string, number> = {};
		const images: Record<string, string> = {};
		let ts = 0;
		for (const [sym, id] of wanted) {
			const m = markets.find((x) => x.id === id);
			if (!m?.current_price || m.current_price <= 0) continue;
			coins[sym] = m.current_price;
			if (m.image) images[sym] = m.image;
			ts = Math.max(ts, m.last_updated ? Date.parse(m.last_updated) || 0 : 0);
		}
		// /exchange_rates is per bitcoin: divide by the dollar's to get units per dollar.
		const usd = fx?.rates.usd?.value;
		const fiat: Record<string, number> = {};
		if (usd) for (const [code, r] of Object.entries(fx!.rates)) if (r.type === 'fiat' && r.value > 0 && CURRENCIES[code.toUpperCase()]) fiat[code.toUpperCase()] = r.value / usd;
		if (usd && !ts) ts = Date.now();
		return { coins, fiat, images, updatedAt: ts ? new Date(ts).toISOString() : null };
	});
}
type CgRates = Awaited<ReturnType<typeof cgRates>>;
/** CoinGecko's units of `code` per US dollar. */
const cgUnits = (g: CgRates, code: string) => (code === 'USD' ? 1 : g.coins[code] ? 1 / g.coins[code] : g.fiat[code]);
/** CoinGecko's own rate: units of `to` for one `from`, where it prices both. */
function cgRate(g: CgRates, from: string, to: string) {
	const f = cgUnits(g, from), t = cgUnits(g, to);
	return f && t ? t / f : null;
}

export interface ConvertOptions {
	coins: string[]; // stablecoins
	locals: string[]; // currencies Stablerate tracks exchanges for
	others: string[]; // every other currency Monierate prices
	crypto: string[];
	images: Record<string, string>; // coin logos
}

/** Every currency the converter offers, in the groups its pickers show. */
export async function convertOptions(cov?: Coverage): Promise<ConvertOptions> {
	const [c, markets, images, g] = await Promise.all([
		cov ?? coverage(),
		cached(k('mr:markets'), TTL.coverage, () => mr().markets()).catch(() => [] as realMr.MarketCoverage[]),
		coinImages().catch(() => ({}) as Record<string, string>),
		cgRates()
	]);
	const priced = new Set(markets.filter((m) => m.available).flatMap((m) => m.currencies ?? []));
	const coins = Object.keys(c.localsByCoin);
	for (const s of ['USDT', 'USDC']) if ((priced.has(s) || g.coins[s]) && !coins.includes(s)) coins.push(s);
	// Then every profiled stablecoin either source prices (DAI, PYUSD, EURC…), in the list's order.
	for (const f of COINS) if ((priced.has(f.symbol) || g.coins[f.symbol]) && !coins.includes(f.symbol) && !c.locals.includes(f.symbol)) coins.push(f.symbol);
	const crypto = Object.keys(CRYPTO).filter((x) => priced.has(x) || g.coins[x]);
	const taken = new Set([...coins, ...c.locals, ...Object.keys(CRYPTO)]);
	// Currencies either source prices (CoinGecko's fill in while Monierate is down or doesn't have one).
	const others = [...new Set([...priced, ...Object.keys(g.fiat)])].filter((x) => !taken.has(x)).sort((a, b) => (a === 'USD' ? -1 : b === 'USD' ? 1 : a.localeCompare(b)));
	return { coins, locals: c.locals, others, crypto, images: { ...g.images, ...images } };
}

export const allCodes = (o: ConvertOptions) => [...o.coins, ...o.locals, ...o.others, ...o.crypto];

/**
 * Units of each currency per US dollar, on the mid and the parallel market, and
 * which pairs Monierate has a parallel (street) market for.
 */
export async function usdRates() {
	return cached(k('mr:convert:usd:v2'), TTL.rates, async () => {
		const [mid, par, markets] = await Promise.all([
			mr().latest('USD', 'mid').catch(() => null),
			mr().latest('USD', 'parallel').catch(() => null),
			cached(k('mr:markets'), TTL.coverage, () => mr().markets()).catch(() => [] as realMr.MarketCoverage[])
		]);
		const pick = (r: realMr.LatestRates | null, only?: 'parallel') =>
			Object.fromEntries(Object.entries(r?.rates ?? {}).filter(([c, v]) => v > 0 && (!only || (r?.sources?.[c] ?? 'parallel') === only)));
		const ts = Math.max(mid?.timestamp ?? 0, par?.timestamp ?? 0);
		return {
			mid: { ...pick(mid), USD: 1 } as Record<string, number>,
			parallel: { ...pick(par, 'parallel'), USD: 1 } as Record<string, number>,
			pairs: markets.find((m) => m.market === 'parallel' && m.available)?.pairs ?? {},
			updatedAt: ts ? new Date(ts < 1e12 ? ts * 1000 : ts).toISOString() : null
		};
	});
}

// The dollar and dollar stablecoins count as one side when looking for a parallel market.
const DOLLARS = ['USD', 'USDT', 'USDC'];
const sides = (c: string) => (DOLLARS.includes(c) ? DOLLARS : [c]);

export interface Conversion {
	from: string;
	to: string;
	/** Units of `to` for one `from`; null when nothing prices this pair. */
	rate: number | null;
	/** coingecko: CoinGecko alone (Monierate doesn't price the pair, or is down). */
	source: 'exchanges' | 'parallel' | 'mid' | 'coingecko' | null;
	updatedAt: string | null;
	/** Sides priced with CoinGecko's dollar price inside a Monierate rate (DAI in DAI → NGN). */
	cgSides: string[];
	/** CoinGecko's own rate for the pair, shown beside the main one; null where it doesn't price both sides or is the main rate. */
	alt: { rate: number; updatedAt: string | null } | null;
	/** Set when exchanges quote the pair: the stablecoin, the local currency, and which way. */
	exchanges: { coin: string; local: string; dir: 'sell' | 'buy'; board: Board } | null;
}

export async function conversion(from: string, to: string, o: ConvertOptions, cov?: Coverage): Promise<Conversion> {
	const [c, g] = await Promise.all([cov ?? coverage(), cgRates()]);
	const cgOwn = cgRate(g, from, to);
	const alt = cgOwn ? { rate: cgOwn, updatedAt: g.updatedAt } : null;
	const onlyCg = (): Conversion => ({ from, to, rate: cgOwn, source: cgOwn ? 'coingecko' : null, updatedAt: cgOwn ? g.updatedAt : null, cgSides: [], alt: null, exchanges: null });
	const usd = await usdRates();
	// Safety net: Monierate's rate and CoinGecko's never sit more than 2.5× apart
	// for the same pair (street premiums stay well inside that). Further apart
	// means a pair read the wrong way round or a wrong match: don't show it.
	const sane = (r: Conversion): Conversion => {
		if (r.rate && r.alt && (r.rate / r.alt.rate > 2.5 || r.alt.rate / r.rate > 2.5)) {
			console.warn(`[convert] ${from}→${to}: ${r.source} rate ${r.rate} vs CoinGecko ${r.alt.rate}; using CoinGecko's`);
			return onlyCg();
		}
		return r;
	};
	// Exchanges quote the pair: a stablecoin against a local currency (USDT → NGN),
	// or a dollar coin against a stablecoin that's priced like a local one
	// (USDT → cNGN). Monierate also lists cngnusdt, but with the same naira-per-
	// USDT number, so a pair between two stablecoins is only ever read from the
	// dollar coin's side and turned round for the other direction.
	const facts = (x: string) => COINS.find((f) => f.symbol === x);
	const quotes = (coin: string, local: string) =>
		!!c.localsByCoin[coin]?.includes(local) || (facts(coin)?.peg === 'USD' && !!facts(local) && facts(local)!.peg !== 'USD' && !!usd.pairs[coin]?.includes(local));
	const sell = quotes(from, to); // coin → local
	const buy = !sell && quotes(to, from); // local → coin
	if (sell || buy) {
		const coin = sell ? from : to, local = sell ? to : from;
		const b = await board(coin, local).catch(() => null);
		if (b?.providers.length && b.stats.avg) {
			return sane({ from, to, rate: sell ? b.stats.avg : 1 / b.stats.avg, source: 'exchanges', updatedAt: b.stats.updatedAt, cgSides: [], alt, exchanges: { coin, local, dir: sell ? 'sell' : 'buy', board: b } });
		}
	}
	const { mid, pairs, updatedAt } = usd;
	const parallel = { ...usd.parallel };
	// A stablecoin Monierate quotes only against the dollar coins (cNGN: USDT →
	// cNGN on exchanges) gets its dollar rate from the exchanges' average.
	await Promise.all(
		[from, to]
			.filter((x) => !!facts(x) && !mid[x] && !parallel[x])
			.map(async (x) => {
				const via = ['USDT', 'USDC'].find((d) => pairs[d]?.includes(x));
				const avg = via ? (await board(via, x).catch(() => null))?.stats.avg : null;
				if (avg) parallel[x] = avg;
			})
	);
	// A side Monierate doesn't price (DAI, ETH, or anything while it's down)
	// takes CoinGecko's dollar price, so it counts as the dollar below.
	const inMr = (x: string) => x === 'USD' || !!mid[x] || !!parallel[x];
	const cgSides = [from, to].filter((x) => !inMr(x));
	const mf = inMr(from) ? from : 'USD', mt = inMr(to) ? to : 'USD';
	// Nothing of Monierate's left (DAI → USD, ETH → JPY while it's down): CoinGecko alone.
	if (mf === 'USD' && mt === 'USD') return onlyCg();
	// The street rate only where Monierate has a parallel market for the pair
	// (EUR → NGN, USD → NGN, NGN → GHS, TZS → NGN through the dollar); GBP → JPY
	// and the like use the mid-market rate.
	const direct = (a: string, b: string) => sides(a).some((x) => sides(b).some((y) => pairs[x]?.includes(y) || pairs[y]?.includes(x)));
	// A direct street market (EUR → NGN), or both sides with one against the dollar (TZS → NGN).
	const street = direct(mf, mt) || (direct(mf, 'USD') && direct(mt, 'USD'));
	// Each side's street rate where it has one (the dollar coins and the euro
	// don't), its mid-market rate otherwise.
	const useStreet = street && (mf !== 'USD' && !!parallel[mf] || mt !== 'USD' && !!parallel[mt]);
	// (A coin with only an exchange rate, cNGN, uses it on the mid-market too.)
	const units = (x: string, m: string) => (inMr(x) ? ((useStreet ? parallel[m] : undefined) ?? mid[m] ?? parallel[m] ?? (m === 'USD' ? 1 : undefined)) : cgUnits(g, x));
	const f = units(from, mf);
	const t = units(to, mt);
	if (!f || !t) return onlyCg();
	return sane({ from, to, rate: t / f, source: useStreet ? 'parallel' : 'mid', updatedAt, cgSides, alt, exchanges: null });
}

/** The other conversions people look for, starting from a pair's own currencies. */
export function relatedPairs(from: string, to: string, o: ConvertOptions) {
	const out: { from: string; to: string }[] = [];
	const add = (f: string, t: string) => {
		if (f !== t && !out.some((x) => x.from === f && x.to === t) && !(f === from && t === to)) out.push({ from: f, to: t });
	};
	add(to, from);
	for (const c of o.coins.slice(0, 2)) for (const x of [from, to]) if (!o.coins.includes(x)) { add(c, x); add(x, c); }
	for (const l of o.locals.slice(0, 6)) add(from, l);
	return out.slice(0, 8);
}
