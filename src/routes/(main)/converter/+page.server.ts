import type { PageServerLoad } from "./$types";
import { getQuote } from "$lib/services/calls";

export const load: PageServerLoad = async ({ parent, fetch }) => {
  try {
    const parentData = await parent();
    const currencies = parentData?.currencies ?? [];

    const fiatCurrencyCodes = (
      currencies as Array<{ code?: string; type?: string; is_active?: boolean }>
    )
      .filter((c) => c?.type?.toLowerCase() === "fiat" && c?.is_active)
      .map((c) => c.code?.toUpperCase())
      .filter(Boolean);

    const cryptoCurrencyCodes = (
      currencies as Array<{ code?: string; type?: string; is_active?: boolean }>
    )
      .filter((c) => c?.type?.toLowerCase() === "crypto" && c?.is_active)
      .map((c) => c.code?.toUpperCase())
      .filter(Boolean);

    const from = "USDT";
    const to = "NGN";

    let rate = 0;
    try {
      const quote = await getQuote(fetch, from, to);
      rate = quote?.rate || 0;
    } catch (error) {
      console.error("Error fetching quote:", error);
    }

    return { fiatCurrencyCodes, cryptoCurrencyCodes, rate, to, from };
  } catch (error) {
    console.error("Error in load function:", error);
    // Return safe fallback values so the page still renders
    return {
      fiatCurrencyCodes: [],
      cryptoCurrencyCodes: [],
      rate: 0,
      to: "NGN",
      from: "USDT",
    };
  }
};
