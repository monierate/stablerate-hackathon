<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import { canonical } from '#lib/seo.ts';
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import Chips from '#lib/components/Chips.svelte';
	import Kpi from '#lib/components/Kpi.svelte';
	import Sparkline from '#lib/components/Sparkline.svelte';
	import CoinIcon from '#lib/components/CoinIcon.svelte';
	import Faq from '#lib/components/Faq.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { currencyMeta } from '#lib/currencies.ts';
	import { compact, money, pct, usd } from '#lib/format.ts';
	import Marked from '#lib/components/Marked.svelte';
	import IndexGauge from '#lib/components/IndexGauge.svelte';

	let { data } = $props();
	const meta = $derived(currencyMeta(data.local));

	const PEGS = ['All', 'USD', 'EUR', 'Gold', 'Local currency'] as const;
	const TYPES = ['All types', 'Fiat-backed', 'Crypto-backed', 'Synthetic', 'Hybrid', 'Commodity'] as const;
	const REGIONS = ['All regions', 'Africa', 'Europe', 'Asia', 'Middle East', 'Latin America', 'North America', 'No single HQ'] as const;

	let peg = $state<(typeof PEGS)[number]>('All');
	let type = $state<(typeof TYPES)[number]>('All types');
	let region = $state<(typeof REGIONS)[number]>('All regions');
	let localOnly = $state(false);
	let query = $state('');

	const rows = $derived(
		data.coins.filter((c) => {
			if (peg !== 'All' && (peg === 'Local currency' ? !c.peg || ['USD', 'EUR', 'Gold'].includes(c.peg) : c.peg !== peg)) return false;
			if (type !== 'All types' && c.type !== type) return false;
			if (region !== 'All regions' && c.issuerRegion !== region) return false;
			if (localOnly && c.localPrice === null) return false;
			const qq = query.trim().toLowerCase();
			if (qq && !`${c.symbol} ${c.name} ${c.issuer ?? ''}`.toLowerCase().includes(qq)) return false;
			return true;
		})
	);

	// The title and column headings pin under the site's top bar while the rows
	// scroll. The rows slide sideways in their own box, which can't pin anything to
	// the page, so the pinned headings are a copy outside it: same column widths
	// (measured), slid sideways with the rows; the table's own heading row stays
	// for screen readers, tucked out of sight. Same as the homepage rates table.
	let head = $state<HTMLTableSectionElement>();
	let body = $state<HTMLElement>(); // the box that scrolls sideways
	let pin = $state<HTMLElement>(); // the pinned headings
	let widths = $state<number[]>([]);
	let tableW = $state(0);
	let headH = $state(0);
	let slid = $state(false); // rows slid sideways: the stablecoin column gets an edge (phone)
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

	const total = $derived(data.coins.reduce((a, c) => a + (c.marketCap ?? 0), 0));
	const usdShare = $derived(total ? (data.coins.filter((c) => c.peg === 'USD').reduce((a, c) => a + (c.marketCap ?? 0), 0) / total) * 100 : null);
	const quoted = $derived(data.coins.filter((c) => c.localPrice !== null).length);

	const explainer = [
		['Fiat-backed', 'Held 1:1 by cash and short-term government bonds at a regulated issuer. Examples: USDT, USDC, PYUSD.'],
		['Crypto-backed', 'Locked crypto collateral worth more than the coins issued, managed by smart contracts. Examples: DAI, USDS.'],
		['Synthetic', 'Holds its value through hedged trading positions rather than cash reserves. Example: USDe.'],
		['Hybrid', 'Backed by a mix, such as government bonds or loans alongside crypto or hedged trading positions. Examples: USX, rUSD.'],
		['Commodity', 'Each token represents a fixed amount of a physical asset, usually gold. Examples: XAUT, PAXG.']
	];
	const faq = $derived([
		{ q: 'What is a stablecoin?', a: 'A stablecoin is a crypto token designed to keep a steady price, usually one US dollar. Most are backed by reserves held by the company that issues them.' },
		{ q: `Which stablecoins can I buy with ${meta.name}?`, a: quoted ? `${data.coins.filter((c) => c.localPrice !== null).map((c) => c.display).join(', ')} — turn on “Quoted in ${data.local} only” to see them.` : `None are quoted in ${data.local} right now.` },
		{ q: 'What does “peg deviation” mean?', a: 'How far a coin’s own price has drifted from the value it aims to hold. A USD stablecoin at $0.997 is 0.3% below its peg.' },
		{ q: 'What does “Issuer based in” mean?', a: 'Where the company that issues the coin is headquartered. Coins run by a decentralised community, with no single company behind them, are listed under “No single HQ”.' }
	]);
</script>

