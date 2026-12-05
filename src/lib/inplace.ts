// Switching what a page shows without loading a new page: the data for each
// option comes from a small JSON endpoint (cached, and preloaded in the
// background), and the address is updated in place so links stay shareable
// but Back doesn't step through every switch.
import { replaceState } from '$app/navigation';
import { page } from '$app/state';

/** Updates the address's query (null removes a key) without a history entry. */
export function setQuery(params: Record<string, string | null>) {
	const url = new URL(page.url.href);
	for (const [k, v] of Object.entries(params)) {
		if (v === null) url.searchParams.delete(k);
		else url.searchParams.set(k, v);
	}
	replaceState(url, page.state);
}

/** Replaces the whole address (path and query) without a history entry. */
export function setUrl(href: string) {
	replaceState(new URL(href, page.url.href), page.state);
}

/** Saves a preference cookie the server reads (same as a ?coin= / ?cur= link would). */
export function savePref(name: 'coin' | 'cur', value: string) {
	document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; samesite=lax`;
}

/**
 * A per-page store of JSON responses by key. `get` fetches once and shares the
 * promise; failures are forgotten so the next try refetches. `preload` fetches
 * keys one at a time, after the page has settled.
 */
export function loader<T>(urlFor: (key: string) => string) {
	const store = new Map<string, Promise<T | null>>();
	function get(key: string) {
		let p = store.get(key);
		if (!p) {
			p = fetch(urlFor(key))
				.then((r) => (r.ok ? (r.json() as Promise<T>) : null))
				.catch(() => null);
			store.set(key, p);
			p.then((v) => {
				if (!v) store.delete(key);
			});
		}
		return p;
	}
	return {
		get,
		seed(key: string, value: T) {
			store.set(key, Promise.resolve(value));
		},
		/** Starts background loading after `delay` ms; call the returned function to stop. */
		preload(keys: string[], delay = 800) {
			let stop = false;
			const t = setTimeout(async () => {
				for (const k of keys) {
					if (stop) return;
					await get(k);
				}
			}, delay);
			return () => {
				stop = true;
				clearTimeout(t);
			};
		}
	};
}
