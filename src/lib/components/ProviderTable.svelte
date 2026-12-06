<script lang="ts">
	import Dropdown from './Dropdown.svelte';
	import type { ProviderRow } from '#lib/types.ts';
	import { money, signed, ago } from '#lib/format.ts';
	import ProviderIcon from './ProviderIcon.svelte';
	import Chips from './Chips.svelte';
	import Empty from './Empty.svelte';

	let { rows, local, coin, title = 'All exchanges' }: { rows: ProviderRow[]; local: string; coin: string; title?: string } = $props();

	type Sort = 'Best to buy' | 'Best to sell' | 'Lowest spread' | 'A–Z';
	const sorts: Sort[] = ['Best to buy', 'Best to sell', 'Lowest spread', 'A–Z'];
	let sort = $state<Sort>('Best to buy');
	let kind = $state('All');
	const kinds = $derived(['All', ...new Set(rows.map((r) => r.kind))]);

	const bestBuy = $derived(Math.min(...rows.filter((r) => r.buy).map((r) => r.buy!)));
	const bestSell = $derived(Math.max(...rows.filter((r) => r.sell).map((r) => r.sell!)));
	const shown = $derived.by(() => {
		const list = rows.filter((r) => kind === 'All' || r.kind === kind);
		const by: Record<Sort, (a: ProviderRow, b: ProviderRow) => number> = {
			'Best to buy': (a, b) => (a.buy ?? Infinity) - (b.buy ?? Infinity),
			'Best to sell': (a, b) => (b.sell ?? -Infinity) - (a.sell ?? -Infinity),
			'Lowest spread': (a, b) => (a.spread ?? Infinity) - (b.spread ?? Infinity),
			'A–Z': (a, b) => a.name.localeCompare(b.name)
		};
		return [...list].sort(by[sort]);
	});
	const now = Date.now();
	const href = (code: string) => `/exchanges/${code}?cur=${local}`;
</script>

<section class="card overflow-hidden" aria-labelledby="pt-h">
	<div class="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 md:px-6 md:pt-5">
		<h2 id="pt-h" class="text-lg md:text-xl">{title} <span class="text-sm text-muted">· {shown.length}</span></h2>
		<Dropdown variant="compact" align="right" label="Sort" value={sort} groups={[{ items: sorts.map((x) => ({ value: x, label: `Sort: ${x}` })) }]} onpick={(v) => (sort = v as typeof sort)} />
	</div>
	{#if kinds.length > 2}
		<div class="px-4 pt-3 md:px-6"><Chips options={kinds} value={kind} label="Exchange type" onpick={(v) => (kind = v)} small /></div>
	{/if}

	{#if !shown.length}
		<Empty>No exchange is quoting this pair right now.</Empty>
	{:else}
		<!-- desktop -->
		<div class="mt-3 hidden overflow-x-auto md:block">
			<table class="num w-full text-sm">
				<thead>
					<tr class="label text-[10px]! text-muted">
						<th scope="col" class="px-6 py-2.5 text-left font-medium">Exchange</th>
						<th scope="col" class="px-3 py-2.5 text-right font-medium">Buy price</th>
						<th scope="col" class="px-3 py-2.5 text-right font-medium">vs best buy</th>
						<th scope="col" class="px-3 py-2.5 text-right font-medium">Sell price</th>
						<th scope="col" class="px-3 py-2.5 text-right font-medium">vs best sell</th>
						<th scope="col" class="px-3 py-2.5 text-right font-medium">Spread</th>
						<th scope="col" class="px-6 py-2.5 text-right font-medium">Updated</th>
					</tr>
				</thead>
				<tbody>
					{#each shown as r (r.code)}
						<tr class="border-t border-line-soft hover:bg-surface-2">
							<td class="px-6 py-3">
								<a href={href(r.code)} data-coin={coin} class="flex items-center gap-3">
									<ProviderIcon src={r.icon} name={r.name} />
									<span class="flex flex-col"><span>{r.name}</span><span class="text-xs text-muted">{r.kind}</span></span>
								</a>
							</td>
							<td class="px-3 py-3 text-right">{money(r.buy, local)}{#if r.buy === bestBuy}<span class="tag ml-2 text-accent-fg!">Best</span>{/if}</td>
							<td class="px-3 py-3 text-right text-muted">{r.buy && r.buy !== bestBuy ? signed(r.buy - bestBuy, local) : '—'}</td>
							<td class="px-3 py-3 text-right">{money(r.sell, local)}{#if r.sell === bestSell}<span class="tag ml-2 text-accent-fg!">Best</span>{/if}</td>
							<td class="px-3 py-3 text-right text-muted">{r.sell && r.sell !== bestSell ? signed(r.sell - bestSell, local) : '—'}</td>
							<td class="px-3 py-3 text-right">{money(r.spread, local)}</td>
							<td class="px-6 py-3 text-right text-muted">{ago(r.updated, now)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<!-- mobile -->
		<ul class="mt-3 md:hidden">
			{#each shown as r (r.code)}
				<li class="border-t border-line-soft">
					<a href={href(r.code)} data-coin={coin} class="grid grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
						<ProviderIcon src={r.icon} name={r.name} />
						<span class="min-w-0"><span class="block truncate text-[15px]">{r.name}</span><span class="text-xs text-muted">{r.kind} · {ago(r.updated, now)}</span></span>
						<span class="num text-right text-sm">
							<span class="block"><span class="mr-1 text-[11px] text-muted">Buy</span>{money(r.buy, local)}</span>
							<span class="block"><span class="mr-1 text-[11px] text-muted">Sell</span>{money(r.sell, local)}</span>
						</span>
					</a>
				</li>
			{/each}
		</ul>
	{/if}
</section>
