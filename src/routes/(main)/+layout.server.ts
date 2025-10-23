import type { LayoutServerLoad } from "./$types";
import currencySymbols from "$data/currency_symbols.json";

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

// Currency fetching and filtering helpers
const getAllCurrencies = async (fetch: any) => {
  const response = await fetch(
    "/api/currencies/get_all_currencies?page=1&limit=100"
  );
  const result = await response.json();
  return result.data;
};

// Changers fetching helper
const getAllChangers = async (fetch: any) => {
  const response = await fetch(
    `/api/changers/get_all_changers?page=1&limit=100`
  );
  const result = await response.json();
  return result.data;
};

// price fetching helper
const getHistoricalPrices = async (
  fetch: any,
  base: string = "USDT",
  quote: string = "NGN"
) => {
  const response = await fetch(`/api/prices/historical?pair=${base}${quote}`);
  const result = await response.json();
  return result.data.prices;
};
