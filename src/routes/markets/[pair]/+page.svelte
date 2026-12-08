<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import { ORGANIZATION, canonical } from '#lib/seo.ts';
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import Chips from '#lib/components/Chips.svelte';
	import Dropdown from '#lib/components/Dropdown.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import ProUnlock from '#lib/components/ProUnlock.svelte';
	import Kpi from '#lib/components/Kpi.svelte';
	import RateChart from '#lib/components/RateChart.svelte';
	import Legend from '#lib/components/Legend.svelte';
	import Sparkline from '#lib/components/Sparkline.svelte';
	import Marked from '#lib/components/Marked.svelte';
	import ProviderIcon from '#lib/components/ProviderIcon.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import { displayCoin } from '#lib/coins.ts';
	import { currencyMeta } from '#lib/currencies.ts';
	import { money, pct, num, longDate, shortDate, change, usd } from '#lib/format.ts';
	import { loader, setUrl } from '#lib/inplace.ts';
	import { siteCurrency, switchCurrencyHere } from '#lib/site-currency.svelte.ts';
	import { loading as siteLoading } from '#lib/loading.svelte.ts';
	import { marketPath } from '#lib/markets.ts';
	import { spreadPct } from '#lib/spread.ts';
	import type { MarketData } from '#lib/server/markets.ts';

	let { data: page } = $props();

	// The market, coin and range buttons switch the page in place: each
	// combination comes from /data/markets (the likely next ones preloaded), and
	// the address (/markets/COIN-MARKET?range=) updates without a new history
	// entry. The market here is this page's own: it doesn't change the site's
	// currency or coin.
	type View = MarketData;
	const fromPage = (): View => ({ coin: page.coin, local: page.local, range: page.range, board: page.board, history: page.history, refHistory: page.refHistory, spread: page.spread, vol: page.vol, markets: page.markets, peg: page.peg, compare: page.compare, coin30: page.coin30 });
	let view = $derived<View>(fromPage());
	const key = (l: string, c: string, r: string) => `${l}|${c}|${r}`;
	/** Dollar stablecoins, then the market's own stablecoin (cNGN, shown as USDT priced in cNGN). */
	const coinsIn = (l: string) => [...(page.coverage.coinsByLocal[l] ?? []), ...(page.coverage.localCoinsByLocal?.[l] ?? [])];
	const marketData = $derived.by(() => {
		const l = loader<View>((k) => {
			const [cur, c, r] = k.split('|');
			return `/data/markets?coin=${c}&cur=${cur}&range=${r}`;
		});
		l.seed(key(page.local, page.coin, page.range), fromPage());
		return l;
	});
	let loading = $state<string | null>(null);
	async function pick(c: string, r: string, l = view.local) {
		// A market that doesn't quote this coin opens on its first coin.
		if (!coinsIn(l).includes(c)) c = coinsIn(l).includes(view.coin) ? view.coin : (coinsIn(l)[0] ?? c);
		if (c === view.coin && r === view.range && l === view.local) return;
		const k = key(l, c, r);
		setUrl(marketPath(c, l, r));
		loading = k;
		const v = await marketData.get(k);
		if (loading !== k) return; // another button was picked meanwhile
		loading = null;
		if (v) view = v;
		else location.href = marketPath(c, l, r); // fall back to a normal load
	}
	// The header currency picker moves this page to the same coin in the new
	// market, in place (the market's own picker still leaves the site currency alone).
	const coinFor = (l: string) => (coinsIn(l).includes(view.coin) ? view.coin : (coinsIn(l)[0] ?? view.coin));
	$effect(() =>
		switchCurrencyHere({
			pick: async (l) => {
				await pick(view.coin, view.range, l);
				if (view.local === l) siteCurrency.set(l);
			},
			preload: (l) => void marketData.get(key(l, coinFor(l), view.range))
		})
	);
	// After the page settles (and after each switch): the other ranges, then the
	// other coins, then the other markets, around what's on screen.
	$effect(() => {
		const { coin: c, range: r, local: l } = view;
		const others = page.coverage.locals.filter((x) => x !== l).map((x) => key(x, coinsIn(x).includes(c) ? c : (coinsIn(x)[0] ?? c), r));
		return marketData.preload([...page.ranges.filter((x) => x !== r).map((x) => key(l, c, x)), ...coinsIn(l).filter((x) => x !== c).map((x) => key(l, x, r)), ...others]);
	});

	const data = $derived({ ...page, ...view });
	const b = $derived(data.board);
	// What the prices buy and are counted in: the coin in the currency, or USDT
	// in cNGN for the market's own stablecoin (Monierate has no cNGN/NGN pair).
	const coin = $derived(displayCoin(b.base ?? data.coin));
	const unit = $derived(b.unit ?? data.local);
	const meta = $derived(currencyMeta(data.local));
	const inLocal = $derived(unit === data.local);
	const quote = $derived(inLocal ? data.local : displayCoin(unit));
	const unitName = $derived(inLocal ? meta.name : displayCoin(unit));
	const coins = $derived(coinsIn(view.local).length ? coinsIn(view.local) : [view.coin]);
	const q = (o: { coin?: string; market?: string; range?: string }) => marketPath(o.coin ?? data.coin, o.market ?? data.local, o.range ?? data.range);
	/** A plain click switches in place; modified clicks (new tab etc.) follow the link. */
	const inPlace = (e: MouseEvent, run: () => void) => {
		if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
		e.preventDefault();
		run();
		scrollTo({ top: 0, behavior: 'smooth' });
	};
	const PRO = 'https://pro.monierate.com';
	// Table view shows the latest 10 days; the full history is on Monierate Pro.
	const FREE_ROWS = 10;

	let tableView = $state(false);
	let allMarkets = $state(false);
	const avgSpread = $derived(b.stats.buy && b.stats.sell ? b.stats.buy - b.stats.sell : null);
	const rangeChange = $derived(data.history.length > 1 ? (data.history[data.history.length - 1].close / data.history[0].open - 1) * 100 : null);


	const dates = $derived(data.history.map((h) => h.date));
	const closes = $derived(data.history.map((h) => h.close));
	const refByDate = $derived(new Map(data.refHistory.map((h) => [h.date, h.close])));
	const refSeries = $derived(dates.map((d) => refByDate.get(d) ?? null));
	const hasRef = $derived(refSeries.some((v) => v !== null));
	const premium = $derived(dates.map((d, i) => (refByDate.get(d) ? (closes[i] / refByDate.get(d)! - 1) * 100 : null)));
	const volPct = $derived(data.vol ? (data.vol.std_dev / data.vol.avg_rate) * 100 : null);
	// Monierate's spread is a % of the market rate since mid-2026 (an amount
	// before), so only the percentage days are drawn (#lib/spread.ts).
	const spreadDays = $derived(
		(data.spread?.trend ?? [])
			.map((t) => {
				const date = t.period.includes('W') ? weekStart(t.period) : t.period.slice(0, 10);
				return { date, v: spreadPct(date, t.avg_spread) };
			})
			.filter((d): d is { date: string; v: number } => d.v !== null)
	);
	const spreadDates = $derived(spreadDays.map((d) => d.date));
	const spreadVals = $derived(spreadDays.map((d) => d.v));
	// Average spread as daily bars.
	const spreadMax = $derived(Math.max(0, ...spreadVals));

	function weekStart(p: string) {
		const [y, w] = p.split('-W').map(Number);
		const d = new Date(Date.UTC(y, 0, 1 + (w - 1) * 7));
		return d.toISOString().slice(0, 10);
	}

	// Dumbbell scale for price by exchange.
	const dumb = $derived.by(() => {
		const rows = b.providers.filter((r) => r.buy && r.sell).sort((x, y) => x.buy! - y.buy!);
		if (!rows.length) return { rows, lo: 0, hi: 1 };
		const lo = Math.min(...rows.map((r) => r.sell!)), hi = Math.max(...rows.map((r) => r.buy!));
		const pad = (hi - lo) * 0.05 || 1;
		return { rows, lo: lo - pad, hi: hi + pad };
	});
	const pos = (v: number) => ((v - dumb.lo) / (dumb.hi - dumb.lo)) * 100;
	const maxPrem = $derived(Math.max(1, ...data.markets.map((m) => Math.abs(m.premium ?? 0))));

