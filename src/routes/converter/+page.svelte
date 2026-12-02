<script lang="ts">
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import AdBanner from '#lib/components/AdBanner.svelte';
	import Converter from '#lib/components/Converter.svelte';
	import { displayCoin } from '#lib/coins.ts';
	import { currencyMeta } from '#lib/currencies.ts';
	import { slugFor } from '#lib/convert.ts';
	import { money } from '#lib/format.ts';

	let { data } = $props();
	const coins = $derived(data.coverage.coinsByLocal[data.local] ?? [data.coin]);
	const coin = $derived(displayCoin(data.coin));
	const meta = $derived(currencyMeta(data.local));
	const popular = [10, 50, 100, 500, 1000, 5000];
</script>

<svelte:head>
	<title>{coin} to {data.local} converter · Stablerate</title>
	<meta name="description" content="Convert {coin} to {meta.name} and see what every exchange pays for your amount." />
</svelte:head>

<Breadcrumbs items={[['Home', '/'], ['Converter']]} />
<main class="wrap flex flex-col gap-6 pt-2 md:gap-8 md:pt-4">
	<AdBanner slot="banner-converter-top" />
	<div class="flex flex-wrap items-end justify-between gap-6">
		<h1 class="text-[34px] leading-[1.06] tracking-[-0.03em] md:text-[64px] md:leading-[1.02]"><span class="text-accent">{coin}</span> to {meta.name.split(' ').pop()} converter</h1>
		<p class="max-w-sm text-sm leading-relaxed text-muted md:text-[15px]">Enter an amount to see exactly what each exchange in {meta.country} would pay, before fees.</p>
	</div>
	<div class="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(300px,2fr)]">
		<div class="flex flex-col gap-6">
			{#key `${data.coin}-${data.local}`}<Converter rows={data.board.providers} coin={data.coin} local={data.local} {coins} />{/key}
		</div>
		<aside class="flex flex-col gap-6">
			<section class="card p-4 md:p-6" aria-labelledby="pop-h">
				<h2 id="pop-h" class="text-lg">Popular conversions</h2>
				<ul class="mt-3">
					{#each popular as a (a)}
						<li class="border-t border-line">
							<a href="/converter/{slugFor(a, data.coin, data.local)}" class="flex justify-between gap-3 py-3 text-sm hover:text-accent-fg">
								<span>{a.toLocaleString('en-US')} {coin} to {data.local}</span>
								<span class="num text-muted">{money(data.board.bestSell?.sell ? a * data.board.bestSell.sell : null, data.local, 0)}</span>
							</a>
						</li>
					{/each}
				</ul>
			</section>
			<section class="card p-4 md:p-6" aria-labelledby="oc-h">
				<h2 id="oc-h" class="text-lg">Other currencies</h2>
				<div class="mt-3 flex flex-wrap gap-2">
					{#each data.coverage.locals as l (l)}
						<a href="/converter?cur={l}" class="btn btn-sm {l === data.local ? 'btn-on' : ''}">{currencyMeta(l).flag} {l}</a>
					{/each}
				</div>
			</section>
		</aside>
	</div>
	<AdBanner slot="banner-converter-bottom" />
	<p class="text-xs leading-relaxed text-muted">Rates from Monierate. Amounts are estimates before exchange and payment fees. For information only, not financial advice.</p>
</main>
