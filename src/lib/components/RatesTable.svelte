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
	let query = $state('');
	let size = $state(10);
	let pageNo = $state(1);
	let menu = $state(false); // desktop sort menu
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
		return [...list].sort(by[sort]);
	});
	const pages = $derived(Math.max(1, Math.ceil(filtered.length / size)));
	const shown = $derived(filtered.slice((pageNo - 1) * size, pageNo * size));
	$effect(() => {
		// Back to page 1 whenever the filters change.
		kind; query; size; sort; rows;
		pageNo = 1;
	});
	/** 1 2 3 … 8, keeping the current page and its neighbours visible. */
	const pageList = $derived.by(() => {
		const keep = new Set([1, pages, pageNo - 1, pageNo, pageNo + 1, ...(pageNo <= 3 ? [2, 3] : [])]);
		const out: (number | '…')[] = [];
		for (let p = 1; p <= pages; p++) {
			if (!keep.has(p)) continue;
			if (out.length && p - (out[out.length - 1] as number) > 1) out.push('…');
			out.push(p);
		}
		return out;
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
			<a href={coinHref(c)} data-sveltekit-reset="false" aria-current={on ? 'true' : undefined} class="btn btn-sm shrink-0 {cls} {on ? 'btn-on' : ''}">{c === 'all' ? 'All' : displayCoin(c)}</a>
		{/each}
	{:else}
		<span class="btn btn-sm btn-on {cls}">{displayCoin(coin)}</span>
	{/if}
{/snippet}

{#snippet typeSelect(cls: string)}
	<label class="btn btn-sm relative shrink-0 gap-2 {cls}">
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
			<label class="field !h-9 w-56">
				<span class="text-muted"><Icon name="search" size={14} /></span>
				<input type="search" bind:value={query} placeholder="Filter exchanges" aria-label="Filter exchanges" class="!text-[13px]" />
			</label>
			<div class="relative">
				<button type="button" class="btn btn-sm gap-2" aria-expanded={menu} aria-controls="{id}-sort" onclick={() => (menu = !menu)}>
					<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" /></svg>Filter
				</button>
				{#if menu}
					<div id="{id}-sort" class="card absolute top-11 right-0 z-20 flex w-52 flex-col p-1.5 shadow-lg" role="group" aria-label="Sort">
						<p class="label px-2.5 pt-1.5 pb-1 !text-[9px] text-muted">Sort by</p>
						{#each SORTS as s (s.id)}
							<button type="button" aria-pressed={sort === s.id} class="flex min-h-9 items-center justify-between rounded-md px-2.5 text-left text-sm hover:bg-surface-2" onclick={() => { sort = s.id; menu = false; }}>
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
			{@render coinChips('!h-11')}
		</div>
		<button type="button" aria-label="Filters" aria-expanded={panel} aria-controls="{id}-panel" class="btn !h-11 !w-11 shrink-0 !px-0 {panel ? 'btn-on' : ''}" onclick={() => (panel = !panel)}>
			<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" /></svg>
		</button>
	</div>
	{#if panel}
		<div id="{id}-panel" class="card mt-3 flex flex-col gap-3 p-3 md:hidden">
			<label class="field"><span class="text-muted"><Icon name="search" size={14} /></span><input type="search" bind:value={query} placeholder="Filter exchanges" aria-label="Filter exchanges" /></label>
			<div class="flex flex-wrap gap-2">
				{@render typeSelect('!h-11')}
				<label class="btn btn-sm relative !h-11 gap-2">
					<span aria-hidden="true">{SORTS.find((s) => s.id === sort)?.label}</span><span class="text-muted" aria-hidden="true"><Icon name="chev" size={10} /></span>
					<select bind:value={sort} aria-label="Sort" class="absolute inset-0 cursor-pointer opacity-0">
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
		<div class="card hidden overflow-x-auto md:block">
			<table class="num w-full min-w-[980px] border-collapse text-sm">
				<thead>
					<tr class="label !text-[10px] text-muted">
						<th scope="col" class="w-10 py-4 pl-5 font-normal"><span class="sr-only">Alert</span></th>
						<th scope="col" class="w-8 px-3 py-4 text-left font-normal">#</th>
						<th scope="col" class="px-3 py-4 text-left font-normal">Exchange</th>
						<th scope="col" class="px-3 py-4 text-right font-normal">Buy price</th>
						<th scope="col" class="px-3 py-4 text-right font-normal">Sell price</th>
						<th scope="col" class="px-3 py-4 text-right font-normal">Spread</th>
						<th scope="col" class="px-3 py-4 text-right font-normal">Updated</th>
						<th scope="col" class="py-4 pr-5 pl-3 text-right font-normal">Last 7 days</th>
					</tr>
				</thead>
				<tbody>
					{#each shown as r, i (r.coin + r.code)}
						<tr class="border-t border-line hover:bg-surface-2">
							<td class="py-3.5 pl-5">
								<a href={PRO} target="_blank" rel="noopener" aria-label="Set a price alert for {r.name} on Monierate Pro" title="Set a price alert" class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-muted hover:text-fg">
									<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
								</a>
							</td>
							<td class="px-3 py-3.5 text-muted">{(pageNo - 1) * size + i + 1}</td>
							<td class="px-3 py-3.5">
								<a href={href(r)} class="inline-flex items-center gap-2.5 hover:text-accent-fg">
									<ProviderIcon src={r.icon} name={r.name} size={26} />
									<span>{r.name}</span>
									<span class="tag !text-[9px]">{r.kind}</span>
									{#if all}<span class="tag !text-[9px] !text-accent-fg">{displayCoin(r.coin)}</span>{/if}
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
			<div class="label grid grid-cols-[28px_minmax(0,1fr)_92px_92px] gap-2 px-3.5 py-3 !text-[9px] text-muted">
				<span>#</span><span>Exchange</span><span class="text-right">Buy</span><span class="text-right">Sell</span>
			</div>
			{#each shown as r, i (r.coin + r.code)}
				<a href={href(r)} class="num grid grid-cols-[28px_minmax(0,1fr)_92px_92px] items-center gap-2 border-t border-line px-3.5 py-3 text-[13px]">
					<span class="text-muted">{(pageNo - 1) * size + i + 1}</span>
					<span class="flex min-w-0 items-center gap-2">
						<ProviderIcon src={r.icon} name={r.name} size={24} />
						<span class="flex min-w-0 flex-col">
							<span class="truncate">{r.name}{#if all}<span class="ml-1 text-[10px] text-accent-fg">{displayCoin(r.coin)}</span>{/if}</span>
							<span class="text-[11px] text-muted">{ago(r.updated, now)}</span>
						</span>
					</span>
					<span class="flex flex-col text-right"><span>{money(r.buy, local)}</span><span class="text-[10px] {tone(r.buyChange)}">{r.buyChange === null ? '' : change(r.buyChange)}</span></span>
					<span class="flex flex-col text-right"><span>{money(r.sell, local)}</span><span class="text-[10px] {tone(r.sellChange)}">{r.sellChange === null ? '' : change(r.sellChange)}</span></span>
				</a>
			{/each}
		</div>

		<!-- Pagination -->
		<div class="flex flex-wrap items-center justify-center gap-4 py-5 md:justify-between md:py-6">
			<span class="hidden text-[13px] text-muted md:inline">Showing {(pageNo - 1) * size + 1}–{Math.min(pageNo * size, filtered.length)} of {filtered.length} exchanges</span>
			<nav aria-label="Pagination" class="flex gap-1.5">
				<button type="button" aria-label="Previous page" disabled={pageNo === 1} class="btn !h-11 !w-11 !px-0 disabled:opacity-40 md:!h-9 md:!w-9" onclick={() => (pageNo = Math.max(1, pageNo - 1))}>‹</button>
				{#each pageList as p, i (i)}
					{#if p === '…'}
						<span class="inline-flex h-11 w-7 items-center justify-center text-muted md:h-9">…</span>
					{:else}
						<button type="button" aria-current={p === pageNo ? 'page' : undefined} class="btn !h-11 !w-11 !px-0 font-sans text-[13px] md:!h-9 md:!w-9 {p === pageNo ? 'btn-on' : ''}" onclick={() => (pageNo = p)}>{p}</button>
					{/if}
				{/each}
				<button type="button" aria-label="Next page" disabled={pageNo === pages} class="btn !h-11 !w-11 !px-0 disabled:opacity-40 md:!h-9 md:!w-9" onclick={() => (pageNo = Math.min(pages, pageNo + 1))}>›</button>
			</nav>
			<label class="hidden items-center gap-2.5 text-[13px] text-muted md:flex">
				Rows
				<span class="field !h-9 !w-auto !px-2.5"><select bind:value={size} class="!text-[13px]"><option value={10}>10</option><option value={25}>25</option><option value={50}>50</option></select></span>
			</label>
		</div>
	{/if}
</section>
