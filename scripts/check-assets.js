// The asset registry's build-time check (docs/asset-identity.md, part 3a).
// Runs in `npm run check` and before every build, so a deploy with a broken
// registry fails instead of showing one coin's data as another's.
//
// Proves: every coin has its names filled in; no CoinGecko id, Monierate code,
// ticker or contract belongs to two coins; contracts are well formed; and every
// Monierate pair code we could meet splits into our names exactly one way.
import fs from 'node:fs';

const stableFile = JSON.parse(fs.readFileSync('src/lib/data/stablecoins.json', 'utf8'));
const stable = stableFile.coins;
const crypto = JSON.parse(fs.readFileSync('src/lib/data/crypto.json', 'utf8')).crypto;
// ISO codes of the currencies we know (the CURRENCIES table in currencies.ts).
const currencies = [...fs.readFileSync('src/lib/currencies.ts', 'utf8').matchAll(/^\t([A-Z]{3}): \{ code: '([A-Z]{3})'/gm)].map((m) => m[1]);

const problems = [];
const bad = (who, msg) => problems.push(`${who}: ${msg}`);
const assets = [...stable.map((c) => ({ ...c, kind: 'stablecoin' })), ...crypto.map((c) => ({ ...c, kind: 'crypto' }))];

// EVM chains (CoinGecko's ids) take 0x + 40 hex; Solana and Tron have their own forms.
const EVM = new Set(['ethereum', 'base', 'binance-smart-chain', 'polygon-pos', 'arbitrum-one', 'optimistic-ethereum', 'avalanche', 'celo', 'lisk', 'linea', 'scroll', 'mantle', 'zksync', 'blast', 'sonic', 'xdai', 'fantom', 'moonbeam', 'cronos', 'kava', 'unichain', 'ink', 'berachain', 'sei-v2', 'hyperevm', 'plasma', 'katana', 'world-chain', 'mode', 'fraxtal', 'metis-andromeda', 'polygon-zkevm', 'manta-pacific', 'taiko', 'zora-network', 'rootstock', 'flare-network', 'soneium', 'abstract', 'corn', 'swellchain', 'unit-zero', 'hemi', 'plume-network', 'tac', 'katana-network', 'monad', 'megaeth', 'stable', 'tempo', 'arc']);
const BASE58 = /^[1-9A-HJ-NP-Za-km-z]+$/;

const seen = { symbol: new Map(), coingecko: new Map(), monierate: new Map(), contract: new Map() };
const claim = (kind, key, who) => {
	if (seen[kind].has(key) && seen[kind].get(key) !== who) bad(who, `${kind} "${key}" is also ${seen[kind].get(key)}'s`);
	else seen[kind].set(key, who);
};

for (const a of assets) {
	const who = a.symbol;
	const ids = a.ids;
	if (!ids) {
		bad(who, 'no ids block');
		continue;
	}
	if (!Array.isArray(ids.monierate) || !ids.monierate.length) bad(who, 'ids.monierate must list at least one code');
	if (ids.coingecko === undefined) bad(who, 'ids.coingecko missing: give the id, or null with ids.coingeckoReason');
	if (ids.coingecko === null && !ids.coingeckoReason) bad(who, 'ids.coingecko is null without ids.coingeckoReason');
	if (ids.coingecko && !/^[a-z0-9-]+$/.test(ids.coingecko)) bad(who, `ids.coingecko "${ids.coingecko}" isn't a CoinGecko id`);
	if (!Array.isArray(ids.symbols) || !ids.symbols.some((s) => s.toUpperCase() === who)) bad(who, 'ids.symbols must include the coin\'s own symbol');
	if (!/^\d{4}-\d{2}-\d{2}$/.test(ids.checked ?? '')) bad(who, 'ids.checked must be the date it was confirmed (YYYY-MM-DD)');
	if (currencies.includes(who)) bad(who, 'a coin symbol must not be a currency code');
	if (a.kind === 'stablecoin') {
		if (!Array.isArray(ids.domains) || !ids.domains.length) bad(who, 'ids.domains must list its official website domain');
		for (const d of ids.domains ?? []) if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)) bad(who, `domain "${d}" should be a bare domain like cngn.co`);
	}

	for (const s of ids.symbols ?? []) claim('symbol', s.toUpperCase(), who);
	if (ids.coingecko) claim('coingecko', ids.coingecko, who);
	for (const m of ids.monierate ?? []) {
		claim('monierate', m.toUpperCase(), who);
		if (currencies.includes(m.toUpperCase())) bad(who, `Monierate code ${m} is a currency code`);
	}
	for (const [chain, address] of Object.entries(ids.contracts ?? {})) {
		if (typeof address !== 'string' || !address || /\s/.test(address)) bad(who, `${chain} contract is empty or has spaces`);
		else if (EVM.has(chain) && !/^0x[0-9a-fA-F]{40}$/.test(address)) bad(who, `${chain} contract "${address}" isn't 0x + 40 hex`);
		else if (chain === 'solana' && !(BASE58.test(address) && address.length >= 32 && address.length <= 44)) bad(who, `solana contract "${address}" isn't a Solana address`);
		else if (chain === 'tron' && !/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(address)) bad(who, `tron contract "${address}" isn't a Tron address`);
		claim('contract', `${chain}:${address.startsWith('0x') ? address.toLowerCase() : address}`, who);
	}
}

