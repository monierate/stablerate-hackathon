import { board, fearGreedSummary, homeRows } from '#lib/server/data.ts';
import { posts } from '#lib/server/blog.ts';

export async function load({ parent, url }) {
	const { coin: saved, local, coverage } = await parent();
	// BTC is offered only in this table (where Monierate quotes it), so it isn't
	// saved as the visitor's coin for the rest of the site.
	const asked = url.searchParams.get('coin')?.toUpperCase();
	const coin = asked && coverage.otherCoinsByLocal?.[local]?.includes(asked) ? asked : saved;
	const [b, rows, fng] = await Promise.all([board(coin, local), homeRows(coin, local), fearGreedSummary(local)]);
	return { coin, board: b, rows, fng, posts: posts().slice(0, 4) };
}
