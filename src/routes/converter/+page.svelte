<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import { canonical } from '#lib/seo.ts';
	// Converter, as on the Converter / Converter-mobile boards.
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import AdBanner from '#lib/components/AdBanner.svelte';
	import ConverterCard from '#lib/components/ConverterCard.svelte';
	import ConverterLists from '#lib/components/ConverterLists.svelte';
	import ProviderIcon from '#lib/components/ProviderIcon.svelte';
	import { payouts, slugFor } from '#lib/convert.ts';
	import { money } from '#lib/format.ts';
	import { currencyLabel } from '#lib/currencies.ts';
	import { loader } from '#lib/inplace.ts';
	import { replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import { untrack } from 'svelte';
	import type { Conversion } from '#lib/server/convert.ts';

	let { data } = $props();
	const coins = $derived(Object.keys(data.coverage.localsByCoin));
	let amount = $state(1);

	// Picking currencies switches the card in place (Switching views in design.md):
	// each pair comes from /data/convert, and the address becomes that pair's page
	// without a new history entry, so it can be shared.
	type View = { conv: Conversion };
	let conv = $derived(data.conv);
	const convData = $derived.by(() => {
		const l = loader<View>((key) => {
			const [f, t] = key.split('-');
			return `/data/convert?from=${f}&to=${t}`;
		});
		l.seed(`${data.conv.from}-${data.conv.to}`, { conv: data.conv });
		return l;
	});
	let loading = $state<string | null>(null);
	async function pair(f: string, t: string) {
		const key = `${f}-${t}`;
		loading = key;
		const v = await convData.get(key);
		if (loading !== key) return;
		loading = null;
		if (v) conv = v.conv;
		else location.href = `/converter/${slugFor(amount, f, t)}`;
	}
	// The address follows the pair (and amount) once the visitor changes either.
	// (Only the pair and amount are tracked: reading page state here would make
	// each replaceState re-run the effect, endlessly.)
	let shownPath = page.url.pathname;
	$effect(() => {
		if (conv.from === data.conv.from && conv.to === data.conv.to && amount === 1) return;
		const path = `/converter/${slugFor(amount, conv.from, conv.to)}`;
		if (path === shownPath) return;
		shownPath = path;
		untrack(() => replaceState(path, page.state));
	});
	// The swap is the likeliest next pick: load it ahead.
	$effect(() => convData.preload([`${conv.to}-${conv.from}`]));

	const ex = $derived(conv.exchanges);
	const best = $derived(ex ? payouts(ex.board.providers, amount, ex.dir).slice(0, 3) : []);
</script>

<Seo title="Stablecoin converter: USDT, USDC to any currency · Stablerate" description="Convert USDT, USDC and other stablecoins to naira, cedi, shilling, rand and 50+ currencies at the live market rate, then see what each exchange would actually pay you." canonical={canonical('/converter')} image="/og-images/converter.jpg" />

<Breadcrumbs items={[['Home', '/'], ['Converter']]} />
<div class="wrap pt-2"><AdBanner slot="banner-converter-top" /></div>

<main class="mx-auto flex max-w-276 flex-col gap-4 px-4 pt-4 md:gap-6 md:px-8 md:pt-12">
	<div>
		<h1 class="text-[length:clamp(34px,calc(24.36px_+_2.472vw),56px)] leading-[1.06] tracking-[-0.01em]">Stablecoin <span class="text-accent">converter</span></h1>
		<p class="mt-3.5 max-w-155 text-sm leading-normal text-muted md:text-base">Convert USDT, USDC and other stablecoins to your local currency at the live market rate, then see what each exchange would actually pay you.</p>
	</div>

	<ConverterCard bind:amount {conv} options={data.options} loading={!!loading} onpair={pair} />

	{#if ex}
		<section class="card overflow-hidden transition-opacity {loading ? 'opacity-40' : ''}" aria-labelledby="best-h">
			<div class="flex items-center justify-between px-4 py-4.5 md:px-5">
				<h2 id="best-h" class="text-lg">Best places to convert right now</h2>
				<a href="/converter/{slugFor(amount, conv.from, conv.to)}" class="text-[13px] text-accent-fg underline">All exchanges</a>
			</div>
			{#each best as p, i (p.row.code)}
				<a href="/exchanges/{p.row.code}?cur={ex.local}" data-coin={ex.coin} class="num flex items-center gap-3 border-t border-line-soft px-4 py-3.5 hover:bg-surface-2 md:px-5">
					<span class="label w-4 text-[10px]! text-muted">{i + 1}</span>
					<ProviderIcon src={p.row.icon} name={p.row.name} size={28} />
					<span class="flex-1 text-sm">{p.row.name}</span>
					<span class="text-sm">{ex.dir === 'sell' ? money(p.out, ex.local) : `${p.out.toFixed(4)} ${currencyLabel(ex.coin)}`}</span>
				</a>
			{:else}
				<p class="border-t border-line-soft px-5 py-4 text-sm text-muted">No exchange is quoting {currencyLabel(ex.coin)}/{ex.local} right now.</p>
			{/each}
		</section>
	{/if}

	<ConverterLists popular={data.popular} locals={data.coverage.locals} {coins} byCoin={data.coverage.localsByCoin} allCurrencies />
</main>

<div class="wrap mt-12"><AdBanner slot="banner-converter-bottom" /></div>
