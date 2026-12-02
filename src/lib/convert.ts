import type { ProviderRow } from './types';

export type Direction = 'sell' | 'buy'; // sell: coin → local; buy: local → coin

/** What each exchange pays out for `amount`, best first. */
export function payouts(rows: ProviderRow[], amount: number, dir: Direction) {
	const list = rows
		.map((r) => {
			const rate = dir === 'sell' ? r.sell : r.buy;
			return { row: r, rate, out: rate && rate > 0 ? (dir === 'sell' ? amount * rate : amount / rate) : null };
		})
		.filter((x) => x.out !== null) as { row: ProviderRow; rate: number; out: number }[];
	list.sort((a, b) => b.out - a.out);
	const best = list[0]?.out ?? null;
	return list.map((x) => ({ ...x, diff: best !== null ? x.out - best : 0 }));
}

/** "1000-usdt-to-ngn" ⇄ { amount, from, to } */
export function parseSlug(slug: string) {
	const m = slug.toLowerCase().match(/^([\d.]+)-([a-z0-9]+)-to-([a-z0-9]+)$/);
	if (!m) return null;
	const amount = Number(m[1]);
	if (!isFinite(amount) || amount <= 0) return null;
	return { amount, from: m[2].toUpperCase(), to: m[3].toUpperCase() };
}
export const slugFor = (amount: number, from: string, to: string) => `${amount}-${from}-to-${to}`.toLowerCase();
