import { error, redirect } from '@sveltejs/kit';
import { _homeData } from '../+page.server.ts';

// One coin and currency's rates table at its own address: stablerate.co/USDT-NGN.
// The layout reads the pair from the path, so the header currency follows it.
export async function load({ parent, params, url }) {
	const { coverage } = await parent();
	const [coin, local] = params.pair.toUpperCase().split('-');
	if (!coverage.locals.includes(local)) error(404, 'Not found');
	// Stablecoins, then BTC where Monierate quotes it in this currency.
	const coins = [...(coverage.coinsByLocal[local] ?? []), ...(coverage.otherCoinsByLocal?.[local] ?? [])];
	if (!coins.includes(coin)) error(404, 'Not found');
	if (params.pair !== `${coin}-${local}`) redirect(301, `/${coin}-${local}` + url.search);
	return _homeData(coin, local);
}
