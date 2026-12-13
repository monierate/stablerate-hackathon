import { COINGECKO_PLAN, COINGECKO_API_KEY } from '$app/env/private';

/**
 * CoinGecko client (https://docs.coingecko.com). Demo keys use the public host
 * with `x-cg-demo-api-key`; paid plans use the pro host with `x-cg-pro-api-key`.
 * COINGECKO_PLAN: `demo` (or empty) for a Demo key, anything else for a paid plan.
 */

function base() {
	// Paid plans (Analyst, Lite, Pro, Enterprise…) all use the pro host; only the
	// free Demo key uses the public one. Accepts "pro", "Analyst plan", etc.
	const plan = (COINGECKO_PLAN ?? '').trim().toLowerCase();
	const pro = !!plan && !/^(demo|free)\b/.test(plan);
	return {
		url: pro ? 'https://pro-api.coingecko.com/api/v3' : 'https://api.coingecko.com/api/v3',
		header: pro ? 'x-cg-pro-api-key' : 'x-cg-demo-api-key'
	};
}

/** True on a paid plan (pro host), where the paid-only endpoints work. */
export const paidPlan = () => base().header === 'x-cg-pro-api-key';

async function get<T>(path: string, params: Record<string, string | number | undefined> = {}): Promise<T> {
	const b = base();
	const url = new URL(b.url + path);
	for (const [k, v] of Object.entries(params)) if (v !== undefined) url.searchParams.set(k, String(v));
	const headers: Record<string, string> = { accept: 'application/json' };
	if (COINGECKO_API_KEY) headers[b.header] = COINGECKO_API_KEY.trim();
	const res = await fetch(url, { headers, signal: AbortSignal.timeout(15000) });
	if (!res.ok) throw new Error(`coingecko ${path} ${res.status}`);
	return res.json() as Promise<T>;
}

export interface CgMarket {
	id: string;
	symbol: string;
	name: string;
	image: string;
	current_price: number | null;
	market_cap: number | null;
	market_cap_rank: number | null;
	total_volume: number | null;
	circulating_supply: number | null;
	total_supply: number | null;
	price_change_percentage_24h: number | null;
	last_updated?: string | null;
	sparkline_in_7d?: { price: number[] };
}

/** Units of each currency, metal and coin per bitcoin (/exchange_rates). */
export interface CgExchangeRates {
	rates: Record<string, { name: string; unit: string; value: number; type: 'crypto' | 'fiat' | 'commodity' }>;
}

export interface CgCoin {
	id: string;
	web_slug?: string;
	symbol: string;
	name: string;
	genesis_date: string | null;
	description?: { en?: string };
	links?: {
		homepage?: string[];
		chat_url?: string[];
		twitter_screen_name?: string;
		facebook_username?: string;
		telegram_channel_identifier?: string;
		subreddit_url?: string;
		repos_url?: { github?: string[] };
	};
	detail_platforms?: Record<string, { contract_address?: string }>;
}

/** One article from CoinGecko's news feed (paid plans). */
export interface CgNews {
	title: string;
	url: string;
	image: string;
	author: string;
	posted_at: string;
	type: 'news' | 'guide';
	source_name: string;
}

/** Every coin CoinGecko files under "stablecoins", largest first (up to 250). */
export const stablecoinMarkets = () =>
	get<CgMarket[]>('/coins/markets', {
		vs_currency: 'usd',
		category: 'stablecoins',
		order: 'market_cap_desc',
		per_page: 250,
		page: 1,
		sparkline: 'true'
	});

/** Dollar price, logo and update time of the given coins (the converter's second source). */
export const marketsById = (ids: string[]) =>
	get<CgMarket[]>('/coins/markets', { vs_currency: 'usd', ids: ids.join(','), per_page: 250, page: 1 });

/** CoinGecko's rate for every currency it prices, against bitcoin (cross through `usd` for dollar rates). */
export const exchangeRates = () => get<CgExchangeRates>('/exchange_rates');

export const coin = (id: string) =>
	get<CgCoin>(`/coins/${id}`, {
		localization: 'false',
		tickers: 'false',
		market_data: 'false',
		community_data: 'false',
		developer_data: 'false'
	});

/** What the identity check compares (docs/asset-identity.md): id, symbol, homepage, contracts and price in every currency. */
export interface CgIdentity {
	id: string;
	symbol: string;
	name: string;
	links?: { homepage?: string[] };
	detail_platforms?: Record<string, { contract_address?: string }>;
	market_data?: { current_price?: Record<string, number> };
}
export const coinIdentity = (id: string) =>
	get<CgIdentity>(`/coins/${id}`, { localization: 'false', tickers: 'false', market_data: 'true', community_data: 'false', developer_data: 'false', sparkline: 'false' });

