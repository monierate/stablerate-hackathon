import { fearGreedIndex } from '#lib/server/data.ts';

const RANGES = ['30D', '90D', '1Y', 'All'] as const;

export async function load({ parent, url }) {
	const { local } = await parent();
	const fg = await fearGreedIndex().catch((e) => {
		console.error('[fear-and-greed]', (e as Error).message);
		return null;
	});
	// The local market shown is this page's own choice (?market=); it doesn't change the site currency.
	const have = fg?.markets.map((m) => m.local) ?? [];
	const m = url.searchParams.get('market')?.toUpperCase();
	const market = m && have.includes(m) ? m : have.includes(local) ? local : have.includes('NGN') ? 'NGN' : (have[0] ?? null);
	const r = url.searchParams.get('range');
	const range = (RANGES as readonly string[]).includes(r ?? '') ? (r as (typeof RANGES)[number]) : '90D';
	return { fg, market, range, ranges: RANGES };
}
