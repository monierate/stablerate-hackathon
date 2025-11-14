import type { LayoutServerLoad } from "./$types";
import currencySymbols from "$data/currency_symbols.json";
import { getAllCurrencies, getAllChangers } from "$lib/services/calls";

export const load: LayoutServerLoad = async ({ fetch }) => {
  const [currencies, changers]: [any, any] = await Promise.all([
    getAllCurrencies(fetch),
    getAllChangers(fetch),
  ]);

  return {
    currencies,
    changers: changers?.result || [],
    currencySymbols,
  };
};
