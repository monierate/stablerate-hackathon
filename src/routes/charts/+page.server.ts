import { CHARTS_RANGES, chartsData, chartsRange } from '#lib/server/charts.ts';

export async function load({ parent, url }) {
	const { coin, local, coverage } = await parent();
	const coins = coverage.coinsByLocal[local] ?? [coin];
	return { ranges: CHARTS_RANGES, ...(await chartsData(coin, local, coins, chartsRange(url.searchParams.get('range')))) };
}
