<script lang="ts">
	// Wraps a chart or a data list/table so screenshots carry the faint Stablerate
	// logo (design.md → Watermark). The logo sits on this box, so it stays put
	// when a table inside scrolls sideways.
	// - kind 'chart': one logo, centred, 26px.
	// - kind 'list': one logo every ~6 rows (`rows`), 44px on desktop and 26px on
	//   mobile (26px everywhere for lists under 4 rows). `top` skips a header row.
	import type { Snippet } from 'svelte';
	import Watermark from './Watermark.svelte';

	let {
		kind = 'list',
		rows = 0,
		top = 0,
		class: cls = '',
		children
	}: { kind?: 'chart' | 'list'; rows?: number; top?: number; class?: string; children: Snippet } = $props();

	const count = $derived(kind === 'chart' ? 1 : rows ? Math.max(1, Math.round(rows / 6)) : 0); // an empty list gets none
	const small = $derived(kind === 'chart' || rows < 4);
</script>

<div class="relative {cls}">
	{@render children()}
	<div aria-hidden="true" class="pointer-events-none absolute inset-x-0 bottom-0 z-2 flex flex-col justify-around" style="top: {top}px">
		{#each { length: count } as _, k (k)}
			<div class="flex justify-center">
				{#if small}<Watermark size={26} />{:else}<span class="md:hidden"><Watermark size={26} /></span><span class="hidden md:block"><Watermark size={44} /></span>{/if}
			</div>
		{/each}
	</div>
</div>
