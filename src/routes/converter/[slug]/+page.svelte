<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import { canonical } from '#lib/seo.ts';
	// One conversion (e.g. 1,000 USDT to NGN, or 1 TZS to USDC), as on the
	// ConverterPair boards. Changing the pair or amount switches in place.
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import AdBanner from '#lib/components/AdBanner.svelte';
	import ConverterCard from '#lib/components/ConverterCard.svelte';
	import ConverterLists from '#lib/components/ConverterLists.svelte';
	import ProviderIcon from '#lib/components/ProviderIcon.svelte';
	import Watermark from '#lib/components/Watermark.svelte';
	import Marked from '#lib/components/Marked.svelte';
	import { currencyLabel, currencyMeta, currencyName, isCrypto, isFiat } from '#lib/currencies.ts';
	import { money, num, ago, amountIn } from '#lib/format.ts';
	import { payouts, slugFor } from '#lib/convert.ts';
	import { loader } from '#lib/inplace.ts';
	import { replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import { untrack } from 'svelte';
	import type { Conversion } from '#lib/server/convert.ts';

	let { data } = $props();
	const coins = $derived(Object.keys(data.coverage.localsByCoin));

	// Pair switches come from /data/convert (the swap preloaded); the address
	// follows the pair and amount without new history entries.
	type View = { conv: Conversion; facts: typeof data.facts };
	let view = $derived<View>({ conv: data.conv, facts: data.facts });
	// svelte-ignore state_referenced_locally
	let amount = $state(data.amount);
	const convData = $derived.by(() => {
		const l = loader<View>((key) => {
			const [f, t] = key.split('-');
			return `/data/convert?from=${f}&to=${t}`;
		});
		l.seed(`${data.conv.from}-${data.conv.to}`, { conv: data.conv, facts: data.facts });
		return l;
	});
	let loading = $state<string | null>(null);
	async function pair(f: string, t: string, a?: number) {
		if (a !== undefined) amount = a;
		if (f === view.conv.from && t === view.conv.to) return;
		const key = `${f}-${t}`;
		loading = key;
		const v = await convData.get(key);
		if (loading !== key) return;
		loading = null;
		if (v) view = v;
		else location.href = `/converter/${slugFor(amount, f, t)}`;
	}
	// Only the pair and amount are tracked here: reading page state in this
	// effect would make each replaceState re-run it, endlessly.
	let shownPath = page.url.pathname;
	$effect(() => {
		const path = `/converter/${slugFor(amount, view.conv.from, view.conv.to)}`;
		if (path === shownPath) return;
		shownPath = path;
		untrack(() => replaceState(path, page.state));
	});
	$effect(() => convData.preload([`${view.conv.to}-${view.conv.from}`]));
	/** A plain click switches in place; modified clicks follow the link. */
	const inPlace = (e: MouseEvent, run: () => void) => {
		if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
		e.preventDefault();
		run();
		scrollTo({ top: 0, behavior: 'smooth' });
	};

	const conv = $derived(view.conv);
	const from = $derived(conv.from);
	const to = $derived(conv.to);
	const F = $derived(currencyLabel(from));
	const T = $derived(currencyLabel(to));
	const ex = $derived(conv.exchanges);
	const rate = $derived(conv.rate);
	const amt = (n: number) => num(n, Number.isInteger(n) ? 0 : 2);
	const inAmount = $derived(isFiat(from) ? money(amount, from, Number.isInteger(amount) ? 0 : 2) : `${amt(amount)} ${F}`);
	const atMarket = $derived(rate !== null ? amount * rate : null);
	// What each exchange would pay, in `to`.
	const each = $derived(ex ? payouts(ex.board.providers, amount, ex.dir) : []);
	let showAll = $state(false);
	const shown = $derived(showAll ? each : each.slice(0, 8));
	const when = $derived(conv.updatedAt ? new Date(conv.updatedAt) : null);
	const whenText = $derived(when ? `${when.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}, ${when.toISOString().slice(11, 16)} UTC` : null);
	const now = Date.now();
	const rateWord = $derived(conv.source === 'exchanges' ? 'the market rate' : conv.source === 'parallel' ? "Monierate's market rate" : conv.source === 'coingecko' ? "CoinGecko's price" : "Monierate's mid-market rate");
	const cgCoins = $derived(conv.cgSides.map(currencyLabel).join(' and '));

	// Conversion table: common amounts each way. The side worth less per unit
	// (the naira against the dollar) counts in bigger steps.
	const STEPS = [1, 5, 10, 20, 50, 100, 250, 500, 1000, 5000];
	const scale = (r: number | null) => (r && r < 1 ? 10 ** Math.max(0, Math.round(Math.log10(1 / r))) : 1);
	const fromSteps = $derived(STEPS.map((k) => k * scale(rate)));
	const toSteps = $derived(STEPS.map((k) => k * scale(rate ? 1 / rate : null)));

	const faq = $derived([
		{ q: `How much is ${inAmount} in ${T}?`, a: atMarket !== null ? `${inAmount} is about ${amountIn(atMarket, to)} at ${rateWord} of ${amountIn(rate, to)} per ${F}${whenText ? `, last updated ${whenText}` : ''}.${each[0] ? ` The best exchange right now gives ${amountIn(each[0].out, to)}.` : ''}` : `There's no rate for ${F} to ${T} right now.` },
		...(ex
			? [
					{ q: `Which exchange gives the best ${F} to ${T} rate?`, a: each[0] ? `Right now ${each[0].row.name} gives the most: ${amountIn(each[0].out, to)} for ${inAmount}. Prices change through the day, so check the table above before you trade.` : 'No exchange is quoting this pair right now.' },
					{ q: `Why is this rate different from the ${ex.board.reference.short} rate?`, a: `The ${ex.board.reference.label.replace(/^O/, 'o').replace(/^M/, 'm')} is a reference for the dollar. Exchanges price ${currencyLabel(ex.coin)} by what traders actually pay, which is higher when dollars are hard to get locally.` }
				]
			: [
					{
						q: `Where does the ${F} to ${T} rate come from?`,
						a:
							conv.source === 'coingecko'
								? `From CoinGecko's prices, converted through the US dollar: Monierate doesn't price this pair right now. Banks, exchanges and transfer services set their own prices and fees, so treat it as a guide.`
								: `From Monierate's market rates, converted through the US dollar${conv.source === 'parallel' ? ', using the parallel (street) rate for currencies that have one' : ''}${cgCoins ? `, with the ${cgCoins} dollar price from CoinGecko` : ''}. Banks, exchanges and transfer services set their own prices and fees, so treat it as a guide.`
					}
				]),
		...(conv.alt && rate ? [{ q: `Why does CoinGecko show a different ${F} to ${T} price?`, a: `CoinGecko averages prices from markets around the world, so it often sits close to the official rate. ${conv.source === 'exchanges' ? 'Our number is what local exchanges are quoting' : "Monierate's number follows the local market"}, which can differ when dollars are scarce. Both are shown under the result so you can compare.` }] : []),
		{ q: `How often does the ${F} to ${T} rate update?`, a: 'Stablerate refreshes prices from Monierate and CoinGecko every few minutes.' }
	]);
	let open = $state(0);

	type Side = { code: string; kind: 'Stablecoin' | 'Crypto' | 'Currency' };
	const sides = $derived<Side[]>([from, to].map((c) => ({ code: c, kind: isFiat(c) ? 'Currency' : view.facts[c] ? 'Stablecoin' : isCrypto(c) ? 'Crypto' : 'Stablecoin' })));
</script>

<Seo
	title="{amt(amount)} {F} to {T}: live {currencyName(to)} rate · Stablerate"
	description="Convert {amt(amount)} {F} to {currencyName(to)} at the real-time rate, updated every 2 minutes{ex ? ', and see what each exchange would actually pay' : ''}. {currencyName(from)} to {currencyName(to)} converter."
	canonical={canonical(`/converter/${slugFor(amount, from, to)}`)}
	image="/og-images/converter.jpg"
/>

<Breadcrumbs items={[['Home', '/'], ['Converter', '/converter'], [slugFor(amount, from, to)]]} />
<div class="wrap pt-2"><AdBanner slot="banner-converter-top" /></div>

<main class="mx-auto flex max-w-276 flex-col gap-4 px-4 pt-4 md:gap-6 md:px-8 md:pt-12">
	<h1 class="text-[length:clamp(30px,calc(23.865px_+_1.573vw),44px)] leading-[1.1] tracking-[-0.03em]">
		{amt(amount)} <span class="text-accent">{F}</span> to <span class="text-accent">{T}</span>
		<span class="text-muted">— {currencyName(from)} to {currencyName(to)}</span>
	</h1>

	<ConverterCard bind:amount {conv} options={data.options} loading={!!loading} onpair={(f, t) => pair(f, t)} />

	<div class="flex flex-col gap-4 transition-opacity md:gap-6 {loading ? 'opacity-40' : ''}" aria-busy={!!loading}>
		<p class="text-[15px] leading-[1.6] text-muted">
			{#if atMarket !== null}
				{inAmount} converts to {amountIn(atMarket, to)} at {rateWord} of {amountIn(rate, to)} per {F}{#if whenText}, as of {whenText}{/if}.{#if ex}{' '}Stablerate tracks {ex.board.providers.length} exchanges quoting this pair, so the table below shows what each one would actually {ex.dir === 'sell' ? 'pay you' : 'give you'}.{/if}
			{:else}
				There's no rate for {F} to {T} right now. Try another pair above.
			{/if}
		</p>

		{#if ex}
			<section class="card overflow-hidden" aria-labelledby="ee-h">
				<div class="px-4 py-5 md:px-6">
					<h2 id="ee-h" class="text-lg">What you get for {inAmount} on each exchange</h2>
					<p class="mt-1.5 text-[13px] text-muted">{ex.board.providers.length} exchanges quote {currencyLabel(ex.coin)}/{ex.local}, sorted by what you receive.</p>
				</div>
				<div class="relative">
				<table class="num w-full text-sm">
					<thead>
						<tr class="label text-[9px]! text-muted">
							<th scope="col" class="px-4 py-2.5 text-left font-normal md:px-6">Exchange</th>
							<th scope="col" class="hidden px-3 py-2.5 text-right font-normal md:table-cell">Rate</th>
							<th scope="col" class="px-3 py-2.5 text-right font-normal">You get</th>
							<th scope="col" class="hidden px-4 py-2.5 text-right font-normal md:table-cell md:px-6">Vs best</th>
						</tr>
					</thead>
					<tbody>
						{#each shown as e, i (e.row.code)}
							{@const vs = i ? '−' + amountIn(-e.diff, to) : 'Best'}
							<tr class="border-t border-line-soft hover:bg-surface-2">
								<td class="px-4 py-3 md:px-6">
									<a href="/exchanges/{e.row.code}?cur={ex.local}" data-coin={ex.coin} class="flex items-center gap-2.5">
										<ProviderIcon src={e.row.icon} name={e.row.name} size={28} />
										<span class="flex min-w-0 flex-col"><span class="truncate">{e.row.name}</span><span class="text-[11px] text-muted"><span class="md:hidden">{money(e.rate, ex.local)} · </span>{ago(e.row.updated, now)}</span></span>
									</a>
								</td>
								<td class="hidden px-3 py-3 text-right text-muted md:table-cell">{money(e.rate, ex.local)}</td>
								<td class="py-3 pr-4 pl-3 text-right md:pr-3"><span class="block">{amountIn(e.out, to)}</span><span class="block text-[11px] md:hidden {i ? 'text-down' : 'text-up'}">{vs}</span></td>
								<td class="hidden px-4 py-3 text-right md:table-cell md:px-6 {i ? 'text-down' : 'text-up'}">{vs}</td>
							</tr>
						{/each}
					</tbody>
				</table>
				<!-- One faint logo every six rows or so -->
				<div aria-hidden="true" class="pointer-events-none absolute inset-x-0 top-9 bottom-0 flex flex-col justify-around">
					{#each { length: Math.max(1, Math.round(shown.length / 6)) } as _, k (k)}
						<div class="flex justify-center"><span class="md:hidden"><Watermark size={26} /></span><span class="hidden md:block"><Watermark size={44} /></span></div>
					{/each}
				</div>
				</div>
				{#if each.length > 8 && !showAll}
					<button type="button" class="block w-full border-t border-line-soft p-3.5 text-center text-[13px] text-accent-fg underline" onclick={() => (showAll = true)}>Show all {each.length} exchanges</button>
				{/if}
			</section>
		{/if}

		{#if rate !== null}
			<section class="card px-4 py-5 md:px-6" aria-labelledby="ct-h">
				<h2 id="ct-h" class="text-lg">{F} to {T} conversion table</h2>
				<p class="mt-1.5 text-[13px] text-muted">Common amounts at the current rate. Select a row to open that conversion.</p>
				<div class="mt-3 flex flex-wrap gap-8">
					<Marked rows={fromSteps.length} top={34} class="min-w-0 flex-[1_1_280px]">
						<div class="label flex justify-between py-2.5 text-[9px]! text-muted"><span>{F} to {T}</span></div>
						{#each fromSteps as a (a)}
							<a href="/converter/{slugFor(a, from, to)}" onclick={(e) => inPlace(e, () => pair(from, to, a))} class="num flex justify-between border-t border-line-soft py-2.5 text-[13px] hover:text-accent-fg"><span class="text-muted">{amountIn(a, from, 0)}</span><span>{amountIn(a * rate, to)}</span></a>
						{/each}
					</Marked>
					<Marked rows={toSteps.length} top={34} class="min-w-0 flex-[1_1_280px]">
						<div class="label flex justify-between py-2.5 text-[9px]! text-muted"><span>{T} to {F}</span></div>
						{#each toSteps as a (a)}
							<a href="/converter/{slugFor(a, to, from)}" onclick={(e) => inPlace(e, () => pair(to, from, a))} class="num flex justify-between border-t border-line-soft py-2.5 text-[13px] hover:text-accent-fg"><span class="text-muted">{amountIn(a, to, 0)}</span><span>{amountIn(a / rate, from)}</span></a>
						{/each}
					</Marked>
				</div>
			</section>
		{/if}

		<section class="card px-4 py-2 md:px-6" aria-labelledby="faq-h">
			<h2 id="faq-h" class="py-4 text-[length:clamp(20px,calc(18.247px_+_0.449vw),24px)] tracking-[-0.01em]">Frequently asked questions</h2>
			{#each faq as f, i (f.q)}
				<div class="border-t border-line-soft">
					<button type="button" aria-expanded={open === i} class="flex min-h-13 w-full items-center justify-between gap-3 py-3 text-left text-[15px]" onclick={() => (open = open === i ? -1 : i)}>
						{f.q}<span aria-hidden="true" class="text-lg text-muted">{open === i ? '−' : '+'}</span>
					</button>
					{#if open === i}<p class="pb-4 text-sm leading-[1.6] text-muted">{f.a}</p>{/if}
				</div>
			{/each}
		</section>

		<div class="grid gap-4 md:grid-cols-2">
			{#each sides as s (s.code)}
				{@const facts = view.facts[s.code]}
				<section class="card p-5">
					<p class="label text-[9px]! text-muted">{s.kind === 'Currency' ? 'Currency' : s.kind}</p>
					<h2 class="mt-2 mb-2.5 text-lg">{currencyLabel(s.code)} · {currencyName(s.code)}</h2>
					<p class="text-sm leading-[1.6] text-muted">
						{#if s.kind === 'Currency'}
							{#if s.code === 'USD'}The currency of the United States, and the dollar most stablecoins track (symbol $).{:else if s.code === 'EUR'}The currency of the eurozone (symbol €).{:else}The official currency of {currencyMeta(s.code).country} (symbol {currencyMeta(s.code).symbol}).{/if}
						{:else if s.kind === 'Crypto'}
							{s.code === 'BTC' ? 'Bitcoin, the first cryptocurrency' : `${currencyName(s.code)}, a cryptocurrency`}. Its price moves freely, unlike a stablecoin's.
						{:else}
							A stablecoin{#if facts?.issuer}{' '}issued by {facts.issuer}{/if} that aims to hold a value of {facts?.peg === 'Gold' ? 'one troy ounce of gold' : facts?.peg === 'EUR' ? 'one euro' : facts?.peg === 'NGN' ? 'one naira' : facts?.peg && facts.peg !== 'USD' ? `one ${currencyMeta(facts.peg).name}` : 'one US dollar'}.
							<a href="/stablecoins/{s.code.toLowerCase()}" class="text-accent-fg underline">About {currencyLabel(s.code)}</a>
						{/if}
					</p>
				</section>
			{/each}
		</div>
	</div>

	<ConverterLists popular={data.popular} locals={data.coverage.locals} {coins} byCoin={data.coverage.localsByCoin} />
</main>

<div class="wrap mt-12"><AdBanner slot="banner-converter-bottom" /></div>
