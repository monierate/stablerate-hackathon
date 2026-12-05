// Route parameter matchers (SvelteKit 3 keeps them in this one file).
import { defineParams } from '@sveltejs/kit/params';

export const params = defineParams({
	// A coin and local currency at the top level: /USDT-NGN, /USDC-GHS, /BTC-KES.
	pair: (p: string) => (/^[A-Za-z0-9]{2,10}-[A-Za-z]{3}$/.test(p) ? p : undefined)
});
