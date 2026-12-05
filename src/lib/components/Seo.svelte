<script lang="ts">
	// Everything a page tells search engines and social apps: title, description,
	// canonical address, Open Graph / X preview, robots and structured data.
	// Every page uses this instead of writing <title> and meta tags itself.
	import { SITE_NAME, abs, faqLd, ldScript } from '#lib/seo.ts';

	let {
		title,
		description,
		canonical,
		image = '/og-images/default.jpg',
		type = 'website',
		noindex = false,
		faq = [],
		jsonld = [],
		published,
		modified
	}: {
		title: string;
		description?: string;
		canonical?: string; // absolute; build it with canonical() from #lib/seo.ts
		image?: string;
		type?: 'website' | 'article';
		noindex?: boolean;
		faq?: { q: string; a: string }[];
		jsonld?: unknown[];
		published?: string;
		modified?: string;
	} = $props();

	const desc = $derived(description ? (description.length > 160 ? description.slice(0, 157).replace(/\s+\S*$/, '') + '…' : description) : undefined);
	const img = $derived(abs(image));
	const blocks = $derived([...jsonld, ...(faq.length ? [faqLd(faq)] : [])]);
</script>

<svelte:head>
	<title>{title}</title>
	{#if desc}<meta name="description" content={desc} />{/if}
	{#if noindex}<meta name="robots" content="noindex, follow" />{/if}
	{#if canonical && !noindex}<link rel="canonical" href={canonical} />{/if}
	<meta property="og:site_name" content={SITE_NAME} />
	<meta property="og:type" content={type} />
	<meta property="og:title" content={title} />
	{#if desc}<meta property="og:description" content={desc} />{/if}
	{#if canonical}<meta property="og:url" content={canonical} />{/if}
	<meta property="og:image" content={img} />
	<meta property="og:locale" content="en" />
	{#if published}<meta property="article:published_time" content={published} />{/if}
	{#if modified}<meta property="article:modified_time" content={modified} />{/if}
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={title} />
	{#if desc}<meta name="twitter:description" content={desc} />{/if}
	<meta name="twitter:image" content={img} />
	{#each blocks as b, i (i)}{@html ldScript(b)}{/each}
</svelte:head>
