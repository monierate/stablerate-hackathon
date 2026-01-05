import type { LayoutServerLoad } from "./$types";
import currencySymbols from "$data/currency_symbols.json";
import { getAllCurrencies } from "$lib/services/calls";
import { getUserCountryServer } from "$lib/server/userCountry.server";
import countryCodeToCurrency from "$data/country_code_to_currency.json";

export const load: LayoutServerLoad = async (event) => {
  const currencies = await getAllCurrencies(event.fetch);

  const country = getUserCountryServer(event);

  return {
    currencies,
    currencySymbols,
    userCountry: country,
    countryCodeToCurrency,
  };
};
