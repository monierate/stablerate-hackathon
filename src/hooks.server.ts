import type { Handle } from '@sveltejs/kit/hooks';
import { withRequestScope } from '#lib/server/scope.ts';

// Only stablerate.co is for search engines: previews (*.workers.dev) and other
// hosts serving the same site are marked noindex so they never compete with it.
const PRODUCTION = new Set(['stablerate.co', 'www.stablerate.co']);

// On Workers each request gets its own database connection, closed once the
// response and any background saves are done (see src/lib/server/scope.ts).
export const handle: Handle = ({ event, resolve }) =>
	withRequestScope(async () => {
		const res = await resolve(event);
		if (!PRODUCTION.has(event.url.hostname)) {
			try {
				res.headers.set('x-robots-tag', 'noindex, nofollow');
			} catch {
				// Some responses (e.g. fetched passthroughs) have immutable headers; leave them.
			}
		}
		return res;
	});
