<script lang="ts">
	let { items }: { items: { label: string; color: string; dashed?: boolean; band?: boolean }[] } = $props();
</script>

<div class="flex flex-wrap gap-4 text-xs">
	{#each items as it (it.label)}
		<span class="inline-flex items-center gap-1.5">
			{#if it.band}
				<span class="h-2.5 w-3.5 rounded-sm" style="background: var(--chart-band)"></span>
			{:else if it.dashed}
				<span class="h-0 w-3.5 border-t-2 border-dashed" style="border-color: {it.color}"></span>
			{:else}
				<span class="h-0.5 w-3.5" style="background: {it.color}"></span>
			{/if}
			{it.label}
		</span>
	{/each}
</div>
