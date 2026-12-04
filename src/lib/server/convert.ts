// The converter: any currency Monierate prices, to any other.
//
// - A stablecoin against a local currency that exchanges quote (USDT → NGN):
//   the average of those exchanges, and what each one would pay.
// - Anything else (TZS → USDC, NGN → GHS, EUR → USDT): Monierate's market rate,
//   crossed through the US dollar. The parallel (street) rate is used for a
//   currency where Monierate has one, the mid-market rate otherwise.
import * as realMr from './monierate.ts';
import { board, coinImages, coverage, usingSample } from './data.ts';
import { cached, TTL } from './cache.ts';
import { monierate as sampleMr } from './sample.ts';
import type { Board, Coverage } from '#lib/types.ts';

const mr = () => (usingSample() ? sampleMr : realMr);
const k = (key: string) => (usingSample() ? 'sample:' : '') + key;

const CRYPTO = ['BTC'];

export interface ConvertOptions {
	coins: string[]; // stablecoins
	locals: string[]; // currencies Stablerate tracks exchanges for
	others: string[]; // every other currency Monierate prices
	crypto: string[];
	images: Record<string, string>; // coin logos
}

/** Every currency the converter offers, in the groups its pickers show. */
export async function convertOptions(cov?: Coverage): Promise<ConvertOptions> {
	const [c, markets, images] = await Promise.all([
		cov ?? coverage(),
		cached(k('mr:markets'), TTL.coverage, () => mr().markets()).catch(() => [] as realMr.MarketCoverage[]),
		coinImages().catch(() => ({}) as Record<string, string>)
	]);
	const priced = new Set(markets.filter((m) => m.available).flatMap((m) => m.currencies ?? []));
	const coins = Object.keys(c.localsByCoin);
	for (const s of ['USDT', 'USDC']) if (priced.has(s) && !coins.includes(s)) coins.push(s);
	const taken = new Set([...coins, ...c.locals, ...CRYPTO]);
	const others = [...priced].filter((x) => !taken.has(x)).sort((a, b) => (a === 'USD' ? -1 : b === 'USD' ? 1 : a.localeCompare(b)));
	return { coins, locals: c.locals, others, crypto: CRYPTO.filter((x) => priced.has(x)), images };
}

export const allCodes = (o: ConvertOptions) => [...o.coins, ...o.locals, ...o.others, ...o.crypto];

/** Units of each currency per US dollar, and whether that's the parallel or mid-market rate. */
async function usdRates() {
	return cached(k('mr:convert:usd:v1'), TTL.rates, async () => {
		const [mid, par] = await Promise.all([
			mr().latest('USD', 'mid').catch(() => null),
			mr().latest('USD', 'parallel').catch(() => null)
		]);
		const rates: Record<string, { rate: number; source: 'parallel' | 'mid' }> = {};
		for (const [c, v] of Object.entries(mid?.rates ?? {})) if (v > 0) rates[c] = { rate: v, source: 'mid' };
		for (const [c, v] of Object.entries(par?.rates ?? {})) {
			// `sources` says, per currency, whether a parallel rate exists or mid was used.
			const src = par?.sources?.[c] ?? 'parallel';
			if (v > 0 && src === 'parallel') rates[c] = { rate: v, source: 'parallel' };
		}
		rates.USD = { rate: 1, source: rates.USD?.source ?? 'mid' };
		const ts = Math.max(mid?.timestamp ?? 0, par?.timestamp ?? 0);
		return { rates, updatedAt: ts ? new Date(ts < 1e12 ? ts * 1000 : ts).toISOString() : null };
	});
}

export interface Conversion {
	from: string;
	to: string;
	/** Units of `to` for one `from`; null when nothing prices this pair. */
	rate: number | null;
	source: 'exchanges' | 'parallel' | 'mid' | null;
	updatedAt: string | null;
	/** Set when exchanges quote the pair: the stablecoin, the local currency, and which way. */
	exchanges: { coin: string; local: string; dir: 'sell' | 'buy'; board: Board } | null;
}

export async function conversion(from: string, to: string, o: ConvertOptions, cov?: Coverage): Promise<Conversion> {
	const c = cov ?? (await coverage());
	const sell = !!c.localsByCoin[from]?.includes(to); // coin → local
	const buy = !!c.localsByCoin[to]?.includes(from); // local → coin
	if (sell || buy) {
		const coin = sell ? from : to, local = sell ? to : from;
		const b = await board(coin, local);
		if (b.providers.length && b.stats.avg) {
			return { from, to, rate: sell ? b.stats.avg : 1 / b.stats.avg, source: 'exchanges', updatedAt: b.stats.updatedAt, exchanges: { coin, local, dir: sell ? 'sell' : 'buy', board: b } };
		}
	}
	const { rates, updatedAt } = await usdRates();
	const f = rates[from], t = rates[to];
	if (!f || !t) return { from, to, rate: null, source: null, updatedAt, exchanges: null };
	return { from, to, rate: t.rate / f.rate, source: f.source === 'parallel' || t.source === 'parallel' ? 'parallel' : 'mid', updatedAt, exchanges: null };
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
