// Shapes the server hands to pages. Kept free of server imports so components can use them.

export interface Coverage {
	/** Local currencies with at least one stablecoin quote, in display order. */
	locals: string[];
	/** Stablecoins quoted in each local currency. */
	coinsByLocal: Record<string, string[]>;
	/** Local currencies quoted for each stablecoin. */
	localsByCoin: Record<string, string[]>;
	/** Other coins shown only in each currency's homepage rates table: its own stablecoin (cNGN, as USDT → cNGN quotes), then BTC. */
	otherCoinsByLocal?: Record<string, string[]>;
	/** Each currency's own stablecoin (cNGN under NGN), also in otherCoinsByLocal; offered on market pages after the dollar stablecoins. */
	localCoinsByLocal?: Record<string, string[]>;
}

export interface ProviderRow {
	code: string;
	name: string;
	icon: string | null;
	kind: string;
	/** Quotes come from a P2P market: kind 'P2P', or an exchange marked p2pQuotes in exchanges.json (Gate). */
	p2p: boolean;
	buy: number | null;
	sell: number | null;
	mid: number | null;
	spread: number | null;
	updated: string;
	inIndex: boolean;
}

/** A row of the homepage table. Changes are % over the last 24 hours. */
export interface HomeRow extends ProviderRow {
	coin: string;
	buyChange: number | null;
	sellChange: number | null;
	spreadChange: number | null;
	week: number[]; // last 7 daily closes
	views: number; // exchange page views, last 30 days
}

export interface Reference {
	rate: number | null;
	label: string; // "Official rate (CBN)" | "Mid-market rate"
	short: string; // "official" | "mid-market"
}

export interface PairStats {
	buy: number | null; // market average buy
	sell: number | null;
	avg: number | null;
	change24h: number | null;
	change30d: number | null;
	updatedAt: string | null;
}

export interface Board {
	coin: string;
	local: string;
	ticker: string;
	/** What the table's prices buy and are counted in: the coin and the currency, or USDT and cNGN for a local stablecoin's table. */
	base: string;
	unit: string;
	stats: PairStats;
	providers: ProviderRow[];
	reference: Reference;
	bestBuy: ProviderRow | null; // lowest price to buy the coin
	bestSell: ProviderRow | null; // highest price when selling the coin
	premium: number | null; // % above the reference rate
}

export interface Point {
	date: string;
	open: number;
	high: number;
	low: number;
	close: number;
}

export interface CoinFacts {
	symbol: string;
	display: string;
	name: string;
	coingeckoId: string | null;
	issuer: string | null;
	issuerHq: string | null;
	issuerRegion: string | null;
	peg: string | null;
	type: string | null;
	launched: number | null;
	reserves: string | null;
	website: string | null;
	transparency: string | null;
	verified: boolean;
	/**
	 * For a stablecoin that is 1:1 with a local currency (cNGN = NGN): exchanges
	 * that support it and price it the same as that currency, so their USDT/NGN
	 * and USDC/NGN quotes are also their USDT/cNGN and USDC/cNGN quotes.
	 */
	quotedAsLocal?: { local: string; providers: string[] };
	/**
	 * For a coin CoinGecko doesn't list: its supply, read by hand from the
	 * token contract (in units of the coin), the day it was read and where.
	 * Shown only when CoinGecko has no figure; market cap is then supply × peg value.
	 */
	manualSupply?: { amount: number; asOf: string; source: string };
}

export interface CoinRow extends CoinFacts {
	image: string | null;
	price: number | null;
	pegValue: number | null; // USD value the coin should hold
	deviation: number | null; // % off peg
	marketCap: number | null;
	supply: number | null;
	change24h: number | null;
	spark: number[];
	localPrice: number | null; // in the selected currency, if quoted
	localExchanges: number | null;
}

export interface MarketRow {
	local: string;
	buy: number | null;
	sell: number | null;
	avg: number | null;
	reference: number | null;
	premium: number | null;
	change24h: number | null;
	change30d: number | null;
	trend: number[]; // daily closes, last 14 days
}

export interface Post {
	slug: string;
	title: string;
	description: string;
	date: string;
	category: string;
	author: string;
	cover: string | null;
	/** Alt text for the cover (front matter `coverAlt`, else the title). */
	coverAlt: string;
	featured: boolean;
	summary: string | null;
	/** Last substantial revision (front matter `updated`), for dateModified. */
	updated: string | null;
	readingMinutes: number;
}

export interface PostFull extends Post {
	html: string;
	toc: { id: string; text: string }[];
	/** Questions under a "## Frequently asked questions" heading (each a ### line), for FAQ structured data. */
	faq: { q: string; a: string }[];
}
