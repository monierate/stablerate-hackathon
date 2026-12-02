import { stablecoinDirectory } from '#lib/server/data.ts';

export async function load({ parent }) {
	const { local } = await parent();
	return { coins: await stablecoinDirectory(local) };
}
