<script lang="ts">
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import Chips from '#lib/components/Chips.svelte';
	import Kpi from '#lib/components/Kpi.svelte';
	import RateChart from '#lib/components/RateChart.svelte';
	import Legend from '#lib/components/Legend.svelte';
	import CoinIcon from '#lib/components/CoinIcon.svelte';
	import ProviderIcon from '#lib/components/ProviderIcon.svelte';
	import Faq from '#lib/components/Faq.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { currencyMeta } from '#lib/currencies.ts';
	import { compact, money, pct, usd, longDate, num } from '#lib/format.ts';

	let { data } = $props();
	const d = $derived(data.d);
	const f = $derived(d.facts);
	const meta = $derived(currencyMeta(data.local));
	const dates = $derived(d.pegHistory.map((p) => p.date));
	const prices = $derived(d.pegHistory.map((p) => p.price));
	const pegLine = $derived(d.pegValue ? dates.map(() => d.pegValue) : []);
	const low = $derived(d.pegHistory.length ? d.pegHistory.reduce((a, b) => (b.price < a.price ? b : a)) : null);

	const REGIONS = ['All regions', 'Africa', 'Europe', 'Asia', 'Middle East', 'Latin America', 'North America'] as const;
	let region = $state<(typeof REGIONS)[number]>('All regions');
	const markets = $derived(d.markets.filter((m) => region === 'All regions' || currencyMeta(m.local).region === region));
	const maxPrem = $derived(Math.max(1, ...d.markets.map((m) => Math.abs(m.premium ?? 0))));

	const about = $derived(
		[
			['Issuer', f.issuer],
			['Issuer based in', f.issuerHq],
			['Pegged to', f.peg ? (f.peg === 'Gold' ? 'One troy ounce of gold' : `${f.peg} (1:1)`) : null],
			['Type', f.type],
			['Launched', f.launched ? String(f.launched) : null],
			['Backed by', f.reserves]
		].filter(([, v]) => v) as [string, string][]
	);
	const faq = $derived([
		{ q: `What is ${f.display}?`, a: `${f.name} (${f.display}) is ${f.type ? `a ${f.type.toLowerCase()} stablecoin` : 'a stablecoin'}${f.peg ? ` pegged to the ${f.peg === 'Gold' ? 'price of gold' : f.peg}` : ''}${f.issuer ? `, issued by ${f.issuer}` : ''}.` },
		{ q: `Where can I buy ${f.display} in ${meta.country}?`, a: d.board ? `${d.board.providers.length} exchanges quote ${f.display} for ${meta.name}. The cheapest right now is ${d.board.bestBuy?.name ?? '—'} at ${money(d.board.bestBuy?.buy, data.local)}.` : `Monierate doesn't track any exchange quoting ${f.display} for ${meta.name} yet.` },
		{ q: `Is ${f.display} always worth exactly ${f.peg === 'USD' ? '$1' : 'its peg'}?`, a: 'No. A stablecoin aims to hold its peg, but its price can drift during market stress or if confidence in the issuer falls. The peg history chart shows how closely it has tracked.' }
	]);
</script>

<svelte:head>
	<title>{f.name} ({f.display}) price, peg and where to buy · Stablerate</title>
	<meta name="description" content="{f.name}: live price, peg history, issuer details and where to buy {f.display} in {meta.country} and other markets." />
</svelte:head>

