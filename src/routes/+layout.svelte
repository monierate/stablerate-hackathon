<script lang="ts">
	import '../app.css';
	import Header from '#lib/components/Header.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import StickyAd from '#lib/components/StickyAd.svelte';
	import AdPreviewBar from '#lib/components/AdPreviewBar.svelte';

	let { data, children } = $props();
</script>

<a href="#main" class="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 btn">Skip to content</a>
{#if data.sample}
	<div class="border-b border-line-mid bg-accent-soft">
		<p class="wrap py-2 text-center text-xs">
			<span class="tag mr-2 text-fg!">Sample data</span>Set MONIERATE_API_KEY to show live rates. Every number on this page is made up.
		</p>
	</div>
{/if}
<AdPreviewBar />
<StickyAd />
<Header locals={data.coverage.locals} local={data.local} ticker={data.ticker} exchanges={data.exchangeCount} />
<div id="main">
	{@render children()}
</div>
<Footer />
