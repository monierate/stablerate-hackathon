<script lang="ts">
	import type { Snippet } from 'svelte';
	let { label, value, sub, tone, children }: { label: string; value: string; sub?: string; tone?: 'up' | 'down'; children?: Snippet } = $props();
</script>

<div class="card p-4 md:p-5">
	<p class="label !text-[9px] text-muted">{label}</p>
	<p class="num mt-2.5 truncate text-[22px] tracking-[-0.02em] md:text-[26px] {tone === 'up' ? 'text-up' : tone === 'down' ? 'text-down' : ''}">{value}</p>
	{#if sub}<p class="mt-1 truncate text-[11px] text-muted md:text-xs">{sub}</p>{/if}
	{@render children?.()}
</div>
