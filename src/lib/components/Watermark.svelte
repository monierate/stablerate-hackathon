<script lang="ts">
	// The faint Stablerate logo on charts and data (the Watermark & share boards),
	// so screenshots carry our brand. `size` is the wordmark's font size; the mark
	// is drawn in the text colour at --wm opacity. Clicks and screen readers pass through.
	import Logo from './Logo.svelte';
	let { size = 18, class: cls = '' }: { size?: number; class?: string } = $props();
</script>

<span aria-hidden="true" class="pointer-events-none inline-flex select-none {cls}" style="opacity: var(--wm); --logo: var(--fg)">
	<Logo size={Math.round((size * 35) / 22)} text={size} gap={Math.round(size * 0.45)} />
</span>
