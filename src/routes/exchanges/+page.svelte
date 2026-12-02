<script lang="ts">
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import Chips from '#lib/components/Chips.svelte';
	import ProviderTable from '#lib/components/ProviderTable.svelte';
	import { displayCoin } from '#lib/coins.ts';
	import { currencyMeta } from '#lib/currencies.ts';

	let { data } = $props();
	const meta = $derived(currencyMeta(data.local));
	const coins = $derived(data.coverage.coinsByLocal[data.local] ?? [data.coin]);
</script>

<svelte:head>
	<title>Stablecoin exchanges in {meta.country} · Stablerate</title>
	<meta name="description" content="Every exchange and P2P market quoting stablecoins in {meta.country}, with live buy and sell prices." />
</svelte:head>

<Breadcrumbs items={[['Home', '/'], ['Exchanges']]} />
<main class="wrap flex flex-col gap-6 pt-2 md:gap-8 md:pt-4">
	<div class="flex flex-wrap items-end justify-between gap-6">
		<h1 class="text-[34px] leading-[1.06] tracking-[-0.03em] md:text-[64px] md:leading-[1.02]">Exchanges in <span class="text-accent">{meta.country}</span></h1>
		<p class="max-w-sm text-sm leading-relaxed text-muted md:text-[15px]">Every exchange, P2P market and fintech app Monierate tracks for stablecoins in {meta.country}. Open one to see its history and profile.</p>
	</div>
	{#if coins.length > 1}
		<Chips options={coins} value={data.coin} label="Stablecoin" format={displayCoin} href={(c) => `/exchanges?coin=${c}&cur=${data.local}`} />
	{/if}
	<ProviderTable rows={data.board.providers} local={data.local} coin={data.coin} title="{displayCoin(data.coin)}/{data.local} exchanges" />
	<p class="text-xs leading-relaxed text-muted">Rates and exchange profiles from Monierate. Stablerate is not affiliated with these exchanges. For information only, not financial advice.</p>
</main>
