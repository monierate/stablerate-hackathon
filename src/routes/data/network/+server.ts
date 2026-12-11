import { error, json } from '@sveltejs/kit';
import { networkPage } from '#lib/server/data.ts';

// One network's page data for a currency, so the network switch on
// /networks/[slug] can change the page in place (and preload the others).
export async function GET({ url }) {
	const slug = url.searchParams.get('network')?.toLowerCase() ?? '';
	const local = url.searchParams.get('cur')?.toUpperCase() ?? '';
	if (!/^[A-Z]{3}$/.test(local)) error(400, 'Bad currency');
	const d = await networkPage(slug, local);
	if (!d) error(404, 'Network not found');
	return json(d, { headers: { 'cache-control': 'public, max-age=60' } });
}
