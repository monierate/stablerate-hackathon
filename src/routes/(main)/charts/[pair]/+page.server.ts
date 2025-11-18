import type { PageServerLoad } from './$types';
import { getHistoricalPrices } from '$lib/services/calls';

export const load: PageServerLoad = async ({ params, fetch }) => {
    const { pair } = params;
    const pairArray = pair.split('-');
    const [base, quote] = pairArray;

    const priceData = await getHistoricalPrices(fetch, base, quote);

    return {
        slug: pair,
        base,
        quote,
        priceData,
    };
};
