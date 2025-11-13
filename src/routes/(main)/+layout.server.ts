import type { LayoutServerLoad } from "./$types";
import currencySymbols from "$data/currency_symbols.json";
import {
  getAllCurrencies,
  getAllChangers,
  getHistoricalPrices,
  getMarkets,
} from "$lib/services/calls";

export const load: LayoutServerLoad = async ({ fetch }) => {
  const [markets, currencies, changers, historical]: [any, any, any, any] =
    await Promise.all([
      getMarkets(fetch),
      getAllCurrencies(fetch),
      getAllChangers(fetch),
      getHistoricalPrices(fetch),
    ]);

  return {
    currencies,
    changers: changers?.result || [],
    prices: historical?.prices || [],
    currencySymbols,
    markets,
    historical,
  };
};
