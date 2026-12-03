<script lang="ts">
	// One conversion (e.g. 1,000 USDT to NGN), as on the ConverterPair boards.
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import AdBanner from '#lib/components/AdBanner.svelte';
	import ConverterCard from '#lib/components/ConverterCard.svelte';
	import ConverterLists from '#lib/components/ConverterLists.svelte';
	import ProviderIcon from '#lib/components/ProviderIcon.svelte';
	import { coinName, displayCoin } from '#lib/coins.ts';
	import { currencyMeta, currencyTitle } from '#lib/currencies.ts';
	import { money, num, ago } from '#lib/format.ts';
	import { payouts, slugFor } from '#lib/convert.ts';

	let { data } = $props();
	const b = $derived(data.board);
	const sell = $derived(data.dir === 'sell');
	const coin = $derived(displayCoin(data.coin));
	const meta = $derived(currencyMeta(data.local));
	const coins = $derived(Object.keys(data.coverage.localsByCoin));
	// svelte-ignore state_referenced_locally
	let amount = $state(data.amount); // kept in step below when another conversion opens
	$effect(() => {
		amount = data.amount; // a new conversion page was opened
	});

	const fromLabel = $derived(sell ? coin : data.local);
	const toLabel = $derived(sell ? data.local : coin);
	const amt = (n: number) => num(n, Number.isInteger(n) ? 0 : 2);
	const inAmount = $derived(sell ? `${amt(amount)} ${coin}` : money(amount, data.local, Number.isInteger(amount) ? 0 : 2));
	const out = (n: number | null) => (sell ? money(n, data.local) : n === null ? '—' : `${num(n, 4)} ${coin}`);
	const avg = $derived(b.stats.avg);
	const atMarket = $derived(avg ? (sell ? amount * avg : amount / avg) : null);
	const each = $derived(payouts(b.providers, amount, data.dir));
	let showAll = $state(false);
	const shown = $derived(showAll ? each : each.slice(0, 8));
	const when = $derived(b.stats.updatedAt ? new Date(b.stats.updatedAt) : null);
	const whenText = $derived(when ? `${when.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}, ${when.toISOString().slice(11, 16)} UTC` : null);
	const now = Date.now();

	// Conversion table: common amounts each way at the market rate.
	const coinSteps = [1, 5, 10, 20, 50, 100, 250, 500, 1000, 5000];
	const localSteps = $derived.by(() => {
		const unit = avg ? 10 ** Math.max(0, Math.round(Math.log10(avg))) : 1; // ~ one coin in local money
		return [1, 5, 10, 20, 50, 100, 250, 500, 1000, 5000].map((k) => k * unit);
	});

	const faq = $derived([
		{ q: `How much is ${inAmount} in ${toLabel}?`, a: atMarket !== null ? `${inAmount} is about ${out(atMarket)} at the market rate of ${money(avg, data.local)} per ${coin}${whenText ? `, last updated ${whenText}` : ''}.${each[0] ? ` The best exchange right now pays ${out(each[0].out)}.` : ''}` : 'No exchange is quoting this pair right now.' },
		{ q: `Which exchange gives the best ${fromLabel} to ${toLabel} rate?`, a: each[0] ? `Right now ${each[0].row.name} gives the most: ${out(each[0].out)} for ${inAmount}. Prices change through the day, so check the table above before you trade.` : 'No exchange is quoting this pair right now.' },
		{ q: `Why is this rate different from the ${b.reference.short} rate?`, a: `The ${b.reference.label.replace(/^O/, 'o').replace(/^M/, 'm')} is a reference for the dollar. Exchanges price ${coin} by what traders actually pay, which is higher when dollars are hard to get locally.` },
		{ q: `How often does the ${fromLabel} to ${toLabel} rate update?`, a: 'Stablerate refreshes prices from Monierate every 2 minutes, and each exchange shows when it last updated.' }
	]);
	let open = $state(0);
</script>

<svelte:head>
	<title>{inAmount} to {toLabel} · Stablerate</title>
	<meta name="description" content="Convert {inAmount} to {toLabel} at the market rate, and see what each of {b.providers.length} exchanges would pay." />
</svelte:head>

<Breadcrumbs items={[['Home', '/'], ['Converter', '/converter'], [slugFor(data.amount, sell ? data.coin : data.local, sell ? data.local : data.coin)]]} />
<div class="wrap pt-2"><AdBanner slot="banner-converter-top" /></div>

