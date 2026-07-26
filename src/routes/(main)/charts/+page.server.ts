import type { PageServerLoad } from "./$types";
import { getHistoricalPrices } from "$lib/services/calls";

export const load: PageServerLoad = async ({ fetch, parent }) => {
  const { userCountry, currencies, countryCodeToCurrency } = await parent();

  type CountryCode = keyof typeof countryCodeToCurrency;
  let quote: string = "NGN";

  try {
    if (userCountry) {
      const code = userCountry.toUpperCase() as CountryCode;
      const userCurrency = countryCodeToCurrency[code];

      if (
        userCurrency &&
        currencies.some(
          (c: any) => c.can_be_quoted && c.code.toUpperCase() === userCurrency
        )
      ) {
        quote = userCurrency;
      }
    }
  } catch (error) {
    console.error(error);
  }

  const cryptoCurrencies = (currencies as any[]).filter(
    (c) => c?.type?.toLowerCase() === "crypto" && c?.is_active
  );

  const now = Math.floor(Date.now() / 1000);
  const startDate = now - 24 * 60 * 60;
  const endDate = now;

  const listings = await Promise.all(
    cryptoCurrencies.map(async (currency) => {
      const code = currency.code.toUpperCase();

      try {
        const historical = await getHistoricalPrices(fetch, {
          base: code,
          quote,
          interval: "hourly",
          startDate,
          endDate,
        });

        const price = historical?.ticker_info?.price?.current || 0;

        return {
          code,
          name: currency.name,
          icon: currency.icon,
          price,
          priceChangePercent: historical?.ticker_info?.price_change_percent_24hr || 0,
          sparkline: historical?.prices || [],
          hasData: price > 0,
        };
      } catch (error) {
        console.error(`Failed to load chart listing for ${code}`, error);
        return {
          code,
          name: currency.name,
          icon: currency.icon,
          price: 0,
          priceChangePercent: 0,
          sparkline: [],
          hasData: false,
        };
      }
    })
  );

  return {
    quote,
    listings,
  };
};
