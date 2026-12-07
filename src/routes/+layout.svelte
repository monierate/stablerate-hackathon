<script lang="ts">
	import '../app.css';
	import Header from '#lib/components/Header.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import BottomNav from '#lib/components/BottomNav.svelte';
	import StickyAd from '#lib/components/StickyAd.svelte';
	import NotificationBar, { SHOW_NOTIFICATION_BAR } from '#lib/components/NotificationBar.svelte';
	import AdPreviewBar from '#lib/components/AdPreviewBar.svelte';
	import { navigating } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { savePref, setQuery } from '#lib/inplace.ts';
	import { loading } from '#lib/loading.svelte.ts';
	import { siteCurrency } from '#lib/site-currency.svelte.ts';

	let { data, children } = $props();

	// The coin never goes in the address. A link to another coin's rates carries
	// it as data-coin and saves it as the visitor's coin on click (the server
	// reads that cookie), and an old ?coin= link is tidied away once it has loaded.
	function rememberCoin(e: MouseEvent) {
		const coin = (e.target as Element | null)?.closest?.('a[data-coin]')?.getAttribute('data-coin');
		// Only stablecoins are saved (BTC lives in the homepage table alone).
		if (coin && Object.values(data.coverage.coinsByLocal).some((l) => l.includes(coin))) savePref('coin', coin);
	}
	// The pinned bar (sticky ad + notification bar) at the top of every page. Its height is
	// --pin-h, so anything else that pins (the rates table's coin bar) sits under it.
	let pinH = $state(0);
	$effect(() => {
		document.documentElement.style.setProperty('--pin-h', `${pinH}px`);
	});
	afterNavigate(({ to }) => {
		// Fresh layout data names the visitor's currency again.
		siteCurrency.clear();
		if (to?.url.searchParams.has('coin')) setQuery({ coin: null });
	});
</script>

<svelte:document onclickcapture={rememberCoin} />

{#if navigating.to || loading.busy}
	<!-- Shown while another page or a new currency's rates load (design: canvas page "Loading states") -->
	<div class="loadbar pointer-events-none fixed inset-x-0 top-0 z-50 h-0.75" role="progressbar" aria-label="Loading"><span class="block h-full rounded-r-xs bg-accent"></span></div>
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
<div class="sticky top-0 z-40" bind:clientHeight={pinH}>
	<StickyAd />
	{#if SHOW_NOTIFICATION_BAR}<NotificationBar />{/if}
</div>
<Header locals={data.coverage.locals} local={siteCurrency.local ?? data.local} ticker={data.ticker} exchanges={siteCurrency.exchanges === undefined ? data.exchangeCount : siteCurrency.exchanges} />
<!-- While a new currency's rates load the page fades and ignores clicks, then snaps back -->
<div id="main" aria-busy={loading.busy || undefined} class="transition-opacity duration-150 {loading.busy ? 'pointer-events-none opacity-50' : ''}">
	{@render children()}
</div>
<Footer />
<BottomNav />
