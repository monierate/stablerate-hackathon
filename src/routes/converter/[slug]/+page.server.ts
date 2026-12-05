import { error } from '@sveltejs/kit';
import { coinFacts } from '#lib/server/data.ts';
import { parseSlug } from '#lib/convert.ts';
import { popularConversions } from '#lib/server/popular.ts';
import { allCodes, conversion, convertOptions } from '#lib/server/convert.ts';

export async function load({ params, parent }) {
	const p = parseSlug(params.slug);
	if (!p) error(404, 'Not found');
	const { coverage } = await parent();
	const options = await convertOptions(coverage);
	// Any two currencies Monierate prices; only an unknown code is a missing page.
	const codes = allCodes(options);
	if (p.from === p.to || !codes.includes(p.from) || !codes.includes(p.to)) error(404, 'Unknown currency');
	return {
		amount: p.amount,
		options,
		conv: await conversion(p.from, p.to, options, coverage),
		facts: Object.fromEntries([p.from, p.to].map((c) => [c, coinFacts(c) ?? null])),
		popular: popularConversions(coverage)
	};
}
