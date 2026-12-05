import { redirect } from '@sveltejs/kit';
import { marketPath } from '#lib/markets.ts';

// The old /charts?coin=…&market=…&range=… addresses moved to /markets/COIN-MARKET.
export async function load({ parent, url }) {
	const q = url.searchParams;
	const range = q.get('range');
	const m = q.get('market')?.toUpperCase();
	const c = q.get('coin')?.toUpperCase();
	if (!m && !c) redirect(308, '/markets' + (range ? `?range=${range}` : ''));
	const { coin, local, coverage } = await parent();
	const mk = m && coverage.locals.includes(m) ? m : local;
	const coins = coverage.coinsByLocal[mk] ?? [];
	const cn = c && coins.includes(c) ? c : coins.includes(coin) ? coin : (coins[0] ?? coin);
	redirect(301, marketPath(cn, mk, range));
}
