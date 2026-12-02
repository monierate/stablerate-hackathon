<script lang="ts">
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import Chips from '#lib/components/Chips.svelte';
	import Kpi from '#lib/components/Kpi.svelte';
	import RateChart from '#lib/components/RateChart.svelte';
	import Legend from '#lib/components/Legend.svelte';
	import Sparkline from '#lib/components/Sparkline.svelte';
	import ProviderIcon from '#lib/components/ProviderIcon.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import { displayCoin } from '#lib/coins.ts';
	import { currencyMeta } from '#lib/currencies.ts';
	import { money, pct, num, longDate, change, usd } from '#lib/format.ts';

	let { data } = $props();
	const b = $derived(data.board);
	const coin = $derived(displayCoin(data.coin));
	const meta = $derived(currencyMeta(data.local));
	const coins = $derived(data.coverage.coinsByLocal[data.local] ?? [data.coin]);
	const q = (o: Record<string, string>) => '?' + new URLSearchParams({ coin: data.coin, cur: data.local, range: data.range, ...o }).toString();

	let tableView = $state(false);

	const dates = $derived(data.history.map((h) => h.date));
	const closes = $derived(data.history.map((h) => h.close));
	const refByDate = $derived(new Map(data.refHistory.map((h) => [h.date, h.close])));
	const refSeries = $derived(dates.map((d) => refByDate.get(d) ?? null));
	const hasRef = $derived(refSeries.some((v) => v !== null));
	const premium = $derived(dates.map((d, i) => (refByDate.get(d) ? (closes[i] / refByDate.get(d)! - 1) * 100 : null)));
	const volPct = $derived(data.vol ? (data.vol.std_dev / data.vol.avg_rate) * 100 : null);
	const spreadDates = $derived((data.spread?.trend ?? []).map((t) => (t.period.includes('W') ? weekStart(t.period) : t.period.slice(0, 10))));
	const spreadVals = $derived((data.spread?.trend ?? []).map((t) => t.avg_spread));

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

	function exportCsv() {
		const rows = [['date', 'open', 'high', 'low', 'close', hasRef ? 'official' : ''].filter(Boolean).join(',')];
		for (const h of data.history) rows.push([h.date, h.open, h.high, h.low, h.close, ...(hasRef ? [refByDate.get(h.date) ?? ''] : [])].join(','));
		const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
		const a = document.createElement('a');
		a.href = URL.createObjectURL(blob);
		a.download = `stablerate-${data.coin.toLowerCase()}-${data.local.toLowerCase()}-${data.range}.csv`;
		a.click();
		URL.revokeObjectURL(a.href);
	}
</script>

<svelte:head>
	<title>{coin}/{data.local} charts and market research · Stablerate</title>
	<meta name="description" content="{coin} to {meta.name} price history, premium over the {b.reference.short} rate, spreads, volatility and how exchanges compare." />
</svelte:head>

