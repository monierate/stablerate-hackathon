import { error } from '@sveltejs/kit';
import { COINGECKO_PLAN } from '$app/env/private';
import { stablecoinDetail } from '#lib/server/data.ts';

// CoinGecko's free Demo plan serves one year of history; paid plans go back further.
const RANGES = { '24H': 1, '7D': 7, '30D': 30, '90D': 90, '1Y': 365, ALL: 0 } as const;

export async function load({ params, url, parent }) {
	const { local } = await parent();
	const r = url.searchParams.get('range') ?? '90D';
	const range = (r in RANGES ? r : '90D') as keyof typeof RANGES;
	const days = range === 'ALL' ? (COINGECKO_PLAN === 'pro' ? 3650 : 365) : RANGES[range];
	const d = await stablecoinDetail(params.symbol, local, days);
	if (!d) error(404, 'Stablecoin not found');
	return { d, range };
}
