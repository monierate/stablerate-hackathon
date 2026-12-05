import { board, coverage, stablecoinDirectory } from '#lib/server/data.ts';
import { posts } from '#lib/server/blog.ts';
import { slugFor } from '#lib/convert.ts';
import { canonical } from '#lib/seo.ts';
import { DEFAULT_COIN, DEFAULT_CURRENCY } from '#lib/currencies.ts';

// sitemap.xml for search engines (submit https://stablerate.co/sitemap.xml in
// Google Search Console). Lists every page worth finding: the main pages, each
// stablecoin, each exchange quoting a stablecoin pair (banks and FX-only
// providers have no page worth finding), each blog post, and the converter page for every
// pair exchanges quote (both ways, for 1 unit), plus the homepage and charts
// for every market and coin (?cur= / ?market= with ?coin=). Each address is
// written exactly as that page's canonical link (#lib/seo.ts), so the two agree.
// Other query strings (?range=) are views of the same pages and left out.
const STATIC = ['/', '/converter', '/charts', '/fear-and-greed', '/stablecoins', '/blog', '/api', '/advertise', '/list-your-platform'];

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export async function GET() {
	const cov = await coverage();
	const pairs = Object.entries(cov.localsByCoin).flatMap(([coin, locals]) => locals.map((local) => [coin, local] as const));
	const [coins, boards] = await Promise.all([
		stablecoinDirectory('NGN').catch(() => []),
		Promise.all(pairs.map(([coin, local]) => board(coin, local).catch(() => null)))
	]);
	const exchanges = [...new Set(boards.flatMap((b) => b?.providers.map((p) => p.code.toLowerCase()) ?? []))].sort();
	const entries: { loc: string; lastmod?: string }[] = [];
	const addUrl = (loc: string, lastmod?: string) => {
		if (!entries.some((e) => e.loc === loc)) entries.push({ loc, lastmod });
	};
	const add = (path: string, lastmod?: string) => addUrl(canonical(path), lastmod);

	for (const p of STATIC) add(p);
	for (const c of coins) add(`/stablecoins/${encodeURIComponent(c.symbol.toLowerCase())}`);
	for (const code of exchanges) add(`/exchanges/${encodeURIComponent(code)}`);
	for (const p of posts()) add(`/blog/${encodeURIComponent(p.slug)}`, p.date);
	// Every market and coin: the homepage's rate table and the charts.
	for (const local of cov.locals) {
		for (const coin of [...(cov.coinsByLocal[local] ?? []), ...(cov.otherCoinsByLocal?.[local] ?? [])]) {
			const home = local === DEFAULT_CURRENCY && coin === DEFAULT_COIN;
			addUrl(canonical('/', { cur: home ? null : local, coin: coin === DEFAULT_COIN ? null : coin }));
			if ((cov.coinsByLocal[local] ?? []).includes(coin)) addUrl(canonical('/charts', { market: local === DEFAULT_CURRENCY ? null : local, coin: coin === DEFAULT_COIN ? null : coin }));
		}
	}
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
