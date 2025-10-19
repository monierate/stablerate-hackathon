import type { LayoutServerLoad } from "./$types";
import currencySymbols from "$data/currency_symbols.json";

const includedCurrencies = ["USDT", "USDC"];

export const load: LayoutServerLoad = async ({ fetch }) => {
  const quoteCurrency = "NGN";
  const baseCurrency = "USDT";
  const pairCode = `${baseCurrency}${quoteCurrency}`;

  // Fetch and filter currencies
  const currencies = await getAllCurrencies(fetch);
  const filteredCurrencies = filterCurrencies(
    currencies || [],
    includedCurrencies
  );
  const currencyCodes = getCurrencyCodes(filteredCurrencies);

  // Fetch changers
  const changers = await getAllChangers(fetch);
  const allChangers = changers?.result || [];
  const changerCount = changers?.count;

  // Fetch pairs
  const pair = await getPair(fetch, `${baseCurrency}-${quoteCurrency}`);

  // Fetch rates
  const rate = await getRate(fetch, `${baseCurrency}-${quoteCurrency}`);

  return {
    quoteCurrency: quoteCurrency,
    baseCurrency: baseCurrency,
    currencies: filteredCurrencies,
    currencyCodes: currencyCodes,
    allCurrencies: currencies,
    changers: allChangers,
    changerCount: changerCount,
    pair: pair || [],
    rate: rate?.parallel || 0,
    currencySymbols,
    pairCode,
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

const filterCurrencies = (currencies: any[], include: string[]) => {
  return currencies.filter(
    (currency) =>
      currency.is_active && include.includes(currency.code.toUpperCase())
  );
};

// Changers fetching helper
const getAllChangers = async (fetch: any) => {
  const response = await fetch(
    `/api/changers/get_all_changers?page=1&limit=100`
  );
  const result = await response.json();
  return result.data;
};

// pair fetching helper
const getPair = async (fetch: any, code: string) => {
  const response = await fetch(
    `/api/pairs/get_pair?code=${code.toLowerCase()}`
  );
  const result = await response.json();
  return result.data;
};

// rate fetching helper
const getRate = async (fetch: any, pair: string) => {
  const response = await fetch(
    `/api/rates/get_rate?pair=${pair.toLowerCase()}`
  );
  const result = await response.json();
  return result.data;
};
