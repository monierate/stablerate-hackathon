import { board, homeRows } from '#lib/server/data.ts';
import { posts } from '#lib/server/blog.ts';

export async function load({ parent, url }) {
	const { coin, local, coverage } = await parent();
	const coins = coverage.coinsByLocal[local] ?? [coin];
	// "All" shows every stablecoin quoted in this currency in one table.
	const all = url.searchParams.get('coin')?.toLowerCase() === 'all' && coins.length > 1;
	const shown = all ? coins : [coin];
	const [b, ...lists] = await Promise.all([board(coin, local), ...shown.map((c) => homeRows(c, local))]);
	return { all, board: b, rows: lists.flat(), posts: posts().slice(0, 4) };
}
