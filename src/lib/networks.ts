// The blockchains the Networks page covers (/networks/solana), in the order of
// its network switch. `platform` is CoinGecko's platform id (the key of a coin's
// contracts in stablecoins.json → ids.contracts), `gt` the network id in
// CoinGecko's on-chain (GeckoTerminal) API.
export const NETWORKS = [
	{ slug: 'solana', name: 'Solana', platform: 'solana', gt: 'solana' },
	{ slug: 'ethereum', name: 'Ethereum', platform: 'ethereum', gt: 'eth' },
	{ slug: 'tron', name: 'Tron', platform: 'tron', gt: 'tron' },
	{ slug: 'bnb-chain', name: 'BNB Chain', platform: 'binance-smart-chain', gt: 'bsc' },
	{ slug: 'base', name: 'Base', platform: 'base', gt: 'base' },
	{ slug: 'arbitrum', name: 'Arbitrum', platform: 'arbitrum-one', gt: 'arbitrum' },
	{ slug: 'polygon', name: 'Polygon', platform: 'polygon-pos', gt: 'polygon_pos' },
	{ slug: 'avalanche', name: 'Avalanche', platform: 'avalanche', gt: 'avax' },
	{ slug: 'optimism', name: 'Optimism', platform: 'optimistic-ethereum', gt: 'optimism' }
] as const;

export type Network = (typeof NETWORKS)[number];
export type NetworkSlug = Network['slug'];

/** The network opened by /networks and the menus' Networks link. */
export const DEFAULT_NETWORK: NetworkSlug = 'solana';

export const networkBySlug = (slug: string) => NETWORKS.find((n) => n.slug === slug) ?? null;
export const networkPath = (slug: string) => `/networks/${slug}`;
