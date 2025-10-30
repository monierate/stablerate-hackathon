import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => {
    const parentData = await parent();
    const currencies = parentData?.currencies ?? [];

    const fiatCurrencyCodes = (currencies as Array<{ code?: string; type?: string; is_active?: boolean }>)
        .filter(c => c?.type?.toLowerCase() === 'fiat' && c?.is_active)
        .map(c => c.code?.toUpperCase())
        .filter(Boolean);

    const cryptoCurrencyCodes = (currencies as Array<{ code?: string; type?: string; is_active?: boolean }>)
        .filter(c => c?.type?.toLowerCase() === 'crypto' && c?.is_active)
        .map(c => c.code?.toUpperCase())
        .filter(Boolean);

    return { fiatCurrencyCodes, cryptoCurrencyCodes };
};
