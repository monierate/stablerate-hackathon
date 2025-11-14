import type { PageServerLoad } from "./$types";
import { getMarkets, getHistoricalPrices } from "$lib/services/calls";

export const load: PageServerLoad = async ({ fetch }) => {
  const [markets, historical]: [any, any] = await Promise.all([
    getMarkets(fetch),
    getHistoricalPrices(fetch),
  ]);

  return {
    markets,
    prices: historical?.prices || [],
  };
};
