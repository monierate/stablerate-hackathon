import { posts } from '#lib/server/blog.ts';
import { board } from '#lib/server/data.ts';
import { viewsByProvider } from '#lib/server/db.ts';

const PER_PAGE = 8;
// Category chips as on the Blog board; any other category used in a post is added after.
const CATS = ['Markets', 'Stablecoins', 'Exchanges', 'Regulation', 'Guides'];

export async function load({ parent, url }) {
	const { coin, local } = await parent();
	const all = posts();
	const cats = [...CATS, ...new Set(all.map((p) => p.category).filter((c) => !CATS.includes(c)))];
	const cat = cats.find((c) => c.toLowerCase() === url.searchParams.get('category')?.toLowerCase()) ?? 'All';
	const list = cat === 'All' ? all : all.filter((p) => p.category === cat);
	const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
	const page = Math.min(pages, Math.max(1, Number(url.searchParams.get('page')) || 1));

	// Featured: the post marked featured, else the newest. Then two more beside it.
	const featured = all.find((p) => p.featured) ?? all[0] ?? null;
	const rest = all.filter((p) => p !== featured);
	const views = await viewsByProvider(30).catch(() => ({}) as Record<string, number>);
	const mostRead = all
		.map((p) => ({ p, v: views['post:' + p.slug] ?? 0 }))
		.filter((x) => x.v > 0)
		.sort((a, b) => b.v - a.v)
		.slice(0, 5)
		.map((x) => x.p);
	const b = await board(coin, local).catch(() => null);

	return {
		featured,
		side: rest.slice(0, 2),
		headlines: rest.length > 2 ? rest.slice(2, 7) : rest.slice(0, 5),
		cats,
		cat,
		latest: list.slice((page - 1) * PER_PAGE, page * PER_PAGE),
		page,
		pages,
		mostRead,
		rate: b ? { avg: b.stats.avg, change: b.stats.change24h } : null
	};
}
