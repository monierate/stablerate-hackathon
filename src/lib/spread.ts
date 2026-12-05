// How to read Monierate's spread analysis (`/index/spread-analysis`): how far
// exchanges' prices sit from the market rate, on average. Its unit changed in
// mid-2026: before, an amount in local currency; since, a percentage of the
// market rate. Only the percentage is used (see docs/fear-greed-index.md).

/** First day the figure is a percentage. */
export const SPREAD_PCT_FROM = '2026-06-15';
/** Values above this (%) are junk days. */
export const SPREAD_MAX_PCT = 5;

/** The value as a % of the market rate, or null if it is from before the switch or a junk day. */
export const spreadPct = (date: string, v: number | null | undefined) => (v != null && v > 0 && v <= SPREAD_MAX_PCT && date >= SPREAD_PCT_FROM ? v : null);
