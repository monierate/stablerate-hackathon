// Client-safe display names for coin symbols (cNGN, USDe…).
import file from '$lib/data/stablecoins.json';
const display = new Map(file.coins.map((c) => [c.symbol, (c as { display?: string }).display ?? c.symbol]));
export const displayCoin = (symbol: string) => display.get(symbol.toUpperCase()) ?? symbol.toUpperCase();
