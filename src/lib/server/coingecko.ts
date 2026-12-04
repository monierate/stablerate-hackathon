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
	symbol: string;
	name: string;
	genesis_date: string | null;
	description?: { en?: string };
	links?: { homepage?: string[] };
	detail_platforms?: Record<string, { contract_address?: string }>;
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

/** Daily USD prices for the last `days` days. */
export const marketChart = (id: string, days: number) =>
	get<{ prices: [number, number][]; market_caps: [number, number][] }>(`/coins/${id}/market_chart`, {
		vs_currency: 'usd',
		days,
		interval: 'daily'
	});
