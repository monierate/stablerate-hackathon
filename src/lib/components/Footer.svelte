<script lang="ts">
	// Footer as drawn on the boards: wordmark, one line about the data, and the
	// Product / Company columns (desktop) or a two-column link grid (mobile).
	// On the homepage it sits straight under the news band, so no rule or gap.
	import { page } from '$app/state';
	import SponsoredLink from './SponsoredLink.svelte';

	// The Fear & Greed board adds its own link after Charts; the other pages' boards don't have it (yet).
	const product: [string, string][] = $derived([['/', "Today's rates"], ['/converter', 'Converter'], ['/charts', 'Charts'], ...(page.url.pathname.startsWith('/fear-and-greed') ? [['/fear-and-greed', 'Fear & Greed'] as [string, string]] : []), ['/stablecoins', 'Stablecoins']]);
	const company: [string, string][] = [['/blog', 'Blog'], ['/api', 'API'], ['/advertise', 'Advertise'], ['/list-your-platform', 'List your platform'], ['https://pro.monierate.com', 'Monierate Pro']];
	// Mobile grid order, as on the mobile boards (left column, right column).
	const mobile = $derived(Array.from({ length: Math.max(product.length, company.length) }, (_, i) => [product[i], company[i]]).flat().filter((l): l is [string, string] => !!l));
	const home = $derived(page.url.pathname === '/');
	const ext = (href: string) => (href.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {});
</script>

<footer class={home ? 'max-md:mt-0 max-md:border-t max-md:border-line-mid' : 'mt-12 border-t border-line-mid md:mt-25'}>
	<!-- desktop -->
	<div class="wrap hidden flex-wrap justify-between gap-8 pt-16 pb-12 md:flex">
		<div class="max-w-90">
			<span class="text-xl font-medium tracking-[-0.03em]">stablerate</span>
			<p class="mt-3 text-sm leading-[1.6] text-muted">Stablecoin exchange rates for every local currency. Data powered by Monierate.{#if !home}{' '}For information only, not financial advice.{/if}</p>
		</div>
		<div class="flex flex-wrap gap-16 text-sm">
			<div class="flex flex-col gap-2.5">
				<span class="label text-[10px]! text-muted">Product</span>
				{#each product as [href, label] (href)}<a {href} class="hover:text-accent-fg">{label}</a>{/each}
			</div>
			<div class="flex flex-col gap-2.5">
				<span class="label text-[10px]! text-muted">Company</span>
				{#each company as [href, label] (href)}<a {href} {...ext(href)} class="hover:text-accent-fg">{label}</a>{/each}
				<SponsoredLink variant="footer" />
			</div>
		</div>
	</div>
	<!-- mobile -->
	<div class="px-4 pt-10 pb-12 md:hidden">
		<span class="text-lg font-medium tracking-[-0.03em]">stablerate</span>
		<p class="mt-2.5 mb-6 text-[13px] leading-[1.6] text-muted">Stablecoin exchange rates for every local currency. Data powered by Monierate.</p>
		<div class="grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
			{#each mobile as [href, label] (href)}<a {href} {...ext(href)} class="py-2.5">{label}</a>{/each}
		</div>
		<SponsoredLink variant="footer" />
	</div>
</footer>
