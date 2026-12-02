import { board } from '#lib/server/data.ts';

export async function load({ parent }) {
	const { coin, local } = await parent();
	return { board: await board(coin, local) };
}
