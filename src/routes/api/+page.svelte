<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import { canonical } from '#lib/seo.ts';
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import Faq from '#lib/components/Faq.svelte';
	import Icon from '#lib/components/Icon.svelte';

	// Plans and figures from monierate.com/api and coingecko.com/en/api (checked 2 Dec 2026).
	const providers = [
		{
			id: 'mr', name: 'Monierate', logo: '/logos/monierate.png', tag: 'Currency and stablecoin rates',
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
			id: 'cg', name: 'CoinGecko', logo: '/logos/coingecko.png', tag: 'On-chain and digital asset data',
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
	<div>
		<div>
			<h1 class="max-w-4xl text-[length:clamp(34px,calc(20.854px_+_3.371vw),64px)] leading-[1.06] tracking-[-0.03em] md:leading-[1.02]">The data behind <span class="text-accent">Stablerate</span>,<br class="hidden md:inline" /> for your app</h1>
			<p class="mt-3.5 max-w-140 text-sm leading-relaxed text-muted md:mt-5 md:text-base">Stablerate runs on two data providers. Sign up with them to use the same rates and market data in your own product.</p>
		</div>
	</div>

	<div class="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
		{#each providers as p (p.id)}
			<article class="card flex flex-col gap-6 p-5 md:p-8" aria-labelledby="{p.id}-h">
				<!-- Logo, then the name with its label under it (not beside it) -->
				<div class="flex items-center gap-3.5">
					<img src={p.logo} alt="" width="48" height="48" class="h-11 w-11 shrink-0 md:h-12 md:w-12 {p.id === 'mr' ? 'rounded-xl' : 'rounded-full'}" />
					<div class="flex min-w-0 flex-col items-start gap-1.5">
						<h2 id="{p.id}-h" class="text-[length:clamp(26px,calc(23.371px_+_0.674vw),32px)] leading-[1.1] tracking-[-0.02em]">{p.name}</h2>
						<span class="tag border-accent! text-accent-fg!">{p.tag}</span>
					</div>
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

	<Faq items={faq} />
	<p class="text-xs leading-relaxed text-muted">Plans, prices and limits are set by each provider and may change; check their pricing pages before you sign up. Figures shown as of December 2026.</p>
</main>
