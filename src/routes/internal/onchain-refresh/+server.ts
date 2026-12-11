import { error, json } from '@sveltejs/kit';
import { refreshNetworksAll, refreshOnchainAll } from '#lib/server/data.ts';
import { refreshContractSupplies } from '#lib/server/supply.ts';

// Called only by the Worker's own hourly cron (scripts/add-cron.js), which sets
// a token that exists only inside the running Worker. Anyone else gets a 404.
// Also reads the supply of coins CoinGecko doesn't list from their token
// contracts, at most once a day (src/lib/server/supply.ts), then rebuilds each
// network's snapshot for the Networks page from the coins just refreshed.
export async function POST({ request }) {
	const token = (globalThis as { __STABLERATE_CRON_TOKEN?: string }).__STABLERATE_CRON_TOKEN;
	if (!token || request.headers.get('x-cron-token') !== token) error(404, 'Not found');
	const contractSupply = await refreshContractSupplies().catch((e: Error) => ({ error: e.message }));
	const refreshed = await refreshOnchainAll();
	const networks = await refreshNetworksAll().catch((e: Error) => ({ error: e.message }));
	return json({ refreshed, contractSupply, networks });
}
