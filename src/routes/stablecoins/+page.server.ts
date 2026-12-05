import { fearGreedSummary, stablecoinDirectory } from '#lib/server/data.ts';

export async function load({ parent }) {
	const { local } = await parent();
	const [coins, fng] = await Promise.all([stablecoinDirectory(local), fearGreedSummary(local)]);
	return { coins, fng };
}
