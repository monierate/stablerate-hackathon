import { error, json } from '@sveltejs/kit';
import { exchange, splitTicker } from '#lib/server/data.ts';
import { pairView } from '#lib/server/exchange-pair.ts';

// One pair's analytics on an exchange page, so the pair picker can switch in
// place (and preload the other pairs) without loading a new page.
export async function GET({ url }) {
	const ex = await exchange((url.searchParams.get('code') ?? '').toLowerCase());
	if (!ex) error(404, 'Exchange not found');
	const coin = url.searchParams.get('coin')?.toUpperCase(), local = url.searchParams.get('cur')?.toUpperCase();
	const pair = ex.rates.map((r) => ({ ...splitTicker(r.pair), rate: r })).find((x) => x.coin === coin && x.local === local);
	if (!pair) error(404, 'Pair not quoted');
	return json(await pairView(ex.profile.code, pair), { headers: { 'cache-control': 'public, max-age=60' } });
}