<main class="mx-auto flex max-w-276 flex-col gap-4 px-4 pt-4 md:gap-6 md:px-8 md:pt-12">
	<h1 class="text-[30px] leading-[1.1] tracking-[-0.03em] md:text-[44px]">
		{amt(data.amount)} <span class="text-accent">{fromLabel}</span> to <span class="text-accent">{toLabel}</span>
		<span class="text-muted">— {sell ? coinName(data.coin) : currencyTitle(data.local)} to {sell ? currencyTitle(data.local) : coinName(data.coin)}</span>
	</h1>

	<ConverterCard bind:amount coin={data.coin} local={data.local} dir={data.dir} {coins} locals={data.coverage.locals} {avg} count={b.providers.length} updatedAt={b.stats.updatedAt} syncUrl />

	<p class="text-[15px] leading-[1.6] text-muted">
		{inAmount} converts to {out(atMarket)} at the market rate of {money(avg, data.local)} per {coin}{#if whenText}, as of {whenText}{/if}. Stablerate tracks {b.providers.length} exchanges quoting this pair, so the table below shows what each one would actually {sell ? 'pay you' : 'give you'}.
	</p>

	<section class="card overflow-hidden" aria-labelledby="ee-h">
		<div class="px-4 py-5 md:px-6">
			<h2 id="ee-h" class="text-lg">What you get for {inAmount} on each exchange</h2>
			<p class="mt-1.5 text-[13px] text-muted">{b.providers.length} exchanges quote {coin}/{data.local}, sorted by what you receive.</p>
		</div>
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
					{@const vs = i ? (sell ? '−' + money(-e.diff, data.local) : '−' + num(-e.diff, 4)) : 'Best'}
					<tr class="border-t border-line-soft hover:bg-surface-2">
						<td class="px-4 py-3 md:px-6">
							<a href="/exchanges/{e.row.code}?coin={data.coin}&cur={data.local}" class="flex items-center gap-2.5">
								<ProviderIcon src={e.row.icon} name={e.row.name} size={28} />
								<span class="flex min-w-0 flex-col"><span class="truncate">{e.row.name}</span><span class="text-[11px] text-muted"><span class="md:hidden">{money(e.rate, data.local)} · </span>{ago(e.row.updated, now)}</span></span>
							</a>
						</td>
						<td class="hidden px-3 py-3 text-right text-muted md:table-cell">{money(e.rate, data.local)}</td>
						<td class="py-3 pr-4 pl-3 text-right md:pr-3"><span class="block">{out(e.out)}</span><span class="block text-[11px] md:hidden {i ? 'text-down' : 'text-up'}">{vs}</span></td>
						<td class="hidden px-4 py-3 text-right md:table-cell md:px-6 {i ? 'text-down' : 'text-up'}">{vs}</td>
					</tr>
				{/each}
			</tbody>
		</table>
		{#if each.length > 8 && !showAll}
			<button type="button" class="block w-full border-t border-line-soft p-3.5 text-center text-[13px] text-accent-fg underline" onclick={() => (showAll = true)}>Show all {each.length} exchanges</button>
		{/if}
	</section>

	<section class="card px-4 py-5 md:px-6" aria-labelledby="ct-h">
		<h2 id="ct-h" class="text-lg">{coin} to {data.local} conversion table</h2>
		<p class="mt-1.5 text-[13px] text-muted">Common amounts at the current market rate. Select a row to open that conversion.</p>
		<div class="mt-3 flex flex-wrap gap-8">
			<div class="min-w-0 flex-[1_1_280px]">
				<div class="label flex justify-between py-2.5 text-[9px]! text-muted"><span>{coin} to {data.local}</span></div>
				{#each coinSteps as a (a)}
					<a href="/converter/{slugFor(a, data.coin, data.local)}" class="num flex justify-between border-t border-line-soft py-2.5 text-[13px] hover:text-accent-fg"><span class="text-muted">{num(a, 0)} {coin}</span><span>{money(avg ? a * avg : null, data.local)}</span></a>
				{/each}
			</div>
			<div class="min-w-0 flex-[1_1_280px]">
				<div class="label flex justify-between py-2.5 text-[9px]! text-muted"><span>{data.local} to {coin}</span></div>
				{#each localSteps as a (a)}
					<a href="/converter/{slugFor(a, data.local, data.coin)}" class="num flex justify-between border-t border-line-soft py-2.5 text-[13px] hover:text-accent-fg"><span class="text-muted">{money(a, data.local, 0)}</span><span>{avg ? num(a / avg, 4) : '—'} {coin}</span></a>
				{/each}
			</div>
		</div>
	</section>

	<section class="card px-4 py-2 md:px-6" aria-labelledby="faq-h">
		<h2 id="faq-h" class="py-4 text-xl tracking-[-0.01em] md:text-2xl">Frequently asked questions</h2>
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
		<section class="card p-5">
			<p class="label text-[9px]! text-muted">Stablecoin</p>
			<h2 class="mt-2 mb-2.5 text-lg">{coin} · {coinName(data.coin)}</h2>
			<p class="text-sm leading-[1.6] text-muted">
				A stablecoin{#if data.facts?.issuer}{' '}issued by {data.facts.issuer}{/if} that aims to hold a value of one {data.facts?.peg === 'EUR' ? 'euro' : data.facts?.peg === 'NGN' ? 'naira' : 'US dollar'}.
				<a href="/stablecoins/{data.coin.toLowerCase()}" class="text-accent-fg underline">About {coin}</a>
			</p>
		</section>
		<section class="card p-5">
			<p class="label text-[9px]! text-muted">Local currency</p>
			<h2 class="mt-2 mb-2.5 text-lg">{data.local} · {currencyTitle(data.local)}</h2>
			<p class="text-sm leading-[1.6] text-muted">The official currency of {meta.country} (symbol {meta.symbol}).</p>
		</section>
	</div>

	<ConverterLists popular={data.popular} locals={data.coverage.locals} {coins} byCoin={data.coverage.localsByCoin} />
</main>

<div class="wrap mt-12"><AdBanner slot="banner-converter-bottom" /></div>
