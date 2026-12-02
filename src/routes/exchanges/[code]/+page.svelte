<script lang="ts">
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import Chips from '#lib/components/Chips.svelte';
	import Kpi from '#lib/components/Kpi.svelte';
	import RateChart from '#lib/components/RateChart.svelte';
	import Legend from '#lib/components/Legend.svelte';
	import ProviderIcon from '#lib/components/ProviderIcon.svelte';
	import Faq from '#lib/components/Faq.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { displayCoin } from '#lib/coins.ts';
	import { currencyMeta } from '#lib/currencies.ts';
	import { money, signed, ago, longDate, pct, num } from '#lib/format.ts';

	let { data } = $props();
	const p = $derived(data.ex.profile);
	const c = $derived(data.chosen);
	const b = $derived(data.board);
	const coin = $derived(c ? displayCoin(c.coin) : '');
	const local = $derived(c?.local ?? data.local);
	const me = $derived(b?.providers.find((r) => r.code === p.code) ?? null);
	const buyRank = $derived(b && me?.buy ? [...b.providers].filter((r) => r.buy).sort((x, y) => x.buy! - y.buy!).findIndex((r) => r.code === p.code) + 1 : null);
	const sellRank = $derived(b && me?.sell ? [...b.providers].filter((r) => r.sell).sort((x, y) => y.sell! - x.sell!).findIndex((r) => r.code === p.code) + 1 : null);
	const PRO = 'https://pro.monierate.com';

	// Chart: this exchange's daily close against the market composite.
	const dates = $derived([...new Set([...data.history.map((h) => h.date), ...data.market.map((h) => h.date)])].sort());
	const mine = $derived(dates.map((d) => data.history.find((h) => h.date === d)?.close ?? null));
	const mkt = $derived(dates.map((d) => data.market.find((h) => h.date === d)?.close ?? null));
	const ohlc = $derived([...data.history].reverse().slice(0, 14));
	const stats = $derived.by(() => {
		const h = data.history;
		if (!h.length) return null;
		const hi = Math.max(...h.map((x) => x.high)), lo = Math.min(...h.map((x) => x.low));
		const first = h[0].open, last = h[h.length - 1].close;
		return { hi, lo, change: ((last - first) / first) * 100, days: h.length };
	});
	const amounts = [10, 50, 100, 500, 1000, 5000];
	const handles = $derived(p.media_handles ?? []);
	const links = $derived([...(p.link ? [{ title: 'Website', url: p.link }] : []), ...(p.links ?? []).filter((l) => l.url !== p.link)]);
	const faq = $derived([
		...data.ex.extras.faq,
		{ q: `Is ${p.name} safe to use?`, a: `Stablerate shows ${p.name}'s prices but does not review or endorse exchanges. Check its licences, reviews and withdrawal limits before you trade, and start with a small amount.` },
		{ q: `How often are ${p.name}'s rates updated?`, a: `Monierate collects ${p.name}'s quotes throughout the day. The time of the latest quote is shown next to each price.` }
	]);
</script>

<svelte:head>
	<title>{p.name} {coin} rates{c ? ` in ${currencyMeta(local).country}` : ''} · Stablerate</title>
	<meta name="description" content="{p.name}'s live stablecoin buy and sell prices, history and how it compares with other exchanges." />
</svelte:head>

