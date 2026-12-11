<script lang="ts">
	// Stablecoins on one blockchain (canvas page "Networks"; method in
	// docs/networks.md). The network switch changes the page in place: each
	// network comes from /data/network (the others preloaded), and the address
	// (/networks/solana) updates without a new history entry.
	import Seo from '#lib/components/Seo.svelte';
	import { canonical } from '#lib/seo.ts';
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import Chips from '#lib/components/Chips.svelte';
	import Dropdown from '#lib/components/Dropdown.svelte';
	import Kpi from '#lib/components/Kpi.svelte';
	import RateChart from '#lib/components/RateChart.svelte';
	import CoinIcon from '#lib/components/CoinIcon.svelte';
	import ProviderIcon from '#lib/components/ProviderIcon.svelte';
	import Marked from '#lib/components/Marked.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { compact, longDate, money, num, pct, shortDate, usd } from '#lib/format.ts';
	import { CURRENCIES, currencyMeta } from '#lib/currencies.ts';
	import { loader, setUrl } from '#lib/inplace.ts';
	import { loading as siteLoading } from '#lib/loading.svelte.ts';
	import { NETWORKS, networkPath } from '#lib/networks.ts';
	import type { NetworkPageData } from '#lib/server/data.ts';

	let { data: page } = $props();

	const fromPage = (): NetworkPageData => ({ network: page.network, local: page.local, snap: page.snap, fx: page.fx, platforms: page.platforms });
	let view = $derived<NetworkPageData>(fromPage());
	const views = $derived.by(() => {
		const l = loader<NetworkPageData>((k) => `/data/network?network=${k}&cur=${page.local}`);
		l.seed(page.network.slug, fromPage());
		return l;
	});
	let loading = $state<string | null>(null);
	async function pick(slug: string) {
		if (slug === view.network.slug) return;
		setUrl(networkPath(slug));
		loading = slug;
		showAll = false;
		const v = await views.get(slug);
		if (loading !== slug) return; // another network was picked meanwhile
		loading = null;
		if (v) view = v;
		else location.href = networkPath(slug); // fall back to a normal load
	}
	$effect(() => {
		const s = view.network.slug;
		return views.preload(NETWORKS.map((n) => n.slug).filter((x) => x !== s));
	});

	const s = $derived(view.snap);
	const net = $derived(view.network.name);
	const local = $derived(view.local);

	// Stablecoins on the network: the first five, or all of them.
	let showAll = $state(false);
	const coins = $derived(showAll ? s.coins : s.coins.slice(0, 5));

	// Supply chart range, cut from the saved history on the page.
	const RANGES = ['30D', '90D', '1Y'] as const;
	let range = $state<(typeof RANGES)[number]>('90D');
	const history = $derived.by(() => {
		const days = range === '30D' ? 30 : range === '90D' ? 90 : 365;
		const from = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
		return s.history.filter((h) => h.date >= from);
	});

	// Platforms that support the network.
	const TYPES = ['All', 'Exchanges', 'P2P', 'Fintech apps'] as const;
	let ptype = $state<(typeof TYPES)[number]>('All');
	let localOnly = $state(true);
	let query = $state('');
	const kindOf = (kind: string) => (kind === 'Exchange' ? 'Exchanges' : kind === 'P2P' ? 'P2P' : 'Fintech apps');
	const platforms = $derived(
		view.platforms.filter((p) => {
			if (ptype !== 'All' && kindOf(p.kind) !== ptype) return false;
			if (localOnly && p.price === null) return false;
			const q = query.trim().toLowerCase();
			return !q || p.name.toLowerCase().includes(q);
		})
	);
	const kindLabel = (kind: string) => (kind === 'Exchange' ? 'Exchange' : kind === 'P2P' ? 'P2P' : 'Fintech app');
	const yesNo = (v: boolean | null) => (v === null ? '—' : v ? 'Yes' : 'No');

	const changeLabel = $derived(s.change ? (s.change.days >= 30 ? '30-day change' : `${s.change.days}-day change`) : '30-day change');
	const pegPrice = (c: (typeof s.coins)[number]) => (c.pegPrice ? (c.peg && CURRENCIES[c.peg] ? (c.peg === 'USD' ? usd(c.pegPrice.price, 4) : money(c.pegPrice.price, c.peg, 2)) : `${num(c.pegPrice.price, 4)} ${c.pegPrice.peer}`) : '—');
	const tone = (v: number | null) => (v === null ? 'text-muted' : v > 0 ? 'text-up' : v < 0 ? 'text-down' : 'text-muted');
	const stickyCell = 'sticky left-0 z-1 bg-surface shadow-[10px_0_10px_-10px_rgb(0_0_0/0.45)] md:static md:shadow-none';
