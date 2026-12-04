import { error } from '@sveltejs/kit';
import { post, posts } from '#lib/server/blog.ts';
import { viewAdd } from '#lib/server/db.ts';
import { later } from '#lib/server/scope.ts';
import { board } from '#lib/server/data.ts';

export const prerender = false;

export async function load({ params, request, parent }) {
	const p = post(params.slug);
	if (!p) error(404, 'Post not found');
	// Counts toward "Most read" on the blog (crawlers left out).
	if (!/bot|crawl|spider|slurp|preview/i.test(request.headers.get('user-agent') ?? '')) later(viewAdd('post:' + p.slug));
	const { coin, local } = await parent();
	const b = await board(coin, local).catch(() => null);
	// Related: same category first, then the newest of the rest.
	const others = posts().filter((x) => x.slug !== p.slug);
	const related = [...others.filter((x) => x.category === p.category), ...others.filter((x) => x.category !== p.category)].slice(0, 3);
	return {
		post: p,
		related,
		live: b ? { buy: b.bestBuy?.buy ?? null, sell: b.bestSell?.sell ?? null, count: b.providers.length } : null
	};
}
