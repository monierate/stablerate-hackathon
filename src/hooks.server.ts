import type { Handle } from '@sveltejs/kit/hooks';
import { withRequestScope } from '#lib/server/scope.ts';

// On Workers each request gets its own database connection, closed once the
// response and any background saves are done (see src/lib/server/scope.ts).
export const handle: Handle = ({ event, resolve }) => withRequestScope(() => resolve(event));
