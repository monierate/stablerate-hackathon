import { board, coverage, stablecoinDirectory } from '#lib/server/data.ts';
import { posts } from '#lib/server/blog.ts';
import { slugFor } from '#lib/convert.ts';
import { canonical } from '#lib/seo.ts';
import { marketPath } from '#lib/markets.ts';
import { SHOW_ADVERTISE_PAGE } from '#lib/ads.ts';
import { NETWORKS, networkPath } from '#lib/networks.ts';

// sitemap.xml for search engines (submit https://stablerate.co/sitemap.xml in
// Google Search Console). Lists every page worth finding: the main pages, each
// stablecoin, each network (/networks/solana), each exchange quoting a stablecoin pair (banks and FX-only
// providers have no page worth finding), each blog post, and the converter page for every
// pair exchanges quote (both ways, for 1 unit), plus each coin and currency's rates page (/USDT-NGN)
// and the market page (/markets/COIN-MARKET) for every market and coin. Each address is
// written exactly as that page's canonical link (#lib/seo.ts), so the two agree.
// Other query strings (?range=) are views of the same pages and left out.
const STATIC = ['/', '/converter', '/markets', '/fear-and-greed', '/stablecoins', '/blog', '/api', ...(SHOW_ADVERTISE_PAGE ? ['/advertise'] : []), '/list-your-platform'];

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
	for (const n of NETWORKS) add(networkPath(n.slug));
	for (const c of coins) add(`/stablecoins/${encodeURIComponent(c.symbol.toLowerCase())}`);
	for (const code of exchanges) add(`/exchanges/${encodeURIComponent(code)}`);
	for (const p of posts()) add(`/blog/${encodeURIComponent(p.slug)}`, p.date);
	// Every market and coin: the homepage's rate table and the market page.
	for (const local of cov.locals) {
		for (const coin of [...(cov.coinsByLocal[local] ?? []), ...(cov.otherCoinsByLocal?.[local] ?? [])]) {
			addUrl(canonical(`/${coin}-${local}`));
			if ((cov.coinsByLocal[local] ?? []).includes(coin)) addUrl(canonical(marketPath(coin, local)));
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
