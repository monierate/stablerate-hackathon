import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
    const { pair } = params;
    const pairArray = pair.split('-');
    const [base, quote] = pairArray;

    return {
        slug: pair
    };
};