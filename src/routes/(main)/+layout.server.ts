import type { LayoutServerLoad } from "./$types";
import currencySymbols from "$data/currency_symbols.json";
import {
  getAllCurrencies,
  getAllChangers,
  getHistoricalPrices,
} from "$lib/services/calls";

export const load: LayoutServerLoad = async ({ fetch }) => {
  // Fetch and filter currencies
  const currencies = await getAllCurrencies(fetch);

  // Fetch changers
  const changers = await getAllChangers(fetch);

  // Fetch rates
  const prices = await getHistoricalPrices(fetch);

  return {
    currencies,
    changers: changers.result || [],
    prices,
    currencySymbols,
  };
};
