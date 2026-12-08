<script lang="ts">
	// The converter card from the Converter boards: Amount · From · swap · To,
	// then "<amount> <from> equals". Any two currencies Monierate or CoinGecko
	// prices: the exchanges' average where exchanges quote the pair, Monierate's
	// market rate otherwise (with CoinGecko's dollar price for a coin Monierate
	// doesn't price), CoinGecko's alone where Monierate has nothing. Wherever
	// CoinGecko prices the pair too, "Both sources" shows its price beside the
	// main one. Picking a currency calls `onpair`; the page switches in place.
	import Dropdown, { type DropdownGroup } from './Dropdown.svelte';
	import Icon from './Icon.svelte';
	import Watermark from './Watermark.svelte';
	import { amountIn, num } from '#lib/format.ts';
	import { currencyLabel, currencyName, isFiat } from '#lib/currencies.ts';
	import type { Conversion, ConvertOptions } from '#lib/server/convert.ts';

	let {
		amount = $bindable(1),
		conv,
		options,
		loading = false,
		onpair
	}: {
		amount?: number;
		conv: Conversion;
		options: ConvertOptions;
		loading?: boolean;
		onpair: (from: string, to: string) => void;
	} = $props();

	const groups = $derived<DropdownGroup[]>(
		[
			{ label: 'Stablecoins', codes: options.coins },
			{ label: 'Markets we track', codes: options.locals },
			{ label: 'Other currencies', codes: options.others },
			{ label: 'Crypto', codes: options.crypto }
		]
			.filter((g) => g.codes.length)
			.map((g) => ({ label: g.label, items: g.codes.map((c) => ({ value: c, label: currencyLabel(c), sub: currencyName(c), icon: c })) }))
	);

	// svelte-ignore state_referenced_locally
	let text = $state(amount.toLocaleString('en-US', { maximumFractionDigits: 8 }));
	let typed = amount; // the last amount that came from the box (not reactive)
	$effect(() => {
		const n = Number(text.replace(/,/g, ''));
		if (isFinite(n) && n > 0) amount = typed = n;
	});
	// A new amount from outside (a conversion-table link) shows in the box.
	$effect(() => {
		if (amount !== typed) {
			typed = amount;
			text = amount.toLocaleString('en-US', { maximumFractionDigits: 8 });
		}
	});

	const f = $derived(conv.from);
	const t = $derived(conv.to);
	const result = $derived(conv.rate !== null ? amount * conv.rate : null);
	const shown = (v: number | null) => (isFiat(t) ? amountIn(v, t) : v === null ? '—' : num(v, v >= 1 ? 2 : undefined));
	// Coins priced with CoinGecko's dollar price inside Monierate's rate: "DAI price from CoinGecko".
	const cgNote = $derived(conv.cgSides.length ? `${conv.cgSides.map(currencyLabel).join(' and ')} price from CoinGecko` : '');
	const mrLabel = $derived(
		(conv.source === 'exchanges' ? `Average of ${conv.exchanges?.board.providers.length ?? 0} exchange${conv.exchanges?.board.providers.length === 1 ? '' : 's'}` : conv.source === 'parallel' ? 'Parallel market' : 'Mid-market rate') + (cgNote ? `, ${cgNote}` : '')
	);
	const altResult = $derived(conv.alt && conv.rate !== null ? amount * conv.alt.rate : null);
	const altDiff = $derived(conv.alt && conv.rate ? (conv.alt.rate / conv.rate - 1) * 100 : null);
	const time = $derived(conv.updatedAt ? new Date(conv.updatedAt).toISOString().slice(11, 16) : null);
	const ex = $derived(conv.exchanges);
	const count = $derived(ex?.board.providers.length ?? 0);
	// Where to compare exchanges for this pair: the pair itself, or the dollar stablecoin in the local currency on either side.
	const tracked = $derived([f, t].find((c) => options.locals.includes(c)) ?? null);
	const ratesLink = $derived(ex && options.locals.includes(ex.local) ? { coin: ex.coin, local: ex.local } : tracked ? { coin: options.coins.includes(f) ? f : options.coins.includes(t) ? t : 'USDT', local: tracked } : null);
</script>

