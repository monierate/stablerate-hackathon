import { error } from '@sveltejs/kit';
import { board, coverage, coinFacts } from '#lib/server/data.ts';
import { parseSlug } from '#lib/convert.ts';
import { popularConversions } from '#lib/server/popular.ts';

export async function load({ params }) {
	const p = parseSlug(params.slug);
	if (!p) error(404, 'Not found');
	const cov = await coverage();
	// Either coin → local (sell) or local → coin (buy).
	const sell = !!cov.localsByCoin[p.from]?.includes(p.to);
	const buy = !!cov.localsByCoin[p.to]?.includes(p.from);
	if (!sell && !buy) error(404, 'This pair is not quoted');
	const coin = sell ? p.from : p.to;
	const local = sell ? p.to : p.from;
	return {
		amount: p.amount,
		dir: (sell ? 'sell' : 'buy') as 'sell' | 'buy',
		coin,
		local,
		board: await board(coin, local),
		facts: coinFacts(coin),
		popular: popularConversions(cov)
	};
}
