import { board, homeRows } from '#lib/server/data.ts';
import { posts } from '#lib/server/blog.ts';

export async function load({ parent }) {
	const { coin, local } = await parent();
	const [b, rows] = await Promise.all([board(coin, local), homeRows(coin, local)]);
	return { board: b, rows, posts: posts().slice(0, 4) };
}
