import { error, json } from '@sveltejs/kit';
import { refreshOnchainAll } from '#lib/server/data.ts';

// Called only by the Worker's own hourly cron (scripts/add-cron.js), which sets
// a token that exists only inside the running Worker. Anyone else gets a 404.
export async function POST({ request }) {
	const token = (globalThis as { __STABLERATE_CRON_TOKEN?: string }).__STABLERATE_CRON_TOKEN;
	if (!token || request.headers.get('x-cron-token') !== token) error(404, 'Not found');
	return json({ refreshed: await refreshOnchainAll() });
}
