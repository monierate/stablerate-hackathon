// The backend's /prices/historical endpoint returns real snapshot prices in
// ticker_info (current, 1hr, 24hr, 7d, 30d, 90d, 180d, 1yr, 2yr, 3yr) even for
// pairs where it hasn't persisted a candle series in `prices`. When that
// happens we build a sparse candle series from those real snapshots instead
// of showing an empty chart.
type TickerInfo = {
  price?: { current?: number };
  price_1hr?: number;
  price_24hr?: number;
  price_7d?: number;
  price_30d?: number;
  price_90d?: number;
  price_180d?: number;
  price_1yr?: number;
  price_2yr?: number;
  price_3yr?: number;
};

const ANCHORS: { key: keyof TickerInfo; seconds: number }[] = [
  { key: "price_1hr", seconds: 60 * 60 },
  { key: "price_24hr", seconds: 24 * 60 * 60 },
  { key: "price_7d", seconds: 7 * 24 * 60 * 60 },
  { key: "price_30d", seconds: 30 * 24 * 60 * 60 },
  { key: "price_90d", seconds: 90 * 24 * 60 * 60 },
  { key: "price_180d", seconds: 180 * 24 * 60 * 60 },
  { key: "price_1yr", seconds: 365 * 24 * 60 * 60 },
  { key: "price_2yr", seconds: 2 * 365 * 24 * 60 * 60 },
  { key: "price_3yr", seconds: 3 * 365 * 24 * 60 * 60 },
];

export function buildPricesFromTicker(
  tickerInfo: TickerInfo | undefined,
  startDate: number,
  endDate: number
): { price: number; date: string }[] {
  const current = tickerInfo?.price?.current;
  if (!current || current <= 0) return [];

  const span = Math.max(endDate - startDate, 0);
  const points: { price: number; date: string }[] = [
    { price: current, date: new Date(endDate * 1000).toISOString() },
  ];

  for (const { key, seconds } of ANCHORS) {
    if (seconds > span) continue;
    const value = tickerInfo?.[key];
    if (typeof value !== "number" || value <= 0) continue;
    points.push({
      price: value,
      date: new Date((endDate - seconds) * 1000).toISOString(),
    });
  }

  points.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  return points;
}
