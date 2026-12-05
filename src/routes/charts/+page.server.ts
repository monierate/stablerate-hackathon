import { CHARTS_RANGES, chartsData, chartsRange } from '#lib/server/charts.ts';

export async function load({ parent, url }) {
	const { coin: siteCoin, local: siteLocal, coverage } = await parent();
	// The market shown here is this page's own choice (?market=), separate from
	// the site's currency in the header, which it doesn't change.
	const m = url.searchParams.get('market')?.toUpperCase();
	const local = m && coverage.locals.includes(m) ? m : siteLocal;
	const coins = coverage.coinsByLocal[local] ?? [siteCoin];
	const c = url.searchParams.get('coin')?.toUpperCase();
	const coin = c && coins.includes(c) ? c : coins.includes(siteCoin) ? siteCoin : coins[0];
	return { ranges: CHARTS_RANGES, ...(await chartsData(coin, local, coins, chartsRange(url.searchParams.get('range')))) };
}
