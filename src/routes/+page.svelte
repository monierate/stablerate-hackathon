<script lang="ts">
	// Homepage, laid out as the approved homepage design (canvas: Main / Mobile).
	import { onMount, tick } from 'svelte';
	import RatesTable, { type Sort } from '#lib/components/RatesTable.svelte';
	import IndexGauge from '#lib/components/IndexGauge.svelte';
	import Watermark from '#lib/components/Watermark.svelte';
	import ProviderIcon from '#lib/components/ProviderIcon.svelte';
	import AdBanner from '#lib/components/AdBanner.svelte';
	import { currencyMeta } from '#lib/currencies.ts';
	import { displayCoin } from '#lib/coins.ts';
	import { money, change, longDate } from '#lib/format.ts';
	import type { HomeRow } from '#lib/types.ts';
	import { loader, savePref, setUrl } from '#lib/inplace.ts';
	import { siteCurrency, switchCurrencyHere } from '#lib/site-currency.svelte.ts';
	import { page } from '$app/state';
	import Seo from '#lib/components/Seo.svelte';
	import { ORGANIZATION, SITE, canonical } from '#lib/seo.ts';

	let { data } = $props();

	// The coin buttons and the header currency picker switch the page in place:
	// each coin and currency comes from /data/home (the other coins preloaded
	// after each switch, a currency as soon as it's hovered in the picker), and
	// the address moves to /COIN-LOCAL without a new history entry. A link
	// resets this to what the server sent.
	type View = { coin: string; local: string; board: typeof data.board; rows: typeof data.rows; fng: typeof data.fng; exchanges?: number | null };
	const fromServer = (): View => ({ coin: data.coin, local: data.local, board: data.board, rows: data.rows, fng: data.fng });
	let view = $derived<View>(fromServer());
	const key = (local: string, coin: string) => `${local}|${coin}`;
	const homeData = $derived.by(() => {
		const l = loader<View>((k) => {
			const [cur, c] = k.split('|');
			return `/data/home?coin=${c}&cur=${cur}`;
		});
		l.seed(key(data.local, data.coin), fromServer());
		return l;
	});
	/** Stablecoins first, then BTC where it's quoted in this currency. */
	const coinsIn = (l: string) => [...(data.coverage.coinsByLocal[l] ?? []), ...(data.coverage.otherCoinsByLocal?.[l] ?? [])];
	/** The coin to show in currency `l`: the same one if it's quoted there, else its first. */
	const coinFor = (l: string) => (coinsIn(l).includes(view.coin) ? view.coin : (coinsIn(l)[0] ?? view.coin));

	let pending: string | null = null; // the latest pick; an older one that lands later is dropped
	let loadingCoin = $state<string | null>(null);
	/** Loads coin `c` in currency `l` and shows it; false if a newer pick came first. */
	async function show(c: string, l: string) {
		const k = (pending = key(l, c));
		const v = await homeData.get(k);
		if (pending !== k) return false;
		pending = null;
		if (v) {
			view = v;
			// The header's currency and exchange count follow the pair on screen.
			siteCurrency.set(v.local, v.exchanges);
		} else location.href = `/${c}-${l}`; // fall back to a normal load
		return !!v;
	}
	async function pickCoin(c: string) {
		if (c === view.coin) return;
		setUrl(`/${c}-${view.local}`);
		// BTC is only offered in this table, so it isn't saved as the visitor's coin.
		if (stables.includes(c)) savePref('coin', c);
		loadingCoin = c;
		await show(c, view.local);
		if (loadingCoin === c) loadingCoin = null;
	}
	// The header picker (which saves the currency and shows the loading state).
	// '/' shows the visitor's own pair, so it stays '/'; /COIN-LOCAL moves to the new pair.
	async function pickCurrency(l: string) {
		if (l === view.local) return;
		const c = coinFor(l);
		if (page.url.pathname !== '/') setUrl(`/${c}-${l}`);
		loadingCoin = null;
		await show(c, l);
	}
	$effect(() => switchCurrencyHere({ pick: pickCurrency, preload: (l) => void homeData.get(key(l, coinFor(l))) }));
	$effect(() => homeData.preload(coins.filter((c) => c !== view.coin).map((c) => key(view.local, c))));
	const b = $derived(view.board);
	const meta = $derived(currencyMeta(view.local));
	// What the prices buy and are counted in: the coin in the currency, or USDT
	// in cNGN on a local stablecoin's table (Monierate has no cNGN/NGN pair).
	const coin = $derived(displayCoin(b.base ?? view.coin));
	const unit = $derived(b.unit ?? view.local);
	const inLocal = $derived(unit === view.local);
	const unitName = $derived(inLocal ? meta.name : displayCoin(unit));
	const stables = $derived(data.coverage.coinsByLocal[view.local] ?? [view.coin]);
	const coins = $derived(coinsIn(view.local));
	const isStable = $derived(stables.includes(view.coin) || !inLocal);
	const coinWord = $derived(coin);
	const localWord = $derived.by(() => {
		if (!inLocal) return unitName;
		const w = meta.name.split(' ').pop() ?? meta.name;
		return w[0].toUpperCase() + w.slice(1);
	});
	const count = $derived(new Set(view.rows.map((r) => r.code)).size);

	// Highlights: on by default, the visitor's choice is remembered on this device.
	let showHighlights = $state(true);
	onMount(() => {
		if (localStorage.getItem('sr-highlights') === 'off') showHighlights = false;
	});
	function toggleHighlights() {
		showHighlights = !showHighlights;
		localStorage.setItem('sr-highlights', showHighlights ? 'on' : 'off');
	}

	type Card = { title: string; sort?: Sort; rows: { r: HomeRow; value: number | null; chg: number | null }[]; empty: string };
	const top = (list: HomeRow[], key: (r: HomeRow) => number | null, dir: 1 | -1) =>
		list.filter((r) => key(r) !== null && key(r)! > 0).sort((a, b) => dir * (key(a)! - key(b)!)).slice(0, 4);
	const cards = $derived.by((): Card[] => {
		const rows = view.rows;
		return [
			{ title: 'Best buying rate', sort: 'buy', rows: top(rows, (r) => r.buy, 1).map((r) => ({ r, value: r.buy, chg: r.buyChange })), empty: 'No buy quotes right now.' },
			{ title: 'Best selling rate', sort: 'sell', rows: top(rows, (r) => r.sell, -1).map((r) => ({ r, value: r.sell, chg: r.sellChange })), empty: 'No sell quotes right now.' },
			// P2P quotes (kind 'P2P', or p2pQuotes like Gate, in exchanges.json) with the lowest buy price.
			{ title: 'Best P2P rate', rows: top(rows.filter((r) => r.p2p), (r) => r.buy, 1).map((r) => ({ r, value: r.buy, chg: r.buyChange })), empty: 'No P2P quotes right now.' }
		];
	});

	let sort = $state<Sort>('buy');
	async function seeAll(s: Sort) {
		sort = s;
		await tick();
		document.getElementById('rates')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}
	const tone = (n: number | null) => (n === null ? 'text-muted' : n >= 0 ? 'text-up' : 'text-down');

	let faqOpen = $state(false);
	const faq = $derived([
		{ q: `What is today's ${coin} to ${unitName} rate?`, a: b.stats.avg ? `Across ${b.providers.length} exchanges, ${coin} is trading at an average of ${money(b.stats.avg, unit)}. The cheapest place to buy right now is ${b.bestBuy?.name ?? '—'} at ${money(b.bestBuy?.buy, unit)}, and the best place to sell is ${b.bestSell?.name ?? '—'} at ${money(b.bestSell?.sell, unit)}.` : `No exchange is quoting ${coin} in ${unitName} right now.` },
		{ q: 'What is the difference between the buy and sell price?', a: `The buy price is what you pay for one ${coin}; the sell price is what you receive when you sell one. The gap between them is the spread, which is roughly what a round trip costs you on that exchange.` },
		// Comparing with the dollar rate only makes sense for dollar stablecoins.
		...(isStable ? [{ q: `Why is ${coin} more expensive than the ${b.reference.short} rate?`, a: `The ${b.reference.label.replace(/^O/, 'o').replace(/^M/, 'm')} is a reference for the dollar. The ${coin} price reflects what traders actually pay, which rises when dollars are hard to get locally.` }] : []),
		{ q: 'How often are rates updated?', a: 'Prices come from Monierate, which collects quotes from each exchange throughout the day. Stablerate refreshes them every 2 minutes, and each row shows when that exchange last updated.' },
		{ q: 'Does Stablerate sell stablecoins?', a: 'No. Stablerate compares prices so you can choose where to trade. We do not handle money or trades.' }
	]);