<Breadcrumbs items={[['Home', '/'], ['Exchanges', '/exchanges'], [p.name]]} />
<main class="wrap flex flex-col gap-6 pt-2 md:gap-8 md:pt-4">
	<header class="flex flex-wrap items-center justify-between gap-5">
		<div class="flex items-center gap-4">
			<ProviderIcon src={data.ex.icon} name={p.name} size={56} />
			<div>
				<h1 class="text-[30px] leading-tight tracking-[-0.03em] md:text-5xl">{p.name}</h1>
				<p class="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
					<span class="tag">{data.ex.extras.kind}</span>
					{#if p.is_trading === false}<span class="tag !text-down">Not trading</span>{/if}
					{#if me}<span>Updated {ago(me.updated)}</span>{/if}
				</p>
			</div>
		</div>
		{#if p.link}<a href={p.link} target="_blank" rel="noopener nofollow" class="btn btn-cta">Visit {p.name} <Icon name="ext" size={12} /></a>{/if}
	</header>

	<nav class="flex gap-1 border-b border-line" aria-label="Sections">
		<a href="#analytics" class="label border-b-2 border-cta px-3 py-3.5 !text-[11px]">Analytics</a>
		<a href="#profile" class="label border-b-2 border-transparent px-3 py-3.5 !text-[11px] text-muted hover:text-fg">Profile</a>
	</nav>

	<section id="analytics" class="flex scroll-mt-4 flex-col gap-6" aria-label="Analytics">
		{#if data.pairs.length > 1}
			<Chips options={data.pairs.map((x) => `${x.coin}/${x.local}`)} value={c ? `${c.coin}/${c.local}` : ''} label="Pair" format={(v) => { const [a, l] = v.split('/'); return `${displayCoin(a)}/${l}`; }} href={(v) => { const [a, l] = v.split('/'); return `?coin=${a}&cur=${l}&range=${data.range}`; }} small />
		{/if}

		{#if !c || !b}
			<div class="card"><Empty>{p.name} is not quoting any stablecoin pair right now.</Empty></div>
		{:else}
			<div class="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
				<Kpi label="Buy price" value={money(me?.buy ?? c.rate.rate_buy, local)} sub={buyRank ? `#${buyRank} of ${b.providers.length} to buy` : undefined} />
				<Kpi label="Sell price" value={money(me?.sell ?? c.rate.rate_sell, local)} sub={sellRank ? `#${sellRank} of ${b.providers.length} to sell` : undefined} />
				<Kpi label="Spread" value={money(me?.spread ?? c.rate.spread, local)} sub="Buy minus sell" />
				<Kpi label="vs best buy" value={me?.buy && b.bestBuy?.buy ? signed(me.buy - b.bestBuy.buy, local) : '—'} sub={b.bestBuy ? `Best: ${b.bestBuy.name}` : undefined} />
				<Kpi label="vs market average" value={me?.buy && b.stats.buy ? pct((me.buy / b.stats.buy - 1) * 100) : '—'} sub="On the buy price" />
				<Kpi label="{stats ? data.range : ''} change" value={stats ? pct(stats.change) : '—'} tone={stats ? (stats.change >= 0 ? 'up' : 'down') : undefined} sub="Daily close" />
			</div>

			<div class="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
				<section class="card p-4 md:p-6" aria-labelledby="hist-h">
					<div class="mb-4 flex flex-wrap items-center justify-between gap-3">
						<h2 id="hist-h" class="text-lg">{coin}/{local} rate history</h2>
						<Chips options={['30D', '90D', '1Y']} value={data.range} label="Range" href={(r) => `?coin=${c.coin}&cur=${c.local}&range=${r}`} small />
					</div>
					<RateChart {dates} height={260} format={(n) => money(n, local, 0)} label="{p.name} {coin}/{local} daily rate against the market" series={[{ label: p.name, color: 'var(--chart-buy)', values: mine }, { label: 'Market rate', color: 'var(--chart-ref)', values: mkt, dashed: true }]} />
					<div class="mt-4"><Legend items={[{ label: p.name, color: 'var(--chart-buy)' }, { label: 'Market rate', color: 'var(--chart-ref)', dashed: true }]} /></div>
				</section>
				<section class="card p-4 md:p-6" aria-labelledby="qc-h">
					<h2 id="qc-h" class="text-lg">Sell {coin} on {p.name}</h2>
					<table class="num mt-3 w-full text-sm">
						<tbody>
							{#each amounts as a (a)}
								<tr class="border-t border-line"><td class="py-2.5">{a.toLocaleString('en-US')} {coin}</td><td class="py-2.5 text-right">{money(me?.sell ? a * me.sell : null, local)}</td></tr>
							{/each}
						</tbody>
					</table>
					<a href="/converter?coin={c.coin}&cur={local}" class="btn btn-sm mt-4">Compare all exchanges</a>
				</section>
			</div>

			<div class="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
				<section class="card overflow-hidden" aria-labelledby="ohlc-h">
					<h2 id="ohlc-h" class="px-4 pt-4 text-lg md:px-6 md:pt-5">Daily prices</h2>
					{#if ohlc.length}
						<div class="mt-3 overflow-x-auto">
							<table class="num w-full min-w-[520px] text-sm">
								<thead><tr class="label !text-[9px] text-muted"><th scope="col" class="px-4 py-2 text-left font-normal md:px-6">Date</th><th scope="col" class="px-3 py-2 text-right font-normal">Open</th><th scope="col" class="px-3 py-2 text-right font-normal">High</th><th scope="col" class="px-3 py-2 text-right font-normal">Low</th><th scope="col" class="px-4 py-2 text-right font-normal md:px-6">Close</th></tr></thead>
								<tbody>
									{#each ohlc as r (r.date)}
										<tr class="border-t border-line"><td class="px-4 py-2.5 md:px-6">{longDate(r.date)}</td><td class="px-3 py-2.5 text-right">{num(r.open)}</td><td class="px-3 py-2.5 text-right">{num(r.high)}</td><td class="px-3 py-2.5 text-right">{num(r.low)}</td><td class="px-4 py-2.5 text-right md:px-6">{num(r.close)}</td></tr>
									{/each}
								</tbody>
							</table>
						</div>
						<div class="flex flex-col items-center gap-2.5 border-t border-line px-4 py-6 text-center">
							<span class="tag !border-accent !text-accent-fg">Monierate Pro</span>
							<p class="text-[15px]">See the full history and export it as CSV</p>
							<div class="flex gap-2"><a href={PRO} target="_blank" rel="noopener" class="btn btn-sm btn-cta">Sign in to unlock <Icon name="ext" size={12} /></a><a href={PRO} target="_blank" rel="noopener" class="btn btn-sm">Get Pro <Icon name="ext" size={12} /></a></div>
						</div>
					{:else}
						<Empty>No daily history for {p.name} on this pair yet.</Empty>
					{/if}
				</section>
				<section class="card p-4 md:p-6" aria-labelledby="st-h">
					<h2 id="st-h" class="text-lg">Statistics · {data.range}</h2>
					<dl class="mt-3 text-sm">
						{#each [['Highest', stats ? money(stats.hi, local) : '—'], ['Lowest', stats ? money(stats.lo, local) : '—'], ['Change', stats ? pct(stats.change) : '—'], ['Days of data', stats ? String(stats.days) : '—'], ['In market index', me ? (me.inIndex ? 'Yes' : 'No') : '—']] as [k, v] (k)}
							<div class="flex justify-between gap-3 border-t border-line py-2.5"><dt class="text-muted">{k}</dt><dd class="num">{v}</dd></div>
						{/each}
					</dl>
				</section>
			</div>
		{/if}
	</section>

	<section id="profile" class="flex scroll-mt-4 flex-col gap-6 pt-4" aria-labelledby="prof-h">
		<h2 id="prof-h" class="text-[26px] md:text-4xl">About <span class="text-accent">{p.name}</span></h2>
		<div class="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
			<div class="card p-4 md:p-6">
				{#if p.about || p.bio}
					<p class="text-[15px] leading-relaxed whitespace-pre-line">{p.about || p.bio}</p>
				{:else}
					<p class="text-sm text-muted">No description yet.</p>
				{/if}
				{#if data.ex.extras.paymentMethods.length}
					<h3 class="label mt-6 !text-[10px] text-muted">Payment methods</h3>
					<div class="mt-3 flex flex-wrap gap-2">{#each data.ex.extras.paymentMethods as m (m)}<span class="tag">{m}</span>{/each}</div>
				{/if}
			</div>
			<div class="card p-4 md:p-6">
				<h3 class="label !text-[10px] text-muted">Stablecoin pairs</h3>
				<ul class="mt-2 text-sm">
					{#each data.pairs as x (x.rate.pair)}
						<li class="flex justify-between gap-3 border-t border-line py-2.5"><a href="?coin={x.coin}&cur={x.local}" class="hover:text-accent-fg">{displayCoin(x.coin)}/{x.local}</a><span class="num text-muted">{money(x.rate.rate_buy, x.local)}</span></li>
					{/each}
				</ul>
				{#if links.length || handles.length}
					<h3 class="label mt-6 !text-[10px] text-muted">Links</h3>
					<div class="mt-3 flex flex-wrap gap-2">
						{#each links as l (l.url)}<a href={l.url} target="_blank" rel="noopener nofollow" class="btn btn-sm">{l.title} <Icon name="ext" size={12} /></a>{/each}
						{#each handles as h (h.media + h.handle)}<span class="tag">{h.media}: {h.handle}</span>{/each}
					</div>
				{/if}
			</div>
		</div>
		<Faq items={faq} />
		<p class="text-xs leading-relaxed text-muted">Profile and rates from Monierate. Stablerate is not affiliated with {p.name} and does not endorse any exchange. For information only, not financial advice.</p>
	</section>
</main>
