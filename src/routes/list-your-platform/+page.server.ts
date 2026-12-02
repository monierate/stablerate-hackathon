import { fail } from '@sveltejs/kit';
import { submitLead, turnstileSiteKey, type Field } from '#lib/server/leads.ts';
import { LISTING_PLANS } from '#lib/data/marketing.ts';

const FIELDS: Field[] = [
	{ name: 'platform', label: 'Platform name', required: true, max: 120 },
	{ name: 'name', label: 'Your name', required: true, max: 120 },
	{ name: 'email', label: 'Work email', required: true, email: true, max: 200 },
	{ name: 'website', label: 'Website', url: true, max: 300 },
	{ name: 'plan', label: 'Plan', max: 20 },
	{ name: 'volume', label: 'Monthly volume', max: 120 },
	{ name: 'message', label: 'Message', max: 3000 }
];

export function load({ url }) {
	const plan = url.searchParams.get('plan');
	return { siteKey: turnstileSiteKey(), plan: LISTING_PLANS.some((p) => p.id === plan) || plan === 'custom' ? plan : '' };
}

export const actions = {
	default: async ({ request, getClientAddress }) => {
		const r = await submitLead('listing', await request.formData(), FIELDS, getClientAddress());
		if (!r.ok) return fail(400, { values: r.values, errors: r.errors });
		return { sent: true, platform: r.values.platform };
	}
};
