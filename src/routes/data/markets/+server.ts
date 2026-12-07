import { error, json } from '@sveltejs/kit';
import { coverage } from '#lib/server/data.ts';
import { marketData, marketRange } from '#lib/server/markets.ts';

// The market page for one coin and range, so its coin and range buttons can
// switch in place (and preload the others) without loading a new page.
export async function GET({ url }) {
	const coin = url.searchParams.get('coin')?.toUpperCase() ?? '';
	const local = url.searchParams.get('cur')?.toUpperCase() ?? '';
	const cov = await coverage();
	const coins = [...(cov.coinsByLocal[local] ?? []), ...(cov.localCoinsByLocal?.[local] ?? [])];
	if (!coins.includes(coin)) error(404, 'Not offered');
	const data = await marketData(coin, local, coins, marketRange(url.searchParams.get('range')));
	return json(data, { headers: { 'cache-control': 'public, max-age=60' } });
}
