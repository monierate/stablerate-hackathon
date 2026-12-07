// Asset identity (docs/asset-identity.md): every name a coin goes by in each
// data source leads back to one coin, and only to that coin.
//
// This module is the only code that turns a source's name for something
// (Monierate's `CNGN` or `usdtcngn`, CoinGecko's `compliant-naira`) into our
// symbol. Nothing else compares symbols or names to join data, and nothing
// here guesses: a name the registry doesn't hold resolves to null.
import stableFile from '#lib/data/stablecoins.json';
import cryptoFile from '#lib/data/crypto.json';
import { CURRENCIES } from './currencies.ts';

export interface Ids {
	/** Codes Monierate uses for it (CNGN). */
	monierate: string[];
	/** Its CoinGecko id, or null when CoinGecko doesn't list it (then no CoinGecko data is used). */
	coingecko: string | null;
	coingeckoReason?: string;
	/** Tickers it trades under, for search and the checks. Never used to join data. */
	symbols: string[];
	/** Official website domains (stablecoins). */
	domains?: string[];
	/** Token contract on each chain, keyed by CoinGecko's chain id (stablecoins). */
	contracts?: Record<string, string>;
	/** When a person last confirmed this block against the review sources (YYYY-MM-DD). */
	checked: string;
}

export interface Asset {
	symbol: string;
	kind: 'stablecoin' | 'crypto';
	name: string;
	ids: Ids;
	/** What a stablecoin tracks: a currency code, or Gold. */
	peg: string | null;
}

export const ASSETS: Asset[] = [
	...stableFile.coins.map((c) => ({ symbol: c.symbol, kind: 'stablecoin' as const, name: c.name, ids: c.ids as unknown as Ids, peg: c.peg })),
	...cryptoFile.crypto.map((c) => ({ symbol: c.symbol, kind: 'crypto' as const, name: c.name, ids: c.ids as unknown as Ids, peg: null }))
];

const bySymbol = new Map(ASSETS.map((a) => [a.symbol, a]));
const byMonierate = new Map(ASSETS.flatMap((a) => a.ids.monierate.map((code) => [code.toUpperCase(), a] as const)));
const byCoinGecko = new Map(ASSETS.filter((a) => a.ids.coingecko).map((a) => [a.ids.coingecko!, a]));

/** The registry entry for one of our symbols (CNGN), or null for a currency or anything unknown. */
export const asset = (symbol: string) => bySymbol.get(symbol.toUpperCase()) ?? null;

/** Our symbol for a Monierate code: a coin (CNGN → CNGN) or a currency's ISO code (NGN). null if unknown. */
export function fromMonierate(code: string): string | null {
	const c = code.toUpperCase();
	return byMonierate.get(c)?.symbol ?? (CURRENCIES[c] ? c : null);
}

/** The code Monierate uses for one of our symbols or a currency (CNGN → CNGN, NGN → NGN). */
export function monierateCode(symbol: string) {
	return asset(symbol)?.ids.monierate[0]?.toUpperCase() ?? symbol.toUpperCase();
}

const unsplit = new Set<string>();
/**
 * A Monierate pair code split into our symbols: usdtcngn → USDT + CNGN,
 * btcngn → BTC + NGN. Codes are glued together with no separator, so some
 * codes read two ways (usdcngn: USDC + NGN, or USD + CNGN). Every split
 * point is tried; when more than one gives two known names, Monierate's own
 * pair list (`pairs`, from /rates/markets.json: base → quotes) decides. Still
 * none, or still several → null (logged once), never a guess.
 */
export function splitMonieratePair(ticker: string, pairs?: Record<string, string[]>): { base: string; quote: string } | null {
	const t = ticker.toUpperCase();
	const found: { base: string; quote: string; listed: boolean }[] = [];
	for (let i = 1; i < t.length; i++) {
		const b = t.slice(0, i), q = t.slice(i);
		const base = fromMonierate(b), quote = fromMonierate(q);
		if (base && quote) found.push({ base, quote, listed: !!pairs?.[b]?.some((x) => x.toUpperCase() === q) });
	}
	const listed = found.filter((f) => f.listed);
	const pick = found.length === 1 ? found[0] : listed.length === 1 ? listed[0] : null;
	if (pick) return { base: pick.base, quote: pick.quote };
	if (!unsplit.has(t)) {
		unsplit.add(t);
		console.warn(`[identity] Monierate pair ${t}: ${found.length ? `reads ${found.length} ways (${found.map((f) => f.base + '+' + f.quote).join(', ')})` : 'unknown codes'}; ignored`);
	}
	return null;
}

/** Our symbol for a CoinGecko id (compliant-naira → CNGN), or null. */
export const fromCoinGecko = (id: string) => byCoinGecko.get(id)?.symbol ?? null;

/** The CoinGecko id the registry holds for one of our symbols. Whether it's usable right now (not held) is the server's call. */
export const coingeckoIdOf = (symbol: string) => asset(symbol)?.ids.coingecko ?? null;

/** Search and old links only: our symbol for a ticker or name (cngn, cNGN, Compliant Naira). Never for joining data. */
export function lookup(text: string): string | null {
	const t = text.trim().toLowerCase();
	const a = ASSETS.find((x) => x.symbol.toLowerCase() === t || x.ids.symbols.some((s) => s.toLowerCase() === t) || x.name.toLowerCase() === t);
	return a?.symbol ?? (CURRENCIES[t.toUpperCase()] ? t.toUpperCase() : null);
}
