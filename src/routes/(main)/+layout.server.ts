import type { LayoutServerLoad } from "./$types";
import currencySymbols from "$data/currency_symbols.json";
import { getAllCurrencies } from "$lib/services/calls";

export const load: LayoutServerLoad = async ({ fetch }) => {
  const currencies = await getAllCurrencies(fetch);

  return {
    currencies,
    currencySymbols,
  };
};
