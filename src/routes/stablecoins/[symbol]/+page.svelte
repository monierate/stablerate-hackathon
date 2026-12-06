<script lang="ts">
	import { marketPath } from '#lib/markets.ts';
	import Seo from '#lib/components/Seo.svelte';
	import { canonical } from '#lib/seo.ts';
	import Marked from '#lib/components/Marked.svelte';
	// Stablecoin page, as on the Stablecoin / Stablecoin-mobile boards.
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import Chips from '#lib/components/Chips.svelte';
	import RateChart from '#lib/components/RateChart.svelte';
	import CoinIcon from '#lib/components/CoinIcon.svelte';
	import ProviderIcon from '#lib/components/ProviderIcon.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import SocialIcon from '#lib/components/SocialIcon.svelte';
	import { currencyMeta } from '#lib/currencies.ts';
	import { compact, money, pct, usd, longDate, num, ago } from '#lib/format.ts';
	import { onMount } from 'svelte';
	import { replaceState } from '$app/navigation';
	import { page } from '$app/state';

	let { data } = $props();
	const d = $derived(data.d);
	const f = $derived(d.facts);
	const meta = $derived(currencyMeta(data.local));
	// Enough decimals to tell small prices apart (cNGN is about $0.0007).
	const dec = (n: number | null) => (!n || n >= 10 ? 2 : n >= 0.1 ? 4 : Math.min(8, 2 + Math.ceil(-Math.log10(Math.abs(n)))));
	// A $1 peg reads $1.00; a tiny one (cNGN) gets the decimals it needs.
	const pegDec = (n: number | null) => (n && n < 0.1 ? dec(n) : 2);

	// Name with its last word in the accent colour ("Tether USD").
	const nameHead = $derived(f.name.split(' ').slice(0, -1).join(' '));
	const nameTail = $derived(f.name.split(' ').slice(-1)[0]);

	// Chart ranges switch in place: the data for each range is fetched from
	// ./chart (and the others preloaded in the background), the address is
	// updated without adding a history entry, and the page never reloads.
	const RANGES = ['24H', '7D', '30D', '90D', '1Y', 'ALL'] as const;
	type Range = (typeof RANGES)[number];
	type Series = Pick<typeof data.d, 'pegHistory' | 'candles' | 'capCandles' | 'marketCaps'>;
	const seriesOf = (x: typeof data.d): Series => ({ pegHistory: x.pegHistory, candles: x.candles, capCandles: x.capCandles, marketCaps: x.marketCaps });
	// Writable deriveds: picking a range overrides them; a new coin (or a link
	// with another range) resets them to what the server sent.
	let range = $derived<Range>(data.range);
	let ch = $derived<Series>(seriesOf(data.d));
	let loadingRange = $state<Range | null>(null);
	const store = $derived(new Map<Range, Promise<Series | null>>([[data.range, Promise.resolve(seriesOf(data.d))]]));
	function fetchRange(r: Range) {
		let p = store.get(r);
		if (!p) {
			p = fetch(`/stablecoins/${f.symbol.toLowerCase()}/chart?range=${r}`)
				.then((res) => (res.ok ? (res.json() as Promise<Series>) : null))
				.catch(() => null);
			store.set(r, p);
			p.then((v) => { if (!v) store.delete(r); }); // retry next time
		}
		return p;
	}
	async function pickRange(r: Range) {
		if (r === range) return;
		range = r;
		const url = new URL(page.url.href);
		url.searchParams.set('range', r);
		replaceState(url, page.state);
		loadingRange = r;
		const v = await fetchRange(r);
		if (range !== r) return; // another range was picked meanwhile
		loadingRange = null;
		if (v) ch = v;
	}
	// Once the page is up, quietly load the other ranges one at a time.
	onMount(() => {
		let stop = false;
		const t = setTimeout(async () => {
			for (const r of RANGES) {
				if (stop) return;
				await fetchRange(r);
			}
		}, 800);
		return () => {
			stop = true;
			clearTimeout(t);
		};
	});

	// Chart: price as candlesticks (with the peg band), or market cap.
	let view = $state<'Price' | 'Market cap'>('Price');
	// Line or bar chart, remembered per view: price opens as candlesticks, market cap as a line.
	let styles = $state<Record<'Price' | 'Market cap', 'Line' | 'Bar'>>({ Price: 'Bar', 'Market cap': 'Line' });
	const style = $derived(styles[view]);
	const candleDates = $derived(ch.candles.map((c) => c.date));
	const useCandles = $derived(style === 'Bar' && ch.candles.length > 1);
	// "hour", "4 hours", "day" or "4 days": the time each candle covers, from their spacing.
	const ms = (iso: string) => Date.parse(iso.length === 16 ? iso + ':00Z' : iso);
	const perCandle = (list: string[]) => {
		const hours = list.length > 1 ? Math.max(1, Math.round((ms(list[list.length - 1]) - ms(list[0])) / (list.length - 1) / 3600000)) : 24;
		if (hours < 24) return hours === 1 ? 'hour' : `${hours} hours`;
		const days = Math.round(hours / 24);
		return days === 1 ? 'day' : `${days} days`;
	};
	const capDates = $derived(ch.marketCaps.map((m) => m.date));
	const capCandleDates = $derived(ch.capCandles.map((c) => c.date));
	const capCandles = $derived(style === 'Bar' && ch.capCandles.length > 1);

	// Peg history and health.
	const dates = $derived(ch.pegHistory.map((p) => p.date));
	const prices = $derived(ch.pegHistory.map((p) => p.price));
	const band = $derived(d.pegValue ? { label: '±0.5% of peg', lo: dates.map(() => d.pegValue! * 0.995), hi: dates.map(() => d.pegValue! * 1.005) } : undefined);
	const low = $derived(ch.pegHistory.length ? ch.pegHistory.reduce((a, b) => (b.price < a.price ? b : a)) : null);
	const offDays = $derived(d.pegValue ? ch.pegHistory.filter((p) => Math.abs(p.price / d.pegValue! - 1) > 0.005).length : 0);
	const rangeDays = $derived(ch.pegHistory.length);
	// 24H and 7D use intraday points, so their wording is about a period, not a count of days.
	const intraday = $derived(range === '24H' || range === '7D');
	const span = $derived(range === '24H' ? 'the last 24 hours' : range === '7D' ? 'the last 7 days' : `the last ${rangeDays} days`);
	const onPeg = $derived(d.deviation !== null && Math.abs(d.deviation) <= 0.5);
	const recovery = $derived.by(() => {
		if (!low || !d.pegValue || intraday) return null;
		const i = ch.pegHistory.indexOf(low);
		const back = ch.pegHistory.slice(i).findIndex((p) => Math.abs(p.price / d.pegValue! - 1) <= 0.001);
		return back > 0 ? back : null;
	});

	const REGIONS = ['All regions', 'Africa', 'Europe', 'Asia', 'Middle East', 'Latin America', 'North America'] as const;
	let region = $state<(typeof REGIONS)[number]>('All regions');
	const markets = $derived(d.markets.filter((m) => region === 'All regions' || currencyMeta(m.local).region === region));
	const maxPrem = $derived(Math.max(1, ...d.markets.map((m) => Math.abs(m.premium ?? 0))));

	const about = $derived(
		[
			['Issuer', f.issuer],
			['Based in', f.issuerHq],
			['Pegged to', f.peg ? (f.peg === 'Gold' ? 'One troy ounce of gold' : f.peg === 'USD' ? 'US dollar (1:1)' : `${f.peg} (1:1)`) : null],
			['Type', f.type],
			['Launched', f.launched ? String(f.launched) : null],
			['Reserves', f.reserves]
		].filter(([, v]) => v) as [string, string][]
	);
	const describe = $derived(
		`${f.display} is ${f.peg === 'USD' ? 'a dollar stablecoin' : 'a stablecoin'}${f.issuer ? ` issued by ${f.issuer}` : ''}.` +
			(f.peg && f.peg !== 'Gold' ? ` Each token is meant to be redeemable for one ${f.peg === 'USD' ? 'US dollar' : f.peg}${f.reserves ? `, backed by ${f.reserves.charAt(0).toLowerCase() + f.reserves.slice(1)}` : ''}.` : '')
	);
	// Coins Monierate only quotes against other coins (cNGN): one list per pair, picked with chips.
	let via = $state<string | null>(null);
	const alt = $derived(d.altBest.find((o) => o.via === via) ?? d.altBest[0] ?? null);
	const best = $derived(d.board ? [...d.board.providers].filter((r) => r.buy).sort((a, b) => a.buy! - b.buy!).slice(0, 5) : []);

	const faq = $derived([
		{ q: `Is ${f.display} always worth ${f.peg === 'USD' ? '$1' : 'its peg'}?`, a: d.pegValue ? `${f.display} aims to trade at ${usd(d.pegValue, pegDec(d.pegValue))}${offDays === 0 && rangeDays ? ` and has stayed within 0.5% of that over ${span}` : intraday ? `, and moved more than 0.5% away from it at times in ${span}` : `, and moved more than 0.5% away from it on ${offDays} of ${span}`}. Its price can still move, especially during market stress.` : `${f.display} does not have a fixed US dollar target.` },
		{ q: `Where is the cheapest place to buy ${f.display} in ${meta.country}?`, a: d.board?.bestBuy ? `Right now ${d.board.bestBuy.name} has the lowest buy price, at ${money(d.board.bestBuy.buy, data.local)}. ${d.board.providers.length} exchanges quote ${f.display} for ${meta.name}.` : `Monierate doesn't track any exchange quoting ${f.display} for ${meta.name} yet.` },
		{ q: `Which blockchain should I use to send ${f.display}?`, a: d.chains.length ? `${f.display} is available on ${d.chains.slice(0, 6).join(', ')}${d.chains.length > 6 ? ' and more' : ''}. Use the network your exchange and the receiver both support; fees and speed differ by network.` : `Use the network your exchange and the receiver both support.` },
		{ q: `What backs ${f.display}?`, a: f.reserves ? `${f.issuer ?? 'The issuer'} reports ${f.reserves.charAt(0).toLowerCase() + f.reserves.slice(1)}. Read the issuer's own reports for the latest figures.` : `Read the issuer's own disclosures for what backs ${f.display}.` },
		{ q: `Why is ${f.display} more expensive in ${meta.name.split(' ').pop()} than the ${d.board?.reference.short ?? 'official'} rate?`, a: `The ${d.board?.reference.label.replace(/^O/, 'o').replace(/^M/, 'm') ?? 'official rate'} is a reference for the dollar. ${f.display} prices reflect what traders actually pay, which rises when dollars are hard to get locally.` }
	]);
	// Supply and demand on-chain: shown only when DEX trades were counted.
	const oc = $derived(d.onchain && d.onchain.bought + d.onchain.sold > 0 ? d.onchain : null);
	const buyShare = $derived(oc ? (oc.bought / (oc.bought + oc.sold)) * 100 : 0);
	const walletShare = $derived(oc?.buyers != null && oc.sellers != null && oc.buyers + oc.sellers > 0 ? (oc.buyers / (oc.buyers + oc.sellers)) * 100 : null);
	const mood = $derived(buyShare >= 52 ? { label: 'More buying', cls: 'text-(--chart-buy)' } : buyShare <= 48 ? { label: 'More selling', cls: 'text-(--chart-sell)' } : { label: 'Balanced', cls: 'text-muted' });

	let open = $state(0);
	const SOCIAL = { x: 'X', telegram: 'Telegram', discord: 'Discord', reddit: 'Reddit', github: 'GitHub', facebook: 'Facebook' } as const;
