import type { PageServerLoad } from './$types';
import { getHistoricalPrices } from '$lib/services/calls';

export const load: PageServerLoad = async ({ params, fetch, parent }) => {
    const { pair } = params;
    const pairArray = pair.split('-');
    const [base, quote] = pairArray;
    const parentData = await parent();
    const currencies = parentData.currencies;

    const priceData = await getHistoricalPrices(fetch, base, quote);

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
        isLoading: false
    };
};
