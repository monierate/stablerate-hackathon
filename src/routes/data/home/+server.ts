import { error, json } from '@sveltejs/kit';
import { board, coverage, exchangeCount, fearGreedSummary, homeRows } from '#lib/server/data.ts';

// The homepage for one coin and currency, so the coin buttons and the header
// currency picker can switch it (and preload the likely next ones) without
// loading a new page.
export async function GET({ url }) {
	const coin = url.searchParams.get('coin')?.toUpperCase() ?? '';
	const local = url.searchParams.get('cur')?.toUpperCase() ?? '';
	const cov = await coverage();
	const offered = [...(cov.coinsByLocal[local] ?? []), ...(cov.otherCoinsByLocal?.[local] ?? [])];
	if (!offered.includes(coin)) error(404, 'Not offered');
	const [b, rows, fng, exchanges] = await Promise.all([
		board(coin, local),
		homeRows(coin, local),
		fearGreedSummary(local).catch(() => null),
		exchangeCount(coin, local).catch(() => null)
	]);
	return json({ coin, local, board: b, rows, fng, exchanges }, { headers: { 'cache-control': 'public, max-age=60' } });
}
