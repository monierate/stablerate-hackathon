<script lang="ts">
	// The converter card from the Converter boards: Amount · From · swap · To,
	// then "<amount> <from> equals" at the market rate. Changing From or To opens
	// that conversion's page; the amount updates in place.
	import { goto, replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import { slugFor } from '#lib/convert.ts';
	import { money, num } from '#lib/format.ts';
	import { coinName, displayCoin } from '#lib/coins.ts';
	import { currencyMeta, currencyTitle } from '#lib/currencies.ts';
	import Icon from './Icon.svelte';

	let {
		amount = $bindable(1),
		coin,
		local,
		dir,
		coins,
		locals,
		avg,
		count,
		updatedAt,
		syncUrl = false
	}: {
		amount?: number;
		coin: string;
		local: string;
		dir: 'sell' | 'buy'; // sell: coin → local, buy: local → coin
		coins: string[]; // every stablecoin Monierate quotes
		locals: string[];
		avg: number | null;
		count: number;
		updatedAt: string | null;
		syncUrl?: boolean; // keep /converter/<amount>-<from>-to-<to> in step with the amount
	} = $props();

	const from = $derived(dir === 'sell' ? coin : local);
	const to = $derived(dir === 'sell' ? local : coin);
	const isCoin = (c: string) => coins.includes(c);
	const label = (c: string) => (isCoin(c) ? displayCoin(c) : c);
	const name = (c: string) => (isCoin(c) ? coinName(c) : currencyTitle(c));

	// svelte-ignore state_referenced_locally
	let text = $state(amount.toLocaleString('en-US', { maximumFractionDigits: 8 }));
	$effect(() => {
		const n = Number(text.replace(/,/g, ''));
		if (isFinite(n) && n > 0) amount = n;
	});
	$effect(() => {
		if (!syncUrl) return;
		const slug = slugFor(amount, from, to);
		if (!page.url.pathname.endsWith('/' + slug)) replaceState(`/converter/${slug}`, {});
	});

	function open(f: string, t: string) {
		// A conversion is always one stablecoin and one local currency.
		if (isCoin(f) === isCoin(t)) t = isCoin(f) ? local : coin;
		// Same page with another pair: no new history entry, and the view stays put.
		goto(`/converter/${slugFor(amount, f, t)}`, { replace: true, reset: false });
	}

	const result = $derived(avg ? (dir === 'sell' ? amount * avg : amount / avg) : null);
	const time = $derived(updatedAt ? new Date(updatedAt).toISOString().slice(11, 16) : null);
</script>

{#snippet picker(which: 'From' | 'To', value: string)}
	<label class="flex min-w-0 flex-col gap-1.5">
		<span class="label text-[9px]! text-muted">{which}</span>
		<span class="field relative h-13! cursor-pointer justify-between bg-bg!">
			<span class="flex min-w-0 items-center gap-2.5">
				<span aria-hidden="true" class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2b2f33] text-[9px] font-medium text-white">{isCoin(value) ? label(value).slice(0, 2).toUpperCase() : currencyMeta(value).flag}</span>
				<span class="flex min-w-0 flex-col text-left">
					<span class="text-sm">{label(value)}</span>
					<span class="truncate text-[11px] text-muted">{name(value)}</span>
				</span>
			</span>
			<span class="text-muted" aria-hidden="true"><Icon name="chev" size={12} /></span>
			<select
				class="absolute inset-0 cursor-pointer opacity-0"
				aria-label="Convert {which.toLowerCase()}"
				{value}
				onchange={(e) => {
					const v = (e.currentTarget as HTMLSelectElement).value;
					which === 'From' ? open(v, to) : open(from, v);
				}}
			>
				<optgroup label="Stablecoins">{#each coins as c (c)}<option value={c}>{label(c)} · {name(c)}</option>{/each}</optgroup>
				<optgroup label="Local currencies">{#each locals as c (c)}<option value={c}>{c} · {name(c)}</option>{/each}</optgroup>
			</select>
		</span>
	</label>
{/snippet}

<section class="card px-4 py-5 md:p-7" aria-label="Converter">
	<div class="flex flex-col gap-3 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_44px_minmax(0,1fr)] md:items-end">
		<label class="flex flex-col gap-1.5">
			<span class="label text-[9px]! text-muted">Amount</span>
			<span class="field h-13! bg-bg!"><input bind:value={text} inputmode="decimal" aria-label="Amount" class="num text-lg!" /></span>
		</label>
		{@render picker('From', from)}
		<button type="button" class="btn h-11! w-11! self-center px-0! md:self-auto" aria-label="Swap currencies" onclick={() => open(to, from)}><Icon name="swap" size={16} /></button>
		{@render picker('To', to)}
	</div>
	<div class="mt-7">
		<p class="text-[13px] text-muted">{num(amount, Number.isInteger(amount) ? 0 : undefined)} {label(from)} equals</p>
		<p class="num mt-1.5 text-[40px] leading-[1.05] tracking-[-0.03em] md:text-[56px]">
			{#if dir === 'sell'}{money(result, local)}{:else}{num(result, 4)}{/if}
			<span class="text-xl text-muted">{label(to)}</span>
		</p>
		<p class="mt-2.5 text-[13px]">Market rate · average of {count} exchange{count === 1 ? '' : 's'}{#if time}{' '}at {time} UTC{/if}</p>
		<p class="num label mt-2 text-[10px]! tracking-[0.06em]! text-muted">1 {label(coin)} = {money(avg, local)} · 1 {local} = {avg ? num(1 / avg, 5) : '—'} {label(coin)}</p>
		<p class="mt-3.5 max-w-160 text-xs leading-[1.6] text-muted">This is the average of what the exchanges we track are quoting right now. You will not get this exact rate: each platform sets its own price and may charge fees.</p>
		<a href="/?coin={coin}&cur={local}" class="mt-3.5 inline-flex items-center gap-1.5 text-[13px] text-accent-fg underline">See every {label(coin)}/{local} rate <Icon name="arrow" size={12} /></a>
	</div>
</section>
