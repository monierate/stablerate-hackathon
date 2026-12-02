<script lang="ts">
	import { untrack } from 'svelte';
	import type { ProviderRow } from '#lib/types.ts';
	import { payouts, slugFor, type Direction } from '#lib/convert.ts';
	import { money, num, signed } from '#lib/format.ts';
	import { displayCoin } from '#lib/coins.ts';
	import { currencyMeta } from '#lib/currencies.ts';
	import ProviderIcon from './ProviderIcon.svelte';
	import Icon from './Icon.svelte';
	import Empty from './Empty.svelte';

	let {
		rows,
		coin,
		local,
		coins,
		amount: initialAmount = 1000,
		dir: initialDir = 'sell'
	}: { rows: ProviderRow[]; coin: string; local: string; coins: string[]; amount?: number; dir?: Direction } = $props();

	// Seeded once from the props; the parent remounts this component for a new conversion.
	let amountText = $state(untrack(() => String(initialAmount)));
	let dir = $state<Direction>(untrack(() => initialDir));
	const amount = $derived(Math.max(0, Number(amountText.replace(/,/g, '')) || 0));
	const list = $derived(payouts(rows, amount, dir));
	const fromCode = $derived(dir === 'sell' ? displayCoin(coin) : local);
	const toCode = $derived(dir === 'sell' ? local : displayCoin(coin));
	const fmtOut = (n: number) => (dir === 'sell' ? money(n, local) : `${num(n, 2)} ${displayCoin(coin)}`);
	const fmtDiff = (n: number) => (dir === 'sell' ? signed(n, local) : `${n < 0 ? '−' : '+'}${num(Math.abs(n), 2)} ${displayCoin(coin)}`);
	const meta = $derived(currencyMeta(local));
</script>

<section class="card p-4 md:p-6" aria-labelledby="cv-h">
	<h2 id="cv-h" class="sr-only">Converter</h2>
	<div class="grid grid-cols-[minmax(0,1fr)] items-end gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
		<label class="flex flex-col gap-2">
			<span class="label !text-[10px] text-muted">You {dir === 'sell' ? 'sell' : 'pay'}</span>
			<span class="field !h-14">
				<input inputmode="decimal" class="num !text-2xl" bind:value={amountText} aria-label="Amount in {fromCode}" />
				{#if dir === 'sell' && coins.length > 1}
					<select class="!w-[72px] shrink-0 font-mono !text-sm" aria-label="Stablecoin" value={coin} onchange={(e) => (location.href = `/converter?coin=${(e.currentTarget as HTMLSelectElement).value}&cur=${local}`)}>
						{#each coins as c (c)}<option value={c}>{displayCoin(c)}</option>{/each}
					</select>
				{:else}
					<span class="font-mono text-sm">{fromCode}</span>
				{/if}
			</span>
		</label>
		<button type="button" class="btn !h-14 !w-14 self-end justify-self-center !px-0" aria-label="Swap direction" onclick={() => (dir = dir === 'sell' ? 'buy' : 'sell')}><Icon name="swap" /></button>
		<div class="flex flex-col gap-2">
			<span class="label !text-[10px] text-muted">You get, at the best rate</span>
			<span class="field !h-14 justify-between"><span class="num truncate text-2xl">{list[0] ? fmtOut(list[0].out) : '—'}</span><span class="font-mono text-sm">{toCode}</span></span>
		</div>
	</div>
	<p class="mt-3 text-xs text-muted">
		{dir === 'sell' ? `Selling ${displayCoin(coin)} for ${meta.name}` : `Buying ${displayCoin(coin)} with ${meta.name}`} · prices from {rows.length} exchanges · fees not included
	</p>
	<div class="mt-4 flex flex-wrap gap-2">
		<a class="btn btn-sm" href="/converter/{dir === 'sell' ? slugFor(amount || 1, coin, local) : slugFor(amount || 1, local, coin)}">Share this conversion <Icon name="arrow" size={12} /></a>
	</div>
</section>

<section class="card overflow-hidden" aria-labelledby="best-h">
	<div class="px-4 pt-4 md:px-6 md:pt-5">
		<h2 id="best-h" class="text-lg md:text-xl">Best places to {dir === 'sell' ? `sell ${num(amount, amount % 1 ? 2 : 0)} ${displayCoin(coin)}` : `buy ${displayCoin(coin)} with ${money(amount, local, 0)}`}</h2>
		<p class="mt-1 text-xs text-muted">Ranked by what you receive. Difference is against the best offer.</p>
	</div>
	{#if !list.length}
		<Empty>No exchange is quoting this pair right now.</Empty>
	{:else}
		<ul class="mt-3">
			{#each list as x, i (x.row.code)}
				<li class="border-t border-line">
					<a href="/exchanges/{x.row.code}?coin={coin}&cur={local}" class="grid grid-cols-[20px_32px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 hover:bg-surface-2 md:px-6">
						<span class="num text-xs text-muted">{i + 1}</span>
						<ProviderIcon src={x.row.icon} name={x.row.name} />
						<span class="min-w-0"><span class="block truncate">{x.row.name}</span><span class="num text-xs text-muted">Rate {money(x.rate, local)}</span></span>
						<span class="num text-right">
							<span class="block">{fmtOut(x.out)}</span>
							<span class="block text-xs {i === 0 ? 'text-accent-fg' : 'text-muted'}">{i === 0 ? 'Best offer' : fmtDiff(x.diff)}</span>
						</span>
					</a>
				</li>
			{/each}
		</ul>
	{/if}
</section>
