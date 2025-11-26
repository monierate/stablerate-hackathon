import type { PageServerLoad } from "./$types";
import { getHistoricalPrices } from "$lib/services/calls";

export const load: PageServerLoad = async ({ params, fetch, parent }) => {
  const { pair } = params;
  const pairArray = pair.split("-");
  const [base, quote] = pairArray;
  const parentData = await parent();
  const currencies = parentData.currencies;

  const now = Math.floor(Date.now() / 1000); // current time in seconds
  const startDate = now - 24 * 60 * 60;
  const endDate = now;

  const priceData = await getHistoricalPrices(
    fetch,
    base,
    quote,
    "hourly",
    startDate,
    endDate
  );

  const fiatCurrencyCodes = (
    currencies as Array<{ code?: string; type?: string; is_active?: boolean }>
  )
    .filter((c) => c?.type?.toLowerCase() === "fiat" && c?.is_active)
    .map((c) => c.code?.toUpperCase())
    .filter(Boolean) as any;

  const cryptoCurrencyCodes = (
    currencies as Array<{ code?: string; type?: string; is_active?: boolean }>
  )
    .filter((c) => c?.type?.toLowerCase() === "crypto" && c?.is_active)
    .map((c) => c.code?.toUpperCase())
    .filter(Boolean) as any;

  return {
    slug: pair,
    base,
    quote,
    priceData,
    cryptoCurrencyCodes,
    fiatCurrencyCodes,
    isLoading: false,
  };
};
