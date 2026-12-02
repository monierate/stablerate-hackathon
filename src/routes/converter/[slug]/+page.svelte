<script lang="ts">
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import AdBanner from '#lib/components/AdBanner.svelte';
	import Converter from '#lib/components/Converter.svelte';
	import Faq from '#lib/components/Faq.svelte';
	import { displayCoin } from '#lib/coins.ts';
	import { currencyMeta } from '#lib/currencies.ts';
	import { money, num } from '#lib/format.ts';
	import { slugFor } from '#lib/convert.ts';

	let { data } = $props();
	const b = $derived(data.board);
	const coin = $derived(displayCoin(data.coin));
	const meta = $derived(currencyMeta(data.local));
	const sell = $derived(data.dir === 'sell');
	const amountLabel = $derived(sell ? `${num(data.amount, data.amount % 1 ? 2 : 0)} ${coin}` : money(data.amount, data.local, 0));
	const best = $derived(sell ? (b.bestSell?.sell ? data.amount * b.bestSell.sell : null) : b.bestBuy?.buy ? data.amount / b.bestBuy.buy : null);
	const avg = $derived(sell ? (b.stats.sell ? data.amount * b.stats.sell : null) : b.stats.buy ? data.amount / b.stats.buy : null);
	const out = (n: number | null) => (sell ? money(n, data.local) : n === null ? '—' : `${num(n, 2)} ${coin}`);
	const steps = $derived(sell ? [1, 5, 10, 25, 50, 100, 250, 500, 1000, 5000, 10000] : [1000, 5000, 10000, 50000, 100000, 500000, 1000000]);
	const title = $derived(`${amountLabel} to ${sell ? data.local : coin}`);
	const faq = $derived([
		{ q: `How much is ${amountLabel} in ${sell ? meta.name : coin} today?`, a: best !== null ? `At the best rate available right now (${sell ? b.bestSell?.name : b.bestBuy?.name}), ${amountLabel} gets you ${out(best)}. At the market average it is ${out(avg)}.` : 'No exchange is quoting this pair right now.' },
		{ q: 'Why do exchanges pay different amounts?', a: 'Each exchange sets its own buy and sell prices based on its customers, payment methods and fees. That is why comparing before you trade can make a real difference on larger amounts.' },
		{ q: 'Are fees included?', a: 'No. The amounts are based on each exchange’s quoted rate. Trading, withdrawal or payment fees may reduce what you receive.' }
	]);
</script>

<svelte:head>
	<title>{title} · today’s rate · Stablerate</title>
	<meta name="description" content="Convert {amountLabel} to {sell ? meta.name : coin}: see what {b.providers.length} exchanges pay right now, best first." />
</svelte:head>

<Breadcrumbs items={[['Home', '/'], ['Converter', `/converter?coin=${data.coin}&cur=${data.local}`], [title]]} />
<main class="wrap flex flex-col gap-6 pt-2 md:gap-8 md:pt-4">
	<AdBanner slot="banner-converter-top" />
	<div class="flex flex-col gap-3">
		<p class="label !text-[10px] text-muted">Conversion · {meta.flag} {meta.country}</p>
		<h1 class="text-[34px] leading-[1.06] tracking-[-0.03em] md:text-[56px] md:leading-[1.04]">{amountLabel} = <span class="text-accent">{out(best)}</span></h1>
		<p class="text-sm text-muted md:text-[15px]">At the best rate right now{sell ? ` (${b.bestSell?.name ?? '—'})` : ` (${b.bestBuy?.name ?? '—'})`}. Market average: {out(avg)}.</p>
	</div>
	<div class="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(300px,2fr)]">
		<div class="flex flex-col gap-6">
			{#key `${data.amount}-${data.dir}-${data.coin}-${data.local}`}<Converter rows={b.providers} coin={data.coin} local={data.local} coins={[data.coin]} amount={data.amount} dir={data.dir} />{/key}
		</div>
		<aside class="flex flex-col gap-6">
			<section class="card overflow-hidden" aria-labelledby="tbl-h">
				<h2 id="tbl-h" class="px-4 pt-4 text-lg md:px-6 md:pt-5">{sell ? `${coin} to ${data.local}` : `${data.local} to ${coin}`} at the best rate</h2>
				<table class="num mt-3 w-full text-sm">
					<thead><tr class="label !text-[9px] text-muted"><th scope="col" class="px-4 py-2 text-left font-normal md:px-6">{sell ? coin : data.local}</th><th scope="col" class="px-4 py-2 text-right font-normal md:px-6">{sell ? data.local : coin}</th></tr></thead>
					<tbody>
						{#each steps as s (s)}
							<tr class="border-t border-line">
								<td class="px-4 py-2.5 md:px-6"><a href="/converter/{sell ? slugFor(s, data.coin, data.local) : slugFor(s, data.local, data.coin)}" class="hover:text-accent-fg">{sell ? `${s.toLocaleString('en-US')} ${coin}` : money(s, data.local, 0)}</a></td>
								<td class="px-4 py-2.5 text-right md:px-6">{out(sell ? (b.bestSell?.sell ? s * b.bestSell.sell : null) : b.bestBuy?.buy ? s / b.bestBuy.buy : null)}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</section>
			{#if data.facts}
				<section class="card p-4 md:p-6">
					<h2 class="text-lg">About {coin}</h2>
					<p class="mt-2 text-sm leading-relaxed text-muted">{data.facts.name} is a {data.facts.type?.toLowerCase() ?? ''} stablecoin pegged to the {data.facts.peg}, issued by {data.facts.issuer}.</p>
					<a href="/stablecoins/{data.coin.toLowerCase()}" class="btn btn-sm mt-4">{coin} details</a>
				</section>
			{/if}
		</aside>
	</div>
	<Faq items={faq} />
	<AdBanner slot="banner-converter-bottom" />
	<p class="text-xs leading-relaxed text-muted">Rates from Monierate. Amounts are estimates before fees. For information only, not financial advice.</p>
</main>
