import type { Cookies } from '@sveltejs/kit';
import { DEFAULT_COIN, DEFAULT_CURRENCY } from '#lib/currencies.ts';
import type { Coverage } from '#lib/types.ts';

/** The coin and currency the address asks for: the /USDT-NGN path, else ?coin= / ?cur= (old links). */
export function askedPair(url: URL) {
	const m = /^\/([A-Za-z0-9]{2,10})-([A-Za-z]{3})$/.exec(url.pathname);
	return {
		coin: (m?.[1] ?? url.searchParams.get('coin'))?.toUpperCase() ?? null,
		local: (m?.[2] ?? url.searchParams.get('cur'))?.toUpperCase() ?? null
	};
}

/**
 * The visitor's chosen local currency and stablecoin. The address wins (so
 * links are shareable), then the cookie, then the defaults. Falls back to
 * something Monierate actually quotes.
 */
export function prefs(url: URL, cookies: Cookies, cov: Coverage) {
	const asked = askedPair(url);
	let local = (asked.local ?? cookies.get('cur') ?? DEFAULT_CURRENCY).toUpperCase();
	if (!cov.locals.includes(local)) local = cov.locals.includes(DEFAULT_CURRENCY) ? DEFAULT_CURRENCY : cov.locals[0] ?? DEFAULT_CURRENCY;
	const coins = cov.coinsByLocal[local] ?? [DEFAULT_COIN];
	let coin = (asked.coin ?? cookies.get('coin') ?? DEFAULT_COIN).toUpperCase();
	if (!coins.includes(coin)) coin = coins.includes(DEFAULT_COIN) ? DEFAULT_COIN : coins[0];
	return { local, coin, coins };
}
