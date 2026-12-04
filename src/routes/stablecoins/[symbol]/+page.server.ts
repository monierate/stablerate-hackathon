import { error } from '@sveltejs/kit';
import { chartDays, isChartRange, stablecoinDetail } from '#lib/server/data.ts';

export async function load({ params, url, parent }) {
	const { local } = await parent();
	const r = url.searchParams.get('range');
	const range = isChartRange(r) ? r : '90D';
	const d = await stablecoinDetail(params.symbol, local, chartDays(range));
	if (!d) error(404, 'Stablecoin not found');
	return { d, range };
}
