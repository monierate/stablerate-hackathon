<script lang="ts">
	// "Popular conversions" and "All currencies" cards from the Converter boards.
	import { slugFor } from '#lib/convert.ts';
	import { coinName, displayCoin } from '#lib/coins.ts';
	import { currencyTitle } from '#lib/currencies.ts';

	let {
		popular,
		locals,
		coins,
		byCoin = {},
		allCurrencies = false
	}: { popular: { from: string; to: string }[]; locals: string[]; coins: string[]; byCoin?: Record<string, string[]>; allCurrencies?: boolean } = $props();

	const isCoin = (c: string) => coins.includes(c);
	const label = (c: string) => (isCoin(c) ? displayCoin(c) : c);
	const name = (c: string) => (isCoin(c) ? coinName(c) : currencyTitle(c));
	/** The stablecoin to convert from: USDT where it is quoted, else whichever is. */
	const base = (local: string) => (byCoin.USDT?.includes(local) ? 'USDT' : (coins.find((c) => byCoin[c]?.includes(local)) ?? 'USDT'));
</script>

<section class="card px-4 py-4.5 md:px-6" aria-labelledby="pop-h">
	<h2 id="pop-h" class="mb-3 text-lg">Popular conversions</h2>
	<div class="grid grid-cols-1 gap-x-6 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
		{#each popular as p (p.from + p.to)}
			<a href="/converter/{slugFor(1, p.from, p.to)}" class="flex items-center justify-between gap-3 border-t border-line-soft py-3 text-[13px] hover:text-accent-fg">
				<span class="label text-[11px]! tracking-[0.08em]! whitespace-nowrap">{label(p.from)} → {label(p.to)}</span>
				<span class="min-w-0 text-right text-xs leading-snug text-muted">{name(p.to)}</span>
			</a>
		{/each}
	</div>
</section>

{#if allCurrencies}
	<section class="card px-4 py-4.5 md:px-6" aria-labelledby="all-h">
		<h2 id="all-h" class="text-lg">All currencies</h2>
		<p class="mt-1.5 mb-3 text-[13px] text-muted">Every local currency Monierate covers, converted from USDT.</p>
		<div class="grid grid-cols-2 gap-x-6 lg:grid-cols-3 xl:grid-cols-4">
			{#each locals as c (c)}
				<a href="/converter/{slugFor(1, base(c), c)}" class="flex min-w-0 items-center gap-2.5 border-t border-line-soft py-2.75 text-[13px] hover:text-accent-fg">
					<span class="label w-9 shrink-0 text-[11px]! tracking-[0.08em]!">{c}</span>
					<span class="min-w-0 leading-snug text-muted">{name(c)}</span>
				</a>
			{/each}
		</div>
	</section>
{/if}
