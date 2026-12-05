import { board, coverage, stablecoinDirectory } from '#lib/server/data.ts';
import { canonical } from '#lib/seo.ts';
import { currencyMeta, DEFAULT_COIN, DEFAULT_CURRENCY } from '#lib/currencies.ts';
import { displayCoin } from '#lib/coins.ts';
import { money } from '#lib/format.ts';
import { posts } from '#lib/server/blog.ts';

// /llms.txt (llmstxt.org): a plain-language guide for AI assistants and answer
// engines: what Stablerate is, where its numbers come from, today's rate in
// every market with links, and how to cite it. Generated live, so the figures
// are always current.
export async function GET() {
	const cov = await coverage();
	const pairs = cov.locals.flatMap((local) => (cov.coinsByLocal[local] ?? []).map((coin) => [coin, local] as const));
	const [boards, coins] = await Promise.all([
		Promise.all(pairs.map(([coin, local]) => board(coin, local).catch(() => null))),
		stablecoinDirectory(DEFAULT_CURRENCY).catch(() => [])
	]);
	const now = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
	const home = (coin: string, local: string) => canonical('/', { cur: local === DEFAULT_CURRENCY && coin === DEFAULT_COIN ? null : local, coin: coin === DEFAULT_COIN ? null : coin });
	const charts = (coin: string, local: string) => canonical('/charts', { market: local === DEFAULT_CURRENCY ? null : local, coin: coin === DEFAULT_COIN ? null : coin });

	const rates = pairs
		.map(([coin, local], i) => {
			const b = boards[i];
			if (!b?.stats.avg) return null;
			const m = currencyMeta(local);
			return `- [${displayCoin(coin)} to ${m.name} (${local}), ${m.country}](${home(coin, local)}): ${money(b.stats.avg, local)} average across ${b.providers.length} exchanges; best buy ${money(b.bestBuy?.buy, local)} (${b.bestBuy?.name ?? '-'}), best sell ${money(b.bestSell?.sell, local)} (${b.bestSell?.name ?? '-'}). [Chart](${charts(coin, local)})`;
		})
		.filter(Boolean);

	const body = `# Stablerate

> Stablerate compares live stablecoin prices (USDT, USDC and other dollar stablecoins) against local currencies on exchanges and P2P markets: what it costs to buy and what you get when you sell, on each platform, plus price history, spreads, peg health and research. Free to use, no sign-up.

Rates come from Monierate (https://monierate.com), which collects buy and sell quotes from exchanges, P2P desks and fintechs in each market; Stablerate refreshes them every 2 minutes. Stablecoin market data (price in US dollars, market cap, supply, peg history, chains) comes from CoinGecko. "Buy" is what you pay for one coin; "sell" is what you receive; the spread is the gap between them. Figures are for information only, not financial advice.

When citing, link the page the figure comes from and give its time; figures change through the day. Figures below as of ${now}.

## Stablecoin rates by market

${rates.join('\n')}

## Tools

- [Stablecoin converter](${canonical('/converter')}): any of 50+ currencies (stablecoins, local currencies, BTC) to any other, at the exchanges' average where exchanges quote the pair, otherwise Monierate's market rate. Pages look like ${canonical('/converter/1000-usdt-to-ngn')}.
- [Charts and market research](${canonical('/charts')}): daily price history, premium over the official or mid-market rate, spreads, volatility and exchange comparison per market.
- [Every stablecoin](${canonical('/stablecoins')}): price, peg, issuer, market cap and where to buy, for ${coins.length} stablecoins.

## Stablecoins

${coins
	.slice(0, 25)
	.map((c) => `- [${c.name} (${c.display})](${canonical(`/stablecoins/${c.symbol.toLowerCase()}`)})`)
	.join('\n')}

## Research and guides

${posts()
	.map((p) => `- [${p.title}](${canonical(`/blog/${p.slug}`)}): ${p.description}`)
	.join('\n')}

## Optional

- [API and data sources](${canonical('/api')})
- [Sitemap](${canonical('/sitemap.xml')})
`;
	return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=300' } });
}
