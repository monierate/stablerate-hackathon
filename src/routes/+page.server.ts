import { board, pairHistory } from '#lib/server/data.ts';
import { posts } from '#lib/server/blog.ts';

export async function load({ parent }) {
	const { coin, local } = await parent();
	const [b, history] = await Promise.all([board(coin, local), pairHistory(coin, local, 30)]);
	return { board: b, history, posts: posts().slice(0, 3) };
}
