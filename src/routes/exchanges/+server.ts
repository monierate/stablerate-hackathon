import { redirect } from '@sveltejs/kit';

// The exchanges list page was removed; old links go to today's rates, which
// lists every exchange. Individual exchange pages (/exchanges/<code>) remain.
export const GET = ({ url }) => redirect(301, '/' + url.search);
