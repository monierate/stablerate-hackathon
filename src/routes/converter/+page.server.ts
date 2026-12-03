import { board } from '#lib/server/data.ts';
import { popularConversions } from '#lib/server/popular.ts';

export async function load({ parent }) {
	const { coin, local, coverage } = await parent();
	return { board: await board(coin, local), popular: popularConversions(coverage) };
}
