import { error } from '@sveltejs/kit';
import { board, coinImages, exchange, invertHistory, providerHistory, referenceHistory, splitTicker } from '#lib/server/data.ts';
import { viewAdd } from '#lib/server/db.ts';
import { later } from '#lib/server/scope.ts';
import { posts, post } from '#lib/server/blog.ts';

const RANGES = { '7D': 7, '30D': 30, '90D': 90, '1Y': 365 } as const;
type Range = keyof typeof RANGES;

export async function load({ params, url, parent, request }) {
	const ex = await exchange(params.code.toLowerCase()).catch((e) => {
		console.error('[exchange]', params.code, (e as Error).message);
		error(503, 'Exchange data is temporarily unavailable');
	});
	if (!ex) error(404, 'Exchange not found');
	// Counts toward "Most visited" on the homepage (crawlers left out).
	if (!/bot|crawl|spider|slurp|preview/i.test(request.headers.get('user-agent') ?? '')) later(viewAdd(ex.profile.code));
	const [{ coin, local }, images] = await Promise.all([parent(), coinImages().catch(() => ({}) as Record<string, string>)]);

	// Use the visitor's pair if this exchange quotes it; otherwise its first stablecoin pair.
	const pairs = ex.rates.map((r) => ({ ...splitTicker(r.pair), rate: r }));
	const chosen =
		pairs.find((p) => p.coin === (url.searchParams.get('coin') ?? coin).toUpperCase() && p.local === (url.searchParams.get('cur') ?? local).toUpperCase()) ??
		pairs.find((p) => p.local === local) ??
		pairs[0] ??
		null;
	const q = url.searchParams.get('range') ?? '30D';
	const range = (q in RANGES ? q : '30D') as Range;

	// Posts that mention this exchange, for "<name> in the news".
	const name = ex.profile.name.toLowerCase();
	const news = posts()
		.filter((p) => p.title.toLowerCase().includes(name) || (post(p.slug)?.html.toLowerCase().includes(name) ?? false))
		.slice(0, 3);

	if (!chosen) return { ex, pairs, crossPairs: ex.crossRates, btcPairs: ex.btcRates, images, chosen: null, range, board: null, history: [], official: [], news };
	const ticker = (chosen.coin + chosen.local).toLowerCase();
	// 90 days always (statistics table), more when the chart asks for it.
	const days = Math.max(90, RANGES[range]);
	const [b, history, official] = await Promise.all([
		board(chosen.coin, chosen.local),
		// A flipped pair (USDT/EUR from EURUSDT) has its history under the original pair.
		chosen.rate.invertedFrom ? providerHistory(ex.profile.code, chosen.rate.invertedFrom, days).then(invertHistory) : providerHistory(ex.profile.code, ticker, days),
		referenceHistory(chosen.local, days)
	]);
	return { ex, pairs, crossPairs: ex.crossRates, btcPairs: ex.btcRates, images, chosen, range, board: b, history, official, news };
}
