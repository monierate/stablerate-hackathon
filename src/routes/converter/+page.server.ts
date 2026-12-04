import { popularConversions } from '#lib/server/popular.ts';
import { conversion, convertOptions } from '#lib/server/convert.ts';

export async function load({ parent }) {
	const { coin, local, coverage } = await parent();
	const options = await convertOptions(coverage);
	return { options, conv: await conversion(coin, local, options, coverage), popular: popularConversions(coverage) };
}
