<script lang="ts">
	import { initials } from '#lib/format.ts';
	let { src, name, size = 32 }: { src: string | null; name: string; size?: number } = $props();
	let failed = $state(false);
</script>

{#if src && !failed}
	<img {src} alt="" width={size} height={size} loading="lazy" class="shrink-0 rounded-full bg-white object-contain" style="width: {size}px; height: {size}px" onerror={() => (failed = true)} />
{:else}
	<span aria-hidden="true" class="inline-flex shrink-0 items-center justify-center rounded-full bg-surface-2 font-medium text-fg ring-1 ring-line" style="width: {size}px; height: {size}px; font-size: {Math.round(size * 0.36)}px">{initials(name)}</span>
{/if}
