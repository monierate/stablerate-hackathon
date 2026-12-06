<script lang="ts">
	// A key-figure card. The figure shrinks to fit the card instead of being cut
	// off (.fit in app.css), and the line under it wraps.
	import type { Snippet } from 'svelte';
	let { label, value, sub, tone, children }: { label: string; value: string; sub?: string; tone?: 'up' | 'down'; children?: Snippet } = $props();
</script>

<div class="card fit-box p-4 md:p-5">
	<p class="label text-[9px]! text-muted">{label}</p>
	<p class="num fit mt-2.5 tracking-[-0.02em] [--fit-max:22px] md:[--fit-max:26px] {tone === 'up' ? 'text-up' : tone === 'down' ? 'text-down' : ''}" style="--n: {value.length}">{value}</p>
	{#if sub}<p class="mt-1 text-[11px] leading-[1.4] text-muted">{sub}</p>{/if}
	{@render children?.()}
</div>
