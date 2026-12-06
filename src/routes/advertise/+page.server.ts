import { error, fail } from '@sveltejs/kit';
import { SHOW_ADVERTISE_PAGE } from '#lib/ads.ts';
import { submitLead, turnstileSiteKey, type Field } from '#lib/server/leads.ts';
import { AD_OPTIONS } from '#lib/data/marketing.ts';

const FIELDS: Field[] = [
	{ name: 'company', label: 'Company name', required: true, max: 120 },
	{ name: 'name', label: 'Your name', required: true, max: 120 },
	{ name: 'email', label: 'Work email', required: true, email: true, max: 200 },
	{ name: 'website', label: 'Website', url: true, max: 300 },
	{ name: 'months', label: 'How long', max: 10 },
	{ name: 'message', label: 'Message', max: 3000 }
	// 'options' (the chosen ads) is added as an extra field below.
];

export function load() {
	if (!SHOW_ADVERTISE_PAGE) error(404, 'Not found');
	return { siteKey: turnstileSiteKey() };
}

export const actions = {
	default: async ({ request, getClientAddress }) => {
		if (!SHOW_ADVERTISE_PAGE) error(404, 'Not found');
		const form = await request.formData();
		const ids = form.getAll('options').map(String).filter((id) => AD_OPTIONS.some((o) => o.id === id));
		if (!ids.length) {
			const values = Object.fromEntries(FIELDS.map((f) => [f.name, String(form.get(f.name) ?? '')]));
			return fail(400, { values, selected: ids, errors: { options: 'Choose at least one ad option' } as Record<string, string> });
		}
		const options = ids.map((id) => AD_OPTIONS.find((o) => o.id === id)!.name);
		const r = await submitLead('advertising', form, FIELDS, getClientAddress(), { 'Ad options': options });
		if (!r.ok) return fail(400, { values: r.values, selected: ids, errors: r.errors });
		return { sent: true, company: r.values.company, options };
	}
};
