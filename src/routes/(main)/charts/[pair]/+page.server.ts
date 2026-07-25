import type { PageServerLoad } from "./$types";
import {
  getMarkets,
  getAllChangers,
  getChanger,
  getHistoricalPrices,
} from "$lib/services/calls";

export const load: PageServerLoad = async ({ params, url, fetch, parent }) => {
  const { pair } = params;
  const pairArray = pair.split("-");
  const [base, quote] = pairArray;
  const parentData = await parent();
  const currencies = parentData.currencies;
  const changer = url.searchParams.get("changer") || null;

  const now = Math.floor(Date.now() / 1000); // current time in seconds
  const startDate = now - 24 * 60 * 60;
  const endDate = now;

  const changerData = changer ? await getChanger(fetch, changer) : null;

  const [markets, rawPriceData, changers]: [any, any, any] = await Promise.all([
    getMarkets(fetch, base, quote),
    getHistoricalPrices(fetch, {
      base,
      quote,
      interval: "hourly",
      startDate,
      endDate,
      changerCode: changer || undefined,
    }),
    getAllChangers(fetch),
  ]);

  // getHistoricalPrices resolves to undefined when the backend has no data
  // for this pair (e.g. an unsupported quote currency) — fall back to a
  // zeroed shape so pages relying on ticker_info fields don't crash.
  const priceData = rawPriceData ?? {
    prices: [],
    ticker_info: {
      price: { current: 0 },
      is_active: false,
      price_1hr: 0,
      price_change_percent_1hr: 0,
      price_24hr: 0,
      price_change_percent_24hr: 0,
      price_7d: 0,
      price_change_percent_7d: 0,
      price_30d: 0,
      price_change_percent_30d: 0,
      price_90d: 0,
      price_change_percent_90d: 0,
      price_180d: 0,
      price_change_percent_180d: 0,
      price_1yr: 0,
      price_change_percent_1yr: 0,
      price_2yr: 0,
      price_change_percent_2yr: 0,
      price_3yr: 0,
      price_change_percent_3yr: 0,
      price_change_5yr: 0,
      price_change_percent_5yr: 0,
    },
  };

  const get10Markets = markets?.rates?.slice(0, 10);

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
    markets: get10Markets,
    changers: changers.result,
    changer: changerData,
  };
};