</script>

{#snippet split(share: number | null)}
	<span class="flex h-1 w-[70px] gap-0.5 overflow-hidden rounded-full md:w-[120px]">{#if share !== null}<span class="bg-(--chart-buy)" style="width: {share}%"></span><span class="flex-1 bg-(--chart-sell)"></span>{:else}<span class="flex-1 bg-(--chart-grid)"></span>{/if}</span>
{/snippet}

<Seo
	title="Stablecoins on {page.network.name}: supply, DEX prices and platforms · Stablerate"
	description="Stablecoins on {page.network.name}: supply by coin, top DEX pools, on-chain prices against your currency, and the platforms that support it. Real-time, on the site."
	canonical={canonical(networkPath(page.network.slug))}
/>

<Breadcrumbs items={[['Home', '/'], ['Networks', '/networks'], [net]]} />
<main class="wrap flex flex-col gap-4 pt-2 md:gap-7 md:pt-4">
	<div>
		<h1 class="text-[length:clamp(34px,calc(20.854px_+_3.371vw),64px)] leading-[1.06] tracking-[-0.03em] md:leading-[1.02]">Stablecoins on <span class="text-accent">{net}</span></h1>
		<p class="mt-2.5 max-w-140 text-sm leading-relaxed text-muted md:mt-5 md:text-base"><span class="md:hidden">Where each stablecoin lives on {net}, what it costs in your currency, and where you can send it.</span><span class="hidden md:inline">How much of each stablecoin lives on {net}, where it trades, what it costs against your local currency, and which platforms let you send and receive it.</span></p>
	</div>

	<!-- Network switch: pills on a computer, a dropdown on a phone -->
	<div class="flex items-center justify-between gap-3 border-y border-line-mid py-3 md:py-3.5">
		<span class="label text-[10px]! text-muted md:order-2">Network</span>
		<div class="hidden min-w-0 md:order-1 md:block">
			<Chips options={NETWORKS.map((n) => n.slug)} value={view.network.slug} label="Network" format={(v) => NETWORKS.find((n) => n.slug === v)!.name} href={(v) => networkPath(v)} onpick={pick} />
		</div>
		<div class="md:hidden">
			<Dropdown variant="button" align="right" label="Network" value={view.network.slug} search={false} loading={!!loading} groups={[{ items: NETWORKS.map((n) => ({ value: n.slug, label: n.name })) }]} onpreview={(v) => void views.get(v)} onpick={pick} />
		</div>
	</div>

	<div class="flex flex-col gap-4 transition-opacity md:gap-7 {loading && !siteLoading.busy ? 'opacity-40' : ''}" aria-busy={!!loading}>
		<section class="grid grid-cols-2 gap-2.5 md:gap-3 lg:grid-cols-4" aria-label="Key figures" data-nosnippet>
			<Kpi label="Stablecoin supply" value={compact(s.supply || null)} sub="On {net}, all stablecoins" />
			<Kpi label={changeLabel} value={s.change ? pct(s.change.pct, 1) : '—'} tone={s.change ? (s.change.pct >= 0 ? 'up' : 'down') : undefined} sub={s.change ? `${s.change.usd < 0 ? '−' : '+'}${compact(Math.abs(s.change.usd))} since ${shortDate(s.change.since)}` : 'Builds from daily figures'} />
			<Kpi label="Share of all stablecoins" value={s.totalAll && s.supply && s.supply <= s.totalAll ? pct((s.supply / s.totalAll) * 100, 1).replace('+', '') : '—'} sub="of {compact(s.totalAll)} across every chain" />
			<Kpi label="DEX volume · 24H" value={compact(s.dexVolume || null)} sub="Stablecoin pools on {net}" />
		</section>

		<!-- Stablecoins on the network -->
		<section class="card overflow-hidden" aria-labelledby="sc-h" data-nosnippet>
			<div class="flex flex-wrap items-start justify-between gap-3 px-4 py-4 md:px-6 md:py-4.5">
				<div><h2 id="sc-h" class="text-[17px] md:text-lg">Stablecoins on {net}</h2><p class="mt-1 text-xs text-muted md:text-[13px]"><span class="md:hidden">Supply here and its share of each coin.</span><span class="hidden md:inline">Supply on {net}, its change over 30 days, and how much of each coin's total supply is here.</span></p></div>
				<span class="tag hidden md:inline-block">CoinGecko on-chain</span>
			</div>
			{#if s.coins.length}
				<Marked rows={coins.length} top={36}>
					<div class="overflow-x-auto">
						<table class="num w-full min-w-190 border-collapse text-sm md:min-w-275">
							<thead><tr class="label text-[9px]! text-muted"><th scope="col" class="{stickyCell} py-2.5 pr-3 pl-4 text-left font-normal md:pl-6">Stablecoin</th><th scope="col" class="hidden px-3 py-2.5 text-left font-normal md:table-cell">Type</th><th scope="col" class="px-3 py-2.5 text-right font-normal">Supply on network</th><th scope="col" class="px-3 py-2.5 text-right font-normal">{s.change && s.change.days < 30 ? `${s.change.days}D` : '30D'}</th><th scope="col" class="px-3 py-2.5 text-left font-normal">Share of coin's supply</th><th scope="col" class="px-3 py-2.5 text-left font-normal">Buy share · 24H</th><th scope="col" class="py-2.5 pr-4 pl-3 text-right font-normal md:pr-6">Price in pools</th></tr></thead>
							<tbody>
								{#each coins as c (c.symbol)}
									<tr class="group border-t border-line-soft hover:bg-surface-2">
										<td class="{stickyCell} py-3 pr-3 pl-4 group-hover:bg-surface-2 md:pl-6"><a href="/stablecoins/{c.symbol.toLowerCase()}" class="flex items-center gap-2.5"><CoinIcon src={c.image} symbol={c.display} size={28} /><span class="flex flex-col"><span class="hidden md:inline">{c.name}</span><span class="md:font-mono md:text-[10px] md:tracking-[0.08em] md:text-muted md:uppercase">{c.display}</span></span></a></td>
										<td class="hidden px-3 py-3 text-[13px] text-muted md:table-cell">{c.type ?? '—'}{c.peg && c.peg !== 'USD' && CURRENCIES[c.peg] ? ` · ${c.peg}` : ''}</td>
										<td class="px-3 py-3 text-right">{compact(c.usd)}</td>
										<td class="px-3 py-3 text-right {tone(c.change)}">{pct(c.change, 1)}</td>
										<td class="px-3 py-3"><span class="flex items-center gap-2.5"><span class="block h-1.5 w-[70px] overflow-hidden rounded-full bg-(--chart-grid) md:w-[120px]"><span class="block h-full rounded-full bg-(--chart-buy)" style="width: {Math.max(2, c.share ?? 0)}%"></span></span>{c.share !== null ? `${num(c.share, c.share < 10 ? 1 : 0)}%` : '—'}</span></td>
										<td class="px-3 py-3"><span class="flex items-center gap-2.5">{@render split(c.buyShare)}{c.buyShare !== null ? `${Math.round(c.buyShare)}%` : '—'}</span></td>
										<td class="py-3 pr-4 pl-3 text-right md:pr-6">{pegPrice(c)}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</Marked>
				<p class="border-t border-line-soft px-4 py-3 text-xs text-muted md:px-6 md:py-3.5">{coins.length} of {s.coins.length}<span class="hidden md:inline">{` stablecoins on ${net}`}</span>{#if s.coins.length > 5}{' · '}<button type="button" class="text-accent-fg underline" onclick={() => (showAll = !showAll)}>{showAll ? 'Show fewer' : 'See all'}</button>{/if}</p>
			{:else}
				<Empty>No stablecoin supply on {net} yet. The figures fill in after the next hourly update.</Empty>
			{/if}
		</section>

		<!-- Exchanges vs the network -->
		<section class="card overflow-hidden" aria-labelledby="fx-h" data-nosnippet>
			<div class="flex flex-wrap items-start justify-between gap-3 px-4 py-4 md:px-6 md:py-4.5">
				<div><h2 id="fx-h" class="text-[17px] md:text-lg">Exchanges vs {net}</h2><p class="mt-1 text-xs leading-normal text-muted md:text-[13px]"><span class="md:hidden">1 USDC in your currency on exchanges, and on {net} DEXs through local stablecoin pools.</span><span class="hidden md:inline">What 1 USDC costs in each local currency on exchanges, and on {net} DEXs through local stablecoin pools.</span></p></div>
				<span class="hidden gap-1.5 md:flex"><span class="tag">Monierate</span><span class="tag">CoinGecko on-chain</span></span>
			</div>
			{#if view.fx.length}
				<Marked rows={view.fx.length} top={36}>
					<div class="overflow-x-auto">
						<table class="num w-full min-w-160 border-collapse text-sm md:min-w-275">
							<thead><tr class="label text-[9px]! text-muted"><th scope="col" class="{stickyCell} py-2.5 pr-3 pl-4 text-left font-normal md:pl-6">Market</th><th scope="col" class="hidden px-3 py-2.5 text-left font-normal md:table-cell">Local stablecoin</th><th scope="col" class="px-3 py-2.5 text-right font-normal"><span class="md:hidden">Exchanges</span><span class="hidden md:inline">Best exchange price</span></th><th scope="col" class="px-3 py-2.5 text-right font-normal">{net} DEX<span class="hidden md:inline">{' price'}</span></th><th scope="col" class="px-3 py-2.5 text-right font-normal">Difference</th><th scope="col" class="px-3 py-2.5 text-right font-normal md:pr-3">Pool liquidity</th><th scope="col" class="hidden py-2.5 pr-6 pl-3 font-normal md:table-cell"><span class="sr-only">Pool link</span></th></tr></thead>
							<tbody>
								{#each view.fx as r (r.coin)}
									<tr class="group border-t border-line-soft hover:bg-surface-2">
										<td class="{stickyCell} py-3 pr-3 pl-4 group-hover:bg-surface-2 md:pl-6"><span class="flex flex-col"><span><span class="md:hidden">{r.local}</span><span class="hidden md:inline">{currencyMeta(r.local).country}</span></span><span class="text-[11px] text-muted md:font-mono md:text-[10px] md:tracking-[0.08em]"><span class="md:hidden">via {r.display}</span><span class="hidden md:inline">{r.local}</span></span></span></td>
										<td class="hidden px-3 py-3 md:table-cell"><span class="tag">{r.display}</span></td>
										<td class="px-3 py-3 text-right">{money(r.ex, r.local)}</td>
										<td class="px-3 py-3 text-right">{money(r.dexPrice, r.local)}</td>
										<td class="px-3 py-3 text-right {r.diff < 0 ? 'text-up' : r.diff > 0 ? 'text-down' : 'text-muted'}">{pct(r.diff)}</td>
										<td class="px-3 py-3 pr-4 text-right md:pr-3">{compact(r.liquidity)}</td>
										<td class="hidden py-3 pr-6 pl-3 text-right md:table-cell"><a href={r.url} target="_blank" rel="noopener nofollow" class="inline-flex items-center gap-1 text-[13px] whitespace-nowrap text-accent-fg underline">View pool <Icon name="ext" size={11} /></a></td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</Marked>
				<p class="border-t border-line-soft px-4 py-3 text-xs leading-normal text-muted md:px-6 md:py-3.5">Negative means cheaper on {net}. Pools under $50K liquidity are left out<span class="hidden md:inline">{'; a large trade gets a worse price than shown'}</span>.</p>
			{:else}
				<p class="border-t border-line-soft px-4 py-6 text-center text-sm leading-normal text-muted md:px-6 md:py-8">No local-currency stablecoin trades on {net} DEXs with enough liquidity yet. Exchange prices are on the <a href="/" class="text-accent-fg underline">rates page</a>.</p>
			{/if}
		</section>

		<div class="grid gap-4 lg:grid-cols-2">
			<!-- Supply on the network over time -->
			<section class="card flex min-w-0 flex-col gap-3 p-4 md:px-6 md:py-5" aria-labelledby="su-h" data-nosnippet>
				<div class="flex flex-wrap items-center justify-between gap-3">
					<div><h2 id="su-h" class="text-[17px] md:text-lg">Supply on {net}</h2><p class="mt-1 text-xs text-muted md:text-[13px]">All stablecoins<span class="hidden md:inline">{` on ${net}`}</span>, one point per day.</p></div>
					<Chips options={RANGES} value={range} label="Range" onpick={(v) => (range = v)} />
				</div>
				{#if history.length > 1}
					<RateChart dates={history.map((h) => h.date)} height={200} area format={(n) => compact(n)} label="Stablecoin supply on {net}" series={[{ label: 'Supply', color: 'var(--chart-buy)', values: history.map((h) => h.usd) }]} />
				{:else}
					<div class="flex h-50 items-center justify-center rounded-lg border border-dashed border-line-mid px-6 text-center text-[13px] text-muted">Stablerate saves this figure once a day{s.history[0] ? ` (since ${longDate(s.history[0].date)})` : ''}. The chart fills in from the next day.</div>
				{/if}
			</section>

			<!-- Top stablecoin pools -->
			<section class="card min-w-0 overflow-hidden" aria-labelledby="po-h" data-nosnippet>
				<div class="px-4 pt-4 pb-1.5 md:px-6 md:pt-5"><h2 id="po-h" class="text-[17px] md:text-lg">Top stablecoin pools</h2><p class="mt-1 text-xs text-muted md:text-[13px]">Most liquidity on {net}, from GeckoTerminal.</p></div>
				{#if s.pools.length}
					<Marked rows={s.pools.length} top={0} class="md:hidden">
						<ul>
							{#each s.pools as p (p.url)}
								<li class="border-t border-line-soft"><a href={p.url} target="_blank" rel="noopener nofollow" class="num flex min-h-11 items-center justify-between gap-3 px-4 py-3"><span class="min-w-0"><span class="block truncate text-sm">{p.pair}</span><span class="text-[11px] text-muted">{p.dex}</span></span><span class="text-right"><span class="block text-sm">{compact(p.liquidity)}</span><span class="text-[11px] text-muted">{compact(p.volume24h)} · 24H</span></span></a></li>
							{/each}
						</ul>
					</Marked>
					<Marked rows={s.pools.length} top={36} class="hidden md:block">
						<table class="num w-full text-sm">
							<thead><tr class="label text-[9px]! text-muted"><th scope="col" class="py-2.5 pr-3 pl-6 text-left font-normal">Pool</th><th scope="col" class="px-3 py-2.5 text-right font-normal">Liquidity</th><th scope="col" class="px-3 py-2.5 text-right font-normal">24H volume</th><th scope="col" class="py-2.5 pr-6 pl-3 font-normal"><span class="sr-only">Pool link</span></th></tr></thead>
							<tbody>
								{#each s.pools as p (p.url)}
									<tr class="border-t border-line-soft hover:bg-surface-2"><td class="py-3 pr-3 pl-6"><span class="flex flex-col"><span>{p.pair}</span><span class="text-[11px] text-muted">{p.dex}</span></span></td><td class="px-3 py-3 text-right">{compact(p.liquidity)}</td><td class="px-3 py-3 text-right">{compact(p.volume24h)}</td><td class="py-3 pr-6 pl-3 text-right"><a href={p.url} target="_blank" rel="noopener nofollow" class="inline-flex items-center gap-1 text-[13px] text-accent-fg underline">View <Icon name="ext" size={11} /></a></td></tr>
								{/each}
							</tbody>
						</table>
					</Marked>
				{:else}
					<Empty>No stablecoin pool on {net} traded $50K or more in the last 24 hours.</Empty>
				{/if}
			</section>
		</div>

		<!-- Platforms that support the network (exchanges.json → networks; docs/networks-review.md) -->
		<section class="card overflow-hidden" aria-labelledby="pl-h" data-nosnippet>
			<div class="flex flex-wrap items-start justify-between gap-3 px-4 pt-4 md:px-6 md:pt-4.5">
				<div><h2 id="pl-h" class="text-[17px] md:text-lg">Platforms that support {net}</h2><p class="mt-1 text-xs leading-normal text-muted md:text-[13px]"><span class="md:hidden">Where you can deposit or withdraw stablecoins on {net}, in your market.</span><span class="hidden md:inline">Exchanges and apps where you can deposit or withdraw stablecoins on {net}, in your market.</span></p></div>
				<span class="tag hidden md:inline-block">Stablerate review</span>
			</div>
			{#if view.platforms.length}
				<div class="flex flex-col gap-2.5 px-4 py-3 md:flex-row md:flex-wrap md:items-center md:justify-between md:gap-3 md:px-6 md:py-4">
					<div class="flex flex-col gap-2.5 md:flex-row md:flex-wrap md:items-center md:gap-3">
						<Chips options={TYPES} value={ptype} label="Platform type" onpick={(v) => (ptype = v)} />
						<label class="field h-10! w-full md:w-56"><span class="text-muted"><Icon name="search" size={14} /></span><span class="sr-only">Search platforms</span><input type="search" placeholder="Search platforms" class="text-[13px]!" bind:value={query} /></label>
					</div>
					<button type="button" role="switch" aria-checked={localOnly} onclick={() => (localOnly = !localOnly)} class="flex min-h-11 items-center gap-2.5 text-[13px]">
						<span class="relative block h-5.5 w-10 shrink-0 rounded-full transition-colors {localOnly ? 'bg-accent' : 'bg-(--track-off)'}"><span class="absolute top-0.75 h-4 w-4 rounded-full transition-all {localOnly ? 'left-5.25 bg-(--knob)' : 'left-0.75 bg-muted'}"></span></span>
						Quoted in {local} only
					</button>
				</div>
				{#if platforms.length}
					<Marked rows={platforms.length} top={36}>
						<div class="overflow-x-auto">
							<table class="num w-full min-w-180 border-collapse text-sm md:min-w-275">
								<thead><tr class="label text-[9px]! text-muted"><th scope="col" class="{stickyCell} py-2.5 pr-3 pl-4 text-left font-normal md:pl-6">Platform</th><th scope="col" class="hidden px-3 py-2.5 text-left font-normal md:table-cell">Type</th><th scope="col" class="px-3 py-2.5 text-left font-normal"><span class="md:hidden">On {net}</span><span class="hidden md:inline">Stablecoins on {net}</span></th><th scope="col" class="px-3 py-2.5 text-left font-normal">Deposit</th><th scope="col" class="px-3 py-2.5 text-left font-normal">Withdraw</th><th scope="col" class="px-3 py-2.5 text-right font-normal">Best {local} price</th><th scope="col" class="py-2.5 pr-4 pl-3 text-right font-normal md:pr-6">Checked</th></tr></thead>
								<tbody>
									{#each platforms as p (p.code)}
										<tr class="group border-t border-line-soft hover:bg-surface-2">
											<td class="{stickyCell} py-3 pr-3 pl-4 group-hover:bg-surface-2 md:pl-6"><a href="/exchanges/{p.code}" class="flex items-center gap-2.5"><span class="hidden md:inline-flex"><ProviderIcon src={p.icon} name={p.name} size={28} /></span><span class="flex flex-col"><span>{p.name}</span><span class="text-[11px] text-muted md:hidden">{kindLabel(p.kind)}</span></span></a></td>
											<td class="hidden px-3 py-3 text-[13px] text-muted md:table-cell">{kindLabel(p.kind)}</td>
											<td class="px-3 py-3"><span class="flex flex-wrap gap-1.5">{#each p.support.coins as c (c)}<span class="tag">{c}</span>{/each}</span></td>
											<td class="px-3 py-3 {p.support.deposit ? 'text-up' : 'text-muted'}" title={p.support.deposit === null ? 'Not stated on the platform’s pages' : undefined}>{yesNo(p.support.deposit)}</td>
											<td class="px-3 py-3 {p.support.withdraw ? 'text-up' : 'text-muted'}" title={p.support.withdraw === null ? 'Not stated on the platform’s pages' : undefined}>{yesNo(p.support.withdraw)}</td>
											<td class="px-3 py-3 text-right {p.price === null ? 'text-[13px] text-muted' : ''}">{p.price !== null ? money(p.price, local) : `Not quoted in ${local}`}</td>
											<td class="py-3 pr-4 pl-3 text-right text-[13px] text-muted md:pr-6"><a href={p.support.source.startsWith('http') ? p.support.source : `/exchanges/${p.code}`} target={p.support.source.startsWith('http') ? '_blank' : undefined} rel="noopener nofollow" class="hover:text-accent-fg">{shortDate(p.support.checked)}</a></td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
					</Marked>
				{:else}
					<Empty>No platforms match these filters.</Empty>
				{/if}
				<p class="border-t border-line-soft px-4 py-3 text-xs leading-normal text-muted md:px-6 md:py-3.5">{platforms.length} of {view.platforms.length} · Checked by hand on each platform’s<span class="hidden md:inline">{' deposit and withdrawal'}</span> pages.{' '}<span class="hidden md:inline">Fees and minimums vary; check the platform before sending.</span><span class="md:hidden">Check fees and minimums before sending.</span></p>
			{:else}
				<p class="mt-3 border-t border-line-soft px-4 py-6 text-center text-sm leading-normal text-muted md:px-6 md:py-8">Stablerate hasn’t checked which platforms support {net} yet.</p>
			{/if}
		</section>

		<p class="text-xs leading-relaxed text-muted">Supply, pools, DEX trades and prices in pools from CoinGecko on-chain data (GeckoTerminal), updated hourly. Exchange prices from Monierate. Which platforms support each network is checked by Stablerate on each platform’s own pages. For information only.</p>
	</div>
</main>
