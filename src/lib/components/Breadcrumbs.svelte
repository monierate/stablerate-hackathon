<script lang="ts">
	let { items }: { items: [string, string?][] } = $props();
</script>

<nav aria-label="Breadcrumb" class="wrap flex flex-wrap gap-2 py-3 text-xs text-muted md:py-3.5">
	{#each items as [label, href], i (i)}
		{#if i}<span aria-hidden="true">/</span>{/if}
		{#if href && i < items.length - 1}
			<a {href} class="hover:text-fg">{label}</a>
		{:else}
			<span aria-current="page" class="text-fg">{label}</span>
		{/if}
	{/each}
</nav>
