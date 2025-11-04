import type { PageServerLoad } from "./$types";
import { getQuote } from "$lib/services/calls";

export const load: PageServerLoad = async ({ parent, fetch }) => {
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
  const quote = await getQuote(fetch, from, to);
  const rate = quote.rate || 0;

  return { fiatCurrencyCodes, cryptoCurrencyCodes, rate, to, from };
};
