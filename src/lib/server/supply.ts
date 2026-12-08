// Supply read from the token contracts themselves, for stablecoins CoinGecko
// doesn't list (coins with ids.coingecko = null, like GHSm or nTZS). Once a day the
// Worker's cron (scripts/add-cron.js → /internal/onchain-refresh) calls
// totalSupply() and decimals() on every contract in the coin's registry entry
// (ids.contracts), adds the chains together and saves the result. The site
// shows it in place of CoinGecko's figure; stablecoins.json → manualSupply is
// only the fallback until the first reading (or if every reading fails).
import { ASSETS } from '#lib/identity.ts';
import { cacheGet, cacheGetStored, cacheSet } from './db.ts';

/** Public JSON-RPC endpoints, keyed by CoinGecko's chain id (as in ids.contracts). */
const RPC: Record<string, string> = {
	celo: 'https://forno.celo.org',
	base: 'https://mainnet.base.org',
	ethereum: 'https://ethereum-rpc.publicnode.com',
	'polygon-pos': 'https://polygon-bor-rpc.publicnode.com',
	'binance-smart-chain': 'https://bsc-rpc.publicnode.com',
	'arbitrum-one': 'https://arbitrum-one-rpc.publicnode.com',
	'optimistic-ethereum': 'https://optimism-rpc.publicnode.com'
};

const KEY = 'onchain:contract-supply';
const DAY = 23 * 3600 * 1000; // a little under a day, so the hourly cron never skips a day

export interface ContractSupply {
	/** Total supply in units of the coin, all listed chains added together. */
	amount: number;
	/** When it was read (ISO time). */
	at: string;
	/** Each chain's share. */
	chains: Record<string, number>;
}

async function ethCall(rpc: string, to: string, data: string): Promise<bigint> {
	const res = await fetch(rpc, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to, data }, 'latest'] }),
		signal: AbortSignal.timeout(15000)
	});
	if (!res.ok) throw new Error(`${rpc} answered ${res.status}`);
	const body = (await res.json()) as { result?: string; error?: { message?: string } };
	if (!body.result || body.result === '0x') throw new Error(body.error?.message ?? `no result from ${rpc}`);
	return BigInt(body.result);
}

/** One contract's total supply in whole coins (totalSupply ÷ 10^decimals). */
async function readSupply(chain: string, address: string): Promise<number> {
	const rpc = RPC[chain];
	if (!rpc) throw new Error(`no RPC endpoint for chain ${chain}`);
	const [raw, decimals] = await Promise.all([ethCall(rpc, address, '0x18160ddd'), ethCall(rpc, address, '0x313ce567')]);
	const scale = 10n ** decimals;
	// Whole part as a bigint, then the remainder, so 18-decimal supplies keep their precision.
	return Number(raw / scale) + Number(raw % scale) / Number(scale);
}

/** Registry stablecoins with no CoinGecko id but with token contracts: the ones read here. */
const targets = () => ASSETS.filter((a) => a.kind === 'stablecoin' && !a.ids.coingecko && Object.keys(a.ids.contracts ?? {}).length);

/**
 * Reads every target coin's supply, at most once a day unless `force`. A coin
 * whose reading fails on any chain keeps its last full reading, so a flaky
 * endpoint never shows a partial total.
 */
export async function refreshContractSupplies({ force = false } = {}) {
	const last = await cacheGetStored<Record<string, ContractSupply>>(KEY);
	if (!force && last && Date.now() - last.at < DAY) return { skipped: `last read ${new Date(last.at).toISOString()}` };
	const out: Record<string, ContractSupply> = { ...(last?.value ?? {}) };
	const read: string[] = [];
	const failed: { symbol: string; error: string }[] = [];
	const live = new Set<string>();
	for (const a of targets()) {
		live.add(a.symbol);
		try {
			const entries = await Promise.all(Object.entries(a.ids.contracts!).map(async ([chain, addr]) => [chain, await readSupply(chain, addr)] as const));
			const chains = Object.fromEntries(entries);
			out[a.symbol] = { amount: entries.reduce((s, [, n]) => s + n, 0), at: new Date().toISOString(), chains };
			read.push(a.symbol);
		} catch (e) {
			failed.push({ symbol: a.symbol, error: (e as Error).message });
		}
	}
	// Coins taken out of the registry (or now on CoinGecko) stop being shown.
	for (const s of Object.keys(out)) if (!live.has(s)) delete out[s];
	await cacheSet(KEY, out);
	if (failed.length) console.warn('[supply] some contract readings failed', failed);
	return { read, failed };
}

/** The last saved readings, by our symbol. Empty before the first run. */
export async function contractSupplies(): Promise<Record<string, ContractSupply>> {
	return (await cacheGet<Record<string, ContractSupply>>(KEY))?.value ?? {};
}
