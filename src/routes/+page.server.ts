import { redirect } from '@sveltejs/kit';
import { board, fearGreedSummary, homeRows } from '#lib/server/data.ts';
import { posts } from '#lib/server/blog.ts';

/** The rates table and homepage blocks for one coin and currency (shared with /COIN-LOCAL). */
export async function _homeData(coin: string, local: string) {
	const [b, rows, fng] = await Promise.all([board(coin, local), homeRows(coin, local), fearGreedSummary(local)]);
	return { coin, board: b, rows, fng, posts: posts().slice(0, 4) };
}

export async function load({ parent, url }) {
	const { coin: saved, local, coverage } = await parent();
	// BTC is offered only in this table (where Monierate quotes it), so it isn't
	// saved as the visitor's coin for the rest of the site.
	const asked = url.searchParams.get('coin')?.toUpperCase();
	const coin = asked && coverage.otherCoinsByLocal?.[local]?.includes(asked) ? asked : saved;
	// Old ?coin= / ?cur= links moved to /COIN-LOCAL (other query keys, like ?ad=, ride along).
	if (url.searchParams.has('coin') || url.searchParams.has('cur')) {
		const rest = new URLSearchParams(url.searchParams);
		rest.delete('coin');
		rest.delete('cur');
		redirect(301, `/${coin}-${local}` + (rest.size ? `?${rest}` : ''));
	}
	return _homeData(coin, local);
}
