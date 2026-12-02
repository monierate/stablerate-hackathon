import { COINS, exchangeProfiles } from '#lib/server/data.ts';
import { iconUrl } from '#lib/server/monierate.ts';

export async function load({ url }) {
	const q = (url.searchParams.get('q') ?? '').trim();
	if (!q) return { q, coins: [], exchanges: [] };
	const needle = q.toLowerCase();
	const coins = COINS.filter((c) => `${c.symbol} ${c.name} ${c.issuer ?? ''}`.toLowerCase().includes(needle));
	const profiles = await exchangeProfiles().catch(() => []);
	const exchanges = profiles
		.filter((p) => `${p.code} ${p.name}`.toLowerCase().includes(needle))
		.slice(0, 30)
		.map((p) => ({ code: p.code, name: p.name, icon: iconUrl(p.icon), bio: p.bio ?? null }));
	return { q, coins, exchanges };
}
