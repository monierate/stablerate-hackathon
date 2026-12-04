<script lang="ts">
	// A currency's round flag, or a coin's logo (initials when there's neither).
	import CoinIcon from './CoinIcon.svelte';
	import { flagUrl } from '#lib/currencies.ts';

	let { code, images = {}, size = 24 }: { code: string; images?: Record<string, string>; size?: number } = $props();
	const flag = $derived(images[code] ? null : flagUrl(code));
</script>

{#if flag}
	<img src={flag} alt="" width={size} height={size} loading="lazy" class="shrink-0 rounded-full" style="width: {size}px; height: {size}px" aria-hidden="true" />
{:else}
	<span class="inline-flex shrink-0" aria-hidden="true"><CoinIcon src={images[code] ?? null} symbol={code} {size} /></span>
{/if}
