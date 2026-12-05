import { acrossMarkets, board, pairHistory, pegSnapshot, referenceHistory, spreadTrend, volatility } from './data.ts';

// Monierate's daily history starts on 2025-10-28; "All" goes back to then.
const START = Date.parse('2025-10-28T00:00:00Z');
const allDays = () => Math.ceil((Date.now() - START) / 86400000);
const RANGES = { '7D': () => 7, '30D': () => 30, '90D': () => 90, '1Y': () => 365, All: allDays } as const;
export type ChartsRange = keyof typeof RANGES;
export const CHARTS_RANGES = Object.keys(RANGES) as ChartsRange[];
export const chartsRange = (r: string | null): ChartsRange => (r && r in RANGES ? (r as ChartsRange) : '30D');

/** Everything the /charts page shows for one coin, currency and range. */
export async function chartsData(coin: string, local: string, coins: string[], range: ChartsRange) {
	const days = RANGES[range]();
	const [b, history, refHistory, spread, vol, markets, peg, compare] = await Promise.all([
		board(coin, local),
		pairHistory(coin, local, days),
		referenceHistory(local, days),
		spreadTrend(coin, local, days),
		volatility(coin, local, 30),
		acrossMarkets(coin),
		pegSnapshot(coins),
		Promise.all(coins.map((c) => board(c, local)))
	]);
	// 30-day change of each coin, for "Stablecoins compared".
	const coin30 = await Promise.all(
		coins.map(async (c) => {
			const m = (await acrossMarkets(c).catch(() => [])).find((x) => x.local === local);
			return [c, m?.change30d ?? null] as const;
		})
	);
	return { coin, local, range, board: b, history, refHistory, spread, vol, markets, peg, compare, coin30: Object.fromEntries(coin30) };
}
export type ChartsData = Awaited<ReturnType<typeof chartsData>>;
