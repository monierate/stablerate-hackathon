import { redirect } from '@sveltejs/kit';
import { DEFAULT_NETWORK, networkPath } from '#lib/networks.ts';

// The menus link to /networks, which opens the first network.
export function GET() {
	redirect(302, networkPath(DEFAULT_NETWORK));
}
