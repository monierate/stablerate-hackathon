import { redirect } from '@sveltejs/kit';
import { marketPath } from '#lib/markets.ts';

// /markets on its own opens the visitor's coin and currency.
export async function load({ parent, url }) {
	const { coin, local, coverage } = await parent();
	const coins = coverage.coinsByLocal[local] ?? [];
	redirect(302, marketPath(coins.includes(coin) ? coin : (coins[0] ?? coin), local, url.searchParams.get('range')));
}
