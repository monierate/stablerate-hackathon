<script lang="ts">
	// A pair as two overlapping circles: the coin's logo and the quote currency's
	// round flag (or the quote coin's logo, e.g. USDC/cNGN).
	import CoinIcon from './CoinIcon.svelte';
	import { flagUrl } from '#lib/currencies.ts';

	let { coin, coinSrc, quote, quoteSrc = null, size = 20 }: { coin: string; coinSrc: string | null; quote: string; quoteSrc?: string | null; size?: number } = $props();
	const flag = $derived(quoteSrc ? null : flagUrl(quote));
</script>

<span class="inline-flex shrink-0 items-center" aria-hidden="true">
	<CoinIcon src={coinSrc} symbol={coin} {size} />
	<span class="-ml-1.5 inline-flex rounded-full ring-2 ring-surface">
		{#if flag}<img src={flag} alt="" width={size} height={size} loading="lazy" class="rounded-full" style="width: {size}px; height: {size}px" />{:else}<CoinIcon src={quoteSrc} symbol={quote} {size} />{/if}
	</span>
</span>
