import { error } from '@sveltejs/kit';
import { board, exchange, pairHistory, providerHistory, splitTicker } from '#lib/server/data.ts';
import { viewAdd } from '#lib/server/db.ts';

const RANGES = { '30D': 30, '90D': 90, '1Y': 365 } as const;
type Range = keyof typeof RANGES;

export async function load({ params, url, parent, request }) {
	const ex = await exchange(params.code.toLowerCase()).catch((e) => {
		console.error('[exchange]', params.code, (e as Error).message);
		error(503, 'Exchange data is temporarily unavailable');
	});
	if (!ex) error(404, 'Exchange not found');
	// Counts toward "Most visited" on the homepage (crawlers left out).
	if (!/bot|crawl|spider|slurp|preview/i.test(request.headers.get('user-agent') ?? '')) viewAdd(ex.profile.code);
	const { coin, local } = await parent();

	// Use the visitor's pair if this exchange quotes it; otherwise its first stablecoin pair.
	const pairs = ex.rates.map((r) => ({ ...splitTicker(r.pair), rate: r }));
	const chosen = pairs.find((p) => p.coin === coin && p.local === local) ?? pairs.find((p) => p.local === local) ?? pairs[0] ?? null;
	const range = ((url.searchParams.get('range') ?? '30D') in RANGES ? url.searchParams.get('range') ?? '30D' : '30D') as Range;

	if (!chosen) return { ex, pairs, chosen: null, range, board: null, history: [], market: [] };
	const days = RANGES[range];
	const ticker = (chosen.coin + chosen.local).toLowerCase();
	const [b, history, market] = await Promise.all([
		board(chosen.coin, chosen.local),
		providerHistory(ex.profile.code, ticker, days),
		pairHistory(chosen.coin, chosen.local, days)
	]);
	return { ex, pairs, chosen, range, board: b, history, market };
}
