// Calculates Stablerate's Fear & Greed Index from the raw daily series gathered
// in data.ts. Every formula here is written out in docs/fear-greed-index.md:
// change the document first, then this file.
import { INPUTS, METHOD_VERSION, combine, scoreSeries, type InputKey } from '#lib/feargreed.ts';
import type { FearGreedRaw } from './data';

/** Days of the index the page can show ("All"). */
const SHOW_DAYS = 730;

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const round = (v: number | null, d: number) => (v === null || !isFinite(v) ? null : Math.round(v * 10 ** d) / 10 ** d);

/** Values of `xs` from index i−n+1 to i that aren't null (null if fewer than `min`). */
function windowOf(xs: (number | null)[], i: number, n: number, min = n) {
	const out: number[] = [];
	for (let j = Math.max(0, i - n + 1); j <= i; j++) if (xs[j] !== null && isFinite(xs[j]!)) out.push(xs[j]!);
	return out.length >= min ? out : null;
}

/** Average of several markets' scores for each day (null where none has one). */
function averageAcross(series: (number | null)[][], n: number) {
	return Array.from({ length: n }, (_, i) => {
		const vals = series.map((s) => s[i]).filter((v): v is number => v !== null);
		return vals.length ? mean(vals) : null;
	});
}

export function computeIndex(raw: FearGreedRaw) {
	const n = raw.dates.length;

	// 1. Volatility: standard deviation of Bitcoin's daily % change over 30 days.
	const ret = raw.btc.map((v, i) => (i && v !== null && raw.btc[i - 1] ? v / raw.btc[i - 1]! - 1 : null));
	const volatility = ret.map((_, i) => {
		const w = windowOf(ret, i, 30, 25);
		if (!w) return null;
		const m = mean(w);
		return Math.sqrt(mean(w.map((x) => (x - m) ** 2)));
	});

	// 2. Momentum: total market cap against its own 30-day average.
	const momentum = raw.mcap.map((v, i) => {
		const w = windowOf(raw.mcap, i, 30, 25);
		return v !== null && w ? v / mean(w) - 1 : null;
	});

	// 3. Trading volume: share of the last 14 days' volume that came on days the market rose.
	const rose = raw.mcap.map((v, i) => (i && v !== null && raw.mcap[i - 1] !== null ? v > raw.mcap[i - 1]! : null));
	const volume = raw.volume.map((_, i) => {
		let up = 0, all = 0, days = 0;
		for (let j = Math.max(0, i - 13); j <= i; j++) {
			if (raw.volume[j] === null || rose[j] === null) continue;
			all += raw.volume[j]!;
			if (rose[j]) up += raw.volume[j]!;
			days++;
		}
		return days >= 10 && all ? up / all : null;
	});

	// 4. Stablecoin dominance: change in stablecoins' share of the market over 14 days (points).
	const share = raw.stableCap.map((v, i) => (v !== null && raw.mcap[i] ? (v / raw.mcap[i]!) * 100 : null));
	const dominance = share.map((v, i) => (v !== null && i >= 14 && share[i - 14] !== null ? v - share[i - 14]! : null));

	// 5 and 6, per market: premium against the market's own 30-day average, and
	// spread as a share of the rate. Each market is scored against its own
	// history, then the markets' scores are averaged.
	const markets = raw.markets.map((m) => {
		const premium = m.close.map((c, i) => (c !== null && m.ref[i] ? (c / m.ref[i]! - 1) * 100 : null));
		const premiumRaw = premium.map((p, i) => {
			const w = windowOf(premium, i, 30, 20);
			return p !== null && w ? p - mean(w) : null;
		});
		const spreadPct = m.spread.map((s, i) => (s !== null && m.close[i] ? (s / m.close[i]!) * 100 : null));
		return {
			local: m.local,
			refLabel: m.refLabel,
			premium,
			spreadAbs: m.spread,
			premiumScore: scoreSeries(premiumRaw, false),
			spreadScore: scoreSeries(spreadPct, false)
		};
	});

	const scores: Record<InputKey, (number | null)[]> = {
		volatility: scoreSeries(volatility, false),
		momentum: scoreSeries(momentum, true),
		volume: scoreSeries(volume, true),
		dominance: scoreSeries(dominance, false),
		premium: averageAcross(markets.map((m) => m.premiumScore), n),
		spread: averageAcross(markets.map((m) => m.spreadScore), n)
	};
	const index = raw.dates.map((_, i) => combine(Object.fromEntries(INPUTS.map((x) => [x.key, scores[x.key][i]])) as Record<InputKey, number | null>));

	// What the page shows: the last two years, from the first day with a score.
	// A day with too many inputs missing has no score: the page keeps showing the
	// last day that has one, labelled with its date.
	let to = n;
	while (to > 0 && index[to - 1] === null) to--;
	let from = Math.max(0, to - SHOW_DAYS);
	while (from < to && index[from] === null) from++;
	const cut = <T>(xs: T[]) => xs.slice(from, to);
	const last = to - 1;
	return {
		version: METHOD_VERSION,
		dates: cut(raw.dates),
		index: cut(index).map((v) => round(v, 1)),
		dominance: cut(share).map((v) => round(v, 3)),
		stableCap: cut(raw.stableCap).map((v) => round(v, -6)),
		/** Today's score for each input (for "How we calculate it"). */
		inputs: Object.fromEntries(INPUTS.map((x) => [x.key, last >= 0 ? round(scores[x.key][last], 0) : null])) as Record<InputKey, number | null>,
		markets: markets
			.map((m) => ({ local: m.local, refLabel: m.refLabel, premium: cut(m.premium).map((v) => round(v, 3)), spread: cut(m.spreadAbs).map((v) => round(v, 4)) }))
			.filter((m) => m.premium.some((v) => v !== null))
	};
}
export type FearGreedIndex = ReturnType<typeof computeIndex>;
