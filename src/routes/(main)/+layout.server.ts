import type { LayoutServerLoad } from "./$types";
import currencySymbols from "$data/currency_symbols.json";
import { getAllCurrencies } from "$lib/services/calls";
import countryCodeToCurrency from "$data/country_code_to_currency.json";

export const load: LayoutServerLoad = async ({ fetch, cookies}) => {
  const currencies = await getAllCurrencies(fetch);

  const country = cookies.get('ucountry') || null;

  return {
    currencies,
    currencySymbols,
    userCountry: country,
    countryCodeToCurrency,
  };
};
