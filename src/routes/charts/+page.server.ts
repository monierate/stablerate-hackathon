import { acrossMarkets, board, pairHistory, pegSnapshot, referenceHistory, spreadTrend, volatility } from '#lib/server/data.ts';

const RANGES = { '30D': 30, '90D': 90, '1Y': 365 } as const;
type Range = keyof typeof RANGES;

export async function load({ parent, url }) {
	const { coin, local, coverage } = await parent();
	const r = url.searchParams.get('range') ?? '90D';
	const range = (r in RANGES ? r : '90D') as Range;
	const days = RANGES[range];
	const coins = coverage.coinsByLocal[local] ?? [coin];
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
	return { range, board: b, history, refHistory, spread, vol, markets, peg, compare };
}
