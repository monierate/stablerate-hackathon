import type { Coverage } from '#lib/types.ts';
import { coverage, exchangeCount, tickerStrip, usingSample } from '#lib/server/data.ts';
import { askedPair, prefs } from '#lib/server/prefs.ts';
import { activeAds, isSlot } from '#lib/ads.ts';

export async function load({ url, cookies, setHeaders }) {
	const cov: Coverage = await coverage().catch((e) => {
		console.error('[layout] coverage', e);
		return { locals: ['NGN'], coinsByLocal: { NGN: ['USDT'] }, localsByCoin: { USDT: ['NGN'] } };
	});
	const p = prefs(url, cookies, cov);
	// Remember an explicit choice from a shared link.
	const opts = { path: '/', maxAge: 31536000, httpOnly: false, sameSite: 'lax' as const };
	const asked = askedPair(url);
	if (asked.local) cookies.set('cur', p.local, opts);
	// Only a coin that was actually accepted (not e.g. BTC, which falls back) is saved.
	if (asked.coin === p.coin) cookies.set('coin', p.coin, opts);
	// The header's exchange count is for the pair on screen: on /BTC-NGN that's
	// BTC, which isn't a site coin (it lives in the homepage table alone).
	const onScreen = asked.coin && cov.otherCoinsByLocal?.[p.local]?.includes(asked.coin) ? asked.coin : p.coin;
	// Browser-side cache: pages depend on the visitor's currency cookie, so keep it private.
	setHeaders({ 'cache-control': 'private, max-age=60, stale-while-revalidate=240' });
	return {
		coverage: cov,
		local: p.local,
		coin: p.coin,
		ticker: await tickerStrip().catch(() => []),
		exchangeCount: await exchangeCount(onScreen, p.local).catch(() => null),
		sample: usingSample(),
		ads: activeAds(),
		adPreview: isSlot(url.searchParams.get('ad')) ? (url.searchParams.get('ad') as import('#lib/ads.ts').SlotId) : null
	};
}
