<script lang="ts" module>
	export type Sort = 'buy' | 'sell' | 'spread' | 'name';
	export const SORTS: { id: Sort; label: string }[] = [
		{ id: 'buy', label: 'Best to buy' },
		{ id: 'sell', label: 'Best to sell' },
		{ id: 'spread', label: 'Lowest spread' },
		{ id: 'name', label: 'A–Z' }
	];
</script>

<script lang="ts">
	// The homepage rates table, as laid out in the approved homepage design:
	// coin filter bar, alert · # · exchange · buy · sell · spread · updated ·
	// last 7 days, then pagination.
	import type { HomeRow } from '#lib/types.ts';
	import { money, change, ago } from '#lib/format.ts';
	import { displayCoin } from '#lib/coins.ts';
	import ProviderIcon from './ProviderIcon.svelte';
	import Sparkline from './Sparkline.svelte';
	import Icon from './Icon.svelte';
	import Empty from './Empty.svelte';

	let {
		rows,
		local,
		coin,
		coins,
		all,
		sort = $bindable('buy'),
		id = 'rates'
	}: { rows: HomeRow[]; local: string; coin: string; coins: string[]; all: boolean; sort?: Sort; id?: string } = $props();

	let kind = $state('All');
	// Clicking a column header cycles: high to low, low to high, back to default.
	type Col = 'buy' | 'sell' | 'spread' | 'updated';
	let col = $state<{ key: Col; dir: 'hl' | 'lh' } | null>(null);
	function cycle(key: Col) {
		if (col?.key !== key) col = { key, dir: 'hl' };
		else if (col.dir === 'hl') col = { key, dir: 'lh' };
		else col = null;
	}
	const ariaSort = (key: Col) => (col?.key === key ? (col.dir === 'hl' ? 'descending' : 'ascending') : 'none');
	let query = $state('');
	// The first 100 exchanges load at once; the next 100 each time you reach the end, until all are shown.
	const BATCH = 100;
	let count = $state(BATCH);
	let menu = $state(false); // desktop sort menu
	let slid = $state(false); // table scrolled sideways: the exchange column gets an edge
	let panel = $state(false); // mobile filters

	const kinds = $derived(['All', ...new Set(rows.map((r) => r.kind))]);
	const filtered = $derived.by(() => {
		const q = query.trim().toLowerCase();
		const list = rows.filter((r) => (kind === 'All' || r.kind === kind) && (!q || r.name.toLowerCase().includes(q)));
		const by: Record<Sort, (a: HomeRow, b: HomeRow) => number> = {
			buy: (a, b) => (a.buy ?? Infinity) - (b.buy ?? Infinity),
			sell: (a, b) => (b.sell ?? -Infinity) - (a.sell ?? -Infinity),
			spread: (a, b) => (a.spread ?? Infinity) - (b.spread ?? Infinity),
			name: (a, b) => a.name.localeCompare(b.name)
		};
		const sorted = [...list].sort(by[sort]);
		if (!col) return sorted;
		// A column header sort wins over the Filter menu; missing values go last.
		const val = (r: HomeRow) => (col!.key === 'updated' ? Date.parse(r.updated) : r[col!.key]);
		const dir = col.dir === 'hl' ? -1 : 1;
		return sorted.sort((a, b) => {
			const x = val(a), y = val(b);
			if (x === null || Number.isNaN(x)) return y === null || Number.isNaN(y) ? 0 : 1;
			if (y === null || Number.isNaN(y)) return -1;
			return (x - y) * dir;
		});
	});
	const shown = $derived(filtered.slice(0, count));
	$effect(() => {
		// Back to the first batch whenever the filters change.
		kind; query; sort; col; rows;
		count = BATCH;
	});
	// Load the next batch once the end of the list is near or above the bottom of
	// the screen (also after a fast jump past it, e.g. the End key).
	let sentinel = $state<HTMLElement>();
	function more() {
		if (sentinel && sentinel.getBoundingClientRect().top < innerHeight + 400) count += BATCH;
	}
	$effect(() => {
		count; // check again after each batch: the end may still be in view
		if (!sentinel) return;
		requestAnimationFrame(more);
		addEventListener('scroll', more, { passive: true });
		addEventListener('resize', more);
		return () => {
			removeEventListener('scroll', more);
			removeEventListener('resize', more);
		};
	});

	const now = Date.now();
	const href = (r: HomeRow) => `/exchanges/${r.code}?coin=${r.coin}&cur=${local}`;
	const tone = (n: number | null) => (n === null ? 'text-muted' : n >= 0 ? 'text-up' : 'text-down');
	const coinHref = (c: string) => `/?coin=${c}&cur=${local}`;
	const PRO = 'https://pro.monierate.com';
