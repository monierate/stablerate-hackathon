import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = async ({ fetch }) => {
  // Fetch and filter currencies
  const currencies = await getAllCurrencies(fetch);
  const filteredCurrencies = filterCurrencies(
    currencies || [],
    excludedCurrencies
  );
  const currencyCodes = getCurrencyCodes(filteredCurrencies);

  // Fetch changers
  const changers = await getAllChangers(fetch);
  const allChangers = changers?.results || [];
  const changerCount = changers?.count;

  // Fetch pairs
  const pairs = await getAllPairs(fetch);
  const allPairs = pairs?.result || [];

  return {
    currencies: filteredCurrencies,
    currencyCodes: currencyCodes,
    allCurrencies: currencies,
    changers: allChangers,
    changerCount: changerCount,
    pairs: allPairs,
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

const getCurrencyCodes = (currencies: any[]) => {
  return currencies.map((currency) => currency.code.toUpperCase());
};

const filterCurrencies = (currencies: any[], excluded: string[]) => {
  return currencies.filter(
    (currency) =>
      currency.is_active && !excluded.includes(currency.code.toUpperCase())
  );
};

const excludedCurrencies = ["NGN"];

// Changers fetching helper
const getAllChangers = async (fetch: any) => {
  const response = await fetch(
    `/api/changers/get_all_changers?page=1&limit=100`
  );
  const result = await response.json();
  return result.data;
};

// pair fetching helper
const getAllPairs = async (fetch: any) => {
  const response = await fetch(
    `/api/pairs/get_all_pairs?page=1&limit=100`
  );
  const result = await response.json();
  return result.data;
};
