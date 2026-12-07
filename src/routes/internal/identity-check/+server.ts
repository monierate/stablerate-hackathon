import { error, json } from '@sveltejs/kit';
import { runIdentityCheck } from '#lib/server/identity.ts';

// The daily identity check (docs/asset-identity.md). Called only by the
// Worker's hourly cron (scripts/add-cron.js), with a token that exists only
// inside the running Worker; it runs at most once a day. Anyone else gets a 404.
export async function POST({ request }) {
	const token = (globalThis as { __STABLERATE_CRON_TOKEN?: string }).__STABLERATE_CRON_TOKEN;
	if (!token || request.headers.get('x-cron-token') !== token) error(404, 'Not found');
	const r = await runIdentityCheck();
	return json('skipped' in r ? r : { at: r.at, checked: r.checked, passed: r.passed, held: r.held, findings: r.findings.length });
}
