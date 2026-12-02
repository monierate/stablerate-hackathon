<script lang="ts">
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import PostCard from '#lib/components/PostCard.svelte';
	import { longDate } from '#lib/format.ts';
	import { page } from '$app/state';

	let { data } = $props();
	const p = $derived(data.post);
	let copied = $state(false);
	async function copy() {
		await navigator.clipboard.writeText(page.url.href);
		copied = true;
		setTimeout(() => (copied = false), 2000);
	}
	const share = $derived(encodeURIComponent(page.url.href));
	const text = $derived(encodeURIComponent(p.title));
</script>

<svelte:head>
	<title>{p.title} · Stablerate</title>
	<meta name="description" content={p.description} />
	<meta property="og:title" content={p.title} />
	<meta property="og:description" content={p.description} />
	{#if p.cover}<meta property="og:image" content={p.cover} />{/if}
</svelte:head>

<Breadcrumbs items={[['Home', '/'], ['Blog', '/blog'], [p.title]]} />
<main class="wrap pt-4 md:pt-10">
	<header class="mx-auto max-w-3xl text-center">
		<p class="label !text-[10px] text-accent-fg">{p.category}</p>
		<h1 class="mt-4 text-[32px] leading-[1.1] tracking-[-0.03em] md:text-[52px] md:leading-[1.05]">{p.title}</h1>
		{#if p.description}<p class="mt-4 text-[15px] leading-relaxed text-muted md:text-[17px]">{p.description}</p>{/if}
		<p class="mt-5 text-xs text-muted">{p.author} · {longDate(p.date)} · {p.readingMinutes} min read</p>
	</header>
	{#if p.cover}<img src={p.cover} alt="" class="mx-auto mt-10 aspect-[16/8] w-full max-w-5xl rounded-2xl object-cover" />{/if}

	<div class="mx-auto mt-10 grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-10 md:mt-14 lg:grid-cols-[200px_minmax(0,1fr)]">
		<aside class="flex flex-col gap-6 lg:sticky lg:top-6 lg:self-start">
			{#if p.toc.length > 1}
				<nav aria-label="Contents" class="hidden lg:block">
					<p class="label !text-[10px] text-muted">Contents</p>
					<ol class="mt-3 flex flex-col gap-2 text-sm">{#each p.toc as t (t.id)}<li><a href="#{t.id}" class="text-muted hover:text-fg">{t.text}</a></li>{/each}</ol>
				</nav>
			{/if}
			<div>
				<p class="label !text-[10px] text-muted">Share</p>
				<div class="mt-3 flex flex-wrap gap-2">
					<a class="btn btn-sm" target="_blank" rel="noopener" href="https://x.com/intent/post?url={share}&text={text}">X</a>
					<a class="btn btn-sm" target="_blank" rel="noopener" href="https://www.linkedin.com/sharing/share-offsite/?url={share}">LinkedIn</a>
					<a class="btn btn-sm" target="_blank" rel="noopener" href="https://wa.me/?text={text}%20{share}">WhatsApp</a>
					<button type="button" class="btn btn-sm" onclick={copy}>{copied ? 'Copied' : 'Copy link'}</button>
				</div>
			</div>
		</aside>
		<article class="prose-sr min-w-0">{@html p.html}</article>
	</div>

	{#if data.related.length}
		<section class="mx-auto mt-16 max-w-5xl md:mt-24" aria-labelledby="rel-h">
			<h2 id="rel-h" class="mb-6 text-[26px] md:text-4xl">Keep <span class="text-accent">reading</span></h2>
			<div class="grid gap-8 md:grid-cols-3">{#each data.related as r (r.slug)}<PostCard post={r} />{/each}</div>
		</section>
	{/if}
</main>
