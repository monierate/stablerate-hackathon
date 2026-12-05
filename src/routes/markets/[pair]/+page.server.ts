import { error, redirect } from '@sveltejs/kit';
import { CHARTS_RANGES, chartsData, chartsRange } from '#lib/server/charts.ts';
import { marketPath, parsePair } from '#lib/markets.ts';

export async function load({ parent, params, url }) {
	const { coverage } = await parent();
	// The market shown here is the address's own: it doesn't change the site's
	// currency in the header.
	const p = parsePair(params.pair);
	if (!p || !coverage.locals.includes(p.local)) error(404, 'Market not found');
	const coins = coverage.coinsByLocal[p.local] ?? [];
	const range = url.searchParams.get('range');
	// A coin this market doesn't quote opens on the market's first coin.
	if (!coins.includes(p.coin)) {
		if (!coins.length) error(404, 'Market not found');
		redirect(302, marketPath(coins[0], p.local, range));
	}
	// One spelling per page: upper case.
	if (params.pair !== `${p.coin}-${p.local}`) redirect(301, marketPath(p.coin, p.local, range));
	return { ranges: CHARTS_RANGES, ...(await chartsData(p.coin, p.local, coins, chartsRange(range))) };
}
