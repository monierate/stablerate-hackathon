import { board, coverage, stablecoinDirectory } from '#lib/server/data.ts';
import { posts } from '#lib/server/blog.ts';
import { slugFor } from '#lib/convert.ts';

// sitemap.xml for search engines (submit https://stablerate.co/sitemap.xml in
// Google Search Console). Lists every page worth finding: the main pages, each
// stablecoin, each exchange quoting a stablecoin pair (banks and FX-only
// providers have no page worth finding), each blog post, and the converter page for every
// pair exchanges quote (both ways, for 1 unit). Query-string views (?cur=,
// ?market=, ?range=) are left out: they're views of the same pages.
const STATIC = ['/', '/converter', '/charts', '/stablecoins', '/blog', '/api', '/advertise', '/list-your-platform'];

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export async function GET({ url }) {
	const origin = url.origin;
	const cov = await coverage();
	const pairs = Object.entries(cov.localsByCoin).flatMap(([coin, locals]) => locals.map((local) => [coin, local] as const));
	const [coins, boards] = await Promise.all([
		stablecoinDirectory('NGN').catch(() => []),
		Promise.all(pairs.map(([coin, local]) => board(coin, local).catch(() => null)))
	]);
	const exchanges = [...new Set(boards.flatMap((b) => b?.providers.map((p) => p.code.toLowerCase()) ?? []))].sort();
	const entries: { loc: string; lastmod?: string }[] = [];
	const add = (path: string, lastmod?: string) => {
		if (!entries.some((e) => e.loc === origin + path)) entries.push({ loc: origin + path, lastmod });
	};

	for (const p of STATIC) add(p);
	for (const c of coins) add(`/stablecoins/${encodeURIComponent(c.symbol.toLowerCase())}`);
	for (const code of exchanges) add(`/exchanges/${encodeURIComponent(code)}`);
	for (const p of posts()) add(`/blog/${encodeURIComponent(p.slug)}`, p.date);
	for (const [coin, locals] of Object.entries(cov.localsByCoin)) {
		for (const local of locals) {
			add(`/converter/${slugFor(1, coin, local)}`);
			add(`/converter/${slugFor(1, local, coin)}`);
		}
	}

	const body =
		'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
		entries.map((e) => `  <url><loc>${esc(e.loc)}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ''}</url>`).join('\n') +
		'\n</urlset>\n';
	return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}
