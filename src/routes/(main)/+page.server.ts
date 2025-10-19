import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ fetch, parent }) => {
  // Get the pair from layout load data
  const { pairCode } = await parent();

  const historicalRate = await getHistoricalRate(fetch, pairCode);

  return {
    historicalRate: historicalRate.rates
  };
};

const getHistoricalRate = async (fetch: any, pair: string) => {
  const response = await fetch(`/api/rates/get_historical_rates?pair=${pair.toLowerCase()}`);
  const result = await response.json();
  return result.data;
};