</script>

<Seo
	title="{f.name} ({f.display}) price today, peg and where to buy · Stablerate"
	description="{f.name} ({f.display}) live price, updated in real time: peg health, market cap, issuer, attestations and where to buy {f.display} in {meta.country} and other markets."
	canonical={canonical(`/stablecoins/${f.symbol.toLowerCase()}`)}
	image={d.image ?? undefined}
	jsonld={[{ '@context': 'https://schema.org', '@type': 'FinancialProduct', name: f.name, alternateName: f.display, url: canonical(`/stablecoins/${f.symbol.toLowerCase()}`), description: describe, ...(f.issuer ? { provider: { '@type': 'Organization', name: f.issuer, ...(d.homepage ? { url: d.homepage } : {}) } } : {}), ...(d.image ? { image: d.image } : {}) }]}
/>

{#snippet aboutCard(hid: string)}
<section class="card flex h-full flex-col gap-4 p-5" aria-labelledby={hid}>
	<h2 id={hid} class="text-lg">About {f.name}</h2>
	<p class="text-sm leading-[1.6] text-muted">{describe}</p>
	<div class="rounded-lg border border-line-mid text-[13px]">
		{#each about as [k, v], i (k)}<div class="flex justify-between gap-3 p-3 {i ? 'border-t border-line-soft' : ''}"><span class="shrink-0 text-muted">{k}</span><span class="text-right">{v}</span></div>{/each}
		{#if f.transparency}<div class="flex justify-between gap-3 border-t border-line-soft p-3"><span class="text-muted">Attestations</span><a href={f.transparency} target="_blank" rel="noopener nofollow" class="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-accent-fg underline">View reports <Icon name="ext" size={11} /></a></div>{/if}
	</div>
	{#if d.chains.length}
		<div><p class="label mb-2.5 text-[9px]! text-muted">Available on</p><div class="flex flex-wrap gap-1.5">{#each d.chains.slice(0, 12) as c (c)}<span class="tag">{c}</span>{/each}{#if d.chains.length > 12}<span class="tag">+{d.chains.length - 12}</span>{/if}</div></div>
	{/if}
	{#if d.socials.length}
		<div><p class="label mb-2.5 text-[9px]! text-muted">Follow {f.display}</p><div class="flex flex-wrap gap-1.5">{#each d.socials as s (s.url)}<a href={s.url} target="_blank" rel="noopener nofollow" class="btn btn-sm w-9! px-0! text-muted hover:text-fg" aria-label="{f.display} on {SOCIAL[s.kind]}" title={SOCIAL[s.kind]}><SocialIcon kind={s.kind} size={15} /></a>{/each}</div></div>
	{/if}
	{#if d.homepage || d.coingeckoUrl}
		<div class="grid gap-2 {d.homepage && d.coingeckoUrl ? 'grid-cols-2' : ''}">
			{#if d.homepage}<a href={d.homepage} target="_blank" rel="noopener nofollow" class="btn font-sans text-xs! normal-case! tracking-normal!">Official website <Icon name="ext" size={12} /></a>{/if}
			{#if d.coingeckoUrl}<a href={d.coingeckoUrl} target="_blank" rel="noopener nofollow" class="btn font-sans text-xs! normal-case! tracking-normal!">CoinGecko <Icon name="ext" size={12} /></a>{/if}
		</div>
	{/if}
</section>
{/snippet}

<Breadcrumbs items={[['Home', '/'], ['Stablecoins', '/stablecoins'], [f.name]]} />
<main class="wrap flex flex-col gap-6 pt-4 md:pt-6">
	<header class="flex flex-wrap items-end justify-between gap-6">
		<div class="flex items-center gap-4.5">
			<span class="md:hidden"><CoinIcon src={d.image} symbol={f.display} size={40} /></span><span class="hidden md:block"><CoinIcon src={d.image} symbol={f.display} size={64} /></span>
			<div>
				<div class="flex flex-wrap items-center gap-2.5">
					<h1 class="text-[length:clamp(30px,calc(22.112px_+_2.022vw),48px)] leading-[1.05] tracking-[-0.03em]">{nameHead} <span class="text-accent">{nameTail}</span></h1>
					<span class="label text-[9px]! tracking-[0.12em]! text-muted md:text-xs! md:tracking-[0.16em]!">{f.display}</span>
				</div>
				<div class="mt-2.5 flex flex-wrap gap-1.5">
					{#if f.peg}<span class="tag">{f.peg} peg</span>{/if}
					{#if f.type}<span class="tag">{f.type}</span>{/if}
					{#if new Set(d.markets.map((m) => currencyMeta(m.local).region)).size > 1}<span class="tag">Global</span>{/if}
					{#if d.rank}<span class="tag border-accent! text-accent-fg!">#{d.rank} by market cap</span>{/if}
				</div>
			</div>
		</div>
		{#if d.board}
			<div class="flex gap-2">
				<a href="/converter/1-{f.symbol.toLowerCase()}-to-{data.local.toLowerCase()}" class="btn font-sans text-[13px]! normal-case! tracking-normal!">Convert {f.display}</a>
				<a href={marketPath(f.symbol, data.local)} class="btn btn-cta">{f.display} market <Icon name="arrow" size={12} /></a>
			</div>
		{/if}
	</header>

	<section class="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6" aria-label="Key figures" data-nosnippet>
		{#each [['Price', d.price !== null ? usd(d.price, dec(d.price)) : '—', d.pegValue && d.deviation !== null ? `${pct(d.deviation)} from ${usd(d.pegValue, pegDec(d.pegValue))}` : 'CoinGecko', ''], ['Peg health', d.pegValue ? (onPeg ? 'On peg' : 'Off peg') : '—', d.pegValue ? (offDays === 0 ? (intraday ? `Within ±0.5% over ${span}` : `Within ±0.5% for ${rangeDays} days`) : intraday ? `Off by 0.5%+ at times in ${span}` : `Off by 0.5%+ on ${offDays} of ${rangeDays} days`) : 'No fixed USD target', d.pegValue ? (onPeg && offDays === 0 ? 'text-up' : 'text-down') : ''], ['Market cap', compact(d.marketCap), 'CoinGecko', ''], ['Circulating supply', compact(d.supply, ''), 'Across all chains', ''], ['Local markets', `${d.markets.length} ${d.markets.length === 1 ? 'country' : 'countries'}`, 'Quoted for local currency', ''], ['Exchanges', String(d.exchangesWorldwide || '—'), `Quoting ${f.display} worldwide`, '']] as [label, value, sub, tone] (label)}
			<div class="card p-4">
				<p class="label text-[9px]! text-muted">{label}</p>
				<p class="num mt-2.5 text-[length:clamp(20px,calc(18.247px_+_0.449vw),24px)] tracking-[-0.02em]">{value}</p>
				<p class="mt-1 text-[11px] {tone || 'text-muted'}">{sub}</p>
			</div>
		{/each}
	</section>

	<div class="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)] lg:items-stretch">
		<div class="flex min-w-0 flex-col gap-6">
			<section class="card flex flex-1 flex-col p-4 md:p-6" aria-labelledby="pg-h">
				<div class="mb-4 flex flex-col gap-3">
					<div><h2 id="pg-h" class="text-[17px] md:text-xl">{view === 'Price' ? 'Peg history' : 'Market cap'}</h2><p class="mt-1 text-[13px] text-muted">{#if view === 'Market cap'}{f.display} market cap in US dollars, from CoinGecko{capCandles ? `, one candle per ${perCandle(capCandleDates)}` : ''}. Hover for {capCandles ? 'each candle' : intraday ? 'values' : 'daily values'}.{:else}{f.display} price in US dollars{useCandles ? `, one candle per ${perCandle(candleDates)}` : ''}.{#if band}{' '}The shaded band is ±0.5% around {usd(d.pegValue, pegDec(d.pegValue))}.{/if} Hover for {useCandles ? 'each candle' : intraday ? 'values' : 'daily values'}.{/if}</p></div>
					<div class="flex flex-wrap items-center gap-2"><Chips options={['Price', 'Market cap'] as const} value={view} label="Chart" onpick={(v) => (view = v)} small cls="px-2! md:h-8! md:px-2.5!" /><span class="hidden h-5 w-px bg-line-strong sm:block" aria-hidden="true"></span><div role="group" aria-label="Chart type" class="flex gap-1.5">{#each [['Line', 'chart-line', 'Line chart'], ['Bar', 'chart-candle', 'Candlestick chart']] as [k, icon, name] (k)}<button type="button" aria-pressed={style === k} aria-label={name} title={name} class="btn btn-sm w-11! px-0! md:h-8! md:w-9!" onclick={() => (styles[view] = k as 'Line' | 'Bar')}><Icon name={icon} size={16} /></button>{/each}</div><span class="hidden h-5 w-px bg-line-strong sm:block" aria-hidden="true"></span><Chips options={RANGES} value={range} label="Range" onpick={pickRange} small cls="px-2! md:h-8! md:px-2.5!" /></div>
				</div>
				<div class="relative min-h-95 flex-1 transition-opacity {loadingRange ? 'opacity-40' : ''}" aria-busy={!!loadingRange}>{#if view === 'Market cap'}{#if capCandles}<RateChart dates={capCandleDates} fit candles={ch.capCandles} format={(n) => compact(n)} label="{f.display} market cap in US dollars, candlesticks" series={[]} />{:else}<RateChart dates={capDates} fit area format={(n) => compact(n)} label="{f.display} market cap in US dollars" series={[{ label: 'Market cap', color: 'var(--chart-buy)', values: ch.marketCaps.map((m) => m.value) }]} />{/if}{:else if useCandles}<RateChart dates={candleDates} fit candles={ch.candles} band={d.pegValue ? { label: '±0.5% of peg', lo: candleDates.map(() => d.pegValue! * 0.995), hi: candleDates.map(() => d.pegValue! * 1.005) } : undefined} format={(n) => usd(n, dec(n))} label="{f.display} price in US dollars, candlesticks" series={d.pegValue ? [{ label: 'Peg', color: 'var(--chart-ref)', values: candleDates.map(() => d.pegValue), dashed: true }] : []} />{:else}<RateChart {dates} fit {band} format={(n) => usd(n, dec(n))} label="{f.display} price in US dollars" series={[{ label: 'Price', color: 'var(--chart-buy)', values: prices }, ...(d.pegValue ? [{ label: 'Peg', color: 'var(--chart-ref)', values: dates.map(() => d.pegValue), dashed: true }] : [])]} />{/if}</div>
				{#if view === 'Price' && low && d.pegValue}
					<p class="mt-3.5 flex items-center gap-2 text-xs text-muted"><span class="h-1.5 w-1.5 shrink-0 rounded-full bg-(--chart-sell)"></span>Lowest in {intraday ? span : `${rangeDays} days`}: {usd(low.price, dec(low.price))} on {longDate(low.date)} ({pct((low.price / d.pegValue - 1) * 100)}){#if recovery}, back on peg within {recovery} day{recovery === 1 ? '' : 's'}{/if}.</p>
				{/if}
			</section>

		</div>

		<div class="hidden lg:block">{@render aboutCard('ab-h')}</div>
	</div>

	<!-- Best place to buy and the comparison side by side on desktop -->
	<div class="grid items-start gap-6 lg:grid-cols-2">
		<section class="card overflow-hidden" aria-labelledby="tx-h">
			<div class="flex items-center justify-between px-4 py-4.5 md:px-5">
				<h2 id="tx-h" class="text-lg">{#if !best.length && alt}Best place to buy {f.display}{:else}Best place to buy {f.display} in {meta.country}{/if}</h2>
				{#if d.board}<a href="/{f.symbol}-{data.local}" class="text-[13px] text-accent-fg underline">All {d.board.providers.length}</a>{/if}
			</div>
			<Marked rows={best.length || (alt?.rows.length ?? 0)}>
			{#each best as r, i (r.code)}
				<a href="/exchanges/{r.code}?cur={data.local}" data-coin={f.symbol} class="num flex items-center gap-3 border-t border-line-soft px-4 py-3 hover:bg-surface-2 md:px-5">
					<span class="label w-3.5 text-[10px]! text-muted">{i + 1}</span><ProviderIcon src={r.icon} name={r.name} size={28} /><span class="flex-1 text-sm">{r.name}</span><span class="text-sm">{money(r.buy, data.local)}</span>
				</a>
			{:else}
				{#if alt}
					{#if d.altBest.length > 1}
						<div class="border-t border-line-soft px-4 py-3 md:px-5"><Chips options={d.altBest.map((o) => o.via)} value={alt.via} label="Pay with" onpick={(v) => (via = v)} small /></div>
					{/if}
					{#each alt.rows as r, i (r.code)}
						<a href="/exchanges/{r.code}" class="num flex items-center gap-3 border-t border-line-soft px-4 py-3 hover:bg-surface-2 md:px-5">
							<span class="label w-3.5 text-[10px]! text-muted">{i + 1}</span><ProviderIcon src={r.icon} name={r.name} size={28} /><span class="flex-1 text-sm">{r.name}</span><span class="text-right text-sm">{num(r.amount, 2)} {f.display}<span class="block text-[11px] text-muted">per 1 {alt.via}</span></span>
						</a>
					{/each}
				{:else}
					<div class="border-t border-line-soft"><Empty>Monierate doesn't track any exchange quoting {f.display} yet.</Empty></div>
				{/if}
			{/each}
			</Marked>
		</section>
		{#if d.peers.length > 1}
			<section class="card overflow-hidden" aria-labelledby="cm-h">
				<div class="px-4 py-4.5 md:px-6"><h2 id="cm-h" class="text-lg">{f.display} vs other dollar stablecoins</h2><p class="mt-1 text-[13px] text-muted">Spread and exchange count are for {meta.country}.</p></div>
				<Marked rows={(d.peers).length} top={36}>
				<div class="overflow-x-auto">
					<table class="num w-full text-sm md:min-w-130">
						<thead><tr class="label text-[9px]! text-muted"><th scope="col" class="px-4 py-2.5 text-left font-normal md:px-6">Coin</th><th scope="col" class="px-3 py-2.5 text-right font-normal">Price</th><th scope="col" class="px-3 py-2.5 text-right font-normal">From peg</th><th scope="col" class="px-3 py-2.5 text-right font-normal">{data.local} spread</th><th scope="col" class="hidden px-4 py-2.5 text-right font-normal md:table-cell md:px-6">Exchanges</th></tr></thead>
						<tbody>
							{#each d.peers as c (c.symbol)}
								<tr class="border-t border-line-soft {c.symbol === f.symbol ? 'bg-accent-soft' : 'hover:bg-surface-2'}">
									<td class="px-4 py-3 md:px-6"><a href="/stablecoins/{c.symbol.toLowerCase()}" class="hover:text-accent-fg"><span class="label text-[11px]!">{c.display}</span></a>{#if c.type}<span class="ml-2 hidden text-[11px] text-muted md:inline">{c.type}</span>{/if}</td>
									<td class="px-3 py-3 text-right">{c.price !== null ? usd(c.price, 4) : '—'}</td>
									<td class="px-3 py-3 text-right text-muted">{pct(c.deviation)}</td>
									<td class="px-3 py-3 text-right">{money(c.spread, data.local)}</td>
									<td class="hidden px-4 py-3 text-right md:table-cell md:px-6">{c.exchanges ?? '—'}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				</Marked>
			</section>
		{/if}
	</div>

	{#if d.dexPools.length}
		<!-- Top DEX pools by liquidity (CoinGecko onchain data) -->
		<section class="card overflow-hidden" aria-labelledby="dx-h">
			<div class="px-4 py-4.5 md:px-6">
				<h2 id="dx-h" class="text-lg">Buy {f.display} on a DEX</h2>
				<p class="mt-1 text-[13px] text-muted">The {d.dexPools.length} pools with the most liquidity across {[...new Set(d.dexPools.map((p) => p.network))].join(', ')}. From GeckoTerminal (CoinGecko).</p>
			</div>
			<Marked rows={(d.dexPools).length} top={0} class="md:hidden">
			<ul>
				{#each d.dexPools as p, i (p.url)}
					<li class="border-t border-line-soft"><a href={p.url} target="_blank" rel="noopener nofollow" class="num flex items-center gap-3 px-4 py-3">
						<span class="label w-3.5 text-[10px]! text-muted">{i + 1}</span>
						<span class="min-w-0 flex-1"><span class="block truncate text-sm">{p.dex}</span><span class="block truncate text-[11px] text-muted">{p.pair} · {p.network}</span></span>
						<span class="text-right"><span class="block text-sm">{compact(p.liquidity)}</span><span class="text-[11px] text-muted">liquidity</span></span>
					</a></li>
				{/each}
			</ul>
			</Marked>
			<Marked rows={(d.dexPools).length} top={36} class="hidden md:block">
			<div class="overflow-x-auto">
				<table class="num w-full text-sm">
					<thead><tr class="label text-[9px]! text-muted"><th scope="col" class="w-10 px-4 py-2.5 text-left font-normal md:px-6">#</th><th scope="col" class="px-3 py-2.5 text-left font-normal">DEX</th><th scope="col" class="px-3 py-2.5 text-left font-normal">Pool</th><th scope="col" class="px-3 py-2.5 text-left font-normal">Chain</th><th scope="col" class="px-3 py-2.5 text-right font-normal">Liquidity</th><th scope="col" class="px-3 py-2.5 text-right font-normal">24h volume</th><th scope="col" class="px-4 py-2.5 font-normal md:px-6"><span class="sr-only">Link</span></th></tr></thead>
					<tbody>
						{#each d.dexPools as p, i (p.url)}
							<tr class="border-t border-line-soft hover:bg-surface-2">
								<td class="px-4 py-3 text-muted md:px-6">{i + 1}</td>
								<td class="px-3 py-3">{p.dex}</td>
								<td class="px-3 py-3 text-muted">{p.pair}</td>
								<td class="px-3 py-3 text-muted">{p.network}</td>
								<td class="px-3 py-3 text-right">{compact(p.liquidity)}</td>
								<td class="px-3 py-3 text-right">{compact(p.volume24h)}</td>
								<td class="px-4 py-3 text-right md:px-6"><a href={p.url} target="_blank" rel="noopener nofollow" class="inline-flex items-center gap-1 text-[13px] text-accent-fg underline">View pool <Icon name="ext" size={11} /></a></td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			</Marked>
		</section>
	{/if}

	{#if oc}
		<!-- Supply and demand on-chain (CoinGecko onchain data; method in docs/stablecoin-onchain.md) -->
		<section class="card overflow-hidden" aria-labelledby="oc-h" data-nosnippet>
			{#snippet split(share: number | null, h: string)}
				<span class="flex {h} gap-0.5 overflow-hidden rounded-full">{#if share !== null}<span class="bg-(--chart-buy)" style="width: {share}%"></span><span class="flex-1 bg-(--chart-sell)"></span>{:else}<span class="flex-1 bg-(--chart-grid)"></span>{/if}</span>
			{/snippet}
			{#snippet stat(label: string, value: string, tone: string, toneCls: string, sub: string, bar: number | null | undefined, cls: string)}
				<div class="flex min-w-0 flex-col gap-2 px-4 py-3.5 md:px-6 md:py-4.5 {cls}">
					<p class="label text-[9px]! text-muted">{label}</p>
					<p class="num flex flex-wrap items-baseline gap-2.5 text-xl tracking-[-0.02em] md:text-2xl">{value}{#if tone}<span class="text-xs tracking-normal {toneCls}">{tone}</span>{/if}</p>
					{#if bar !== undefined}{@render split(bar, 'h-1.5')}{/if}
					<p class="text-[11px] text-muted">{sub}</p>
				</div>
			{/snippet}
			<div class="px-4 py-4.5 md:px-6">
				<h2 id="oc-h" class="text-lg md:text-xl">{f.display} supply and demand on-chain</h2>
				<p class="mt-1 text-[13px] text-muted">Buying and selling on decentralised exchanges in the last 24 hours, and {f.display} supply across chains. From CoinGecko on-chain data (GeckoTerminal).</p>
			</div>
			<div class="grid grid-cols-2 border-t border-line-soft lg:grid-cols-4">
				{@render stat('Buy pressure · 24H', `${Math.round(buyShare)}%`, mood.label, mood.cls, `${num(oc.bought, 0)} buys · ${num(oc.sold, 0)} sells`, buyShare, '')}
				{@render stat('Wallets · 24H', oc.buyers !== null ? num(oc.buyers, 0) : '—', oc.buyers !== null ? 'buyers' : '', 'text-muted', oc.buyers !== null && oc.sellers !== null ? `${num(oc.sellers, 0)} sellers · ${walletShare !== null ? Math.round(walletShare) : '—'}% of wallets bought` : 'Not reported for these pools', walletShare, 'border-l border-line-soft')}
				{@render stat('Supply · 30 days', pct(oc.supply30, 1), oc.created30 !== null ? (oc.created30 < 0 ? '−' : '+') + compact(Math.abs(oc.created30)) : '', 'text-muted', `${oc.created30 !== null && oc.created30 < 0 ? `${f.display} destroyed, net` : `New ${f.display} created, net`} · 7 days ${pct(oc.supply7, 1)}`, undefined, 'border-t border-line-soft lg:border-t-0 lg:border-l')}
				{@render stat('Holders', oc.holders ? compact(oc.holders.count, '') : '—', oc.holders ? pct(oc.holders.change30, 1) : '', 'text-muted', oc.holders ? `Wallets holding ${f.display} on ${oc.holders.chains} chain${oc.holders.chains === 1 ? '' : 's'} · 30-day change` : 'Not available for this coin', undefined, 'border-t border-l border-line-soft lg:border-t-0')}
			</div>

			<div class="grid border-t border-line-soft lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
				<div class="flex min-w-0 flex-col gap-3 px-4 py-4.5 md:px-6">
					<div><h3 class="text-[15px]">Buy share by day</h3><p class="mt-1 text-xs text-muted">Share of DEX trades that bought {f.display} each day. Above the dashed 50% line, more trades bought than sold.</p></div>
					{#if oc.history.length > 1}
						<RateChart dates={oc.history.map((h) => h.date)} height={180} format={(n) => `${num(n, 1)}%`} label="Share of DEX trades that bought {f.display} each day" series={[{ label: 'Buy share', color: 'var(--chart-buy)', values: oc.history.map((h) => h.share) }, { label: 'Even', color: 'var(--chart-ref)', values: oc.history.map(() => 50), dashed: true }]} />
					{:else}
						<div class="flex h-45 items-center justify-center rounded-lg border border-dashed border-line-mid px-6 text-center text-[13px] text-muted">Stablerate started saving these daily figures on {longDate(oc.since ?? new Date().toISOString().slice(0, 10))}. The chart fills in from the next day.</div>
					{/if}
					<p class="text-[11px] text-muted">Daily figures are saved by Stablerate from CoinGecko’s 24-hour totals.</p>
				</div>
				{#if oc.chains.length}
					<div class="flex min-w-0 flex-col gap-2 border-t border-line-soft px-4 py-4.5 md:px-6 lg:border-t-0 lg:border-l">
						<div class="mb-1"><h3 class="text-[15px]">Supply by chain</h3><p class="mt-1 text-xs text-muted">{f.display} on each blockchain<span class="hidden md:inline">, and its change over 30 days</span>. Total {compact(oc.chainsTotal)}.</p></div>
						{#each oc.chains as c, i (c.network)}
							{@const share = oc.chainsTotal ? (c.usd / oc.chainsTotal) * 100 : 0}
							<div class="grid grid-cols-[92px_1fr_62px] items-center gap-3 py-2.5 md:grid-cols-[110px_1fr_74px_64px] {i ? 'border-t border-line-soft' : ''}">
								<span class="text-[13px]">{c.network}</span>
								<span class="flex items-center gap-2"><span class="h-1.5 flex-1 overflow-hidden rounded-full bg-(--chart-grid)"><span class="block h-full rounded-full bg-(--chart-buy)" style="width: {share}%"></span></span><span class="num w-7 text-right text-[11px] text-muted">{Math.round(share)}%</span></span>
								<span class="num text-right text-[13px]">{compact(c.usd)}</span>
								<span class="num hidden text-right text-xs md:block {c.change30 === null ? 'text-muted' : c.change30 > 0 ? 'text-up' : c.change30 < 0 ? 'text-down' : 'text-muted'}">{pct(c.change30, 1)}</span>
							</div>
						{/each}
					</div>
				{/if}
			</div>

			{#if oc.pools.length}
				<div class="border-t border-line-soft">
					<div class="px-4 pt-4.5 pb-2.5 md:px-6"><h3 class="text-[15px]">By pool, last 24 hours</h3><p class="mt-1 text-xs text-muted">Trades counted from {f.display}’s side. Price in pool is 1 {f.display} in the other stablecoin; below 1 means {f.display} is being sold into the pool.</p></div>
					<Marked rows={oc.pools.length} top={0} class="md:hidden">
						<ul>
							{#each oc.pools as p (p.url)}
								{@const share = p.bought + p.sold ? (p.bought / (p.bought + p.sold)) * 100 : null}
								<li class="border-t border-line-soft"><a href={p.url} target="_blank" rel="noopener nofollow" class="flex flex-col gap-2 px-4 py-3">
									<span class="flex justify-between gap-3"><span class="min-w-0"><span class="block truncate text-sm">{p.pair}</span><span class="text-[11px] text-muted">{p.dex} · {p.network}</span></span><span class="num text-right text-[13px]">{p.price !== null ? `${num(p.price, 4)} ${p.peer}` : '—'}<span class="block text-[11px] {p.price === null ? 'text-muted' : p.price > 1 ? 'text-up' : p.price < 1 ? 'text-down' : 'text-muted'}">{p.price !== null ? pct((p.price - 1) * 100) : 'not a stablecoin pair'}</span></span></span>
									<span class="flex items-center gap-2.5"><span class="min-w-0 flex-1">{@render split(share, 'h-1')}</span><span class="num text-[11px] whitespace-nowrap text-muted">{num(p.bought, 0)} buys · {num(p.sold, 0)} sells</span></span>
								</a></li>
							{/each}
						</ul>
					</Marked>
					<Marked rows={oc.pools.length} top={36} class="hidden md:block">
						<div class="overflow-x-auto">
							<table class="num w-full min-w-190 text-sm">
								<thead><tr class="label text-[9px]! text-muted"><th scope="col" class="px-4 py-2.5 text-left font-normal md:px-6">Pool</th><th scope="col" class="px-3 py-2.5 text-right font-normal">{f.display} bought</th><th scope="col" class="px-3 py-2.5 text-right font-normal">{f.display} sold</th><th scope="col" class="px-3 py-2.5 text-left font-normal">Buy share</th><th scope="col" class="px-3 py-2.5 text-right font-normal">Price in pool</th><th scope="col" class="px-4 py-2.5 text-right font-normal md:px-6">vs 1:1</th></tr></thead>
								<tbody>
									{#each oc.pools as p (p.url)}
										{@const share = p.bought + p.sold ? (p.bought / (p.bought + p.sold)) * 100 : null}
										<tr class="border-t border-line-soft hover:bg-surface-2">
											<td class="px-4 py-3 md:px-6"><a href={p.url} target="_blank" rel="noopener nofollow" class="block hover:text-accent-fg">{p.pair}</a><span class="text-[11px] text-muted">{p.dex} · {p.network}</span></td>
											<td class="px-3 py-3 text-right">{num(p.bought, 0)}</td>
											<td class="px-3 py-3 text-right">{num(p.sold, 0)}</td>
											<td class="w-45 px-3 py-3"><span class="flex items-center gap-2.5"><span class="flex-1">{@render split(share, 'h-1')}</span><span class="w-8 text-right text-xs">{share !== null ? Math.round(share) : '—'}%</span></span></td>
											<td class="px-3 py-3 text-right">{p.price !== null ? `${num(p.price, 4)} ${p.peer}` : '—'}</td>
											<td class="px-4 py-3 text-right md:px-6 {p.price === null ? 'text-muted' : p.price > 1 ? 'text-up' : p.price < 1 ? 'text-down' : 'text-muted'}">{p.price !== null ? pct((p.price - 1) * 100) : '—'}</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
					</Marked>
				</div>
			{/if}
			<p class="border-t border-line-soft px-4 py-3.5 text-[11px] leading-[1.6] text-muted md:px-6">Decentralised exchanges only: centralised exchanges and P2P desks aren’t included. Most DEX trades swap one stablecoin for another, so buying {f.display} can mean moving out of {f.display === 'USDC' ? 'USDT' : 'USDC'} rather than new demand for dollars. Trade counts include bots, and wallets are counted per pool. Supply and holders from CoinGecko; holders on the chains CoinGecko tracks.</p>
		</section>
	{/if}

	{#if d.markets.length}
		<section class="card overflow-hidden" aria-labelledby="wh-h">
			<div class="flex flex-col gap-3 px-4 pt-4.5 md:px-6">
				<div><h2 id="wh-h" class="text-lg md:text-xl">Where to buy {f.display}</h2><p class="mt-1 text-[13px] text-muted">Best buy and sell prices in each local currency, and the premium over that country's official rate · {d.markets.length} countries</p></div>
				<Chips options={REGIONS} value={region} label="Market region" onpick={(v) => (region = v)} small />
			</div>
			{#if markets.length}
				<Marked rows={(markets).length} top={0} class="mt-3 md:hidden">
				<ul>
					{#each markets as m (m.local)}
						{@const bb = d.bests[m.local]}
						<li class="border-t border-line-soft"><a href="/{f.symbol}-{m.local}" class="num flex items-center justify-between gap-3 px-4 py-3">
							<span class="min-w-0"><span class="block truncate text-sm">{currencyMeta(m.local).country} <span class="label text-[9px]! text-muted">{m.local}</span></span><span class="text-[11px] text-muted">{bb?.exchanges ?? '—'} exchanges · premium {pct(m.premium)}</span></span>
							<span class="text-right"><span class="block text-sm">{money(bb?.bestBuy, m.local)}</span><span class="text-[11px] text-muted">sell {money(bb?.bestSell, m.local)}</span></span>
						</a></li>
					{/each}
				</ul>
				</Marked>
				<Marked rows={(markets).length} top={36} class="mt-3 hidden md:block">
				<div class="overflow-x-auto">
					<table class="num w-full min-w-240 text-sm">
						<thead><tr class="label text-[9px]! text-muted"><th scope="col" class="px-4 py-2.5 text-left font-normal md:px-6">Country</th><th scope="col" class="px-3 py-2.5 text-left font-normal">Region</th><th scope="col" class="px-3 py-2.5 text-right font-normal">Best buy</th><th scope="col" class="px-3 py-2.5 text-right font-normal">Best sell</th><th scope="col" class="w-50 px-3 py-2.5 text-left font-normal">Premium vs official</th><th scope="col" class="px-3 py-2.5 text-right font-normal">Exchanges</th><th scope="col" class="px-4 py-2.5 font-normal md:px-6"><span class="sr-only">Action</span></th></tr></thead>
						<tbody>
							{#each markets as m (m.local)}
								{@const bb = d.bests[m.local]}
								<tr class="border-t border-line-soft hover:bg-surface-2">
									<td class="px-4 py-3 md:px-6">{currencyMeta(m.local).country} <span class="label ml-1.5 text-[10px]! text-muted">{m.local}</span></td>
									<td class="px-3 py-3 text-muted">{currencyMeta(m.local).region}</td>
									<td class="px-3 py-3 text-right">{money(bb?.bestBuy, m.local)}</td>
									<td class="px-3 py-3 text-right">{money(bb?.bestSell, m.local)}</td>
									<td class="px-3 py-3"><span class="flex items-center gap-2.5"><span class="h-1.5 flex-1 overflow-hidden rounded-full bg-(--chart-grid)"><span class="block h-full rounded-full bg-(--chart-buy)" style="width: {(Math.abs(m.premium ?? 0) / maxPrem) * 100}%"></span></span><span class="w-13 text-right">{pct(m.premium)}</span></span></td>
									<td class="px-3 py-3 text-right">{bb?.exchanges ?? '—'}</td>
									<td class="px-4 py-3 text-right md:px-6"><a href="/{f.symbol}-{m.local}" class="text-[13px] text-accent-fg underline">Compare</a></td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				</Marked>
			{:else}
				<Empty>No markets in {region} quote {f.display} yet.</Empty>
			{/if}
		</section>
	{/if}

	<div class="lg:hidden">{@render aboutCard('ab-h-m')}</div>


	{#if d.news.length}
		<section aria-labelledby="nw-h" class="flex flex-col gap-4">
			<div class="flex items-end justify-between gap-3">
				<h2 id="nw-h" class="text-[length:clamp(20px,calc(18.247px_+_0.449vw),24px)] tracking-[-0.01em]">Latest <span class="text-accent">{f.display}</span> news</h2>
				{#if d.coingeckoUrl}<a href="{d.coingeckoUrl}#news" target="_blank" rel="noopener nofollow" class="text-[13px] text-accent-fg underline">More on CoinGecko</a>{/if}
			</div>
			<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
				{#each d.news as n (n.url + n.title)}
					<a href={n.url} target="_blank" rel="noopener nofollow" class="card group flex gap-3.5 p-3.5 hover:bg-surface-2">
						{#if n.image}<img src={n.image} alt="" loading="lazy" class="h-18 w-24 shrink-0 rounded-lg object-cover" />{/if}
						<span class="flex min-w-0 flex-col gap-1.5">
							<span class="line-clamp-3 text-sm leading-snug group-hover:text-accent-fg">{n.title}</span>
							<span class="text-[11px] text-muted">{n.source} · {ago(n.date)}</span>
						</span>
					</a>
				{/each}
			</div>
			<p class="text-[11px] text-muted">News from CoinGecko. Links open the publisher's site.</p>
		</section>
	{/if}

	<section class="card px-4 py-2 md:px-6" aria-labelledby="faq-h">
		<h2 id="faq-h" class="py-4 text-[length:clamp(20px,calc(18.247px_+_0.449vw),24px)] tracking-[-0.01em]">Frequently asked questions</h2>
		{#each faq as q, i (q.q)}
			<div class="border-t border-line-soft">
				<button type="button" aria-expanded={open === i} class="flex min-h-13 w-full items-center justify-between gap-3 py-3 text-left text-[15px]" onclick={() => (open = open === i ? -1 : i)}>{q.q}<span aria-hidden="true" class="text-lg text-muted">{open === i ? '−' : '+'}</span></button>
				{#if open === i}<p class="pb-4 text-sm leading-[1.6] text-muted">{q.a}</p>{/if}
			</div>
		{/each}
	</section>
	<p class="text-xs leading-relaxed text-muted">Prices and local rates from Monierate. Market cap and supply from CoinGecko. Issuer details are summarised for reference{f.verified ? '' : ' and are being checked against the issuer’s website'}; check the issuer's own disclosures. For information only, not financial advice.</p>
</main>