<Breadcrumbs items={[['Home', '/'], ['Charts']]} />
<main class="wrap flex flex-col gap-6 pt-2 md:gap-8 md:pt-4">
	<div class="flex flex-wrap items-end justify-between gap-6">
		<h1 class="text-[34px] leading-[1.06] tracking-[-0.03em] md:text-[64px] md:leading-[1.02]"><span class="text-accent">{coin}</span>/{data.local} charts</h1>
		<p class="max-w-sm text-sm leading-relaxed text-muted md:text-[15px]">The numbers that matter before you trade: where the price is heading, how far it sits above the {b.reference.short} rate, and which exchanges are cheapest.</p>
	</div>

	<div class="flex flex-wrap items-center justify-between gap-3 border-y border-line py-3">
		<div class="flex flex-wrap items-center gap-3">
			{#if coins.length > 1}<Chips options={coins} value={data.coin} label="Stablecoin" format={displayCoin} href={(c) => q({ coin: c })} small />{/if}
			<Chips options={['30D', '90D', '1Y']} value={data.range} label="Range" href={(r) => q({ range: r })} small />
		</div>
		<div class="flex gap-2">
			<button type="button" class="btn btn-sm" aria-pressed={tableView} onclick={() => (tableView = !tableView)}>Table view</button>
			<button type="button" class="btn btn-sm" onclick={exportCsv} disabled={!data.history.length}>Export CSV</button>
		</div>
	</div>

	<section class="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-7" aria-label="Key figures">
		<Kpi label="Market rate" value={money(b.stats.avg, data.local)} sub={b.stats.change24h !== null ? `${change(b.stats.change24h)} 24h` : undefined} tone={b.stats.change24h === null ? undefined : b.stats.change24h >= 0 ? 'up' : 'down'} />
		<Kpi label="Premium" value={pct(b.premium)} sub="vs {b.reference.short} rate" />
		<Kpi label="Average spread" value={money(b.stats.buy && b.stats.sell ? b.stats.buy - b.stats.sell : null, data.local)} sub="Buy minus sell" />
		<Kpi label="Volatility 30D" value={volPct !== null ? num(volPct, 2) + '%' : '—'} sub="Std. dev. of the rate" />
		<Kpi label="Best buy" value={money(b.bestBuy?.buy, data.local)} sub={b.bestBuy?.name} />
		<Kpi label="Best sell" value={money(b.bestSell?.sell, data.local)} sub={b.bestSell?.name} />
		<Kpi label="Exchanges" value={String(b.providers.length)} sub="Quoting right now" />
	</section>

	<section class="card p-4 md:p-6" aria-labelledby="mr-h">
		<div class="mb-4 flex flex-wrap items-start justify-between gap-3">
			<div><h2 id="mr-h" class="text-lg md:text-xl">Market rate</h2><p class="mt-1 text-xs text-muted">Daily close of the {coin}/{data.local} market composite{hasRef ? `, against the ${b.reference.label.replace(/^O/, 'o').replace(/^M/, 'm')}` : ''}</p></div>
			<Legend items={[{ label: 'Market rate', color: 'var(--chart-buy)' }, { label: 'Daily high–low', color: '', band: true }, ...(hasRef ? [{ label: b.reference.label, color: 'var(--chart-ref)', dashed: true }] : [])]} />
		</div>
		{#if tableView}
			<div class="max-h-96 overflow-auto">
				<table class="num w-full text-sm">
					<thead class="sticky top-0 bg-surface"><tr class="label !text-[9px] text-muted"><th scope="col" class="py-2 text-left font-normal">Date</th><th scope="col" class="py-2 text-right font-normal">Low</th><th scope="col" class="py-2 text-right font-normal">High</th><th scope="col" class="py-2 text-right font-normal">Close</th>{#if hasRef}<th scope="col" class="py-2 text-right font-normal">Official</th><th scope="col" class="py-2 text-right font-normal">Premium</th>{/if}</tr></thead>
					<tbody>
						{#each [...data.history].reverse() as h (h.date)}
							<tr class="border-t border-line"><td class="py-2">{longDate(h.date)}</td><td class="py-2 text-right">{num(h.low)}</td><td class="py-2 text-right">{num(h.high)}</td><td class="py-2 text-right">{num(h.close)}</td>{#if hasRef}<td class="py-2 text-right">{num(refByDate.get(h.date))}</td><td class="py-2 text-right">{refByDate.get(h.date) ? pct((h.close / refByDate.get(h.date)! - 1) * 100) : '—'}</td>{/if}</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{:else}
			<RateChart {dates} height={300} format={(n) => money(n, data.local, 0)} label="{coin}/{data.local} market rate, {data.range}" band={{ label: 'High–low', lo: data.history.map((h) => h.low), hi: data.history.map((h) => h.high) }} series={[{ label: 'Market rate', color: 'var(--chart-buy)', values: closes }, ...(hasRef ? [{ label: b.reference.label, color: 'var(--chart-ref)', values: refSeries, dashed: true }] : [])]} />
		{/if}
	</section>

	<div class="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
		<section class="card p-4 md:p-6" aria-labelledby="pr-h">
			<h2 id="pr-h" class="text-lg">Premium over the official rate</h2>
			<p class="mt-1 mb-4 text-xs text-muted">How much more {coin} costs than the {b.reference.label.replace(/^O/, 'o').replace(/^M/, 'm')}, each day</p>
			{#if hasRef}
				<RateChart {dates} height={200} area format={(n) => num(n, 1) + '%'} label="Premium of {coin} over the official rate" series={[{ label: 'Premium', color: 'var(--chart-sell)', values: premium }]} />
			{:else}
				<Empty>Monierate doesn't publish an official-rate history for {meta.country}. Today's premium over the mid-market rate is {pct(b.premium)}.</Empty>
			{/if}
		</section>
		<section class="card p-4 md:p-6" aria-labelledby="sp-h">
			<h2 id="sp-h" class="text-lg">Average spread</h2>
			<p class="mt-1 mb-4 text-xs text-muted">Gap between buy and sell prices across exchanges, in {data.local}. Wider means pricier to trade.</p>
			{#if spreadVals.length > 1}
				<RateChart dates={spreadDates} height={200} area format={(n) => money(n, data.local, 1)} label="Average {coin}/{data.local} spread" series={[{ label: 'Average spread', color: 'var(--chart-buy)', values: spreadVals }]} />
			{:else}
				<Empty>No spread history for this pair yet.</Empty>
			{/if}
		</section>
	</div>

	<div class="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
		<section class="card p-4 md:p-6" aria-labelledby="pe-h">
			<div class="mb-4 flex flex-wrap items-start justify-between gap-3">
				<div><h2 id="pe-h" class="text-lg">Price by exchange</h2><p class="mt-1 text-xs text-muted">Each line runs from the sell price to the buy price. Shorter is cheaper to trade.</p></div>
				<Legend items={[{ label: 'Sell', color: 'var(--chart-sell)' }, { label: 'Buy', color: 'var(--chart-buy)' }]} />
			</div>
			{#if dumb.rows.length}
				<ul class="flex flex-col">
					{#each dumb.rows as r (r.code)}
						<li class="grid grid-cols-[120px_minmax(0,1fr)] items-center gap-3 py-1.5 md:grid-cols-[160px_minmax(0,1fr)_150px]" title="{r.name}: sell {money(r.sell, data.local)}, buy {money(r.buy, data.local)}">
							<a href="/exchanges/{r.code}?coin={data.coin}&cur={data.local}" class="flex min-w-0 items-center gap-2 text-sm hover:text-accent-fg"><ProviderIcon src={r.icon} name={r.name} size={20} /><span class="truncate">{r.name}</span></a>
							<span class="relative block h-5" aria-hidden="true">
								<span class="absolute top-1/2 h-0.5 -translate-y-1/2 bg-line-strong" style="left: {pos(r.sell!)}%; width: {pos(r.buy!) - pos(r.sell!)}%"></span>
								<span class="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface" style="left: {pos(r.sell!)}%; background: var(--chart-sell)"></span>
								<span class="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface" style="left: {pos(r.buy!)}%; background: var(--chart-buy)"></span>
							</span>
							<span class="num col-span-2 text-right text-xs text-muted md:col-span-1">{money(r.sell, data.local, 0)} – {money(r.buy, data.local, 0)}</span>
						</li>
					{/each}
				</ul>
				<div class="mt-2 flex justify-between pl-[132px] font-mono text-[9px] text-muted md:pr-[162px] md:pl-[172px]" aria-hidden="true"><span>{money(dumb.lo, data.local, 0)}</span><span>{money(dumb.hi, data.local, 0)}</span></div>
			{:else}
				<Empty>No exchange is quoting both sides right now.</Empty>
			{/if}
		</section>
		<section class="card p-4 md:p-6" aria-labelledby="pg-h">
			<h2 id="pg-h" class="text-lg">Peg health</h2>
			<p class="mt-1 mb-2 text-xs text-muted">Each coin's own price in US dollars, last 7 days (CoinGecko). Off by more than 0.5% is a warning sign.</p>
			<ul>
				{#each data.peg as c (c.symbol)}
					<li class="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-4 border-t border-line py-3">
						<a href="/stablecoins/{c.symbol.toLowerCase()}" class="hover:text-accent-fg">{c.display}</a>
						<Sparkline values={c.spark} baseline={1} label="{c.display} price, 7 days" />
						<span class="num text-right text-sm"><span class="block">{usd(c.price)}</span><span class="block text-xs {c.deviation !== null && Math.abs(c.deviation) >= 0.5 ? 'text-down' : 'text-muted'}">{pct(c.deviation)}</span></span>
					</li>
				{/each}
			</ul>
		</section>
	</div>

	<section class="card overflow-hidden" aria-labelledby="am-h">
		<div class="px-4 pt-4 md:px-6 md:pt-5"><h2 id="am-h" class="text-lg md:text-xl">{coin} across markets</h2><p class="mt-1 text-xs text-muted">Average prices in every country Monierate covers, and the premium over each country's reference rate.</p></div>
		<div class="mt-3 overflow-x-auto">
			<table class="num w-full min-w-[640px] text-sm">
				<thead><tr class="label !text-[9px] text-muted"><th scope="col" class="px-4 py-2 text-left font-normal md:px-6">Market</th><th scope="col" class="px-3 py-2 text-right font-normal">Buy</th><th scope="col" class="px-3 py-2 text-right font-normal">Sell</th><th scope="col" class="px-3 py-2 text-right font-normal">Reference</th><th scope="col" class="w-48 px-3 py-2 text-left font-normal">Premium</th><th scope="col" class="px-4 py-2 text-right font-normal md:px-6">24h</th></tr></thead>
				<tbody>
					{#each data.markets as m (m.local)}
						<tr class="border-t border-line hover:bg-surface-2">
							<td class="px-4 py-3 md:px-6"><a href="/charts?coin={data.coin}&cur={m.local}&range={data.range}" class="hover:text-accent-fg">{currencyMeta(m.local).flag} {currencyMeta(m.local).country} <span class="text-xs text-muted">{m.local}</span></a></td>
							<td class="px-3 py-3 text-right">{money(m.buy, m.local)}</td>
							<td class="px-3 py-3 text-right">{money(m.sell, m.local)}</td>
							<td class="px-3 py-3 text-right text-muted">{money(m.reference, m.local)}</td>
							<td class="px-3 py-3"><span class="flex items-center gap-2"><span class="h-1.5 rounded-full {(m.premium ?? 0) >= 0 ? 'bg-[var(--chart-sell)]' : 'bg-[var(--chart-buy)]'}" style="width: {(Math.abs(m.premium ?? 0) / maxPrem) * 100}px"></span><span class="text-xs">{pct(m.premium)}</span></span></td>
							<td class="px-4 py-3 text-right md:px-6 {m.change24h === null ? 'text-muted' : m.change24h >= 0 ? 'text-up' : 'text-down'}">{change(m.change24h)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	{#if data.compare.length > 1}
		<section class="card overflow-hidden" aria-labelledby="cmp-h">
			<div class="px-4 pt-4 md:px-6 md:pt-5"><h2 id="cmp-h" class="text-lg md:text-xl">Stablecoins compared in {meta.country}</h2></div>
			<div class="mt-3 overflow-x-auto">
				<table class="num w-full min-w-[560px] text-sm">
					<thead><tr class="label !text-[9px] text-muted"><th scope="col" class="px-4 py-2 text-left font-normal md:px-6">Coin</th><th scope="col" class="px-3 py-2 text-right font-normal">Average</th><th scope="col" class="px-3 py-2 text-right font-normal">Spread</th><th scope="col" class="px-3 py-2 text-right font-normal">Premium</th><th scope="col" class="px-4 py-2 text-right font-normal md:px-6">Exchanges</th></tr></thead>
					<tbody>
						{#each data.compare as c (c.coin)}
							<tr class="border-t border-line"><td class="px-4 py-3 md:px-6"><a href={q({ coin: c.coin })} class="hover:text-accent-fg">{displayCoin(c.coin)}</a></td><td class="px-3 py-3 text-right">{money(c.stats.avg, data.local)}</td><td class="px-3 py-3 text-right">{money(c.stats.buy && c.stats.sell ? c.stats.buy - c.stats.sell : null, data.local)}</td><td class="px-3 py-3 text-right">{pct(c.premium)}</td><td class="px-4 py-3 text-right md:px-6">{c.providers.length}</td></tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>
	{/if}

	<p class="text-xs leading-relaxed text-muted">Rates, history, spreads and volatility from Monierate; peg prices from CoinGecko. Daily candles cover completed days (UTC). For information only, not financial advice.</p>
</main>
