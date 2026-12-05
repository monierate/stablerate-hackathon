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
	sparkline_in_7d?: { price: number[] };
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

export const coin = (id: string) =>
	get<CgCoin>(`/coins/${id}`, {
		localization: 'false',
		tickers: 'false',
		market_data: 'false',
		community_data: 'false',
		developer_data: 'false'
	});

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

export type Sentiment = 'extreme_fear' | 'fear' | 'neutral' | 'greed' | 'extreme_greed';

/** Today's crypto Fear & Greed Index (0–100), from the global market data. */
export const fearGreedNow = () =>
	get<{ data: { fear_and_greed_index?: { value: number; sentiment: Sentiment } } }>('/global').then((d) => d.data.fear_and_greed_index ?? null);

/** Daily Fear & Greed values as [timestamp ms, value, sentiment] (paid plans). */
export const fearGreedHistory = (days: 30 | 90) =>
	get<{ fear_and_greed: [number, number, Sentiment][] }>('/global/fear_and_greed_chart', { days: String(days) }).then((d) => d.fear_and_greed ?? []);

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

/** A DEX pool from CoinGecko's onchain (GeckoTerminal) data. */
export interface CgPool {
	id: string;
	attributes: { name: string; address: string; reserve_in_usd: string | null; volume_usd?: { h24?: string | null } };
	relationships?: { dex?: { data?: { id: string } }; base_token?: { data?: { id: string } }; quote_token?: { data?: { id: string } } };
}

/** Top pools for a token on one network (GeckoTerminal network id), with DEX names. */
export const tokenPools = (network: string, address: string) =>
	get<{ data: CgPool[]; included?: { id: string; type: string; attributes: { name?: string; coingecko_coin_id?: string | null } }[] }>(
		`/onchain/networks/${network}/tokens/${address}/pools`,
		{ include: 'dex,base_token,quote_token' }
	);
