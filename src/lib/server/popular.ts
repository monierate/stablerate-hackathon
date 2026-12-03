import type { Coverage } from '#lib/types.ts';

/**
 * "Popular conversions" (Converter boards): up to 12 pairs, coin → local first
 * for every market, then a few local → coin, all from what Monierate quotes.
 */
export function popularConversions(cov: Coverage, max = 12) {
	const out: { from: string; to: string }[] = [];
	const coins = Object.keys(cov.localsByCoin).sort((a, b) => (a === 'USDT' ? -1 : b === 'USDT' ? 1 : a.localeCompare(b)));
	const byMarket = cov.locals.flatMap((l) => coins.filter((c) => cov.localsByCoin[c]?.includes(l)).map((c) => ({ from: c, to: l })));
	// Interleave so the list covers many markets before repeating one.
	const first = byMarket.filter((p) => p.from === coins[0]);
	const rest = byMarket.filter((p) => p.from !== coins[0]);
	for (const p of [...first.slice(0, 6), ...rest.slice(0, 3), ...first.slice(0, 2).map((p) => ({ from: p.to, to: p.from })), ...first.slice(6), ...rest.slice(3)]) {
		if (out.length >= max) break;
		if (!out.some((o) => o.from === p.from && o.to === p.to)) out.push(p);
	}
	return out;
}