<Breadcrumbs items={[['Home', '/'], ['Stablecoins', '/stablecoins'], [f.display]]} />
<main class="wrap flex flex-col gap-6 pt-2 md:gap-8 md:pt-4">
	<header class="flex flex-wrap items-center justify-between gap-5">
		<div class="flex items-center gap-4">
			<CoinIcon src={d.image} symbol={f.display} size={56} />
			<div>
				<h1 class="text-[30px] leading-tight tracking-[-0.03em] md:text-5xl">{f.name} <span class="text-muted">{f.display}</span></h1>
				<p class="mt-2 flex flex-wrap gap-1.5">
					{#if f.peg}<span class="tag">{f.peg} peg</span>{/if}
					{#if f.type}<span class="tag">{f.type}</span>{/if}
					{#if d.rank}<span class="tag">#{d.rank} by market cap</span>{/if}
				</p>
			</div>
		</div>
		{#if d.board}
			<div class="flex gap-2">
				<a href="/converter?coin={f.symbol}&cur={data.local}" class="btn btn-cta">Convert {f.display}</a>
				<a href="/charts?coin={f.symbol}&cur={data.local}" class="btn">{f.display} charts</a>
			</div>
		{/if}
	</header>

	<section class="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6" aria-label="Key figures">
		<Kpi label="Price" value={usd(d.price, d.price && d.price > 10 ? 2 : 4)} sub={d.change24h !== null ? `${pct(d.change24h, 3)} 24h` : undefined} />
		<Kpi label="Peg deviation" value={pct(d.deviation)} tone={d.deviation !== null && Math.abs(d.deviation) >= 0.5 ? 'down' : undefined} sub={d.pegValue ? `Target ${usd(d.pegValue)}` : 'No fixed USD target'} />
		<Kpi label="Market cap" value={compact(d.marketCap)} sub="CoinGecko" />
		<Kpi label="Circulating supply" value={compact(d.supply, '')} sub="Tokens" />
		<Kpi label="Local markets" value={String(d.markets.length)} sub="Countries quoting it" />
		<Kpi label="Exchanges in {data.local}" value={d.board ? String(d.board.providers.length) : '—'} sub={d.board ? `Best buy ${money(d.board.bestBuy?.buy, data.local)}` : 'Not quoted'} />
	</section>

	<section class="card p-4 md:p-6" aria-labelledby="peg-h">
		<div class="mb-4 flex flex-wrap items-start justify-between gap-3">
			<div><h2 id="peg-h" class="text-lg md:text-xl">Peg history</h2><p class="mt-1 text-xs text-muted">{f.display}'s own price in US dollars (CoinGecko)</p></div>
			<Chips options={['30D', '90D', '1Y']} value={data.range} label="Range" href={(r) => `?range=${r}`} small />
		</div>
		<RateChart {dates} height={260} format={(n) => usd(n, n > 10 ? 2 : 4)} label="{f.display} price in US dollars" series={[{ label: 'Price', color: 'var(--chart-buy)', values: prices }, ...(pegLine.length ? [{ label: 'Peg', color: 'var(--chart-ref)', values: pegLine, dashed: true }] : [])]} />
		<div class="mt-4 flex flex-wrap items-center justify-between gap-3">
			<Legend items={[{ label: 'Price', color: 'var(--chart-buy)' }, ...(pegLine.length ? [{ label: 'Peg', color: 'var(--chart-ref)', dashed: true }] : [])]} />
			{#if low && d.pegValue}<p class="text-xs text-muted">Lowest point in this range: {usd(low.price)} on {longDate(low.date)} ({pct((low.price / d.pegValue - 1) * 100)}).</p>{/if}
		</div>
	</section>

	<div class="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(300px,2fr)]">
		<section class="card overflow-hidden" aria-labelledby="bp-h">
			<h2 id="bp-h" class="px-4 pt-4 text-lg md:px-6 md:pt-5">Best places to buy {f.display} in {meta.country}</h2>
			{#if d.board && d.board.providers.length}
				<ul class="mt-3">
					{#each [...d.board.providers].filter((r) => r.buy).sort((a, b) => a.buy! - b.buy!).slice(0, 5) as r, i (r.code)}
						<li class="border-t border-line">
							<a href="/exchanges/{r.code}?coin={f.symbol}&cur={data.local}" class="grid grid-cols-[20px_32px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 hover:bg-surface-2 md:px-6">
								<span class="num text-xs text-muted">{i + 1}</span><ProviderIcon src={r.icon} name={r.name} />
								<span class="truncate">{r.name}</span>
								<span class="num text-right"><span class="block">{money(r.buy, data.local)}</span><span class="block text-xs text-muted">Sell {money(r.sell, data.local)}</span></span>
							</a>
						</li>
					{/each}
				</ul>
				<a href="/?coin={f.symbol}&cur={data.local}" class="btn btn-sm m-4 md:mx-6">All {d.board.providers.length} exchanges</a>
			{:else}
				<Empty>Monierate doesn't track any exchange quoting {f.display} for {meta.name} yet.</Empty>
			{/if}
		</section>
		<section class="card p-4 md:p-6" aria-labelledby="ab-h">
			<h2 id="ab-h" class="text-lg">About {f.display}</h2>
			<dl class="mt-3 text-sm">
				{#each about as [k, v] (k)}
					<div class="flex justify-between gap-4 border-t border-line py-2.5"><dt class="shrink-0 text-muted">{k}</dt><dd class="text-right">{v}</dd></div>
				{/each}
				{#if d.chains.length}
					<div class="border-t border-line py-2.5"><dt class="text-muted">Blockchains</dt><dd class="mt-2 flex flex-wrap gap-1.5">{#each d.chains.slice(0, 12) as c (c)}<span class="tag">{c}</span>{/each}{#if d.chains.length > 12}<span class="tag">+{d.chains.length - 12}</span>{/if}</dd></div>
				{/if}
			</dl>
			<div class="mt-4 flex flex-wrap gap-2">
				{#if d.homepage}<a href={d.homepage} target="_blank" rel="noopener nofollow" class="btn btn-sm">Website <Icon name="ext" size={12} /></a>{/if}
				{#if f.transparency}<a href={f.transparency} target="_blank" rel="noopener nofollow" class="btn btn-sm">Reserve reports <Icon name="ext" size={12} /></a>{/if}
			</div>
		</section>
	</div>

	{#if d.markets.length}
		<section class="card overflow-hidden" aria-labelledby="wb-h">
			<div class="flex flex-col gap-3 px-4 pt-4 md:px-6 md:pt-5">
				<h2 id="wb-h" class="text-lg md:text-xl">Where to buy {f.display} <span class="text-sm text-muted">· {markets.length} countries</span></h2>
				<Chips options={REGIONS} value={region} label="Market region" onpick={(v) => (region = v)} small />
			</div>
			{#if markets.length}
				<div class="mt-3 overflow-x-auto">
					<table class="num w-full min-w-[640px] text-sm">
						<thead><tr class="label !text-[9px] text-muted"><th scope="col" class="px-4 py-2 text-left font-normal md:px-6">Country</th><th scope="col" class="px-3 py-2 text-right font-normal">Buy</th><th scope="col" class="px-3 py-2 text-right font-normal">Sell</th><th scope="col" class="w-48 px-3 py-2 text-left font-normal">Premium vs reference</th><th scope="col" class="px-4 py-2 text-right font-normal md:px-6"><span class="sr-only">Action</span></th></tr></thead>
						<tbody>
							{#each markets as m (m.local)}
								<tr class="border-t border-line hover:bg-surface-2">
									<td class="px-4 py-3 md:px-6">{currencyMeta(m.local).flag} {currencyMeta(m.local).country} <span class="text-xs text-muted">{m.local}</span></td>
									<td class="px-3 py-3 text-right">{money(m.buy, m.local)}</td>
									<td class="px-3 py-3 text-right">{money(m.sell, m.local)}</td>
									<td class="px-3 py-3"><span class="flex items-center gap-2"><span class="h-1.5 rounded-full bg-[var(--chart-sell)]" style="width: {(Math.abs(m.premium ?? 0) / maxPrem) * 100}px"></span><span class="text-xs">{pct(m.premium)}</span></span></td>
									<td class="px-4 py-3 text-right md:px-6"><a href="/?coin={f.symbol}&cur={m.local}" class="btn btn-sm">Compare</a></td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{:else}
				<Empty>No markets in {region} quote {f.display} yet.</Empty>
			{/if}
		</section>
	{/if}

	<Faq items={faq} />
	<p class="text-xs leading-relaxed text-muted">Price, market cap, supply and chains from CoinGecko; local prices from Monierate. Issuer details are summarised for reference{f.verified ? '' : ' and are being checked against the issuer’s website'}; read the issuer's own disclosures. For information only, not financial advice.</p>
</main>
