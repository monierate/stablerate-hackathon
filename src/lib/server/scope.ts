import { AsyncLocalStorage } from 'node:async_hooks';
import { waitUntil } from 'cloudflare:workers';

/**
 * Cloudflare Workers forbid sharing network connections (and promises waiting on
 * them) between requests, so on Workers anything holding one is made once per
 * request and closed when the request is done. The server hook wraps every
 * request in `withRequestScope`. In Node (`npm run dev`) one copy is shared by
 * the whole process.
 */
export const onWorkers = typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers';

type Scope = { values: Map<object, unknown>; pending: Promise<unknown>[]; cleanups: (() => Promise<unknown>)[] };
const store = new AsyncLocalStorage<Scope>();

export function perRequest<T>(make: () => T): () => T {
	let shared: T | undefined;
	const key = {};
	return () => {
		if (!onWorkers) return (shared ??= make());
		const scope = store.getStore();
		if (!scope) return make(); // outside a request (e.g. prerendering)
		if (!scope.values.has(key)) scope.values.set(key, make());
		return scope.values.get(key) as T;
	};
}

/**
 * Lets work started during a request (saving snapshots, counting views) finish
 * after the response is sent. Workers would otherwise cancel it.
 */
export function later(p: Promise<unknown>) {
	const done = p.catch((e) => console.error('[later]', e));
	if (onWorkers) store.getStore()?.pending.push(done);
}

/** Runs `fn` once the request and its `later` work are done (Workers only). */
export function atRequestEnd(fn: () => Promise<unknown>) {
	if (onWorkers) store.getStore()?.cleanups.push(fn);
}

/** Runs one request; afterwards waits for its `later` work, then runs its cleanups. */
export async function withRequestScope<T>(fn: () => Promise<T>): Promise<T> {
	if (!onWorkers) return fn();
	const scope: Scope = { values: new Map(), pending: [], cleanups: [] };
	try {
		return await store.run(scope, fn);
	} finally {
		const { pending, cleanups } = scope;
		if (pending.length || cleanups.length) {
			waitUntil(
				(async () => {
					// `later` work can start more `later` work, so drain until quiet.
					for (let n = 0; n < pending.length; n = pending.length) await Promise.allSettled(pending.slice(n));
					await Promise.allSettled(cleanups.map((fn) => fn()));
				})()
			);
		}
	}
}
