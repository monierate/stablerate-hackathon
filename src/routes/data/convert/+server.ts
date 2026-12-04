import { error, json } from '@sveltejs/kit';
import { coinFacts } from '#lib/server/data.ts';
import { allCodes, conversion, convertOptions } from '#lib/server/convert.ts';

// One conversion, so the converter's pickers and swap button can switch pairs
// in place (and preload likely ones) without loading a new page.
export async function GET({ url }) {
	const from = url.searchParams.get('from')?.toUpperCase() ?? '';
	const to = url.searchParams.get('to')?.toUpperCase() ?? '';
	const options = await convertOptions();
	const codes = allCodes(options);
	if (from === to || !codes.includes(from) || !codes.includes(to)) error(404, 'Unknown currency');
	const conv = await conversion(from, to, options);
	return json({ conv, facts: Object.fromEntries([from, to].map((c) => [c, coinFacts(c) ?? null])) }, { headers: { 'cache-control': 'public, max-age=60' } });
}
