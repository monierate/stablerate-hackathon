import { identityReport } from '#lib/server/identity.ts';
import { ASSETS } from '#lib/identity.ts';

// The identity check's last report (docs/asset-identity.md): read-only, not indexed.
export async function load({ setHeaders }) {
	setHeaders({ 'x-robots-tag': 'noindex' });
	const report = await identityReport();
	return {
		report,
		assets: ASSETS.map((a) => ({ symbol: a.symbol, kind: a.kind, coingecko: a.ids.coingecko, monierate: a.ids.monierate, checked: a.ids.checked, contracts: Object.keys(a.ids.contracts ?? {}).length }))
	};
}
