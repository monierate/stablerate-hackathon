import { cacheGet, cacheSet } from './db';
import { perRequest } from './scope';

// Upstream calls in progress, shared within a request (per process in Node).
const inflightMap = perRequest(() => new Map<string, Promise<unknown>>());

/**
 * Read-through cache. Returns the saved value while it is younger than `ttl`
 * seconds; otherwise calls `load`, saves the result and returns it.
 *
 * If `load` fails and an older copy exists, the older copy is served (rates a few
 * minutes old are better than an error page). Concurrent lookups of the same key
 * share one upstream call.
 */
export async function cached<T>(key: string, ttl: number, load: () => Promise<T>): Promise<T> {
	const inflight = inflightMap();
	const hit = await cacheGet<T>(key);
	if (hit && Date.now() - hit.at < ttl * 1000) return hit.value;

	const running = inflight.get(key) as Promise<T> | undefined;
	if (running) return running;

	const p = (async () => {
		try {
			const value = await load();
			await cacheSet(key, value);
			return value;
		} catch (e) {
			if (hit) {
				console.warn(`[cache] serving stale ${key}:`, (e as Error).message);
				return hit.value;
			}
			throw e;
		} finally {
			inflight.delete(key);
		}
	})();
	inflight.set(key, p);
	return p;
}

/** Cache lifetimes, in seconds. */
export const TTL = {
	rates: 120, // live provider quotes
	summary: 120,
	reference: 900, // mid-market / official rates
	coverage: 3600, // which pairs exist
	analytics: 3600, // volatility, spread analysis
	profiles: 6 * 3600, // exchange profiles
	market: 600, // CoinGecko market data
	coinDetail: 24 * 3600, // CoinGecko coin detail (chains, links)
	pegHistory: 6 * 3600,
	news: 1800, // CoinGecko coin news
	fearGreed: 1800,
	pools: 1800 // DEX pools (CoinGecko onchain)
} as const;
