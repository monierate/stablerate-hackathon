<script lang="ts" module>
	// Default order (lowest buy price first); the homepage cards' "See all" can
	// switch it. Visitors re-sort with the column headers.
	export type Sort = 'buy' | 'sell' | 'spread' | 'name';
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
	import Watermark from './Watermark.svelte';
	import ShareDialog from './ShareDialog.svelte';
	import { SITE } from '#lib/seo.ts';

	let {
		rows,
		local,
		coin,
		coins,
		sort = $bindable('buy'),
		id = 'rates',
		onpick,
		coinWord = displayCoin(coin),
		localWord = local
	}: { rows: HomeRow[]; local: string; coin: string; coins: string[]; sort?: Sort; id?: string; onpick?: (coin: string) => void; coinWord?: string; localWord?: string } = $props();
	let sharing = $state(false); // the Share pop-up
	let shareFrom = $state(0); // the row at the top of the screen when Share was tapped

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
	let slid = $state(false); // table scrolled sideways: the exchange column gets an edge
	let panel = $state(false); // mobile exchange search

	// The coin bar and the column headings pin under the site's top bar while the
	// rows scroll, and let go at the end of the list. The table scrolls sideways
	// on a phone, and a box that scrolls sideways can't pin anything to the page,
	// so the pinned headings are a copy outside it: same column widths (measured
	// from the table's own heading row, which stays for screen readers and is
	// tucked out of sight), slid sideways with the rows.
	let head = $state<HTMLTableSectionElement>();
	let body = $state<HTMLElement>(); // the box that scrolls sideways
	let pin = $state<HTMLElement>(); // the pinned headings
	let widths = $state<number[]>([]);
	let tableW = $state(0);
	let headH = $state(0);
	const ready = $derived(widths.length > 0); // before this (no script yet) the table shows its own headings
	$effect(() => {
		const h = head;
		if (!h) return;
		const ths = [...h.querySelectorAll('th')];
		const measure = () => {
			widths = ths.map((th) => th.getBoundingClientRect().width);
			tableW = h.parentElement!.getBoundingClientRect().width;
			headH = h.getBoundingClientRect().height;
		};
		const ro = new ResizeObserver(measure);
		ths.forEach((th) => ro.observe(th));
		ro.observe(h.parentElement!);
		return () => {
			ro.disconnect();
			widths = [];
		};
	});
	function slide() {
		if (!body) return;
		slid = body.scrollLeft > 0;
		if (pin) pin.scrollLeft = body.scrollLeft;
	}
	$effect(() => {
		tableW; // keep the copy in line after a resize
		slide();
	});

	const filtered = $derived.by(() => {
		const q = query.trim().toLowerCase();
		const list = rows.filter((r) => !q || r.name.toLowerCase().includes(q));
		const by: Record<Sort, (a: HomeRow, b: HomeRow) => number> = {
			buy: (a, b) => (a.buy ?? Infinity) - (b.buy ?? Infinity),
			sell: (a, b) => (b.sell ?? -Infinity) - (a.sell ?? -Infinity),
			spread: (a, b) => (a.spread ?? Infinity) - (b.spread ?? Infinity),
			name: (a, b) => a.name.localeCompare(b.name)
		};
		const sorted = [...list].sort(by[sort]);
		if (!col) return sorted;
		// A column header sort wins over the default order; missing values go last.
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
	// How the table is ordered right now, for the shared image: the line under its
	// title, the column it shows in full colour, and whether it is a best-price
	// ranking (then its first rows may be called the "Best" rates).
	const view = $derived.by((): { note: string; lead: 'buy' | 'sell' | null; best: boolean } => {
		if (col) {
			const hl = col.dir === 'hl';
			if (col.key === 'buy') return { note: hl ? 'Highest buy price first' : 'Lowest buy price first', lead: 'buy', best: !hl };
			if (col.key === 'sell') return { note: hl ? 'Highest sell price first' : 'Lowest sell price first', lead: 'sell', best: hl };
			if (col.key === 'spread') return { note: hl ? 'Widest spread first' : 'Smallest spread first', lead: null, best: false };
			return { note: hl ? 'Most recently updated first' : 'Least recently updated first', lead: null, best: false };
		}
		if (sort === 'buy') return { note: 'Lowest buy price first', lead: 'buy', best: true };
		if (sort === 'sell') return { note: 'Highest sell price first', lead: 'sell', best: true };
		if (sort === 'spread') return { note: 'Smallest spread first', lead: null, best: false };
		return { note: 'A to Z', lead: null, best: false };
	});
	// The first row at least half in sight under the pinned bar: where the shared image starts.
	let bar = $state<HTMLElement>();
	function firstInSight() {
		const trs = body?.querySelectorAll('tbody tr');
		if (!trs?.length || !bar) return 0;
		const edge = bar.getBoundingClientRect().bottom;
		for (let i = 0; i < trs.length; i++) {
			const b = trs[i].getBoundingClientRect();
			if (b.top + b.height / 2 > edge) return i;
		}
		return trs.length - 1;
	}
	function openShare() {
		shareFrom = firstInSight();
		sharing = true;
	}
	$effect(() => {
		// Back to the first batch whenever the filters change.
		query; sort; col; rows;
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
	const href = (r: HomeRow) => `/exchanges/${r.code}?cur=${local}`;
	const tone = (n: number | null) => (n === null ? 'text-muted' : n >= 0 ? 'text-up' : 'text-down');
	const coinHref = (c: string) => `/${c}-${local}`;
	const PRO = 'https://pro.monierate.com';
	// One faint logo every six rows or so, so any screenshot of the list carries one.
	const marks = $derived(Math.max(1, Math.round(shown.length / 6)));
</script>

{#snippet coinChips(cls: string)}
	{#if coins.length > 1}
		{#each coins as c (c)}
			{@const on = c === coin}
			<a href={coinHref(c)} data-sveltekit-reset="false" data-sveltekit-preload-data={onpick ? 'off' : undefined} aria-current={on ? 'true' : undefined} onclick={(e) => { if (onpick && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); onpick(c); } }} class="btn btn-sm shrink-0 font-mono md:text-[11px]! {cls} {on ? 'btn-on' : ''}">{displayCoin(c)}</a>
		{/each}
	{:else}
		<span class="btn btn-sm btn-on font-mono md:text-[11px]! {cls}">{displayCoin(coin)}</span>
	{/if}
{/snippet}

{#snippet arrows(key: Col)}
	<svg width="8" height="10" viewBox="0 0 8 10" aria-hidden="true" class="shrink-0">
		<path d="M4 0 8 4H0z" fill="currentColor" opacity={col?.key === key && col.dir === 'lh' ? 1 : 0.3} />
		<path d="M4 10 0 6h8z" fill="currentColor" opacity={col?.key === key && col.dir === 'hl' ? 1 : 0.3} />
	</svg>
{/snippet}

{#snippet sortHead(key: Col, label: string, cls: string, plain = false)}
	{@const c = `label inline-flex items-center gap-1 font-normal ${col?.key === key ? 'text-fg' : ''} ${cls}`}
	{#if plain}
		<!-- The table's own heading row (tucked out of sight once the pinned copy, which holds the buttons, is up) -->
		<span class={c}>{label}{@render arrows(key)}</span>
	{:else}
		<button type="button" class="{c} hover:text-fg" onclick={() => cycle(key)} title={col?.key !== key ? 'Sort high to low' : col.dir === 'hl' ? 'Sort low to high' : 'Back to default order'}>
			{label}
			{@render arrows(key)}
		</button>
	{/if}
{/snippet}

{#snippet headCells(plain: boolean)}
	{@const w = (i: number) => (plain || !widths[i] ? undefined : `width:${widths[i]}px`)}
	<tr class="label text-[9px]! text-muted md:text-[10px]!">
		<th scope="col" style={w(0)} class="hidden w-10 py-4 pl-5 font-normal md:table-cell"><span class="sr-only">Alert</span></th>
		<th scope="col" style={w(1)} class="w-8 py-3 pr-1 pl-3.5 text-left font-normal md:px-3 md:py-4">#</th>
		<th scope="col" style={w(2)} class="sticky left-0 z-1 bg-surface {slid ? 'shadow-[10px_0_10px_-10px_rgb(0_0_0/0.45)]' : ''} px-2 py-3 text-left font-normal md:px-3 md:py-4">Exchange</th>
		<th scope="col" style={w(3)} aria-sort={plain ? ariaSort('buy') : undefined} class="px-3 py-3 text-right font-normal md:py-4">{@render sortHead('buy', 'Buy price', 'text-[9px]! md:text-[10px]!', plain)}</th>
		<th scope="col" style={w(4)} aria-sort={plain ? ariaSort('sell') : undefined} class="px-3 py-3 text-right font-normal md:py-4">{@render sortHead('sell', 'Sell price', 'text-[9px]! md:text-[10px]!', plain)}</th>
		<th scope="col" style={w(5)} aria-sort={plain ? ariaSort('spread') : undefined} class="px-3 py-3 text-right font-normal md:py-4">{@render sortHead('spread', 'Spread', 'text-[9px]! md:text-[10px]!', plain)}</th>
		<th scope="col" style={w(6)} aria-sort={plain ? ariaSort('updated') : undefined} class="px-3 py-3 text-right font-normal md:py-4">{@render sortHead('updated', 'Updated', 'text-[9px]! md:text-[10px]!', plain)}</th>
		<th scope="col" style={w(7)} class="py-3 pr-3.5 pl-3 text-right font-normal md:py-4 md:pr-5">Last 7 days</th>
	</tr>
{/snippet}

<section {id} aria-label="Rates table" class="scroll-mt-6" data-nosnippet>
	<!-- Pinned under the site's top bar while the rows scroll: coin bar, then the column headings -->
	<div bind:this={bar} class="sticky z-20 -mt-3 bg-bg pt-3 md:-mt-4 md:pt-4" style="top: var(--pin-h, 0px)">
		<!-- Filter bar (desktop) -->
		<div class="hidden flex-wrap items-center justify-between gap-4 pb-4 md:flex">
			<div role="group" aria-label="Stablecoin" class="flex flex-wrap items-center gap-2">
				{@render coinChips('')}
			</div>
			<div class="flex items-center gap-2">
				<button type="button" class="btn btn-sm text-[13px]! tracking-normal! normal-case" onclick={openShare}><Icon name="share" size={15} />Share</button>
				<label class="field h-9! w-56">
					<span class="text-muted"><Icon name="search" size={14} /></span>
					<input type="search" bind:value={query} placeholder="Search platforms" aria-label="Search platforms" class="text-[13px]!" />
				</label>
			</div>
		</div>

		<!-- Coin buttons and exchange search (mobile) -->
		<div class="flex items-center gap-2 md:hidden">
			<div role="group" aria-label="Stablecoin" class="noscroll flex min-w-0 flex-1 gap-2 overflow-x-auto">
				{@render coinChips('h-11!')}
			</div>
			<button type="button" aria-label="Share this list as an image" class="btn h-11! w-11! shrink-0 px-0!" onclick={openShare}><Icon name="share" size={16} /></button>
			<button type="button" aria-label="Search platforms" aria-expanded={panel} aria-controls="{id}-panel" class="btn h-11! w-11! shrink-0 px-0! {panel ? 'btn-on' : ''}" onclick={() => (panel = !panel)}>
				<Icon name="search" size={16} />
			</button>
		</div>
		{#if panel}
			<div id="{id}-panel" class="card mt-3 flex flex-col gap-3 p-3 md:hidden">
				<label class="field"><span class="text-muted"><Icon name="search" size={14} /></span><input type="search" bind:value={query} placeholder="Search platforms" aria-label="Search platforms" /></label>
			</div>
		{/if}

		{#if filtered.length}
			<!-- The column headings, pinned: a copy of the table's own, slid sideways with the rows -->
			<div bind:this={pin} class="card mt-4 overflow-hidden rounded-b-none border-b-line-soft md:mt-0 {ready ? '' : 'hidden'}">
				<table role="presentation" class="num border-collapse text-[13px] md:text-sm" style="table-layout: fixed; width: {tableW}px">
					<thead>{@render headCells(false)}</thead>
				</table>
			</div>
		{/if}
	</div>

	{#if !filtered.length}
		<div class="card mt-4 md:mt-0"><Empty>{rows.length ? 'No exchange matches these filters.' : 'No exchange is quoting this pair right now.'}</Empty></div>
	{:else}
		<!-- Table: on narrow screens the exchange column stays while the rest slides -->
		<div class="card relative overflow-hidden {ready ? 'rounded-t-none border-t-0' : 'mt-4 md:mt-0'}">
		<div bind:this={body} class="overflow-x-auto" style={ready ? `margin-top: -${headH}px` : undefined} onscroll={slide}>
			<table class="num w-full min-w-205 border-collapse text-[13px] md:min-w-245 md:text-sm">
				<thead bind:this={head}>{@render headCells(true)}</thead>
				<tbody>
					{#each shown as r, i (r.coin + r.code)}
						<tr class="group border-t border-line-soft hover:bg-surface-2 {i === 0 && ready ? 'border-t-0' : ''}">
							<td class="hidden py-3.5 pl-5 md:table-cell">
								<a href={PRO} target="_blank" rel="noopener" aria-label="Set a price alert for {r.name} on Monierate Pro" title="Set a price alert" class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-muted hover:text-fg">
									<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
								</a>
							</td>
							<td class="py-3 pr-1 pl-3.5 text-muted md:px-3 md:py-3.5">{i + 1}</td>
							<td class="sticky left-0 z-1 bg-surface {slid ? 'shadow-[10px_0_10px_-10px_rgb(0_0_0/0.45)]' : ''} px-2 py-3 group-hover:bg-surface-2 md:px-3 md:py-3.5">
								<a href={href(r)} data-coin={r.coin} class="inline-flex items-center gap-2.5 whitespace-nowrap hover:text-accent-fg">
									<ProviderIcon src={r.icon} name={r.name} size={26} />
									<span class="max-w-30 truncate md:max-w-none">{r.name}</span>
								</a>
							</td>
							<td class="px-3 py-3 text-right md:py-3.5 whitespace-nowrap">{money(r.buy, local)}{#if r.buyChange !== null}<span class="ml-1.5 text-[11px] {tone(r.buyChange)}">{change(r.buyChange)}</span>{/if}</td>
							<td class="px-3 py-3 text-right md:py-3.5 whitespace-nowrap">{money(r.sell, local)}{#if r.sellChange !== null}<span class="ml-1.5 text-[11px] {tone(r.sellChange)}">{change(r.sellChange)}</span>{/if}</td>
							<td class="px-3 py-3 text-right md:py-3.5 text-muted">{money(r.spread, local)}</td>
							<td class="px-3 py-3 text-right md:py-3.5 whitespace-nowrap text-muted">{ago(r.updated, now)}</td>
							<td class="py-2 pr-3.5 pl-3 text-right md:pr-5">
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
		<!-- The faint logo stays on the card while the columns slide -->
		<div aria-hidden="true" class="pointer-events-none absolute inset-x-0 bottom-0 z-2 flex flex-col justify-around {ready ? 'top-0' : 'top-10 md:top-12'}">
			{#each { length: marks } as _, k (k)}
				<div class="flex justify-center"><span class="md:hidden"><Watermark size={26} /></span><span class="hidden md:block"><Watermark size={44} /></span></div>
			{/each}
		</div>
		</div>

		{#if shown.length < filtered.length}
			<div bind:this={sentinel} class="flex justify-center py-5" aria-hidden="true"><span class="text-xs text-muted">Loading more exchanges…</span></div>
		{/if}
		<div class="pb-6 md:pb-8"></div>
	{/if}
	<ShareDialog bind:open={sharing} rows={filtered} from={shareFrom} {view} {local} {coinWord} {localWord} link="{SITE}{coinHref(coin)}" />
</section>
