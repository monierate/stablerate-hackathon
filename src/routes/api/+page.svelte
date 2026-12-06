<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import { canonical } from '#lib/seo.ts';
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import Faq from '#lib/components/Faq.svelte';
	import Icon from '#lib/components/Icon.svelte';

	// Plans and figures from monierate.com/api and coingecko.com/en/api (checked 2 Dec 2026).
	const providers = [
		{
			id: 'mr', name: 'Monierate', i: 'M', tag: 'Currency and stablecoin rates',
			lede: 'Live and historical exchange rates for local currencies and stablecoins, collected from more than 90 banks, fintechs and crypto exchanges.',
			powers: 'Powers Today’s rates, the converter, exchange pages and market pages on Stablerate.',
			offers: [
				['Live rates by provider', 'Buy and sell prices from Binance P2P, Luno, Quidax and 90+ other sources.'],
				['Official, mid-market and parallel rates', 'See the gap between what banks and street markets charge.'],
				['Stablecoin pairs', 'Pairs such as USDT/NGN and USDC/NGN, priced the way people actually trade them.'],
				['History and exports', 'Daily candles, composite index history, spreads and volatility.']
			],
			code: 'GET https://api.monierate.com/core/rates/latest.json?base=USD&market=parallel',
			plans: [['Free', 'Pay as you go, $0.01 per request'], ['Pro', '$47 / month · 10,000 requests'], ['Max', '$147 / month · 100,000 requests']],
			note: '$1 free credit on signup, no card needed.',
			cta: ['Get a free API key', 'https://pro.monierate.com/auth/signup'],
			links: [['About the API', 'https://monierate.com/api'], ['Docs', 'https://docs.monierate.com']]
		},
		{
			id: 'cg', name: 'CoinGecko', i: 'CG', tag: 'On-chain and digital asset data',
			lede: 'Prices, market caps, supply and history for crypto assets, including every major stablecoin, plus on-chain trading data from decentralised exchanges.',
			powers: 'Powers market cap, supply, chains and USD peg history on Stablerate’s stablecoin pages.',
			offers: [
				['Market data', 'Price, market cap, trading volume and circulating supply for each coin.'],
				['Long history', 'More than 13 years of price history, with daily open, high, low and close.'],
				['Categories and exchanges', 'Ready-made lists, such as every stablecoin, plus exchange and NFT data.'],
				['On-chain DEX data', 'Pools, tokens and trades across 360+ networks, from GeckoTerminal.']
			],
			code: 'GET https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&category=stablecoins',
			plans: [['Demo', 'Free · 10,000 calls / month'], ['Paid', 'From $35 / month · 100,000 calls'], ['Enterprise', 'Custom limits and support']],
			note: 'On-chain DEX endpoints use the same API key.',
			cta: ['Get an API key', 'https://www.coingecko.com/en/api/pricing'],
			links: [['On-chain DEX API', 'https://www.coingecko.com/en/api/dex'], ['Docs', 'https://docs.coingecko.com']]
		}
	];
	const map = [
		['Today’s rates and exchange pages', 'Buy and sell prices for each exchange', 'Monierate'],
		['Converter', 'Live rate for each pair and exchange', 'Monierate'],
		['Charts', 'Rate history, official rate, spread and volatility', 'Monierate'],
		['Stablecoins directory', 'Market cap, supply, chains', 'CoinGecko'],
		['Stablecoin detail', 'USD peg history', 'CoinGecko'],
		['Stablecoin detail', 'Local prices in each country', 'Monierate']
	];
	const faq = [
		{ q: 'Does Stablerate have its own API?', a: 'Not yet. Stablerate shows data from Monierate and CoinGecko, so the quickest way to get the same data is a key from each provider.' },
		{ q: 'Can I start for free?', a: 'Yes. Monierate gives $1 of free credit on signup with pay-as-you-go pricing, and CoinGecko has a free Demo plan.' },
		{ q: 'Do I need both APIs?', a: 'Only if you need both kinds of data: Monierate for local-currency prices, CoinGecko for global market data such as market cap and supply.' },
		{ q: 'Who do I contact about pricing or limits?', a: 'Each provider directly, through the links on their cards above.' }
	];
</script>

<Seo title="Stablecoin price API: real-time rates · Stablerate" description="Get the stablecoin price data behind Stablerate by API: real-time USDT, USDC and stablecoin rates against local currencies from Monierate, plus market data from CoinGecko. Start free." canonical={canonical('/api')} {faq} />

