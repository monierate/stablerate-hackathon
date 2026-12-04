import { MONIERATE_API_KEY } from '$app/env/private';

/**
 * Thin typed client for the Monierate API (https://docs.monierate.com).
 * Every billable call costs money, so callers go through `cached()` in data.ts —
 * never call these directly from a page.
 */

const BASE = 'https://api.monierate.com/core';

export class MonierateError extends Error {
	constructor(
		public code: string,
		public status: number,
		description?: string
	) {
		super(description ? `${code}: ${description}` : code);
	}
}

async function get<T>(path: string, params: Record<string, string | number | undefined> = {}, auth = true): Promise<T> {
	const url = new URL(BASE + path);
	for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') url.searchParams.set(k, String(v));
	const headers: Record<string, string> = { accept: 'application/json' };
	if (auth) {
		if (!MONIERATE_API_KEY) throw new MonierateError('missing_api_key', 401, 'MONIERATE_API_KEY is not set');
		headers.api_key = MONIERATE_API_KEY.trim();
	}
	const res = await fetch(url, { headers, signal: AbortSignal.timeout(15000) });
	const body = await res.json().catch(() => null);
	if (!res.ok || body?.status === 'error') {
		throw new MonierateError(body?.message ?? 'http_error', res.status, body?.description);
	}
	return body.data as T;
}

// ---------- types (field names exactly as the API returns them) ----------

export interface MarketCoverage {
	market: 'mid' | 'parallel' | 'official';
	available: boolean;
	cross_rates?: boolean;
	currencies?: string[];
	pairs?: Record<string, string[]>;
}

export interface LatestRates {
	timestamp: number;
	base: string;
	market: string;
	rates: Record<string, number>;
	sources?: Record<string, 'mid' | 'parallel'>;
}

export interface PairSummary {
	code: string;
	is_active: boolean;
	price: { average: number; current: number; buy: number; sell: number };
	price_24hr: number | null;
	price_change_percent_24hr: number | null;
	price_30d: number | null;
	price_change_percent_30d: number | null;
	updatedAt: string;
}

export interface PairProvider {
	provider_id: string;
	name: string | null;
	icon: string | null;
	is_active: boolean | null;
	is_validator: boolean | null;
	index_contributor: boolean;
	rate_type: string;
	rate_buy: number | null;
	rate_sell: number | null;
	rate_mid: number | null;
	spread: number | null;
	timestamp: string;
}

export interface PairCandle {
	date: string;
	pair: string;
	open: number;
	high: number;
	low: number;
	close: number;
	avg_composite_rate: number;
}

export interface ProviderProfile {
	code: string;
	name: string;
	bio?: string | null;
	about?: string | null;
	icon?: string | null;
	link?: string | null;
	links?: { title: string; url: string }[];
	media_handles?: { media: string; handle: string }[];
	is_active?: boolean;
	is_trading?: boolean;
	[k: string]: unknown;
}

export interface ProviderRate {
	pair: string;
	rate_type: string;
	rate_buy: number | null;
	rate_sell: number | null;
	rate_mid: number | null;
	spread: number | null;
	timestamp: string;
	/** Set by us when the pair was flipped from Monierate's quote (EURUSDT → USDT/EUR). */
	invertedFrom?: string;
}

export interface ProviderSnapshot {
	date: string;
	provider_id: string;
	pair: string;
	open: number;
	high: number;
	low: number;
	close: number;
	availability_pct?: number;
	was_excluded?: boolean;
}

export interface Volatility {
	pair: string;
	data_points: number;
	avg_rate: number;
	max_rate: number;
	min_rate: number;
	range: number;
	std_dev: number;
	avg_spread: number;
}

export interface SpreadAnalysis {
	pair: string;
	days: number;
	group_by: string;
	since: string;
	by_provider: { provider_id: string; avg_spread: number; min_spread: number; max_spread: number; data_points: number }[];
	trend: { period: string; avg_spread: number; min_spread: number; max_spread: number; provider_count: number }[];
}

// ---------- endpoints ----------

/** Free (no key). Which currencies/pairs each market quotes right now. */
export const markets = () => get<{ markets: MarketCoverage[] }>('/rates/markets.json', {}, false).then((d) => d.markets);

/** Free (no key). Currency names and symbols. */
export const currencies = () =>
	get<{ result: Record<string, { name: string; symbol: string }> }>('/rates/currencies.json', {}, false).then((d) => d.result);

export const latest = (base: string, market: 'mid' | 'parallel' = 'mid') =>
	get<LatestRates>('/rates/latest.json', { base, market });

export const pairs = () => get<{ count: number; pairs: PairSummary[] }>('/pairs', { is_active: 'true' }).then((d) => d.pairs);

export const pair = (code: string) => get<{ pair: PairSummary; platform_count: number }>(`/pairs/${code}`).then((d) => d.pair);
export const pairProviders = (code: string) => get<{ pair: string; count: number; providers: PairProvider[] }>(`/pairs/${code}/providers`).then((d) => d.providers);
export const pairHistory = (
	code: string,
	start: string,
	end: string,
	page = 1,
	limit = 500
) => get<{ total: number; count: number; entries: PairCandle[] }>(`/pairs/${code}/history`, { start_date: start, end_date: end, page, limit });

export const providers = (page = 1, limit = 200) => get<{ total: number; providers: ProviderProfile[] }>('/providers', { page, limit, is_active: 'true' });
export const provider = (code: string) => get<{ provider: ProviderProfile; latest_rates: ProviderRate[] }>(`/providers/${code}`);

export const providerHistory = (
	code: string,
	pair: string,
	start: string,
	end: string,
	page = 1,
	limit = 100
) => get<{ total: number; count: number; snapshots: ProviderSnapshot[] }>(`/providers/${code}/history`, { pair, start_date: start, end_date: end, page, limit });

export interface ProviderComparison {
	pair: string;
	metric: string;
	providers: string[];
	series: { date: string; providers: Record<string, { close?: number; availability_pct?: number; was_excluded?: boolean }> }[];
}

/** Every exchange's daily close for a pair, side by side: one request for all of them. */
export const providerComparison = (pair: string, start: string, end: string) =>
	get<ProviderComparison>('/analytics/provider-comparison', { pair, providers: 'all', metric: 'close', start_date: start, end_date: end });

export const volatility = (pair: string, days: number) => get<{ metrics: Volatility | null }>('/index/volatility', { pair, days }).then((d) => d.metrics);

export const spreadAnalysis = (
	pair: string,
	days: number,
	group_by: 'day' | 'week' | 'month' = 'day'
) => get<SpreadAnalysis>('/index/spread-analysis', { pair, days, group_by });

/** Icons live on Monierate's site as /icons/png/<file> or /icons/svg/<file>. */
export function iconUrl(icon: string | null | undefined): string | null {
	if (!icon) return null;
	const ext = icon.split('.').pop()?.toLowerCase();
	return `https://monierate.com/icons/${ext === 'svg' ? 'svg' : 'png'}/${icon}`;
}
