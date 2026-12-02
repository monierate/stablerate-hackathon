import { posts, categories } from '$lib/server/blog';
import { board } from '$lib/server/data';

export async function load({ parent }) {
	const { coin, local } = await parent();
	const b = await board(coin, local).catch(() => null);
	return { posts: posts(), categories: categories(), rate: b ? { avg: b.stats.avg, best: b.bestBuy?.buy ?? null } : null };
}