/** Daily USD prices (and market caps and volumes) for the last `days` days. */
export const marketChart = (id: string, days: number) =>
	get<{ prices: [number, number][]; market_caps: [number, number][]; total_volumes?: [number, number][] }>(`/coins/${id}/market_chart`, {
		vs_currency: 'usd',
		days,
		// Up to 7 days CoinGecko's automatic granularity is finer (5-minute for 1 day, hourly beyond).
		interval: days > 7 ? 'daily' : undefined
	});

/** Hourly prices and market caps (up to 90 days), for building market-cap candles. */
export const marketChartHourly = (id: string, days: number) =>
	get<{ prices: [number, number][]; market_caps: [number, number][] }>(`/coins/${id}/market_chart`, {
		vs_currency: 'usd',
		days: Math.min(90, days),
		// One day: CoinGecko's 5-minute points; longer: hourly.
		interval: days > 1 && base().header === 'x-cg-pro-api-key' ? 'hourly' : undefined
	});

/** Latest news about one coin. Only paid plans have this endpoint; Demo keys get an empty list. */
export const news = (id: string, perPage = 6) =>
	base().header === 'x-cg-pro-api-key' ? get<CgNews[]>('/news', { coin_id: id, type: 'news', per_page: perPage }) : Promise.resolve([] as CgNews[]);

/** Daily total crypto market cap and 24h volume as [timestamp ms, USD] (paid plans). */
export const globalMarketCapChart = (days: number) =>
	get<{ market_cap_chart: { market_cap: [number, number][]; volume: [number, number][] } }>('/global/market_cap_chart', { days: String(days) }).then(
		(d) => d.market_cap_chart
	);

/**
 * USD candles as [close time ms, open, high, low, close]: hourly for 1 day and
 * 4-hourly for 7 days; daily up to 90 days (paid plans); 4-day candles beyond.
 */
export const ohlc = (id: string, days: number) => {
	const d = days <= 1 ? '1' : days <= 7 ? '7' : days <= 30 ? '30' : days <= 90 ? '90' : days <= 365 ? '365' : 'max';
	const pro = base().header === 'x-cg-pro-api-key';
	const interval = d === '1' && pro ? 'hourly' : (d === '30' || d === '90') && pro ? 'daily' : undefined;
	return get<[number, number, number, number, number][]>(`/coins/${id}/ohlc`, { vs_currency: 'usd', days: d, interval });
};

/** 24-hour trade counts for a pool. Buys and sells are of the pool's base token. */
export interface CgPoolTx {
	buys?: number | null;
	sells?: number | null;
	buyers?: number | null;
	sellers?: number | null;
}

/** A DEX pool from CoinGecko's onchain (GeckoTerminal) data. */
export interface CgPool {
	id: string;
	attributes: {
		name: string;
		address: string;
		reserve_in_usd: string | null;
		volume_usd?: { h24?: string | null };
		transactions?: { h24?: CgPoolTx };
		/** 1 base token in quote tokens, and the reverse. */
		base_token_price_quote_token?: string | null;
		quote_token_price_base_token?: string | null;
	};
	relationships?: {
		dex?: { data?: { id: string } };
		base_token?: { data?: { id: string } };
		quote_token?: { data?: { id: string } };
		/** Present on pools of three or more tokens (Curve 3pool). */
		quote_tokens?: { data?: { id: string }[] };
	};
}

/** One token on one network (GeckoTerminal): its supply on that chain. */
export const tokenInfo = (network: string, address: string) =>
	get<{ data: { attributes: { normalized_total_supply: string | null; price_usd: string | null } } }>(`/onchain/networks/${network}/tokens/${address}`);

/** Holder count history for a token on one network (paid plans, beta): [time, holders] pairs, daily for 30 days. */
export const tokenHolders = (network: string, address: string) =>
	get<{ data: { attributes: { token_holders_list: [string | number, number | string][] } } }>(`/onchain/networks/${network}/tokens/${address}/holders_chart`, { days: '30' });

/** Top 20 pools for a token on one network (GeckoTerminal network id), with DEX names: CoinGecko's own order, or by 24h volume. */
export const tokenPools = (network: string, address: string, byVolume = false) =>
	get<{ data: CgPool[]; included?: { id: string; type: string; attributes: { name?: string; coingecko_coin_id?: string | null } }[] }>(
		`/onchain/networks/${network}/tokens/${address}/pools`,
		{ include: 'dex,base_token,quote_token', sort: byVolume ? 'h24_volume_usd_desc' : undefined }
	);
