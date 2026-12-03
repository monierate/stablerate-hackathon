<script lang="ts">
	// Converter, as on the Converter / Converter-mobile boards.
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import AdBanner from '#lib/components/AdBanner.svelte';
	import ConverterCard from '#lib/components/ConverterCard.svelte';
	import ConverterLists from '#lib/components/ConverterLists.svelte';
	import ProviderIcon from '#lib/components/ProviderIcon.svelte';
	import { displayCoin } from '#lib/coins.ts';
	import { payouts, slugFor } from '#lib/convert.ts';
	import { money } from '#lib/format.ts';

	let { data } = $props();
	const b = $derived(data.board);
	const coins = $derived(Object.keys(data.coverage.localsByCoin));
	let amount = $state(1);
	const best = $derived(payouts(b.providers, amount, 'sell').slice(0, 3));
</script>

<svelte:head>
	<title>Stablecoin converter · Stablerate</title>
	<meta name="description" content="Convert USDT, USDC and other stablecoins to your local currency at the live market rate, then see what each exchange would actually pay you." />
</svelte:head>

<Breadcrumbs items={[['Home', '/'], ['Converter']]} />
<div class="wrap pt-2"><AdBanner slot="banner-converter-top" /></div>

<main class="mx-auto flex max-w-[1104px] flex-col gap-4 px-4 pt-4 md:gap-6 md:px-8 md:pt-12">
	<div>
		<h1 class="text-[34px] leading-[1.06] tracking-[-0.03em] md:text-[56px]">Stablecoin <span class="text-accent">converter</span></h1>
		<p class="mt-3.5 max-w-[620px] text-sm leading-normal text-muted md:text-base">Convert USDT, USDC and other stablecoins to your local currency at the live market rate, then see what each exchange would actually pay you.</p>
	</div>

	<ConverterCard bind:amount coin={data.coin} local={data.local} dir="sell" {coins} locals={data.coverage.locals} avg={b.stats.avg} count={b.providers.length} updatedAt={b.stats.updatedAt} />

	<section class="card overflow-hidden" aria-labelledby="best-h">
		<div class="flex items-center justify-between px-4 py-[18px] md:px-5">
			<h2 id="best-h" class="text-lg">Best places to convert right now</h2>
			<a href="/converter/{slugFor(amount, data.coin, data.local)}" class="text-[13px] text-accent-fg underline">All exchanges</a>
		</div>
		{#each best as p, i (p.row.code)}
			<a href="/exchanges/{p.row.code}?coin={data.coin}&cur={data.local}" class="num flex items-center gap-3 border-t border-line px-4 py-3.5 hover:bg-surface-2 md:px-5">
				<span class="label w-4 !text-[10px] text-muted">{i + 1}</span>
				<ProviderIcon src={p.row.icon} name={p.row.name} size={28} />
				<span class="flex-1 text-sm">{p.row.name}</span>
				<span class="text-sm">{money(p.out, data.local)}</span>
			</a>
		{:else}
			<p class="border-t border-line px-5 py-4 text-sm text-muted">No exchange is quoting {displayCoin(data.coin)}/{data.local} right now.</p>
		{/each}
	</section>

	<ConverterLists popular={data.popular} locals={data.coverage.locals} {coins} byCoin={data.coverage.localsByCoin} allCurrencies />
</main>

<div class="wrap mt-12"><AdBanner slot="banner-converter-bottom" /></div>