<Breadcrumbs items={[['Home', '/'], ['API']]} />
<main class="wrap flex flex-col gap-8 pt-2 md:gap-12 md:pt-4">
	<div class="flex flex-wrap items-end justify-between gap-6">
		<div>
			<h1 class="max-w-4xl text-[length:clamp(34px,calc(20.854px_+_3.371vw),64px)] leading-[1.06] tracking-[-0.01em] md:leading-[1.02]">The data behind <span class="text-accent">Stablerate</span>,<br class="hidden md:inline" /> for your app</h1>
		</div>
		<p class="max-w-md text-sm leading-relaxed text-muted md:text-[15px]">Stablerate runs on two data providers. Sign up with them to use the same rates and market data in your own product.</p>
	</div>

	<div class="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
		{#each providers as p (p.id)}
			<article class="card flex flex-col gap-6 p-5 md:p-8" aria-labelledby="{p.id}-h">
				<div class="flex flex-wrap items-start justify-between gap-3">
					<div class="flex items-center gap-3"><span class="inline-flex h-11 w-11 items-center justify-center rounded-full text-sm {p.id === 'mr' ? 'bg-accent' : 'bg-[#2b2f33]'} font-medium text-white">{p.i}</span><h2 id="{p.id}-h" class="text-[length:clamp(26px,calc(23.371px_+_0.674vw),32px)] tracking-[-0.01em]">{p.name}</h2></div>
					<span class="tag border-accent! text-accent-fg!">{p.tag}</span>
				</div>
				<div><p class="text-[17px] leading-snug md:text-[19px]">{p.lede}</p><p class="mt-2.5 text-[13px] text-muted">{p.powers}</p></div>
				<div>
					<p class="label mb-3.5 text-[10px]! text-muted">What you get</p>
					<ul class="flex flex-col gap-3.5">
						{#each p.offers as [t, d] (t)}<li class="flex gap-2.5"><span class="mt-1 text-accent-fg"><Icon name="check" size={14} /></span><span><span class="block text-[15px]">{t}</span><span class="mt-0.5 block text-[13px] leading-normal text-muted">{d}</span></span></li>{/each}
					</ul>
				</div>
				<div>
					<p class="label mb-2.5 text-[10px]! text-muted">Example request</p>
					<pre class="rounded-lg border border-line bg-bg p-3.5 font-mono text-xs leading-relaxed break-all whitespace-pre-wrap">{p.code}</pre>
				</div>
				<div>
					<p class="label mb-1 text-[10px]! text-muted">Plans</p>
					{#each p.plans as [n, d], i (n)}<div class="flex justify-between gap-3 py-2.5 text-[13px] {i ? 'border-t border-line-soft' : ''}"><span>{n}</span><span class="num text-right text-muted">{d}</span></div>{/each}
					<p class="mt-1.5 text-xs text-muted">{p.note}</p>
				</div>
				<div class="mt-auto flex flex-wrap gap-2 pt-2">
					<a href={p.cta[1]} target="_blank" rel="noopener" class="btn btn-cta">{p.cta[0]} <Icon name="ext" size={12} /></a>
					{#each p.links as [l, u] (u)}<a href={u} target="_blank" rel="noopener" class="btn">{l} <Icon name="ext" size={12} /></a>{/each}
				</div>
			</article>
		{/each}
	</div>

	<section aria-labelledby="ch-h">
		<h2 id="ch-h" class="mb-5 text-[length:clamp(26px,calc(21.618px_+_1.124vw),36px)] tracking-[-0.01em]">Which one <span class="text-accent">do you need?</span></h2>
		<div class="grid gap-4 md:grid-cols-2">
			<div class="card p-6"><p class="text-[17px]">Choose Monierate if you need local prices</p><p class="mt-2.5 text-sm leading-relaxed text-muted">What people actually pay for a stablecoin in naira, cedi, shilling or rand, at each exchange, and how that compares with the official rate.</p></div>
			<div class="card p-6"><p class="text-[17px]">Choose CoinGecko if you need global market data</p><p class="mt-2.5 text-sm leading-relaxed text-muted">A stablecoin’s US dollar price, market cap, supply, the chains it runs on, and liquidity on decentralised exchanges.</p></div>
		</div>
		<p class="mt-3.5 text-sm text-muted">Building something like Stablerate? You will likely need both.</p>
	</section>

	<section class="card overflow-hidden" aria-labelledby="map-h">
		<h2 id="map-h" class="px-4 pt-5 text-lg md:px-6 md:text-[22px]">Where each number on Stablerate comes from</h2>
		<ul class="mt-3 md:hidden">
			{#each map as [a, b, c], i (i)}<li class="flex items-center justify-between gap-3 border-t border-line-soft px-4 py-3"><span class="min-w-0"><span class="block text-sm">{a}</span><span class="text-xs text-muted">{b}</span></span><span class="tag shrink-0">{c}</span></li>{/each}
		</ul>
		<div class="mt-3 hidden overflow-x-auto md:block">
			<table class="w-full min-w-140 text-sm">
				<thead><tr class="label text-[10px]! text-muted"><th scope="col" class="px-4 py-2.5 text-left font-medium md:px-6">Page</th><th scope="col" class="px-3 py-2.5 text-left font-medium">Data</th><th scope="col" class="px-4 py-2.5 text-left font-medium md:px-6">Provider</th></tr></thead>
				<tbody>{#each map as [a, b, c], i (i)}<tr class="border-t border-line-soft"><td class="px-4 py-3.5 md:px-6">{a}</td><td class="px-3 py-3.5 text-muted">{b}</td><td class="px-4 py-3.5 md:px-6"><span class="tag">{c}</span></td></tr>{/each}</tbody>
			</table>
		</div>
	</section>

	<Faq items={faq} />
	<p class="text-xs leading-relaxed text-muted">Plans, prices and limits are set by each provider and may change; check their pricing pages before you sign up. Figures shown as of December 2026.</p>
</main>
