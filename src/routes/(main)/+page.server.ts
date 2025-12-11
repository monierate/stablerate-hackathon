import type { PageServerLoad } from "./$types";
import {
  getMarkets,
  getHistoricalPrices,
  getAllChangers,
} from "$lib/services/calls";

export const load: PageServerLoad = async ({ fetch }) => {
  const now = Math.floor(Date.now() / 1000); // current time in seconds
  const startDate = now - 24 * 60 * 60;
  const endDate = now;

  const [markets, historical, changers]: [any, any, any] = await Promise.all([
    getMarkets(fetch),
    getHistoricalPrices(fetch, {
      base: "USDT",
      quote: "NGN",
      interval: "hourly",
      startDate,
      endDate,
    }),
    getAllChangers(fetch),
  ]);

  return {
    markets,
    prices: historical?.prices || [],
    changers: changers?.result || [],
  };
};
