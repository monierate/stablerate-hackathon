import type { Coverage } from '$lib/types';
import { coverage, tickerStrip, usingSample } from '$lib/server/data';
import { prefs } from '$lib/server/prefs';
import { activeAds, isSlot } from '$lib/ads';

export async function load({ url, cookies, setHeaders }) {
	const cov: Coverage = await coverage().catch((e) => {
		console.error('[layout] coverage', e);
		return { locals: ['NGN'], coinsByLocal: { NGN: ['USDT'] }, localsByCoin: { USDT: ['NGN'] } };
	});
	const p = prefs(url, cookies, cov);
	// Remember an explicit choice from a shared link.
	const opts = { path: '/', maxAge: 31536000, httpOnly: false, sameSite: 'lax' as const };
	if (url.searchParams.has('cur')) cookies.set('cur', p.local, opts);
	if (url.searchParams.has('coin')) cookies.set('coin', p.coin, opts);
	// Browser-side cache: pages depend on the visitor's currency cookie, so keep it private.
	setHeaders({ 'cache-control': 'private, max-age=60, stale-while-revalidate=240' });
	return {
		coverage: cov,
		local: p.local,
		coin: p.coin,
		ticker: await tickerStrip().catch(() => []),
		sample: usingSample(),
		ads: activeAds(),
		adPreview: isSlot(url.searchParams.get('ad')) ? (url.searchParams.get('ad') as import('$lib/ads').SlotId) : null
	};
}
