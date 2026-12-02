<script lang="ts">
	import Chips from '#lib/components/Chips.svelte';
	import Kpi from '#lib/components/Kpi.svelte';
	import ProviderTable from '#lib/components/ProviderTable.svelte';
	import RateChart from '#lib/components/RateChart.svelte';
	import Legend from '#lib/components/Legend.svelte';
	import Faq from '#lib/components/Faq.svelte';
	import PostCard from '#lib/components/PostCard.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import AdBanner from '#lib/components/AdBanner.svelte';
	import { currencyMeta } from '#lib/currencies.ts';
	import { displayCoin } from '#lib/coins.ts';
	import { money, pct, ago, change } from '#lib/format.ts';

	let { data } = $props();
	const b = $derived(data.board);
	const meta = $derived(currencyMeta(data.local));
	const coin = $derived(displayCoin(data.coin));
	const coins = $derived(data.coverage.coinsByLocal[data.local] ?? [data.coin]);

	// 30 daily closes plus today's live average.
	const dates = $derived([...data.history.map((p) => p.date), ...(b.stats.avg ? [new Date().toISOString().slice(0, 10)] : [])]);
	const closes = $derived([...data.history.map((p) => p.close), ...(b.stats.avg ? [b.stats.avg] : [])]);
	const ref = $derived(dates.map(() => b.reference.rate));

	const faq = $derived([
		{ q: `What is today's ${coin} to ${meta.name} rate?`, a: b.stats.avg ? `Across ${b.providers.length} exchanges, ${coin} is trading at an average of ${money(b.stats.avg, data.local)}. The cheapest place to buy right now is ${b.bestBuy?.name ?? '—'} at ${money(b.bestBuy?.buy, data.local)}, and the best place to sell is ${b.bestSell?.name ?? '—'} at ${money(b.bestSell?.sell, data.local)}.` : `No exchange is quoting ${coin} in ${meta.name} right now.` },
		{ q: 'What is the difference between the buy and sell price?', a: `The buy price is what you pay for one ${coin}; the sell price is what you receive when you sell one. The gap between them is the spread, which is roughly what a round trip costs you on that exchange.` },
		{ q: `Why is ${coin} more expensive than the ${b.reference.short} rate?`, a: `The ${b.reference.label.replace(/^O/, 'o').replace(/^M/, 'm')} is a reference for the dollar. The ${coin} price reflects what traders actually pay, which rises when dollars are hard to get locally. The gap is shown as the premium.` },
		{ q: 'How often are rates updated?', a: 'Prices come from Monierate, which collects quotes from each exchange throughout the day. Each row shows when that exchange last updated.' },
		{ q: 'Does Stablerate sell stablecoins?', a: 'No. Stablerate compares prices so you can choose where to trade. We do not handle money or trades.' }
	]);
</script>

<svelte:head>
	<title>{coin} to {data.local} rate today · Stablerate</title>
	<meta name="description" content="Compare today's {coin} to {meta.name} buy and sell prices across {b.providers.length} exchanges and P2P markets." />
</svelte:head>

