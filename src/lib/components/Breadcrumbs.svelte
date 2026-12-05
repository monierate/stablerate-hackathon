<script lang="ts">
	import { page } from '$app/state';
	import { abs, ldScript } from '#lib/seo.ts';

	let { items }: { items: [string, string?][] } = $props();
	// The same trail as structured data (schema.org BreadcrumbList), so search
	// results can show "Stablerate › Stablecoins › Tether USD".
	const ld = $derived({
		'@context': 'https://schema.org',
		'@type': 'BreadcrumbList',
		itemListElement: items.map(([name, href], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(href ?? page.url.pathname) }))
	});
</script>

<svelte:head>{@html ldScript(ld)}</svelte:head>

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