</script>

<Seo
	title="{coinWord} to {localWord} rate today: live {coinWord}/{displayCoin(unit)} prices · Stablerate"
	description="Real-time {coinWord} to {unitName} rates from exchanges and P2P markets in {meta.country}, updated every 2 minutes. Compare buy and sell prices and find the best place to trade."
	canonical={canonical(page.url.pathname === '/' ? '/' : `/${view.coin}-${view.local}`)}
	image="/og-images/home.jpg"
	jsonld={[ORGANIZATION, { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Stablerate', url: SITE }]}
/>

<div class="wrap pt-4 md:pt-6"><AdBanner slot="banner-home-top" house /></div>

<main class="wrap pt-6 md:pt-16">
	<!-- Hero -->
	<section class="flex flex-col gap-5 md:flex-row md:flex-wrap md:items-end md:justify-between md:gap-8">
		<div class="max-w-220">
			<h1 class="text-[length:clamp(34px,calc(20.854px_+_3.371vw),64px)] leading-[1.08] tracking-[-0.03em] md:leading-[1.06]">
				Today's <span class="text-accent">{coinWord}</span> to <span class="text-accent">{localWord}</span> rates on exchanges
			</h1>
			<p class="mt-3.5 max-w-140 text-sm leading-relaxed text-muted md:mt-5 md:text-base">
				Compare {isStable ? 'stablecoin' : coin} buy and sell prices from {count} exchanges and P2P markets<span class="hidden md:inline">, side by side</span>.
			</p>
		</div>
		<button type="button" aria-pressed={showHighlights} class="flex min-h-11 shrink-0 items-center gap-3 self-start md:min-h-0 md:self-end md:py-2" onclick={toggleHighlights}>
			<span class="label text-[10px]! md:text-[11px]!">Highlights</span>
			<!-- 40 × 22 track, 16px knob with a 3px gap; never squeezed by the flex row -->
			<span class="relative block h-5.5 w-10 shrink-0 rounded-full transition-colors {showHighlights ? 'bg-accent' : 'bg-(--track-off)'}" aria-hidden="true">
				<span class="absolute top-0.75 left-0.75 h-4 w-4 rounded-full bg-(--knob) transition-transform {showHighlights ? 'translate-x-4.5' : ''}"></span>
			</span>
		</button>
	</section>

	<!-- Highlight cards -->
	{#if showHighlights}
		<section aria-label="Highlights" data-nosnippet class="mt-2 grid gap-3 md:mt-10 md:grid-cols-[repeat(auto-fit,minmax(280px,1fr))] md:gap-4">
			{#each cards as c (c.title)}
				<article class="card px-4 pt-4 pb-1 md:px-5 md:pt-5 md:pb-2">
					<div class="mb-1.5 flex items-center justify-between md:mb-2">
						<h2 class="card-title flex items-center gap-2"><span class="h-1.5 w-1.5 rounded-[1px] bg-accent"></span>{c.title}</h2>
						{#if c.sort}
							<button type="button" class="py-2 text-xs text-accent-fg hover:underline md:py-0" onclick={() => seeAll(c.sort!)}>See all</button>
						{/if}
					</div>
					<div class="relative">
					{#each c.rows as { r, value, chg } (r.coin + r.code)}
						<a href="/exchanges/{r.code}?cur={view.local}" data-coin={r.coin} class="num flex items-center gap-2.5 border-t border-line-soft py-2.5 text-[13px] hover:text-accent-fg">
							<ProviderIcon src={r.icon} name={r.name} size={22} />
							<span class="min-w-0 flex-1 leading-snug">{r.name}</span>
							<span>{money(value, unit)}</span>
							<span class="min-w-13 text-right text-[11px] {tone(chg)}">{chg === null ? '—' : change(chg)}</span>
						</a>
					{:else}
						<p class="border-t border-line-soft py-4 text-[13px] text-muted">{c.empty}</p>
					{/each}
					{#if c.rows.length}
						<div class="pointer-events-none absolute inset-0 flex items-center justify-center"><Watermark size={26} /></div>
					{/if}
					</div>
				</article>
			{/each}
			{#if view.fng}
				<article class="card flex flex-col px-4 pt-4 pb-3 md:px-5 md:pt-5">
					<div class="mb-3 flex items-center justify-between">
						<h2 class="card-title flex items-center gap-2"><span class="h-1.5 w-1.5 rounded-[1px] bg-accent"></span>Fear &amp; Greed</h2>
						<a href="/fear-and-greed{view.fng.market !== view.local ? `?market=${view.fng.market}` : ''}" class="py-2 text-xs text-accent-fg hover:underline md:py-0">See all</a>
					</div>
					<div class="flex flex-1 items-center"><IndexGauge value={view.fng.value} size="sm" /></div>
					<dl class="num mt-3 grid grid-cols-3 border-t border-line-soft pt-2.5 text-center text-[11px]">
						{#each [['Yesterday', view.fng.yesterday], ['Last week', view.fng.week], ['Last month', view.fng.month]] as [label, v] (label)}
							<div><dt class="text-muted">{label}</dt><dd class="mt-0.5 text-[13px]">{v ?? '—'}</dd></div>
						{/each}
					</dl>
				</article>
			{/if}
		</section>
	{/if}

	<div class="mt-8 md:mt-12">
		<div class="transition-opacity {loadingCoin ? 'opacity-40' : ''}" aria-busy={!!loadingCoin}>
			<RatesTable rows={view.rows} local={view.local} {unit} coin={view.coin} {coins} onpick={pickCoin} bind:sort {coinWord} {localWord} />
		</div>
	</div>

	<!-- FAQ -->
	<section aria-labelledby="faq-h" class="border-y border-line-mid">
		<div class="flex items-center justify-between py-2.5 md:py-4">
			<h2 id="faq-h" class="text-sm tracking-normal md:text-[15px]">Frequently asked questions</h2>
			<button type="button" aria-expanded={faqOpen} aria-controls="faq-list" class="btn btn-sm h-11!" onclick={() => (faqOpen = !faqOpen)}>{faqOpen ? 'Hide −' : 'Show +'}</button>
		</div>
		{#if faqOpen}
			<div id="faq-list" class="pb-2">
				{#each faq as it (it.q)}
					<details class="group border-t border-line-soft">
						<summary class="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-3 text-[15px] [&::-webkit-details-marker]:hidden">
							{it.q}<span aria-hidden="true" class="text-lg text-muted group-open:hidden">+</span><span aria-hidden="true" class="hidden text-lg text-muted group-open:inline">−</span>
						</summary>
						<p class="max-w-3xl pb-4 text-sm leading-relaxed text-muted">{it.a}</p>
					</details>
				{/each}
			</div>
		{/if}
	</section>

	<div class="mt-8 md:mt-12"><AdBanner slot="banner-home-bottom" house /></div>
</main>

<!-- News -->
{#if data.posts.length}
	<section aria-labelledby="news-h" class="mt-12 border-y border-line-mid bg-surface md:mt-25">
		<div class="wrap py-10 md:py-20">
			<div class="mb-6 flex items-end justify-between gap-4 md:mb-10">
				<div>
					<h2 id="news-h" class="text-[length:clamp(26px,calc(19.865px_+_1.573vw),40px)] leading-[1.1] tracking-[-0.02em]">Latest <span class="text-accent">stablecoin</span> news</h2>
				</div>
				<a href="/blog" class="label py-2.5 text-[10px]! underline underline-offset-2 md:text-[11px]!">See all</a>
			</div>
			<div class="grid gap-4 md:grid-cols-4 md:gap-6">
				{#each data.posts as p, i (p.slug)}
					<article class="flex flex-col overflow-hidden rounded-2xl border border-line bg-bg {i === 3 ? 'max-md:hidden' : ''}">
						{#if p.cover}
							<img src={p.cover} alt={p.coverAlt} loading="lazy" class="h-45 w-full object-cover md:h-42" />
						{:else}
							<div class="dots h-45 md:h-42" aria-hidden="true"></div>
						{/if}
						<div class="flex flex-1 flex-col gap-2.5 p-4 md:gap-3 md:p-5">
							<p class="label text-[9px]! text-muted md:text-[10px]!">{p.category} · {longDate(p.date)}</p>
							<h3 class="flex-1 text-lg leading-[1.35] tracking-[-0.01em]">{p.title}</h3>
							<a href="/blog/{p.slug}" class="btn btn-cta btn-sm h-auto! self-start px-4! py-3.5 md:px-3.5! md:py-2.5" aria-label="Read: {p.title}">Read</a>
						</div>
					</article>
				{/each}
			</div>
		</div>
	</section>
{/if}
