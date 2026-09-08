import type { PageServerLoad } from "./$types";
import { getMarkets, getChanger } from "$lib/services/calls";
import { error } from "@sveltejs/kit";

// ------ Types -------
interface CurrencyItem {
  code?: string;
  type?: string;
  is_active?: boolean;
}

interface Market {
  code: string;
  buy?: number;
  sell?: number;
  last_updated: string;
}

interface MarketsResponse {
  rates: Market[];
}

interface Changer {
  name: string;
  // Icon filename as Monierate records it (e.g. hyperfx.svg); icon_url is that
  // filename resolved against the Monierate icon CDN, and the one to render.
  icon: string;
  icon_url: string;
  bio?: string;
  link?: string;
  is_active: boolean;
  code: string;
}

// ---------- Load Function ----------
export const load: PageServerLoad = async ({
  params,
  url,
  fetch,
  parent,
  depends,
}) => {
  const changerCode = params.changer;
  const parentData = await parent();

  // Declare dependencies for query params
  depends("query:From");
  depends("query:To");

  let from = url.searchParams.get("From") ?? "USDT";
  let to = url.searchParams.get("To") ?? "NGN";
  const amount = Number(url.searchParams.get("Amount") ?? 1);

  let markets = (await getMarkets(fetch, from, to)) as MarketsResponse;
  let unsupportedCurrency: boolean = false;

  if (!markets) {
    unsupportedCurrency = true;
    from = "USDT";
    to = "NGN";
  }

  const changer = (await getChanger(fetch, changerCode)) as Changer | null;

  if (!changer || !changer.is_active) {
    throw error(404, "Changer not found");
  }

  const currencies = parentData?.currencies ?? [];
  const market = getChangerMarket(markets, changerCode);

  const fiatCurrencyCodes = extractCurrencyCodes(currencies, "fiat");
  const cryptoCurrencyCodes = extractCurrencyCodes(currencies, "crypto");

  return {
    changerCode,
    from,
    to,
    amount,
    fiatCurrencyCodes,
    cryptoCurrencyCodes,
    changer,
    market,
    unsupportedCurrency,
    isLoading: false,
    currencies,
  };
};

// ---------- Helper Functions ----------
const extractCurrencyCodes = (
  currencies: CurrencyItem[],
  type: "fiat" | "crypto"
): string[] =>
  currencies
    .filter(
      (c) =>
        c?.type?.toLowerCase() === type &&
        Boolean(c.is_active) &&
        Boolean(c.code)
    )
    .map((c) => c.code!.toUpperCase());

const getChangerMarket = (markets: MarketsResponse, changerCode: string) => {
  const code = changerCode.toLowerCase();
  return markets?.rates?.find((m) => m.code.toLowerCase() === code) ?? null;
};
