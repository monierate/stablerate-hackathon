<script lang="ts">
	let { size = 32, wordmark = true, text, gap }: { size?: number; wordmark?: boolean; text?: number; gap?: number } = $props();
	import { LOGO_PATHS, LOGO_VIEWBOX } from '#lib/logo.ts';
	const w = $derived(Math.round((size * 326) / 444));
</script>

<span class="inline-flex items-center {gap === undefined ? 'gap-2.5' : ''}" style={gap === undefined ? undefined : `gap: ${gap}px`}>
	<svg width={w} height={size} viewBox={LOGO_VIEWBOX.join(' ')} aria-hidden="true" style="fill: var(--logo)">
		{#each LOGO_PATHS as d (d)}<path {d} />{/each}
	</svg>
	{#if wordmark}
		<span class="font-medium tracking-[-0.03em]" style="font-size: {text ?? Math.round(size * 0.62)}px">stablerate</span>
	{/if}
</span>
