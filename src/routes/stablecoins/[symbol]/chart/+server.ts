import { error, json } from '@sveltejs/kit';
import { coinChart, isChartRange } from '#lib/server/data.ts';

// Chart data for one range, so the stablecoin page can switch ranges (and
// preload the others) without loading a new page.
export async function GET({ params, url }) {
	const range = url.searchParams.get('range');
	if (!isChartRange(range)) error(400, 'Unknown range');
	const chart = await coinChart(params.symbol, range);
	if (!chart) error(404, 'Stablecoin not found');
	return json(chart, { headers: { 'cache-control': 'public, max-age=300' } });
}
