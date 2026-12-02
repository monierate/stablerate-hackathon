import type { Cookies } from '@sveltejs/kit';
import { DEFAULT_COIN, DEFAULT_CURRENCY } from '#lib/currencies.ts';
import type { Coverage } from '#lib/types.ts';

/**
 * The visitor's chosen local currency and stablecoin. A ?cur= / ?coin= query
 * wins (so links are shareable), then the cookie, then the defaults. Falls back
 * to something Monierate actually quotes.
 */
export function prefs(url: URL, cookies: Cookies, cov: Coverage) {
	let local = (url.searchParams.get('cur') ?? cookies.get('cur') ?? DEFAULT_CURRENCY).toUpperCase();
	if (!cov.locals.includes(local)) local = cov.locals.includes(DEFAULT_CURRENCY) ? DEFAULT_CURRENCY : cov.locals[0] ?? DEFAULT_CURRENCY;
	const coins = cov.coinsByLocal[local] ?? [DEFAULT_COIN];
	let coin = (url.searchParams.get('coin') ?? cookies.get('coin') ?? DEFAULT_COIN).toUpperCase();
	if (!coins.includes(coin)) coin = coins.includes(DEFAULT_COIN) ? DEFAULT_COIN : coins[0];
	return { local, coin, coins };
}