</script>

<Seo
	title="{coin}/{quote} market: price history, premium and spreads · Stablerate"
	description={`${coin} to ${unitName} live chart: daily price history, premium over the ${b.reference.short} rate, spreads, volatility and how ${b.providers.length} exchanges in ${meta.country} compare.`}
	canonical={canonical(marketPath(data.coin, data.local))}
	image="/og-images/markets.jpg"
	jsonld={[{ '@context': 'https://schema.org', '@type': 'Dataset', name: `${coin}/${quote} market rate history`, description: `Daily ${coin} to ${unitName} market rate (open, high, low, close) across exchanges in ${meta.country}, with the ${b.reference.label.replace(/^O/, 'o').replace(/^M/, 'm')}, average spread and volatility. Source: Monierate.`, url: canonical(marketPath(data.coin, data.local)), creator: ORGANIZATION, isAccessibleForFree: true, variableMeasured: [`${coin}/${quote} market rate`, 'Premium over reference rate', 'Average spread'], ...(data.history.length ? { temporalCoverage: `${data.history[0].date}/${data.history[data.history.length - 1].date}` } : {}) }]}
/>

<Breadcrumbs items={[['Home', '/'], ['Markets', '/markets'], [`${coin}/${quote}`]]} />
<main class="wrap flex flex-col gap-6 pt-4 md:pt-8">
	<div>
		<div>
			<p class="label mb-3.5 text-[10px]! text-muted md:text-[11px]!">Market charts{#if b.stats.updatedAt}{' '}· updated {new Date(b.stats.updatedAt).toISOString().slice(11, 16)} UTC{/if}</p>
			<h1 class="text-[length:clamp(34px,calc(24.36px_+_2.472vw),56px)] leading-[1.06] tracking-[-0.03em] md:leading-[1.04]"><span class="text-accent">{coin}</span>/{quote} market</h1>
			<p class="mt-3.5 max-w-140 text-sm leading-relaxed text-muted md:mt-5 md:text-base">Price, premium, spread and peg health for dollar stablecoins in {meta.country}, from {b.providers.length} exchanges.</p>
		</div>
	</div>

	<!-- The coin, range and market bar stays pinned under the site's top bar while the sections it
	     changes are on screen; this wrapper ends after the last of them, the stablecoin comparison.
	     On phones only its first row (coin and range) pins: the bar box steps aside (display:
	     contents) so that row can stick by itself, and the market/Table/Export row scrolls away. -->
	<div class="flex flex-col gap-6">
	<div class="contents md:sticky md:z-20 md:flex md:flex-wrap md:items-center md:justify-between md:gap-3 md:border-y md:border-line-mid md:bg-bg md:py-3.5" style="top: var(--pin-h, 0px)">
		<div class="sticky z-20 -mb-6 flex flex-wrap items-center gap-4 border-t border-line-mid bg-bg pt-3.5 pb-3 md:static md:mb-0 md:border-0 md:p-0" style="top: var(--pin-h, 0px)">
			{#if coins.length > 1}<Chips options={coins} value={data.coin} label="Stablecoin" format={displayCoin} href={(c) => q({ coin: c })} onpick={(c) => pick(c, data.range)} />
			<span class="hidden h-6 w-px bg-line-strong md:block" aria-hidden="true"></span>{/if}
			<Chips options={data.ranges} value={data.range} label="Time range" href={(r) => q({ range: r })} onpick={(r) => pick(data.coin, r)} />
		</div>
		<div class="flex gap-1.5 border-b border-line-mid pb-3.5 md:border-0 md:pb-0">
			<Dropdown variant="compact" align="right" label="Market" value={data.local} search={page.coverage.locals.length > 8} searchPlaceholder="Search country or currency" groups={[{ items: page.coverage.locals.map((l) => ({ value: l, label: l, sub: currencyMeta(l).country, icon: l })) }]} onpick={(l) => pick(data.coin, data.range, l)} />
			<button type="button" class="btn btn-sm gap-1.5!" onclick={() => (tableView = !tableView)}><Icon name={tableView ? 'chart-line' : 'table'} size={14} />{tableView ? 'Chart' : 'Table'}</button>
			<a href={PRO} target="_blank" rel="noopener" class="btn btn-sm gap-1.5!">Export CSV <span class="tag px-1! py-0! text-[8px]! border-accent! text-accent-fg!">Pro</span></a>
		</div>
	</div>

	<div class="flex flex-col gap-6 transition-opacity {loading && !siteLoading.busy ? 'opacity-40' : ''}" aria-busy={!!loading}>
	<section class="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6" aria-label="Key figures" data-nosnippet>
		<Kpi label="Market rate" value={money(b.stats.avg, unit)} sub={rangeChange !== null ? `${change(rangeChange)} in ${data.range}` : undefined} tone={rangeChange === null ? undefined : rangeChange >= 0 ? 'up' : 'down'} />
		<Kpi label="Premium vs {b.reference.short}" value={pct(b.premium)} sub="{b.reference.short === 'official' ? 'Official' : 'Mid-market'} {money(b.reference.rate, data.local)}" />
		<Kpi label="Average spread" value={money(avgSpread, unit)} sub={avgSpread && b.stats.avg ? `${num((avgSpread / b.stats.avg) * 100, 2)}% of the rate` : 'Buy minus sell'} />
		<Kpi label="30D volatility" value={volPct !== null ? num(volPct, 1) + '%' : '—'} sub="Daily std. deviation" />
		<Kpi label="Best buy / sell" value={money(b.bestBuy?.buy, unit)} sub="{b.bestBuy?.name ?? '—'} · sell {money(b.bestSell?.sell, unit)} {b.bestSell?.name ?? ''}" />
		<Kpi label="Exchanges quoting" value={String(b.providers.length)} sub="Quoting right now" />
	</section>

	<section class="card p-4 md:p-6" aria-labelledby="mr-h">
		<div class="mb-4 flex flex-wrap items-start justify-between gap-3">
			<div><h2 id="mr-h" class="text-lg md:text-xl">Market rate</h2><p class="mt-1 text-xs text-muted">Daily close of the {coin}/{quote} market composite{hasRef ? `, against the ${b.reference.label.replace(/^O/, 'o').replace(/^M/, 'm')}` : ''}</p></div>
			<Legend items={[{ label: 'Market rate', color: 'var(--chart-buy)' }, { label: 'Daily high–low', color: '', band: true }, ...(hasRef ? [{ label: b.reference.label, color: 'var(--chart-ref)', dashed: true }] : [])]} />
		</div>
		{#if tableView}
			<Marked rows={Math.min(data.history.length, FREE_ROWS)} top={32}>
			<div class="overflow-x-auto">
				<table class="num w-full text-sm">
					<thead class="sticky top-0 bg-surface"><tr class="label text-[9px]! text-muted"><th scope="col" class="py-2 text-left font-normal">Date</th><th scope="col" class="py-2 text-right font-normal">Low</th><th scope="col" class="py-2 text-right font-normal">High</th><th scope="col" class="py-2 text-right font-normal">Close</th>{#if hasRef}<th scope="col" class="py-2 text-right font-normal">Official</th><th scope="col" class="py-2 text-right font-normal">Premium</th>{/if}</tr></thead>
					<tbody>
						{#each [...data.history].reverse().slice(0, FREE_ROWS) as h (h.date)}
							<tr class="border-t border-line-soft"><td class="py-2">{longDate(h.date)}</td><td class="py-2 text-right">{num(h.low)}</td><td class="py-2 text-right">{num(h.high)}</td><td class="py-2 text-right">{num(h.close)}</td>{#if hasRef}<td class="py-2 text-right">{num(refByDate.get(h.date))}</td><td class="py-2 text-right">{refByDate.get(h.date) ? pct((h.close / refByDate.get(h.date)! - 1) * 100) : '—'}</td>{/if}</tr>
						{/each}
					</tbody>
				</table>
			</div>
			</Marked>
			{#if data.history.length > FREE_ROWS}<ProUnlock title="Unlock the full {coin}/{quote} history" text="Sign in to see every day of {coin}/{quote} data and export it as CSV." />{/if}
		{:else}
			<RateChart {dates} height={300} format={(n) => money(n, unit, 0)} label="{coin}/{quote} market rate, {data.range}" band={{ label: 'High–low', lo: data.history.map((h) => h.low), hi: data.history.map((h) => h.high) }} series={[{ label: 'Market rate', color: 'var(--chart-buy)', values: closes }, ...(hasRef ? [{ label: b.reference.label, color: 'var(--chart-ref)', values: refSeries, dashed: true }] : [])]} />
		{/if}
	</section>

	<div class="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
		<section class="card p-4 md:p-6" aria-labelledby="pr-h">
			<h2 id="pr-h" class="text-lg">Premium over the official rate</h2>
			<p class="mt-1 mb-4 text-xs text-muted">How much more {coin} costs than the {b.reference.label.replace(/^O/, 'o').replace(/^M/, 'm')}, each day</p>
			{#if hasRef}
				<RateChart {dates} height={200} area format={(n) => num(n, 1) + '%'} label="Premium of {coin} over the official rate" series={[{ label: 'Premium', color: 'var(--chart-buy)', values: premium }]} />
			{:else}
				<Empty>Monierate doesn't publish an official-rate history for {meta.country}. Today's premium over the mid-market rate is {pct(b.premium)}.</Empty>
			{/if}
		</section>
		<section class="card p-4 md:p-6" aria-labelledby="sp-h">
			<h2 id="sp-h" class="text-lg">Average spread</h2>
			<p class="mt-1 mb-4 text-xs text-muted">How far exchanges’ prices sit from the market rate each day, as a percentage of the rate. Lower is cheaper to trade.</p>
			{#if spreadVals.length > 1}
				<div class="flex gap-2">
					<div class="num flex h-50 w-14 shrink-0 flex-col justify-between text-right font-mono text-[9px] text-muted" aria-hidden="true">
						{#each [1, 0.75, 0.5, 0.25, 0] as k (k)}<span>{num(spreadMax * k, 2)}%</span>{/each}
					</div>
					<div class="min-w-0 flex-1">
						<Marked kind="chart">
						<div class="flex h-50 items-end gap-0.5 border-b border-line-soft" role="img" aria-label="Average {coin}/{quote} spread, as a percentage of the market rate, daily">
							{#each spreadVals as v, i (i)}
								<span class="min-w-0 flex-1 rounded-t-[3px] bg-(--chart-buy) hover:opacity-80" style="height: {spreadMax ? (v / spreadMax) * 100 : 0}%" title="{longDate(spreadDates[i])}: {num(v, 2)}%"></span>
							{/each}
						</div>
						</Marked>
						<div class="flex justify-between pt-2 font-mono text-[9px] text-muted uppercase" aria-hidden="true">
							{#each [0, 1, 2, 3, 4].map((k) => spreadDates[Math.round((k * (spreadDates.length - 1)) / 4)]) as d, i (i)}<span>{shortDate(d)}</span>{/each}
						</div>
					</div>
				</div>
			{:else}
				<Empty>No spread history for this pair yet.</Empty>
			{/if}
		</section>
	</div>

	<div class="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
		<section class="card p-4 md:p-6" aria-labelledby="pe-h">
			<div class="mb-4 flex flex-wrap items-start justify-between gap-3">
				<div><h2 id="pe-h" class="text-lg">Price by exchange, right now</h2><p class="mt-1 text-xs text-muted">Sell price to buy price for each exchange. A shorter line is a tighter spread.</p></div>
				<Legend items={[{ label: 'Sell', color: 'var(--chart-sell)' }, { label: 'Buy', color: 'var(--chart-buy)' }]} />
			</div>
			{#if dumb.rows.length}
				<Marked rows={dumb.rows.length}>
				<ul class="flex flex-col">
					{#each dumb.rows as r (r.code)}
						<li class="grid grid-cols-[120px_minmax(0,1fr)] items-center gap-3 py-1.5 md:grid-cols-[160px_minmax(0,1fr)_90px]" title="{r.name}: sell {money(r.sell, unit)}, buy {money(r.buy, unit)}">
							<a href="/exchanges/{r.code}?cur={data.local}" data-coin={data.coin} class="flex min-w-0 items-center gap-2 text-[13px] hover:text-accent-fg"><ProviderIcon src={r.icon} name={r.name} size={20} /><span class="truncate">{r.name}</span></a>
							<span class="relative block h-5" aria-hidden="true">
								<span class="absolute top-1/2 h-0.5 -translate-y-1/2 bg-line-strong" style="left: {pos(r.sell!)}%; width: {pos(r.buy!) - pos(r.sell!)}%"></span>
								<span class="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface" style="left: {pos(r.sell!)}%; background: var(--chart-sell)"></span>
								<span class="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface" style="left: {pos(r.buy!)}%; background: var(--chart-buy)"></span>
							</span>
							<span class="num col-span-2 text-right text-xs text-muted md:col-span-1">{money(r.buy! - r.sell!, unit)}</span>
						</li>
					{/each}
				</ul>
				</Marked>
				<div class="mt-2 flex justify-between pl-33 font-mono text-[9px] text-muted uppercase md:pl-43" aria-hidden="true"><span>{money(dumb.lo, unit, 0)}</span><span class="md:mr-auto md:ml-auto">{money(dumb.hi, unit, 0)}</span><span class="hidden tracking-[0.16em] md:inline">Spread</span></div>
			{:else}
				<Empty>No exchange is quoting both sides right now.</Empty>
			{/if}
		</section>
		<section class="card p-4 md:p-6" aria-labelledby="pg-h">
			<h2 id="pg-h" class="text-lg">Peg health</h2>
			<p class="mt-1 mb-2 text-xs text-muted">Each coin's own price in US dollars, last 7 days (CoinGecko). Off by more than 0.5% is a warning sign.</p>
			<Marked rows={data.peg.length}>
			<ul>
				{#each data.peg as c (c.symbol)}
					<li class="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-4 border-t border-line-soft py-3">
						<a href="/stablecoins/{c.symbol.toLowerCase()}" class="hover:text-accent-fg">{c.display}</a>
						<Sparkline values={c.spark} baseline={1} label="{c.display} price, 7 days" />
						<span class="num text-right text-sm"><span class="block">{usd(c.price)}</span><span class="block text-xs {c.deviation !== null && Math.abs(c.deviation) >= 0.5 ? 'text-down' : 'text-muted'}">{pct(c.deviation)}</span></span>
					</li>
				{/each}
			</ul>
			</Marked>
		</section>
	</div>

	{#if data.markets.length}
	<section class="card overflow-hidden" aria-labelledby="am-h">
		<div class="px-4 pt-4 md:px-6 md:pt-5"><h2 id="am-h" class="text-lg">{coin} across markets</h2><p class="mt-1 text-[13px] leading-normal text-muted">The same stablecoin priced in each local currency, against that country's official rate.</p></div>
		<Marked rows={allMarkets ? data.markets.length : Math.min(5, data.markets.length)} class="mt-3 md:hidden">
		<ul>
			{#each (allMarkets ? data.markets : data.markets.slice(0, 5)) as m (m.local)}
				<li class="border-t border-line-soft"><a href={q({ market: m.local })} onclick={(e) => inPlace(e, () => pick(data.coin, data.range, m.local))} class="num grid grid-cols-[minmax(0,1fr)_88px_auto] items-center gap-3 px-4 py-3">
					<span class="min-w-0"><span class="block text-sm leading-snug">{currencyMeta(m.local).country} <span class="label text-[9px]! text-muted">{m.local}</span></span><span class="text-xs text-muted">{money(m.avg, m.local)}</span></span>
					{#if m.trend.length > 1}<Sparkline values={m.trend} width={88} height={26} label="{currencyMeta(m.local).country}, 14-day trend" />{:else}<span></span>{/if}
					<span class="text-right"><span class="block text-sm">{pct(m.premium)}</span><span class="text-[11px] {m.change30d === null ? 'text-muted' : m.change30d >= 0 ? 'text-up' : 'text-down'}">{change(m.change30d)}</span></span>
				</a></li>
			{/each}
		</ul>
		</Marked>
		{#if data.markets.length > 5 && !allMarkets}<button type="button" class="block w-full border-t border-line-soft p-3 text-center text-[13px] text-accent-fg underline md:hidden" onclick={() => (allMarkets = true)}>All markets</button>{/if}
		<Marked rows={data.markets.length} top={36} class="mt-3 hidden md:block">
		<div class="overflow-x-auto">
			<table class="num w-full min-w-225 text-sm">
				<thead><tr class="label text-[9px]! text-muted"><th scope="col" class="px-4 py-2.5 text-left font-normal md:px-6">Market</th><th scope="col" class="px-3 py-2.5 text-right font-normal">{coin} rate</th><th scope="col" class="px-3 py-2.5 text-right font-normal">Official rate</th><th scope="col" class="w-55 px-3 py-2.5 text-left font-normal">Premium</th><th scope="col" class="px-3 py-2.5 text-right font-normal">30D change</th><th scope="col" class="px-4 py-2.5 text-right font-normal md:px-6">14D trend</th></tr></thead>
				<tbody>
					{#each data.markets as m (m.local)}
						<tr class="border-t border-line-soft hover:bg-surface-2">
							<td class="px-4 py-3 md:px-6"><a href={q({ market: m.local })} onclick={(e) => inPlace(e, () => pick(data.coin, data.range, m.local))} class="hover:text-accent-fg">{currencyMeta(m.local).country} <span class="label ml-1.5 text-[10px]! text-muted">{m.local}</span></a></td>
							<td class="px-3 py-3 text-right">{money(m.avg, m.local)}</td>
							<td class="px-3 py-3 text-right text-muted">{money(m.reference, m.local)}</td>
							<td class="px-3 py-3"><span class="flex items-center gap-2.5"><span class="h-1.5 flex-1 overflow-hidden rounded-full bg-(--chart-grid)"><span class="block h-full rounded-full bg-(--chart-buy)" style="width: {(Math.abs(m.premium ?? 0) / maxPrem) * 100}%"></span></span><span class="w-13 text-right">{pct(m.premium)}</span></span></td>
							<td class="px-3 py-3 text-right {m.change30d === null ? 'text-muted' : m.change30d >= 0 ? 'text-up' : 'text-down'}">{change(m.change30d)}</td>
							<td class="px-4 py-2 text-right md:px-6">{#if m.trend.length > 1}<Sparkline values={m.trend} width={100} height={28} label="{currencyMeta(m.local).country}, 14-day trend" />{:else}<span class="text-xs text-muted">—</span>{/if}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		</Marked>
	</section>
	{/if}

	{#if data.compare.length > 1}
		<section class="card overflow-hidden" aria-labelledby="cmp-h">
			<div class="px-4 pt-4 md:px-6 md:pt-5"><h2 id="cmp-h" class="text-lg">Stablecoins compared in {meta.country}</h2><p class="mt-1 text-[13px] leading-normal text-muted">Which dollar stablecoin is cheapest to trade, and how many exchanges carry it.</p></div>
			<Marked rows={data.compare.length} top={36} class="mt-3">
			<div class="overflow-x-auto">
				<table class="num w-full text-sm md:min-w-140">
					<thead><tr class="label text-[9px]! text-muted"><th scope="col" class="px-4 py-2.5 text-left font-normal md:px-6">Coin</th><th scope="col" class="px-3 py-2.5 text-right font-normal">Mid rate</th><th scope="col" class="px-3 py-2.5 text-right font-normal">Spread</th><th scope="col" class="hidden px-3 py-2.5 text-right font-normal md:table-cell">Exchanges</th><th scope="col" class="px-4 py-2.5 text-right font-normal md:px-6">30D</th></tr></thead>
					<tbody>
						{#each data.compare as c (c.coin)}
							{@const sp = c.stats.buy && c.stats.sell ? c.stats.buy - c.stats.sell : null}{@const ch = data.coin30[c.coin] ?? null}
							<tr class="border-t border-line-soft {c.coin === data.coin ? 'bg-accent-soft' : 'hover:bg-surface-2'}"><td class="px-4 py-3 md:px-6"><a href={q({ coin: c.coin })} data-sveltekit-preload-data="off" onclick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); pick(c.coin, data.range); scrollTo({ top: 0, behavior: 'smooth' }); }} class="hover:text-accent-fg"><span class="label text-[11px]!">{displayCoin(c.coin)}</span></a></td><td class="px-3 py-3 text-right">{money(c.stats.avg, c.unit ?? data.local)}</td><td class="px-3 py-3 text-right">{money(sp, c.unit ?? data.local)}{#if sp && c.stats.avg}<span class="ml-1.5 hidden text-[11px] text-muted md:inline">{num((sp / c.stats.avg) * 100, 2)}%</span>{/if}</td><td class="hidden px-3 py-3 text-right md:table-cell">{c.providers.length}</td><td class="px-4 py-3 text-right md:px-6 {ch === null ? 'text-muted' : ch >= 0 ? 'text-up' : 'text-down'}">{change(ch)}</td></tr>
						{/each}
					</tbody>
				</table>
			</div>
			</Marked>
		</section>
	{/if}

	</div>
	</div>

	<p class="text-xs leading-relaxed text-muted">Rates, history, spreads and volatility from Monierate; peg prices from CoinGecko. Daily candles cover completed days (UTC). For information only, not financial advice.</p>
</main>