{#snippet headCells(plain: boolean)}
	{@const w = (i: number) => (plain || !widths[i] ? undefined : `width:${widths[i]}px`)}
	<tr class="label text-[9px]! text-muted">
		<th scope="col" style={w(0)} class="py-2.5 pl-4 text-left font-normal md:pl-6">#</th>
		<th scope="col" style={w(1)} class="sticky left-0 z-1 bg-surface px-3 py-2.5 text-left font-normal md:static {slid ? 'shadow-[10px_0_10px_-10px_rgb(0_0_0/0.45)] md:shadow-none' : ''}">Stablecoin</th>
		<th scope="col" style={w(2)} class="px-3 py-2.5 text-left font-normal">Peg</th>
		<th scope="col" style={w(3)} class="px-3 py-2.5 text-left font-normal">Type</th>
		<th scope="col" style={w(4)} class="px-3 py-2.5 text-left font-normal">Issuer</th>
		<th scope="col" style={w(5)} class="px-3 py-2.5 text-left font-normal">Issuer based in</th>
		<th scope="col" style={w(6)} class="px-3 py-2.5 text-right font-normal">Price</th>
		<th scope="col" style={w(7)} class="px-3 py-2.5 text-right font-normal">Peg deviation</th>
		<th scope="col" style={w(8)} class="px-3 py-2.5 text-right font-normal">7D</th>
		<th scope="col" style={w(9)} class="px-3 py-2.5 text-right font-normal">Market cap</th>
		<th scope="col" style={w(10)} class="py-2.5 pr-4 pl-3 text-right font-normal md:pr-6">In {data.local}</th>
	</tr>
{/snippet}

<Seo
	title="Stablecoin prices today: every stablecoin, peg and market cap · Stablerate"
	description="Real-time prices for every stablecoin: peg health, issuer, market cap and where to trade each one for {meta.name}. Updated continuously."
	canonical={canonical('/stablecoins')}
	{faq}
/>

<Breadcrumbs items={[['Home', '/'], ['Stablecoins']]} />
<main class="wrap flex flex-col gap-6 pt-2 md:gap-8 md:pt-4">
	<div>
		<h1 class="text-[length:clamp(34px,calc(20.854px_+_3.371vw),64px)] leading-[1.06] tracking-[-0.03em] md:leading-[1.02]">Every <span class="text-accent">stablecoin</span> in the world</h1>
		<p class="mt-3.5 max-w-140 text-sm leading-relaxed text-muted md:mt-5 md:text-base">What each one is pegged to, who issues it, how close it is to its peg, and whether you can trade it for your local currency.</p>
	</div>

	<section class="grid grid-cols-2 gap-3 {data.fng ? 'lg:grid-cols-5' : 'lg:grid-cols-4'}" aria-label="Totals">
		<Kpi label="Stablecoins tracked" value={String(data.coins.length)} sub="Across every chain" />
		<Kpi label="Total market cap" value={compact(total || null)} sub="All stablecoins combined" />
		<Kpi label="Pegged to USD" value={usdShare !== null ? pct(usdShare, 1).replace('+', '') : '—'} sub="Share of total supply" />
		<Kpi label="Quoted in your market" value={String(quoted)} sub="Tradeable for {data.local} today" />
		{#if data.fng}
			<a href="/fear-and-greed{data.fng.market !== data.local ? `?market=${data.fng.market}` : ''}" class="card col-span-2 flex flex-col p-4 transition-colors hover:border-line-strong md:p-5 lg:col-span-1">
				<span class="flex items-center justify-between gap-2"><span class="card-title">Fear &amp; Greed · {data.fng.market}</span><span class="shrink-0 text-[11px] text-accent-fg">See index</span></span>
				<span class="mt-2 flex flex-1 items-end"><IndexGauge value={data.fng.value} size="xs" /></span>
			</a>
		{/if}
	</section>

	<div class="flex flex-col gap-3 border-y border-line-mid py-4">
		<div class="flex flex-wrap items-center gap-3">
			<Chips options={PEGS} value={peg} label="Peg" onpick={(v) => (peg = v)} />
			<span class="hidden h-6 w-px bg-line md:block"></span>
			<Chips options={TYPES} value={type} label="Type" onpick={(v) => (type = v)} />
		</div>
		<div class="flex flex-wrap items-center justify-between gap-3">
			<div class="flex min-w-0 flex-wrap items-center gap-2.5">
				<span class="label text-[10px]! text-muted">Issuer based in</span>
				<Chips options={REGIONS} value={region} label="Issuer based in" onpick={(v) => (region = v)} />
			</div>
			<div class="flex flex-wrap items-center gap-4">
				<button type="button" role="switch" aria-checked={localOnly} onclick={() => (localOnly = !localOnly)} class="flex min-h-11 items-center gap-2.5 text-[13px]">
					<span class="relative block h-5.5 w-10 shrink-0 rounded-full transition-colors {localOnly ? 'bg-accent' : 'bg-(--track-off)'}"><span class="absolute top-0.75 h-4 w-4 rounded-full transition-all {localOnly ? 'left-5.25 bg-(--knob)' : 'left-0.75 bg-muted'}"></span></span>
					Quoted in {data.local} only
				</button>
				<label class="field h-10! w-full md:w-56"><span class="text-muted"><Icon name="search" size={14} /></span><span class="sr-only">Search stablecoins</span><input type="search" placeholder="Search name or issuer" class="text-[13px]!" bind:value={query} /></label>
			</div>
		</div>
	</div>

	<section aria-labelledby="tb-h">
		<!-- Pinned under the site's top bar while the rows scroll: the title, then the column headings -->
		<div class="sticky z-20 -mt-3 bg-bg pt-3" style="top: var(--pin-h, 0px)">
			<div class="card overflow-hidden rounded-b-none border-b-0">
				<div class="flex items-center justify-between gap-3 px-4 pt-4 pb-3 md:px-6 md:pt-5">
					<h2 id="tb-h" class="text-[17px] md:text-lg">All stablecoins <span class="text-[13px] text-muted">· showing {rows.length} of {data.coins.length}</span></h2>
				</div>
				{#if rows.length}
					<!-- The column headings, pinned: a copy of the table's own, slid sideways with the rows -->
					<div bind:this={pin} class="overflow-hidden border-b border-line-soft {ready ? '' : 'hidden'}">
						<table role="presentation" class="num border-collapse text-sm" style="table-layout: fixed; width: {tableW}px">
							<thead>{@render headCells(false)}</thead>
						</table>
					</div>
				{/if}
			</div>
		</div>
		<div class="card relative overflow-hidden rounded-t-none border-t-0">
			{#if !rows.length}
				<Empty>{region !== 'All regions' ? `No stablecoin issuers based in ${region} match these filters yet.` : 'No stablecoins match these filters.'}</Empty>
			{:else}
				<Marked rows={rows.length} top={ready ? 0 : 36}>
					<!-- On a phone the stablecoin column stays while the rest slides -->
					<div bind:this={body} class="overflow-x-auto" style={ready ? `margin-top: -${headH}px` : undefined} onscroll={slide}>
						<table class="num w-full min-w-275 border-collapse text-sm">
							<thead bind:this={head}>{@render headCells(true)}</thead>
							<tbody>
								{#each rows as c, i (c.symbol)}
									<tr class="group border-t border-line-soft hover:bg-surface-2 {i === 0 && ready ? 'border-t-0' : ''}">
										<td class="py-3 pl-4 text-muted md:pl-6">{i + 1}</td>
										<td class="sticky left-0 z-1 bg-surface px-3 py-3 group-hover:bg-surface-2 md:static {slid ? 'shadow-[10px_0_10px_-10px_rgb(0_0_0/0.45)] md:shadow-none' : ''}"><a href="/stablecoins/{c.symbol.toLowerCase()}" class="flex items-center gap-2.5"><CoinIcon src={c.image} symbol={c.display} /><span class="flex flex-col"><span>{c.name}</span><span class="font-mono text-[10px] tracking-[0.08em] text-muted uppercase">{c.display}</span></span></a></td>
										<td class="px-3 py-3">{#if c.peg}<span class="tag">{c.peg}</span>{:else}<span class="text-muted">—</span>{/if}</td>
										<td class="px-3 py-3 text-[13px] text-muted">{c.type ?? '—'}</td>
										<td class="px-3 py-3 text-[13px] text-muted">{c.issuer ?? '—'}</td>
										<td class="px-3 py-3 text-[13px] text-muted">{c.issuerHq ?? '—'}</td>
										<td class="px-3 py-3 text-right">{c.peg === 'Gold' ? '1 oz · ' : ''}{usd(c.price, c.price && c.price > 10 ? 2 : 4)}</td>
										<td class="px-3 py-3 text-right {c.deviation !== null && Math.abs(c.deviation) >= 0.5 ? 'text-down' : 'text-muted'}">{pct(c.deviation)}</td>
										<td class="px-3 py-1.5 text-right">{#if c.spark.length > 1}<Sparkline values={c.spark} baseline={c.pegValue ?? undefined} label="{c.display} 7-day price" />{/if}</td>
										<td class="px-3 py-3 text-right">{compact(c.marketCap)}</td>
										<td class="py-3 pr-4 pl-3 text-right md:pr-6"><span class="flex flex-col items-end"><span>{c.localPrice !== null ? money(c.localPrice, data.local) : '—'}</span><span class="text-[11px] text-muted">{c.localPrice !== null ? `${c.localExchanges ?? '—'} exchanges` : 'Not quoted'}</span></span></td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</Marked>
			{/if}
		</div>
	</section>

	<section aria-labelledby="ty-h">
		<h2 id="ty-h" class="mb-5 text-[length:clamp(26px,calc(21.618px_+_1.124vw),36px)] tracking-[-0.02em]">How stablecoins <span class="text-accent">hold their value</span></h2>
		<div class="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
			{#each explainer as [t, d] (t)}
				<div class="card p-5"><p class="label text-[10px]! text-accent-fg">{t}</p><p class="mt-2.5 text-sm leading-relaxed text-muted">{d}</p></div>
			{/each}
		</div>
	</section>

	<Faq items={faq} />
	<p class="text-xs leading-relaxed text-muted">Prices, market caps and supply from CoinGecko; local prices from Monierate. Issuer details are maintained by Stablerate from CoinGecko and each issuer's website. A stablecoin aims to hold its peg but is not guaranteed to. For information only.</p>
</main>
