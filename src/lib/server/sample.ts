/**
 * Built-in sample data with the same shapes as the Monierate and CoinGecko
 * clients. Used only when SAMPLE_DATA=true, or in development without a
 * MONIERATE_API_KEY. The site shows a "Sample data" banner whenever it is on.
 * Nothing here is real.
 */
import type * as MR from './monierate';
import type * as CG from './coingecko';
import coins from '#lib/data/stablecoins.json';
import { ASSETS } from '#lib/identity.ts';

function rng(seed: string) {
	let h = 2166136261;
	for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
	return () => {
		h += 0x6d2b79f5;
		let t = h;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const MID: Record<string, number> = {
	NGN: 1532.4, GHS: 11.62, KES: 129.1, TZS: 2585, ZAR: 18.04, XAF: 566.2, XOF: 566.2, CNY: 7.12, EUR: 0.862, CNGN: 1532.4,
	GBP: 0.745, USD: 1, USDT: 1, USDC: 1
};
const PREMIUM: Record<string, number> = { NGN: 0.041, GHS: 0.018, KES: 0.006, TZS: 0.012, ZAR: 0.004, XAF: 0.021, XOF: 0.019, CNY: 0.003, EUR: 0.002, CNGN: 0.04 };

const PARALLEL: Record<string, string[]> = {
	USDT: ['CNGN', 'CNY', 'EUR', 'GHS', 'KES', 'NGN', 'TZS', 'XAF', 'XOF', 'ZAR'],
	USDC: ['CNGN', 'GHS', 'KES', 'NGN', 'ZAR'],
	// Like the live API: cngnusdt is listed too, carrying the same naira-per-USDT number as usdtcngn.
	CNGN: ['USDC', 'USDT'],
	BTC: ['KES', 'NGN', 'ZAR']
};

/** Rough USD price of a base coin (stablecoins are 1). */
const usdOf = (base: string) => (base === 'BTC' ? 90000 : 1);

const PROVIDERS: [string, string, string][] = [
	['binance_p2p', 'Binance P2P', 'binance_p2p.svg'],
	['quidax', 'Quidax', 'quidax.svg'],
	['luno', 'Luno', 'luno.png'],
	['bybit', 'Bybit', 'bybit.png'],
	['busha', 'Busha', 'busha.png'],
	['breet', 'Breet', 'breet.png'],
	['bitnob', 'Bitnob', 'bitnob.png'],
	['remitano', 'Remitano', 'remitano.png'],
	['noones', 'NoOnes', 'noones.png'],
	['coinex', 'CoinEx', 'coinex.svg'],
	['gate', 'Gate', 'gate.png'],
	['blockradar', 'Blockradar', 'blockradar.svg'],
	['mavapay', 'MavaPay', 'mavapay.png'],
	['cashwyre', 'Cashwyre', 'cashwyre.svg']
];

function split(ticker: string) {
	const t = ticker.toUpperCase();
	for (const b of ['USDT', 'USDC']) if (t.startsWith(b)) return [b, t.slice(b.length)];
	// Live Monierate prices cngnusdt like usdtcngn (naira per USDT), not USDT per cNGN.
	if (t.startsWith('CNGN')) return [t.slice(4), 'CNGN'];
	return [t.slice(0, 3), t.slice(3)];
}

function providersFor(ticker: string) {
	const [base, quote] = split(ticker);
	const r = rng('p' + ticker);
	const n = quote === 'NGN' ? (base === 'USDT' ? 14 : 9) : 3 + Math.floor(r() * 4);
	const mid = (MID[quote] ?? 1) * (1 + (PREMIUM[quote] ?? 0.01)) * usdOf(base);
	return PROVIDERS.slice(0, n).map(([code, name, icon], i) => {
		const off = (r() - 0.45) * 0.012 * mid;
		const spread = mid * (0.002 + r() * 0.012);
		const buy = mid + off + spread / 2;
		const sell = mid + off - spread / 2;
		return {
			provider_id: code,
			name,
			icon,
			is_active: true,
			is_validator: false,
			index_contributor: i < 8,
			rate_type: 'parallel',
			rate_buy: +buy.toFixed(4),
			rate_sell: +sell.toFixed(4),
			rate_mid: +((buy + sell) / 2).toFixed(4),
			spread: +(buy - sell).toFixed(4),
			timestamp: new Date(Date.now() - Math.floor(r() * 25) * 60000).toISOString()
		} satisfies MR.PairProvider;
	});
}

function candles(seed: string, level: number, start: string, end: string) {
	const out: MR.PairCandle[] = [];
	const s = Date.parse(start + 'T00:00:00Z');
	const e = Math.min(Date.parse(end + 'T00:00:00Z'), Date.now() - 86400000);
	const r = rng(seed);
	const days = Math.max(0, Math.floor((e - s) / 86400000));
	let v = level * (1 - 0.06 * (days / 365));
	for (let t = s; t <= e; t += 86400000) {
		const drift = (level - v) * 0.02;
		const o = v;
		v = v + drift + (r() - 0.5) * level * 0.008;
		const hi = Math.max(o, v) + r() * level * 0.004;
		const lo = Math.min(o, v) - r() * level * 0.004;
		out.push({ date: new Date(t).toISOString().slice(0, 10), pair: seed, open: o, high: hi, low: lo, close: v, avg_composite_rate: (o + v) / 2 });
	}
	return out.reverse();
}

export const monierate = {
	markets: async (): Promise<MR.MarketCoverage[]> => [
		// Like the live API, cNGN is quoted only on exchanges (USDT → cNGN), not in the dollar rates.
		{ market: 'mid', available: true, cross_rates: true, currencies: Object.keys(MID).filter((c) => c !== 'CNGN') },
		{ market: 'parallel', available: true, cross_rates: false, currencies: [...new Set(Object.values(PARALLEL).flat())], pairs: PARALLEL },
		{ market: 'official', available: false }
	],
	currencies: async () => ({}) as Record<string, { name: string; symbol: string }>,
	latest: async (base: string): Promise<MR.LatestRates> => ({
		timestamp: Date.now(),
		base,
		market: 'mid',
		rates: Object.fromEntries(Object.entries(MID).filter(([k]) => k !== 'CNGN').map(([k, v]) => [k, v / (MID[base] ?? 1)]))
	}),
	pairs: async (): Promise<MR.PairSummary[]> =>
		Object.entries(PARALLEL).flatMap(([b, qs]) => qs.map((q) => sampleSummary((b + q).toLowerCase()))),
	pair: async (code: string) => sampleSummary(code),
	pairProviders: async (code: string) => {
		const list = providersFor(code);
		if (code === 'usdngn') list.push({ ...list[0], provider_id: 'cbn', name: 'Central Bank of Nigeria', icon: 'cbn.png', rate_buy: MID.NGN, rate_sell: MID.NGN, rate_mid: MID.NGN, spread: 0 });
		return list;
	},
	pairHistory: async (code: string, start: string, end: string) => {
		const [b, q] = split(code);
		const entries = candles(code, (MID[q] ?? 1) * (1 + (PREMIUM[q] ?? 0.01)) * usdOf(b), start, end);
		return { total: entries.length, count: entries.length, entries };
	},
	providers: async () => ({
		total: PROVIDERS.length,
		providers: PROVIDERS.map(([code, name, icon]) => profile(code, name, icon))
	}),
	provider: async (code: string) => {
		const p = PROVIDERS.find((x) => x[0] === code);
		if (!p) throw Object.assign(new Error('not_found'), { status: 404 });
		const latest_rates: MR.ProviderRate[] = Object.entries(PARALLEL).flatMap(([b, qs]) =>
			qs
				.map((q) => {
					const pr = providersFor((b + q).toLowerCase()).find((x) => x.provider_id === code);
					// USDC/NGN with no sell quote (Monierate sends 0), to show the "—" case.
					const r: MR.ProviderRate | null = pr ? { pair: (b + q).toLowerCase(), rate_type: 'parallel', rate_buy: pr.rate_buy, rate_sell: b === 'USDC' && q === 'NGN' ? 0 : pr.rate_sell, rate_mid: pr.rate_mid, spread: pr.spread, timestamp: pr.timestamp } : null;
					return r;
				})
				.filter((x): x is MR.ProviderRate => !!x)
		);
		return { provider: profile(...p), latest_rates };
	},
	providerHistory: async (code: string, pair: string, start: string, end: string) => {
		const [, q] = split(pair);
		const snaps = candles(code + pair, (MID[q] ?? 1) * (1 + (PREMIUM[q] ?? 0.01)), start, end).map((c) => ({ ...c, provider_id: code, availability_pct: 97 }));
		if (code === 'cbn') return { total: snaps.length, count: snaps.length, snapshots: candles('cbn', MID.NGN, start, end).map((c) => ({ ...c, provider_id: 'cbn' })) };
		return { total: snaps.length, count: snaps.length, snapshots: snaps };
	},
	providerComparison: async (pair: string, start: string, end: string): Promise<MR.ProviderComparison> => {
		const [, q] = split(pair);
		const level = (MID[q] ?? 1) * (1 + (PREMIUM[q] ?? 0.01));
		const codes = providersFor(pair).map((p) => p.provider_id);
		const byCode = Object.fromEntries(codes.map((c) => [c, candles(c + pair, level, start, end)]));
		const dates = byCode[codes[0]]?.map((c) => c.date) ?? [];
		return {
			pair, metric: 'close', providers: codes,
			series: dates.map((date, i) => ({ date, providers: Object.fromEntries(codes.map((c) => [c, { close: byCode[c][i].close }])) }))
		};
	},
	volatility: async (pair: string, days: number): Promise<MR.Volatility> => {
		const [, q] = split(pair);
		const lvl = (MID[q] ?? 1) * (1 + (PREMIUM[q] ?? 0.01));
		return { pair, data_points: days * 24, avg_rate: lvl, max_rate: lvl * 1.02, min_rate: lvl * 0.98, range: lvl * 0.04, std_dev: lvl * 0.006, avg_spread: lvl * 0.007 };
	},
	spreadAnalysis: async (pair: string, days: number): Promise<MR.SpreadAnalysis> => {
		const [, q] = split(pair);
		// Monierate reports spreads as % of the market rate (since mid-2026).
		const lvl = 0.35 * (1 + (PREMIUM[q] ?? 0.01) * 5);
		const r = rng('s' + pair);
		const trend = Array.from({ length: days }, (_, i) => {
			const d = new Date(Date.now() - (days - i) * 86400000).toISOString().slice(0, 10);
			const a = lvl * (0.7 + r() * 0.6);
			return { period: d, avg_spread: a, min_spread: a * 0.4, max_spread: a * 2, provider_count: 8 };
		});
		return {
			pair, days, group_by: 'day', since: trend[0]?.period ?? '',
			by_provider: providersFor(pair).map((p) => ({ provider_id: p.provider_id, avg_spread: p.spread ?? 0, min_spread: (p.spread ?? 0) * 0.5, max_spread: (p.spread ?? 0) * 2, data_points: 2000 })),
			trend
		};
	}
};

function sampleSummary(code: string): MR.PairSummary {
	const ps = providersFor(code);
	const buy = ps.reduce((a, p) => a + (p.rate_buy ?? 0), 0) / ps.length;
	const sell = ps.reduce((a, p) => a + (p.rate_sell ?? 0), 0) / ps.length;
	const r = rng('c' + code);
	const c24 = (r() - 0.45) * 1.6;
	return {
		code,
		is_active: true,
		price: { average: (buy + sell) / 2, current: (buy + sell) / 2, buy, sell },
		price_24hr: ((buy + sell) / 2) / (1 + c24 / 100),
		price_change_percent_24hr: c24,
		price_30d: null,
		price_change_percent_30d: (r() - 0.4) * 5,
		updatedAt: new Date(Date.now() - 4 * 60000).toISOString()
	};
}

function profile(code: string, name: string, icon: string): MR.ProviderProfile {
	return {
		code,
		name,
		bio: `${name} — sample profile text. The live site shows the description Monierate holds for this platform.`,
		about: null,
		icon,
		link: null,
		links: [],
		media_handles: [{ media: 'x', handle: 'example' }, { media: 'instagram', handle: 'example' }, { media: 'linkedin', handle: 'example' }],
		is_active: true,
		is_trading: true,
		legal_name: `${name} Ltd (sample)`,
		operating_status: 'active',
		platforms: ['web', 'telegram'],
		payment_methods: ['bank_transfer', 'crypto'],
		featured_publications: [{ url: 'https://example.com/article', title: `Sample article about ${name} - Example News`, description: null }]
	};
}

export const coingecko = {
	stablecoinMarkets: async (): Promise<CG.CgMarket[]> => {
		const r = rng('cg');
		return coins.coins.map((c, i) => {
			const price = c.peg === 'USD' ? 1 + (r() - 0.5) * 0.004 : c.peg === 'EUR' ? 1.16 : c.peg === 'Gold' ? 2650 : c.peg === 'NGN' ? 1 / 1532 : 0.06;
			const mcap = Math.round(1.6e11 / Math.pow(i + 1, 1.9));
			return {
				id: c.ids.coingecko ?? c.symbol.toLowerCase(),
				symbol: c.symbol.toLowerCase(),
				name: c.name,
				image: '',
				current_price: price,
				market_cap: mcap,
				market_cap_rank: i + 1,
				total_volume: mcap * 0.2,
				circulating_supply: mcap / price,
				total_supply: mcap / price,
				price_change_percentage_24h: (r() - 0.5) * 0.2,
				sparkline_in_7d: { price: Array.from({ length: 168 }, () => price * (1 + (r() - 0.5) * 0.002)) }
			};
		});
	},
	marketsById: async (ids: string[]): Promise<CG.CgMarket[]> => {
		const crypto: Record<string, [string, string, number]> = {
			bitcoin: ['btc', 'Bitcoin', 98000], ethereum: ['eth', 'Ethereum', 3600], binancecoin: ['bnb', 'BNB', 690], solana: ['sol', 'Solana', 210],
			ripple: ['xrp', 'XRP', 2.3], tron: ['trx', 'TRON', 0.25], 'the-open-network': ['ton', 'Toncoin', 5.4], dogecoin: ['doge', 'Dogecoin', 0.38]
		};
		const stables = await coingecko.stablecoinMarkets();
		return ids.flatMap((id) => {
			const st = stables.find((m) => m.id === id);
			if (st) return [{ ...st, last_updated: new Date().toISOString() }];
			const c = crypto[id];
			if (!c) return [];
			return [{ id, symbol: c[0], name: c[1], image: '', current_price: c[2], market_cap: null, market_cap_rank: null, total_volume: null, circulating_supply: null, total_supply: null, price_change_percentage_24h: null, last_updated: new Date().toISOString() }];
		});
	},
	// CoinGecko's rates sit a little off Monierate's mid-market ones, and price a few currencies Monierate's sample doesn't.
	exchangeRates: async (): Promise<CG.CgExchangeRates> => {
		const btc = 98000;
		const fiat: Record<string, number> = { ...Object.fromEntries(Object.entries(MID).filter(([c]) => !['USDT', 'USDC', 'CNGN'].includes(c)).map(([c, v]) => [c, c === 'USD' ? 1 : v * 1.003])), INR: 84.2, JPY: 151.3, BRL: 5.61, CAD: 1.38 };
		return { rates: { btc: { name: 'Bitcoin', unit: 'BTC', value: 1, type: 'crypto' }, ...Object.fromEntries(Object.entries(fiat).map(([c, v]) => [c.toLowerCase(), { name: c, unit: c, value: v * btc, type: 'fiat' as const }])) } };
	},
	// The registry's own names, so the sample identity check passes.
	coinIdentity: async (id: string): Promise<CG.CgIdentity> => {
		const a = ASSETS.find((x) => x.ids.coingecko === id);
		if (!a) throw new Error(`coingecko /coins/${id} 404`);
		const peg = (a.peg === 'Gold' ? 'xau' : (a.peg ?? 'usd')).toLowerCase();
		return {
			id,
			symbol: a.ids.symbols[a.ids.symbols.length - 1].toLowerCase(),
			name: a.name,
			links: { homepage: (a.ids.domains ?? []).map((d) => `https://www.${d}/`) },
			detail_platforms: Object.fromEntries(Object.entries(a.ids.contracts ?? {}).map(([chain, address]) => [chain, { contract_address: address }])),
			market_data: { current_price: { [peg]: 1.001, usd: a.kind === 'crypto' ? 100 : a.peg && a.peg !== 'Gold' && MID[a.peg] ? 1 / MID[a.peg] : 1 } }
		};
	},
	coin: async (id: string): Promise<CG.CgCoin> => ({
		id,
		symbol: id,
		name: id,
		genesis_date: null,
		web_slug: id,
		links: { homepage: [], twitter_screen_name: 'example', telegram_channel_identifier: 'example', subreddit_url: 'https://www.reddit.com/r/example', repos_url: { github: ['https://github.com/example'] }, chat_url: ['https://discord.gg/example'] },
		detail_platforms: { ethereum: { contract_address: '0xsample' }, tron: { contract_address: 'Tsample' }, solana: { contract_address: 'So1sample' }, 'binance-smart-chain': { contract_address: '0xbsample' }, 'polygon-pos': { contract_address: '0xpsample' } }
	}),
	ohlc: async (id: string, days: number): Promise<[number, number, number, number, number][]> => {
		const r = rng('ohlc' + id);
		const step = days <= 1 ? 3600000 : days <= 7 ? 4 * 3600000 : days <= 90 ? 86400000 : 4 * 86400000;
		const n = Math.ceil((days * 86400000) / step);
		let prev = 1;
		return Array.from({ length: n }, (_, i) => {
			const o = prev, c = 1 + (r() - 0.5) * 0.004;
			prev = c;
			return [Date.now() - (n - i) * step, o, Math.max(o, c) + r() * 0.0015, Math.min(o, c) - r() * 0.0015, c];
		});
	},
	tokenPools: async (network: string, address: string, _byVolume = false) => {
		const r = rng('pools' + network + address);
		const dexes = ['Uniswap V3', 'Curve', 'PancakeSwap V3', 'Orca', 'SunSwap V3', 'Aerodrome'];
		return {
			data: Array.from({ length: 4 }, (_, i) => ({
				id: `${network}_${address}_${i}`,
				attributes: {
					name: ['USDC / USDT', 'WETH / USDT', 'DAI / USDC / USDT', 'WBTC / USDT'][i],
					address: `0x${network}${i}`,
					reserve_in_usd: String(Math.round((r() * 80 + 5) * 1e6)),
					volume_usd: { h24: String(Math.round(r() * 60 * 1e6)) },
					transactions: { h24: { buys: Math.round(r() * 4000 + 500), sells: Math.round(r() * 4000 + 500), buyers: Math.round(r() * 1500 + 200), sellers: Math.round(r() * 1500 + 200) } },
					base_token_price_quote_token: String(1 + (r() - 0.5) * 0.002),
					quote_token_price_base_token: String(1 + (r() - 0.5) * 0.002)
				},
				// The coin is the quote token of each pool (USDC / USDT: a buy is of USDC).
				relationships: { dex: { data: { id: `dex-${i}` } }, base_token: { data: { id: `tok-a${i}` } }, quote_token: { data: { id: `${network}_${address}` } }, ...(i === 2 ? { quote_tokens: { data: [{ id: 'tok-x' }] } } : {}) }
			})),
			included: [
				...Array.from({ length: 4 }, (_, i) => ({ id: `dex-${i}`, type: 'dex', attributes: { name: dexes[(i + network.length) % dexes.length] } })),
				...Array.from({ length: 4 }, (_, i) => ({ id: `tok-a${i}`, type: 'token', attributes: { coingecko_coin_id: i === 3 ? null : i === 0 ? 'usd-coin' : 'sample' } })),
				{ id: `${network}_${address}`, type: 'token', attributes: { coingecko_coin_id: 'sample' } }
			]
		};
	},
	tokenInfo: async (network: string, address: string) => {
		const r = rng('tok' + network + address);
		return { data: { attributes: { normalized_total_supply: String(Math.round((r() * 60 + 1) * 1e9)), price_usd: '1' } } };
	},
	tokenHolders: async (network: string, address: string) => {
		const r = rng('hold' + network + address);
		let h = Math.round(r() * 3e6 + 2e5);
		return { data: { attributes: { token_holders_list: Array.from({ length: 30 }, (_, i) => [Date.now() - (30 - i) * 86400000, (h = Math.round(h * (1 + (r() - 0.4) * 0.004)))] as [number, number]) } } };
	},
	news: async (id: string): Promise<CG.CgNews[]> =>
		Array.from({ length: 6 }, (_, i) => ({
			title: `Sample headline ${i + 1} about ${id}: the live site shows CoinGecko's news for this coin here`,
			url: 'https://www.coingecko.com/en/news',
			image: '',
			author: 'Sample',
			posted_at: new Date(Date.now() - (i * 7 + 2) * 3600000).toISOString(),
			type: 'news',
			source_name: ['CoinDesk', 'The Block', 'Decrypt'][i % 3]
		})),
	marketChartHourly: async (id: string, days: number) => {
		const r = rng('mch' + id);
		const step = days <= 1 ? 300000 : 3600000;
		const n = Math.round((Math.min(90, days) * 86400000) / step);
		const now = Date.now();
		let v = 1.5e11;
		const market_caps: [number, number][] = Array.from({ length: n }, (_, i) => [now - (n - i) * step, (v *= 1 + (r() - 0.48) * 0.0005)]);
		return { prices: market_caps.map(([t]) => [t, 1] as [number, number]), market_caps };
	},
	globalMarketCapChart: async (days: number) => {
		const { caps, vols, times } = sampleMarket(days);
		return { market_cap: times.map((t, i) => [t, caps[i]] as [number, number]), volume: times.map((t, i) => [t, vols[i]] as [number, number]) };
	},
	marketChart: async (id: string, days: number) => {
		if (id === 'bitcoin') {
			const { caps, vols, times } = sampleMarket(days);
			return {
				prices: times.map((t, i) => [t, caps[i] / 3.4e10] as [number, number]),
				market_caps: times.map((t, i) => [t, caps[i] * 0.58] as [number, number]),
				total_volumes: times.map((t, i) => [t, vols[i] * 0.4] as [number, number])
			};
		}
		const r = rng('mc' + id);
		const now = Date.now();
		const step = days <= 1 ? 300000 : days <= 7 ? 3600000 : 86400000;
		const n = Math.round((days * 86400000) / step);
		const prices: [number, number][] = Array.from({ length: n + 1 }, (_, i) => [now - (n - i) * step, 1 + (r() - 0.5) * 0.003 - (i === Math.floor(n * 0.6) ? 0.004 : 0)]);
		return { prices, market_caps: prices.map(([t], i) => [t, 1.5e11 * (1 + i / (n * 20) + (r() - 0.5) * 0.004)] as [number, number]) };
	}
};

/** A made-up total crypto market (daily, oldest first) that swings between calm rallies and sharp sell-offs. */
function sampleMarket(days: number) {
	const r = rng('market');
	const n = days + 1;
	const now = Date.now();
	const times: number[] = [], caps: number[] = [], vols: number[] = [];
	let cap = 3.1e12;
	for (let i = 0; i < n; i++) {
		const phase = Math.sin(i / 47) + 0.6 * Math.sin(i / 13 + 1);
		const vol = 0.012 + 0.025 * Math.max(0, -phase); // sell-offs are choppier
		const ret = 0.0012 * phase + (r() - 0.5) * 2 * vol;
		cap *= 1 + ret;
		times.push(now - (n - 1 - i) * 86400000);
		caps.push(cap);
		vols.push(cap * (0.03 + 0.04 * Math.abs(ret) / 0.02 + r() * 0.01));
	}
	return { times, caps, vols };
}