</script>

{#snippet coinChips(cls: string)}
	{#if coins.length > 1}
		{#each ['all', ...coins] as c (c)}
			{@const on = c === 'all' ? all : !all && c === coin}
			<a href={coinHref(c)} data-sveltekit-reset="false" aria-current={on ? 'true' : undefined} class="btn btn-sm shrink-0 font-mono md:text-[11px]! {cls} {on ? 'btn-on' : ''}">{c === 'all' ? 'All' : displayCoin(c)}</a>
		{/each}
	{:else}
		<span class="btn btn-sm btn-on font-mono md:text-[11px]! {cls}">{displayCoin(coin)}</span>
	{/if}
{/snippet}

{#snippet sortHead(key: Col, label: string, cls: string)}
	<button type="button" class="label inline-flex items-center gap-1 font-normal hover:text-fg {col?.key === key ? 'text-fg' : ''} {cls}" onclick={() => cycle(key)} title={col?.key !== key ? 'Sort high to low' : col.dir === 'hl' ? 'Sort low to high' : 'Back to default order'}>
		{label}
		<svg width="8" height="10" viewBox="0 0 8 10" aria-hidden="true" class="shrink-0">
			<path d="M4 0 8 4H0z" fill="currentColor" opacity={col?.key === key && col.dir === 'lh' ? 1 : 0.3} />
			<path d="M4 10 0 6h8z" fill="currentColor" opacity={col?.key === key && col.dir === 'hl' ? 1 : 0.3} />
		</svg>
	</button>
{/snippet}

{#snippet typeSelect(cls: string)}
	<label class="btn btn-sm relative shrink-0 gap-2 font-mono md:text-[11px]! {cls}">
		<span aria-hidden="true">Type: {kind}</span>
		<span class="text-muted" aria-hidden="true"><Icon name="chev" size={10} /></span>
		<select bind:value={kind} aria-label="Exchange type" class="absolute inset-0 cursor-pointer opacity-0">
			{#each kinds as k (k)}<option value={k}>{k}</option>{/each}
		</select>
	</label>
{/snippet}

<section {id} aria-label="Rates table" class="scroll-mt-6">
	<!-- Filter bar (desktop) -->
	<div class="hidden flex-wrap items-center justify-between gap-4 pb-4 md:flex">
		<div role="group" aria-label="Stablecoin" class="flex flex-wrap items-center gap-2">
			{@render coinChips('')}
			<span class="mx-2 h-6 w-px bg-line-strong" aria-hidden="true"></span>
			{@render typeSelect('')}
		</div>
		<div class="flex items-center gap-2">
			<label class="field h-9! w-56">
				<span class="text-muted"><Icon name="search" size={14} /></span>
				<input type="search" bind:value={query} placeholder="Filter exchanges" aria-label="Filter exchanges" class="text-[13px]!" />
			</label>
			<div class="relative">
				<button type="button" class="btn btn-sm gap-2 font-mono md:text-[11px]!" aria-expanded={menu} aria-controls="{id}-sort" onclick={() => (menu = !menu)}>
					<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" /></svg>Filter
				</button>
				{#if menu}
					<div id="{id}-sort" class="card absolute top-11 right-0 z-20 flex w-52 flex-col p-1.5 shadow-lg" role="group" aria-label="Sort">
						<p class="label px-2.5 pt-1.5 pb-1 text-[9px]! text-muted">Sort by</p>
						{#each SORTS as s (s.id)}
							<button type="button" aria-pressed={sort === s.id} class="flex min-h-9 items-center justify-between rounded-md px-2.5 text-left text-sm hover:bg-surface-2" onclick={() => { sort = s.id; col = null; menu = false; }}>
								{s.label}{#if sort === s.id}<Icon name="check" size={14} />{/if}
							</button>
						{/each}
					</div>
				{/if}
			</div>
		</div>
	</div>

	<!-- Filter bar (mobile) -->
	<div class="flex items-center gap-2 md:hidden">
		<div role="group" aria-label="Stablecoin" class="noscroll flex min-w-0 flex-1 gap-2 overflow-x-auto">
			{@render coinChips('h-11!')}
		</div>
		<button type="button" aria-label="Filters" aria-expanded={panel} aria-controls="{id}-panel" class="btn h-11! w-11! shrink-0 px-0! {panel ? 'btn-on' : ''}" onclick={() => (panel = !panel)}>
			<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" /></svg>
		</button>
	</div>
	{#if panel}
		<div id="{id}-panel" class="card mt-3 flex flex-col gap-3 p-3 md:hidden">
			<label class="field"><span class="text-muted"><Icon name="search" size={14} /></span><input type="search" bind:value={query} placeholder="Filter exchanges" aria-label="Filter exchanges" /></label>
			<div class="flex flex-wrap gap-2">
				{@render typeSelect('h-11!')}
				<label class="btn btn-sm relative h-11! gap-2 font-mono">
					<span aria-hidden="true">{SORTS.find((s) => s.id === sort)?.label}</span><span class="text-muted" aria-hidden="true"><Icon name="chev" size={10} /></span>
					<select bind:value={sort} onchange={() => (col = null)} aria-label="Sort" class="absolute inset-0 cursor-pointer opacity-0">
						{#each SORTS as s (s.id)}<option value={s.id}>{s.label}</option>{/each}
					</select>
				</label>
			</div>
		</div>
	{/if}

	{#if !filtered.length}
		<div class="card mt-4 md:mt-0"><Empty>{rows.length ? 'No exchange matches these filters.' : 'No exchange is quoting this pair right now.'}</Empty></div>
	{:else}
		<!-- Table (desktop) -->
		<div class="card hidden overflow-x-auto md:block" onscroll={(e) => (slid = e.currentTarget.scrollLeft > 0)}>
			<table class="num w-full min-w-245 border-collapse text-sm">
				<thead>
					<tr class="label text-[10px]! text-muted">
						<th scope="col" class="w-10 py-4 pl-5 font-normal"><span class="sr-only">Alert</span></th>
						<th scope="col" class="w-8 px-3 py-4 text-left font-normal">#</th>
						<th scope="col" class="sticky left-0 z-1 bg-surface {slid ? 'shadow-[10px_0_10px_-10px_rgb(0_0_0/0.45)]' : ''} px-3 py-4 text-left font-normal">Exchange</th>
						<th scope="col" aria-sort={ariaSort('buy')} class="px-3 py-4 text-right font-normal">{@render sortHead('buy', 'Buy price', 'text-[10px]!')}</th>
						<th scope="col" aria-sort={ariaSort('sell')} class="px-3 py-4 text-right font-normal">{@render sortHead('sell', 'Sell price', 'text-[10px]!')}</th>
						<th scope="col" aria-sort={ariaSort('spread')} class="px-3 py-4 text-right font-normal">{@render sortHead('spread', 'Spread', 'text-[10px]!')}</th>
						<th scope="col" aria-sort={ariaSort('updated')} class="px-3 py-4 text-right font-normal">{@render sortHead('updated', 'Updated', 'text-[10px]!')}</th>
						<th scope="col" class="py-4 pr-5 pl-3 text-right font-normal">Last 7 days</th>
					</tr>
				</thead>
				<tbody>
					{#each shown as r, i (r.coin + r.code)}
						<tr class="group border-t border-line-soft hover:bg-surface-2">
							<td class="py-3.5 pl-5">
								<a href={PRO} target="_blank" rel="noopener" aria-label="Set a price alert for {r.name} on Monierate Pro" title="Set a price alert" class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-muted hover:text-fg">
									<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
								</a>
							</td>
							<td class="px-3 py-3.5 text-muted">{i + 1}</td>
							<td class="sticky left-0 z-1 bg-surface {slid ? 'shadow-[10px_0_10px_-10px_rgb(0_0_0/0.45)]' : ''} px-3 py-3.5 group-hover:bg-surface-2">
								<a href={href(r)} class="inline-flex items-center gap-2.5 whitespace-nowrap hover:text-accent-fg">
									<ProviderIcon src={r.icon} name={r.name} size={26} />
									<span>{r.name}</span>
								</a>
							</td>
							<td class="px-3 py-3.5 text-right whitespace-nowrap">{money(r.buy, local)}{#if r.buyChange !== null}<span class="ml-1.5 text-[11px] {tone(r.buyChange)}">{change(r.buyChange)}</span>{/if}</td>
							<td class="px-3 py-3.5 text-right whitespace-nowrap">{money(r.sell, local)}{#if r.sellChange !== null}<span class="ml-1.5 text-[11px] {tone(r.sellChange)}">{change(r.sellChange)}</span>{/if}</td>
							<td class="px-3 py-3.5 text-right text-muted">{money(r.spread, local)}</td>
							<td class="px-3 py-3.5 text-right whitespace-nowrap text-muted">{ago(r.updated, now)}</td>
							<td class="py-2 pr-5 pl-3 text-right">
								{#if r.week.length > 1}
									<Sparkline values={r.week} width={140} height={32} color="var(--accent)" label="Last 7 days for {r.name}" />
								{:else}
									<span class="text-xs text-muted">—</span>
								{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		<!-- List (mobile) -->
		<div class="card mt-4 overflow-hidden md:hidden">
			<div class="label grid grid-cols-[28px_minmax(0,1fr)_92px_92px] gap-2 px-3.5 py-3 text-[9px]! text-muted">
				<span>#</span><span>Exchange</span><span class="flex justify-end">{@render sortHead('buy', 'Buy', 'text-[9px]!')}</span><span class="flex justify-end">{@render sortHead('sell', 'Sell', 'text-[9px]!')}</span>
			</div>
			{#each shown as r, i (r.coin + r.code)}
				<a href={href(r)} class="num grid grid-cols-[28px_minmax(0,1fr)_92px_92px] items-center gap-2 border-t border-line-soft px-3.5 py-3 text-[13px]">
					<span class="text-muted">{i + 1}</span>
					<span class="flex min-w-0 items-center gap-2">
						<ProviderIcon src={r.icon} name={r.name} size={24} />
						<span class="flex min-w-0 flex-col">
							<span class="truncate">{r.name}</span>
							<span class="text-[11px] text-muted">{ago(r.updated, now)}</span>
						</span>
					</span>
					<span class="flex flex-col text-right"><span>{money(r.buy, local)}</span><span class="text-[10px] {tone(r.buyChange)}">{r.buyChange === null ? '' : change(r.buyChange)}</span></span>
					<span class="flex flex-col text-right"><span>{money(r.sell, local)}</span><span class="text-[10px] {tone(r.sellChange)}">{r.sellChange === null ? '' : change(r.sellChange)}</span></span>
				</a>
			{/each}
		</div>

		{#if shown.length < filtered.length}
			<div bind:this={sentinel} class="flex justify-center py-5" aria-hidden="true"><span class="text-xs text-muted">Loading more exchanges…</span></div>
		{/if}
		<div class="pb-6 md:pb-8"></div>
	{/if}
</section>
