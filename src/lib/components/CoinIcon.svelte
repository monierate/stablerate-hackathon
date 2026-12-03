<script lang="ts">
	let { src, symbol, size = 30 }: { src: string | null; symbol: string; size?: number } = $props();
	let failed = $state(false);
</script>

{#if src && !failed}
	<img {src} alt="" width={size} height={size} loading="lazy" class="shrink-0 rounded-full" style="width: {size}px; height: {size}px" onerror={() => (failed = true)} />
{:else}
	<span aria-hidden="true" class="inline-flex shrink-0 items-center justify-center rounded-full bg-accent font-medium text-white" style="width: {size}px; height: {size}px; font-size: {Math.round(size * 0.37)}px">{symbol.slice(0, 2)}</span>
{/if}
