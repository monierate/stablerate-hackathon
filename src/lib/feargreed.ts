// Stablerate's Crypto Fear & Greed Index: the scoring rules, shared by the server
// (which calculates the index) and the page (which shows the inputs and bands).
// The methodology is in docs/fear-greed-index.md: change it there first.

export const METHOD_VERSION = 'v1.1';

export type InputKey = 'volatility' | 'momentum' | 'volume' | 'dominance' | 'premium' | 'spread';

/** The six inputs, in the order the page lists them. Weights add up to 1. */
export const INPUTS: { key: InputKey; name: string; text: string; source: 'CoinGecko' | 'Monierate'; weight: number; greedWhenHigh: boolean }[] = [
	{ key: 'volatility', name: 'Volatility', text: 'Bitcoin price swings against their usual range. Bigger swings mean more fear.', source: 'CoinGecko', weight: 0.2, greedWhenHigh: false },
	{ key: 'momentum', name: 'Momentum', text: 'Total crypto market cap against its 30-day average.', source: 'CoinGecko', weight: 0.2, greedWhenHigh: true },
	{ key: 'volume', name: 'Trading volume', text: 'Share of the last 14 days’ trading volume that came on days the market rose.', source: 'CoinGecko', weight: 0.2, greedWhenHigh: true },
	{ key: 'dominance', name: 'Stablecoin dominance', text: 'Change in stablecoins’ share of the market. A rising share means money is hiding in dollars.', source: 'CoinGecko', weight: 0.15, greedWhenHigh: false },
	{ key: 'premium', name: 'Local USDT premium', text: 'USDT premium over the official or mid-market rate in each market we cover, against its own recent level.', source: 'Monierate', weight: 0.15, greedWhenHigh: false },
	{ key: 'spread', name: 'Local spreads', text: 'How far exchanges’ prices sit from the market rate in each market. Wider gaps mean more stress.', source: 'Monierate', weight: 0.1, greedWhenHigh: false }
];

/** Days of history each input's percentile is measured against. */
export const LOOKBACK = 90;
/** With more inputs than this missing, no score is published for the day. */
export const MAX_MISSING = 2;

export type Mood = 'Extreme fear' | 'Fear' | 'Neutral' | 'Greed' | 'Extreme greed';

export const BANDS: { mood: Mood; from: number; to: number; text: string }[] = [
	{ mood: 'Extreme fear', from: 0, to: 24, text: 'Panic selling. Money moves into stablecoins fast.' },
	{ mood: 'Fear', from: 25, to: 44, text: 'Caution. Traders hold more in stablecoins.' },
	{ mood: 'Neutral', from: 45, to: 55, text: 'No strong mood either way.' },
	{ mood: 'Greed', from: 56, to: 75, text: 'Buying. Stablecoins are spent on other coins.' },
	{ mood: 'Extreme greed', from: 76, to: 100, text: 'Euphoria. Stablecoin share of the market is at its lowest.' }
];

export const moodOf = (score: number): Mood => (BANDS.find((b) => Math.round(score) <= b.to) ?? BANDS[4]).mood;
/** Text tone for a score: fear reads in the "down" colour, greed in "up" (blue/orange, never red/green). */
export const toneOf = (score: number) => (score < 45 ? 'down' : score > 55 ? 'up' : 'muted');
/** Band colours, from the design tokens. */
export const MOOD_COLOR: Record<Mood, string> = {
	'Extreme fear': 'var(--chart-sell)',
	Fear: 'color-mix(in srgb, var(--chart-sell) 50%, transparent)',
	Neutral: 'var(--track-off)',
	Greed: 'color-mix(in srgb, var(--chart-buy) 50%, transparent)',
	'Extreme greed': 'var(--chart-buy)'
};

/** Where `today` sits among `past` values, 0–100 (ties count half). */
export function percentile(today: number, past: number[]) {
	let lower = 0, equal = 0;
	for (const v of past) {
		if (v < today) lower++;
		else if (v === today) equal++;
	}
	return ((lower + equal / 2) / past.length) * 100;
}

/**
 * One input's 0–100 score for each day of a raw series (0 = fear, 100 = greed):
 * the day's percentile against the previous LOOKBACK days that have a value,
 * flipped for inputs where a high value means fear. Null until there is enough history.
 */
export function scoreSeries(raw: (number | null)[], greedWhenHigh: boolean): (number | null)[] {
	const out: (number | null)[] = [];
	const window: number[] = [];
	for (const v of raw) {
		if (v === null || !isFinite(v)) {
			out.push(null);
			continue;
		}
		if (window.length >= LOOKBACK) {
			const p = percentile(v, window);
			out.push(greedWhenHigh ? p : 100 - p);
		} else out.push(null);
		window.push(v);
		if (window.length > LOOKBACK) window.shift();
	}
	return out;
}

/** The weighted index for one day, re-weighted over the inputs it has; null if too many are missing. */
export function combine(scores: Record<InputKey, number | null>): number | null {
	let sum = 0, wsum = 0, missing = 0;
	for (const i of INPUTS) {
		const s = scores[i.key];
		if (s === null) {
			missing++;
			continue;
		}
		sum += i.weight * s;
		wsum += i.weight;
	}
	return missing > MAX_MISSING || !wsum ? null : sum / wsum;
}
