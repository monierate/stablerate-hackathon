import { error, redirect } from '@sveltejs/kit';
import { networkPage } from '#lib/server/data.ts';
import { networkPath } from '#lib/networks.ts';

export async function load({ params, parent }) {
	// One spelling per page: lower case.
	if (params.slug !== params.slug.toLowerCase()) redirect(301, networkPath(params.slug.toLowerCase()));
	const { local } = await parent();
	const d = await networkPage(params.slug, local);
	if (!d) error(404, 'Network not found');
	return d;
}
