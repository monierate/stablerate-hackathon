import type { PageServerLoad } from "./$types";
import {
  getMarkets,
  getHistoricalPrices,
  getAllChangers,
} from "$lib/services/calls";


export const load: PageServerLoad = async ({ fetch, parent }) => {
  const now = Math.floor(Date.now() / 1000); // current time in seconds
  const startDate = now - 24 * 60 * 60;
  const endDate = now;
  
  const { userCountry, currencies, countryCodeToCurrency } = await parent();

  type CountryCode = keyof typeof countryCodeToCurrency; // "AF" | "AL" | "DZ" | ...
  let quote: string = "NGN";

  try {
    if (userCountry) {
      // Make sure TypeScript knows this is a valid key
      const code = userCountry.toUpperCase() as CountryCode;

      const userCurrency = countryCodeToCurrency[code]; // Type-safe now

      if (userCurrency) {
        if (!currencies.some((c: any) => c.can_be_quoted && c.code.toUpperCase() === userCurrency)) {
          console.warn(
            `Currency code ${userCurrency} for country ${code} is not in the supported currencies list.`
          );
        } else {
          quote = userCurrency;
        }
      }
    }
  } catch (error) {
    console.error(error);
  }

  const [markets, historical, changers]: [any, any, any] = await Promise.all([
    getMarkets(fetch),
    getHistoricalPrices(fetch, {
      base: "USDT",
      quote: quote,
      interval: "hourly",
      startDate,
      endDate,
    }),
    getAllChangers(fetch),
  ]);

  return {
    markets,
    prices: historical?.prices || [],
    historical,
    changers: changers?.result || [],
  };
};