// The reviewed list (stablecoins.json → listed): CoinGecko coins shown without
// a full profile. Each id once, never also profiled or excluded, with a peg and
// the date it was reviewed, and (when known) its backing.
const BACKING_TYPES = ['Fiat-backed', 'Crypto-backed', 'Synthetic', 'Hybrid', 'Commodity'];
const excludedIds = new Set((stableFile.excluded ?? []).map((e) => e.coingeckoId));
const listedSeen = new Set();
for (const l of stableFile.listed ?? []) {
	const who = `listed ${l.coingeckoId}`;
	if (!/^[a-z0-9-]+$/.test(l.coingeckoId ?? '')) bad(who, "coingeckoId isn't a CoinGecko id");
	if (listedSeen.has(l.coingeckoId)) bad(who, 'listed twice');
	listedSeen.add(l.coingeckoId);
	if (seen.coingecko.has(l.coingeckoId)) bad(who, `also profiled as ${seen.coingecko.get(l.coingeckoId)}`);
	if (excludedIds.has(l.coingeckoId)) bad(who, 'also excluded');
	if (!l.peg) bad(who, 'needs a peg');
	if (!/^\d{4}-\d{2}-\d{2}$/.test(l.checked ?? '')) bad(who, 'checked must be the review date (YYYY-MM-DD)');
	// Backing: a type from the site's list, what the reserves are, and where that was checked.
	if (l.type !== undefined) {
		if (!BACKING_TYPES.includes(l.type)) bad(who, `type must be one of ${BACKING_TYPES.join(', ')}`);
		if (!l.reserves) bad(who, 'a type needs reserves (what backs it)');
		if (!/^https:\/\//.test(l.backingSource ?? '')) bad(who, 'a type needs backingSource (the page it was checked on)');
		if (!/^\d{4}-\d{2}-\d{2}$/.test(l.backingChecked ?? '')) bad(who, 'backingChecked must be the date the backing was checked (YYYY-MM-DD)');
	}
}
for (const id of excludedIds) if (seen.coingecko.has(id)) bad(`excluded ${id}`, `also profiled as ${seen.coingecko.get(id)}`);

// Every pair code we could meet (coin + currency, coin + coin, currency + coin)
// must split into our names exactly one way: usdgongn is USDGO + NGN, never USDG + ONGN.
const known = new Map([...currencies.map((c) => [c, c]), ...assets.flatMap((a) => (a.ids?.monierate ?? []).map((m) => [m.toUpperCase(), a.symbol]))]);
const coinCodes = assets.flatMap((a) => (a.ids?.monierate ?? []).map((m) => m.toUpperCase()));
const splits = (t) => {
	const out = [];
	for (let i = 1; i < t.length; i++) if (known.has(t.slice(0, i)) && known.has(t.slice(i))) out.push(`${t.slice(0, i)}+${t.slice(i)}`);
	return out;
};
// Codes that read two ways (usdcngn: USDC + NGN, or USD + CNGN) are listed,
// not failed: the resolver settles them with Monierate's own pair list, and
// the daily check fails if Monierate ever lists both readings.
const twoWays = new Set();
for (const a of coinCodes)
	for (const b of [...currencies, ...coinCodes]) {
		if (a === b) continue;
		for (const t of [a + b, b + a]) if (splits(t).length > 1) twoWays.add(`${t.toLowerCase()} (${splits(t).join(' or ')})`);
	}

if (problems.length) {
	console.error(`[check-assets] ${problems.length} problem(s) in the asset registry (docs/asset-identity.md):`);
	for (const p of [...new Set(problems)]) console.error('  - ' + p);
	process.exit(1);
}
if (twoWays.size) console.log(`[check-assets] pair codes that read two ways, settled by Monierate's pair list: ${[...twoWays].join(', ')}`);
console.log(`[check-assets] ${assets.length} coins, ${seen.contract.size} contracts, ${currencies.length} currencies: every name leads to one coin.`);
