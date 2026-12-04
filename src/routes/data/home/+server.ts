import { error, json } from '@sveltejs/kit';
import { board, coverage, homeRows } from '#lib/server/data.ts';

// The homepage rates for one coin, so the coin buttons can switch the table
// (and preload the other coins) without loading a new page.
export async function GET({ url }) {
	const coin = url.searchParams.get('coin')?.toUpperCase() ?? '';
	const local = url.searchParams.get('cur')?.toUpperCase() ?? '';
	const cov = await coverage();
	const offered = [...(cov.coinsByLocal[local] ?? []), ...(cov.otherCoinsByLocal?.[local] ?? [])];
	if (!offered.includes(coin)) error(404, 'Not offered');
	const [b, rows] = await Promise.all([board(coin, local), homeRows(coin, local)]);
	return json({ coin, board: b, rows }, { headers: { 'cache-control': 'public, max-age=60' } });
}
