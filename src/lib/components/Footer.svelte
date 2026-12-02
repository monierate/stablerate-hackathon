<script lang="ts">
	import Logo from './Logo.svelte';
	import SponsoredLink from './SponsoredLink.svelte';
	const cols = [
		{ t: 'Product', l: [['/', "Today's rates"], ['/converter', 'Converter'], ['/charts', 'Charts'], ['/stablecoins', 'Stablecoins'], ['/exchanges', 'Exchanges']] },
		{ t: 'Company', l: [['/blog', 'Blog'], ['/api', 'API'], ['/advertise', 'Advertise'], ['/list-your-platform', 'List your platform'], ['https://pro.monierate.com', 'Monierate Pro']] }
	];
</script>

<footer class="mt-16 border-t border-line md:mt-24">
	<div class="wrap flex flex-wrap justify-between gap-10 pt-10 pb-12 md:pt-16">
		<div class="max-w-sm">
			<Logo size={26} />
			<p class="mt-3 text-sm leading-relaxed text-muted">
				Stablecoin exchange rates for every local currency. Rates from Monierate; market data from CoinGecko. For information only, not financial advice.
			</p>
		</div>
		<div class="flex flex-wrap gap-12 text-sm md:gap-16">
			{#each cols as c (c.t)}
				<div class="flex flex-col gap-2.5">
					<span class="label !text-[10px] text-muted">{c.t}</span>
					{#each c.l as [href, label] (href)}
						<a {href} class="py-0.5 hover:text-accent-fg" target={href.startsWith('http') ? '_blank' : undefined} rel={href.startsWith('http') ? 'noopener' : undefined}>{label}</a>
					{/each}
					{#if c.t === 'Company'}<SponsoredLink variant="footer" />{/if}
				</div>
			{/each}
		</div>
	</div>
</footer>
