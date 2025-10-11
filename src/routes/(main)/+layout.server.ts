import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = async ({ fetch }) => {
  const currencies = await getAllCurrencies(fetch);
  const filteredCurrencies = filterCurrencies(
    currencies.data || [],
    excludedCurrencies
  );
  const currencyCodes = getCurrencyCodes(filteredCurrencies);

  console.log(currencyCodes)

  return {
    currencies: filteredCurrencies,
    currencyCodes: currencyCodes,
    allCurrencies: currencies.data,
  };
};

const getAllCurrencies = async (fetch: any) => {
  const response = await fetch(
    "/api/currencies/get_all_currencies?page=1&limit=100"
  );
  const data = await response.json();
  return data;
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