<section class="card px-4 py-5 md:p-7" aria-label="Converter">
	<div class="flex flex-col gap-3 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_44px_minmax(0,1fr)] md:items-end">
		<label class="flex flex-col gap-1.5">
			<span class="label text-[9px]! text-muted">Amount</span>
			<span class="field h-13! bg-bg!"><input bind:value={text} inputmode="decimal" aria-label="Amount" class="num text-lg!" /></span>
		</label>
		<Dropdown variant="tall" label="From" showLabel value={f} {groups} images={options.images} search searchPlaceholder="Search currency or coin" onpick={(c) => onpair(c, c === t ? f : t)} />
		<!-- On md the row aligns to the bottom; mb-1 lifts the 44px button to the middle of the 52px fields. -->
		<button type="button" class="btn h-11! w-11! self-center px-0! md:mb-1 md:self-end" aria-label="Swap currencies" onclick={() => onpair(t, f)}><Icon name="swap" size={16} /></button>
		<Dropdown variant="tall" label="To" showLabel value={t} {groups} images={options.images} search searchPlaceholder="Search currency or coin" onpick={(c) => onpair(c === f ? t : f, c)} />
	</div>
	<div data-nosnippet class="mt-7 transition-opacity {loading ? 'opacity-40' : ''}" aria-busy={loading} aria-live="polite">
		<p class="text-[13px] text-muted">{num(amount, Number.isInteger(amount) ? 0 : undefined)} {currencyLabel(f)} equals</p>
		<p class="num mt-1.5 text-[length:clamp(40px,calc(32.989px_+_1.798vw),56px)] leading-[1.05] tracking-[-0.03em] break-words">
			{shown(result)}
			<span class="text-xl text-muted">{currencyLabel(t)}</span>
		</p>
		{#if conv.rate === null}
			<p class="mt-2.5 text-[13px]">No rate for {currencyLabel(f)} to {currencyLabel(t)} right now. Try another pair.</p>
		{:else}
			<p class="mt-2.5 text-[13px]">
				{#if conv.source === 'exchanges'}Market rate · average of {count} exchange{count === 1 ? '' : 's'}{:else if conv.source === 'parallel'}Market rate · Monierate parallel market{:else if conv.source === 'coingecko'}Market rate · CoinGecko{:else}Mid-market rate · Monierate{/if}{#if cgNote}{' '}· {cgNote}{/if}{#if time}{' '}at {time} UTC{/if}
			</p>
			<p class="num label mt-2 text-[10px]! tracking-[0.06em]! text-muted">1 {currencyLabel(f)} = {amountIn(conv.rate, t)} · 1 {currencyLabel(t)} = {amountIn(1 / conv.rate, f)}</p>
			{#if conv.alt && altResult !== null}
				<!-- Both sources (canvas: Converter boards): Monierate's price, the number above, and CoinGecko's -->
				<div class="mt-4 rounded-xl border border-line md:max-w-130">
					<p class="label px-4 pt-3 text-[9px]! text-muted">Both sources</p>
					<div class="flex items-center justify-between gap-3 px-4 py-2.5">
						<span class="flex min-w-0 flex-col gap-0.5"><span class="text-[13px]">Monierate</span><span class="text-[11px] text-muted">{mrLabel}</span></span>
						<span class="num text-[15px] whitespace-nowrap">{shown(result)}</span>
					</div>
					<div class="flex items-center justify-between gap-3 border-t border-line-soft px-4 py-2.5">
						<span class="flex min-w-0 flex-col gap-0.5"><span class="text-[13px]">CoinGecko</span><span class="text-[11px] text-muted">Global average price</span></span>
						<span class="flex flex-col items-end gap-0.5">
							<span class="num text-[15px] whitespace-nowrap">{shown(altResult)}</span>
							{#if altDiff !== null}<span class="num text-[11px] text-muted">{Math.abs(altDiff) < 0.05 ? 'Same' : `${Math.abs(altDiff).toFixed(1)}% ${altDiff > 0 ? 'higher' : 'lower'}`}</span>{/if}
						</span>
					</div>
				</div>
			{/if}
		{/if}
		<p class="mt-3.5 max-w-160 text-xs leading-[1.6] text-muted">
			{#if conv.source === 'exchanges'}This is the average of what the exchanges we track are quoting right now. You will not get this exact rate: each platform sets its own price and may charge fees.{:else if conv.source === 'coingecko'}This is CoinGecko's price, converted through the US dollar: Monierate doesn't price this pair right now. It's a guide: banks, exchanges and money transfer services set their own prices and fees.{:else}This is Monierate's market rate{conv.source === 'parallel' ? ', using the parallel (street) rate where there is one' : ''}, converted through the US dollar{cgNote ? `, with the ${conv.cgSides.map(currencyLabel).join(' and ')} dollar price from CoinGecko` : ''}. It's a guide: banks, exchanges and money transfer services set their own prices and fees.{/if}
		</p>
		{#if ratesLink}
			<a href="/{ratesLink.coin}-{ratesLink.local}" class="mt-3.5 inline-flex items-center gap-1.5 text-[13px] text-accent-fg underline">See every {currencyLabel(ratesLink.coin)}/{ratesLink.local} rate on exchanges <Icon name="arrow" size={12} /></a>
		{/if}
		<div class="mt-4 flex justify-end"><Watermark size={18} /></div>
	</div>
</section>
