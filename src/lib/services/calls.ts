// Currency fetching and filtering helpers
export const getAllCurrencies = async (fetch: any) => {
  const response = await fetch(
    "/api/currencies/get_all_currencies?page=1&limit=100"
  );
  const result = await response.json();
  return result.data;
};

// Changers fetching helper
export const getAllChangers = async (fetch: any) => {
  const response = await fetch(
    `/api/changers/get_all_changers?page=1&limit=100`
  );
  const result = await response.json();
  return result.data;
};

// price fetching helper
export const getHistoricalPrices = async (
  fetch: any,
  base: string = "USDT",
  quote: string = "NGN"
) => {
  const response = await fetch(`/api/prices/historical?pair=${base}${quote}`);
  const result = await response.json();
  return result.data.prices;
};

// market data fetching helper
export const getMarkets = async (
  fetch: any,
  base: string = "usdt",
  quote: string = "ngn"
) => {
  const response = await fetch(
    `/api/currencies/get_markets?base=${base}&quote=${quote}`
  );
  const result = await response.json();
  return result.data.prices;
};