<main class="wrap flex flex-col gap-8 pt-6 md:gap-12 md:pt-10">
	<AdBanner slot="banner-home-top" />
	<section class="flex flex-col gap-5">
		<p class="label flex items-center gap-2 !text-[10px] text-muted md:!text-[11px]">
			<span class="h-1.5 w-1.5 rounded-full bg-accent"></span>Live · {meta.flag} {meta.country} · updated {ago(b.stats.updatedAt)}
		</p>
		<div class="flex flex-wrap items-end justify-between gap-6">
			<h1 class="max-w-4xl text-[34px] leading-[1.06] tracking-[-0.03em] md:text-[64px] md:leading-[1.02]">
				Today's <span class="text-accent">{coin}</span> to {meta.name.split(' ').pop()} rate
			</h1>
			<p class="max-w-sm text-sm leading-relaxed text-muted md:text-[15px]">
				Compare stablecoin buy and sell prices from {b.providers.length} exchanges and P2P markets in {meta.country}, side by side.
			</p>
		</div>
		{#if coins.length > 1}
			<Chips options={coins} value={data.coin} label="Stablecoin" format={displayCoin} href={(c) => `/?coin=${c}&cur=${data.local}`} />
		{/if}
	</section>

	<section aria-label="Highlights" class="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
		<Kpi label="Average price" value={money(b.stats.avg, data.local)} sub={b.stats.change24h !== null ? `${change(b.stats.change24h)} in 24h` : undefined} tone={b.stats.change24h === null ? undefined : b.stats.change24h >= 0 ? 'up' : 'down'} />
		<Kpi label="Best place to buy" value={money(b.bestBuy?.buy, data.local)} sub={b.bestBuy?.name ?? 'No quotes'} />
		<Kpi label="Best place to sell" value={money(b.bestSell?.sell, data.local)} sub={b.bestSell?.name ?? 'No quotes'} />
		<Kpi label="Average spread" value={money(b.stats.buy && b.stats.sell ? b.stats.buy - b.stats.sell : null, data.local)} sub="Buy minus sell" />
		<Kpi label={b.reference.label} value={money(b.reference.rate, data.local)} sub="Reference for the dollar" />
		<Kpi label="Premium" value={pct(b.premium)} sub="Above the {b.reference.short} rate" />
	</section>

	<div class="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
		<ProviderTable rows={b.providers} local={data.local} coin={data.coin} title="{coin} prices by exchange" />
		<div class="flex flex-col gap-6">
			<section class="card p-4 md:p-6" aria-labelledby="ch-h">
				<div class="mb-4 flex items-start justify-between gap-3">
					<div>
						<h2 id="ch-h" class="text-lg">Last 30 days</h2>
						<p class="mt-1 text-xs text-muted">Daily market rate · {coin}/{data.local}</p>
					</div>
					<a href="/charts?coin={data.coin}&cur={data.local}" class="btn btn-sm">Charts <Icon name="arrow" size={12} /></a>
				</div>
				<RateChart {dates} height={200} format={(n) => money(n, data.local, 0)} label="{coin} to {data.local}, last 30 days" series={[{ label: 'Market rate', color: 'var(--chart-buy)', values: closes }, { label: b.reference.label, color: 'var(--chart-ref)', values: ref, dashed: true }]} />
				<div class="mt-4"><Legend items={[{ label: 'Market rate', color: 'var(--chart-buy)' }, { label: b.reference.label, color: 'var(--chart-ref)', dashed: true }]} /></div>
			</section>
			<section class="card flex flex-col gap-3 p-4 md:p-6">
				<h2 class="text-lg">Convert {coin}</h2>
				<p class="text-sm text-muted">See exactly how much you'd get from each exchange for your amount.</p>
				<a href="/converter?coin={data.coin}&cur={data.local}" class="btn btn-cta self-start">Open converter <Icon name="arrow" size={12} /></a>
			</section>
		</div>
	</div>

	<Faq items={faq} />

	{#if data.posts.length}
		<section aria-labelledby="blog-h" class="flex flex-col gap-5">
			<div class="flex items-end justify-between gap-4">
				<div><p class="label !text-[10px] text-muted">Journal</p><h2 id="blog-h" class="mt-2 text-[26px] md:text-4xl">Latest <span class="text-accent">stablecoin</span> news</h2></div>
				<a href="/blog" class="btn btn-sm">All posts</a>
			</div>
			<div class="grid gap-6 md:grid-cols-3">
				{#each data.posts as p (p.slug)}<PostCard post={p} />{/each}
			</div>
		</section>
	{/if}

	<AdBanner slot="banner-home-bottom" />

	<p class="text-xs leading-relaxed text-muted">Rates from Monierate. Prices are indicative and may change before you trade. For information only, not financial advice.</p>
</main>
