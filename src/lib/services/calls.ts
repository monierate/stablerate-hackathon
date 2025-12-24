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

export const getChanger = async (fetch: any, changerCode: string) => {
  const response = await fetch(`/api/changers/get_changer?code=${changerCode}`);
  if (!response.ok) {
    return null;
  }
  const result = await response.json();
  return result.data;
};

// price fetching helper
export const getHistoricalPrices = async (
  fetch: any,
  {
    base = "USDT",
    quote = "NGN",
    interval = "daily",
    startDate,
    endDate,
    changerCode,
  }: {
    base: string;
    quote: string;
    interval: string;
    startDate?: number;
    endDate?: number;
    changerCode?: string;
  }
) => {
  const response = await fetch(
    `/api/prices/historical?pair=${base}${quote}&interval=${interval}${
      startDate ? "&start_date=" + startDate : ""
    }${endDate ? "&end_date=" + endDate : ""}${
      changerCode ? "&changer=" + changerCode : ""
    }`
  );
  const result = await response.json();
  return result.data;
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
  if (!response.ok) {
    return null;
  }
  const result = await response.json();
  return result.data;
};

export const getQuote = async (
  fetch: any,
  base: string = "usdt",
  quote: string = "ngn",
  amount: number = 1
) => {
  const response = await fetch("/api/prices/quote", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from: base, to: quote, amount }),
  });
  const result = await response.json();
  return result.data;
};
