import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = async ({ fetch }) => {
  const quoteCurrency = "NGN";
  const baseCurrency = "USDT";

  // Fetch and filter currencies
  const currencies = await getAllCurrencies(fetch);
  const filteredCurrencies = filterCurrencies(
    currencies || [],
    excludedCurrencies
  );
  const currencyCodes = getCurrencyCodes(filteredCurrencies);

  // Fetch changers
  const changers = await getAllChangers(fetch);
  const allChangers = changers?.result || [];
  const changerCount = changers?.count;

  // Fetch pairs
  const pair = await getAllPair(fetch, `${baseCurrency}-${quoteCurrency}`);
  const allPair = pair || [];

  return {
    quoteCurrency: quoteCurrency,
    baseCurrency: baseCurrency,
    currencies: filteredCurrencies,
    currencyCodes: currencyCodes,
    allCurrencies: currencies,
    changers: allChangers,
    changerCount: changerCount,
    pair: allPair,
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
const getAllPair = async (fetch: any, code: string) => {
  const response = await fetch(
    `/api/pairs/get_pair?code=${code.toLowerCase()}`
  );
  const result = await response.json();
  return result.data;
};
