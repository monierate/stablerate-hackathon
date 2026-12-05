// Addresses of the market pages: /markets/USDT-NGN, with ?range= only when it
// isn't the default 30D. The coin and the market live in the path; the range
// is a view setting, so it stays in the query.
export const DEFAULT_RANGE = '30D';

export function marketPath(coin: string, local: string, range?: string | null) {
	return `/markets/${coin.toUpperCase()}-${local.toUpperCase()}` + (range && range !== DEFAULT_RANGE ? `?range=${range}` : '');
}

/** Splits "USDT-NGN" (any case) into coin and market, or null if it isn't a pair. */
export function parsePair(pair: string) {
	const m = /^([a-z0-9]{2,10})-([a-z]{3})$/i.exec(pair);
	return m ? { coin: m[1].toUpperCase(), local: m[2].toUpperCase() } : null;
}
