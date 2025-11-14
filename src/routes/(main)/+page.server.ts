import type { PageServerLoad } from "./$types";
import {
  getMarkets,
  getHistoricalPrices,
  getAllChangers,
} from "$lib/services/calls";

export const load: PageServerLoad = async ({ fetch }) => {
  const [markets, historical, changers]: [any, any, any] = await Promise.all([
    getMarkets(fetch),
    getHistoricalPrices(fetch),
    getAllChangers(fetch),
  ]);

  return {
    markets,
    prices: historical?.prices || [],
    changers: changers?.result || [],
  };
};
