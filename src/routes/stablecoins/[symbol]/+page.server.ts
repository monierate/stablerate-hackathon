import { error } from '@sveltejs/kit';
import { stablecoinDetail } from '#lib/server/data.ts';

const RANGES = { '30D': 30, '90D': 90, '1Y': 365 } as const;

export async function load({ params, url, parent }) {
	const { local } = await parent();
	const r = url.searchParams.get('range') ?? '90D';
	const range = (r in RANGES ? r : '90D') as keyof typeof RANGES;
	const d = await stablecoinDetail(params.symbol, local, RANGES[range]);
	if (!d) error(404, 'Stablecoin not found');
	return { d, range };
}
