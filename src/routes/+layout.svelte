<script lang="ts">
	import '../app.css';
	import Header from '#lib/components/Header.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import BottomNav from '#lib/components/BottomNav.svelte';
	import StickyAd from '#lib/components/StickyAd.svelte';
	import AdPreviewBar from '#lib/components/AdPreviewBar.svelte';
	import { navigating } from '$app/state';

	let { data, children } = $props();
</script>

{#if navigating.to}
	<!-- Shown while another page (or currency) is loading -->
	<div class="loadbar pointer-events-none fixed inset-x-0 top-0 z-50 h-0.75 overflow-hidden" role="progressbar" aria-label="Loading"><span class="block h-full w-2/5 rounded-full bg-accent"></span></div>
{/if}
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
<BottomNav />
