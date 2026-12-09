<script lang="ts">
	import { marketPath } from '#lib/markets.ts';
	import Seo from '#lib/components/Seo.svelte';
	import { ORGANIZATION, SITE_NAME, abs, canonical } from '#lib/seo.ts';
	// Article, as on the Article / Article-mobile boards.
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import { longDate, money } from '#lib/format.ts';
	import { displayCoin } from '#lib/coins.ts';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';

	let { data } = $props();
	const p = $derived(data.post);
	const coin = $derived(displayCoin(data.coin));
	let copied = $state(false);
	async function copy() {
		await navigator.clipboard.writeText(page.url.href);
		copied = true;
		setTimeout(() => (copied = false), 2000);
	}
	const share = $derived(encodeURIComponent(page.url.href));
	const text = $derived(encodeURIComponent(p.title));

	// The live-rate box sits inside the article, before its third section
	// (or the last one in shorter posts).
	const parts = $derived.by(() => {
		const at = [...p.html.matchAll(/<h2 /g)].map((m) => m.index!);
		const cut = at.length >= 3 ? at[2] : at.length ? at[at.length - 1] : p.html.length;
		return [p.html.slice(0, cut), p.html.slice(cut)];
	});

	// "In this article": highlight the section being read.
	let active = $state('');
	onMount(() => {
		const els = p.toc.map((t) => document.getElementById(t.id)).filter(Boolean) as HTMLElement[];
		const io = new IntersectionObserver(
			(entries) => {
				for (const e of entries) if (e.isIntersecting) active = e.target.id;
			},
			{ rootMargin: '0px 0px -70% 0px' }
		);
		els.forEach((el) => io.observe(el));
		return () => io.disconnect();
	});
	const current = $derived(active || p.toc[0]?.id);
</script>

<Seo
	title="{p.title} · Stablerate"
	description={p.description}
	canonical={canonical(`/blog/${p.slug}`)}
	image={p.cover ?? undefined}
	type="article"
	published={p.date}
	modified={p.updated ?? undefined}
	faq={p.faq}
	jsonld={[{ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.description, datePublished: p.date, dateModified: p.updated ?? p.date, author: p.author === 'Stablerate Desk' ? { '@type': 'Organization', name: SITE_NAME, url: ORGANIZATION.url } : { '@type': 'Person', name: p.author }, publisher: ORGANIZATION, mainEntityOfPage: canonical(`/blog/${p.slug}`), ...(p.cover ? { image: abs(p.cover) } : {}) }]}
/>

{#snippet shareButtons(cls: string)}
<div class="flex gap-2 {cls}">
		<a href="https://www.linkedin.com/sharing/share-offsite/?url={share}" target="_blank" rel="noopener" class="btn w-10! px-0!" aria-label="Share on LinkedIn">in</a>
		<a href="https://x.com/intent/post?url={share}&text={text}" target="_blank" rel="noopener" class="btn w-10! px-0!" aria-label="Share on X">X</a>
		<button type="button" class="btn w-10! px-0! font-sans" aria-label={copied ? 'Link copied' : 'Copy link'} onclick={copy}>{copied ? '✓' : '⧉'}</button>
	</div>
{/snippet}

{#snippet liveBox()}
	{#if data.live}
		<aside class="not-prose my-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-accent bg-surface p-5" aria-label="Live rates">
			<div>
				<p class="label text-[9px]! text-muted">Live · {coin}/{data.local}</p>
				<div class="mt-2 flex gap-6">
					<div><p class="text-xs text-muted">Best buy</p><p class="num text-xl">{money(data.live.buy, data.local)}</p></div>
					<div><p class="text-xs text-muted">Best sell</p><p class="num text-xl">{money(data.live.sell, data.local)}</p></div>
				</div>
			</div>
			<a href="/{data.coin}-{data.local}" class="btn btn-cta btn-sm no-underline!">Compare all {data.live.count}</a>
		</aside>
	{/if}
{/snippet}

<Breadcrumbs items={[['Home', '/'], ['Blog', '/blog'], [p.category, `/blog?category=${encodeURIComponent(p.category.toLowerCase())}`]]} />

<main class="wrap pt-6 md:pt-12">
	<header class="mx-auto max-w-205 md:text-center">
		<p class="label text-[10px]! text-accent-fg md:text-[11px]!">{p.category}</p>
		<h1 class="mt-3 text-[length:clamp(32px,calc(23.236px_+_2.247vw),52px)] leading-[1.1] tracking-[-0.03em] md:mt-4 md:leading-[1.08]">{p.title}</h1>
		<p class="mt-3.5 text-xs text-muted md:mt-4.5 md:text-[13px]">{p.author} · {longDate(p.date)} · {p.readingMinutes} min read</p>
		{@render shareButtons('mt-4 lg:hidden')}
	</header>

	<div class="mx-auto mt-6 max-w-275 md:mt-10">
		{#if p.cover}<img src={p.cover} alt={p.coverAlt} class="h-55 w-full rounded-2xl object-cover md:h-110" />{:else}<div class="dots h-55 rounded-2xl md:h-110" aria-hidden="true"></div>{/if}
	</div>

	<div class="mt-8 grid gap-8 md:mt-12 lg:grid-cols-[240px_minmax(0,680px)_1fr] lg:gap-12">
		<aside class="flex flex-col gap-8 lg:sticky lg:top-6 lg:self-start">
			{@render shareButtons('hidden lg:flex')}
			{#if p.toc.length}
				<nav aria-labelledby="toc-h" class="hidden lg:block">
					<p id="toc-h" class="label mb-3 text-[10px]! text-muted">In this article</p>
					{#each p.toc as t (t.id)}
						<a href="#{t.id}" class="block border-l-2 py-2 pl-3 text-[13px] {current === t.id ? 'border-cta text-fg' : 'border-line text-muted hover:text-fg'}">{t.text}</a>
					{/each}
				</nav>
			{/if}
			{#if data.live}
				<div class="card hidden p-4 lg:block">
					<p class="text-sm">Compare before you trade</p>
					<p class="mt-1.5 text-xs leading-normal text-muted">Live {coin} rates from {data.live.count} exchanges.</p>
					<a href="/{data.coin}-{data.local}" class="btn btn-cta mt-3">Open rates</a>
				</div>
			{/if}
		</aside>

		<article class="min-w-0">
			{#if p.toc.length}
				<details class="card mb-4 lg:hidden">
					<summary class="flex min-h-11 cursor-pointer list-none items-center justify-between px-4 text-sm [&::-webkit-details-marker]:hidden">In this article<Icon name="chev" size={12} /></summary>
					<nav aria-label="In this article" class="border-t border-line-soft px-4 py-2">{#each p.toc as t (t.id)}<a href="#{t.id}" class="block py-2 text-[13px] text-muted hover:text-fg">{t.text}</a>{/each}</nav>
				</details>
			{/if}
			{#if p.summary}<div class="card mb-4.5 p-5 text-[15px] leading-[1.65]">In short: {p.summary}</div>{/if}
			<div class="prose-sr">{@html parts[0]}</div>
			{@render liveBox()}
			<div class="prose-sr">{@html parts[1]}</div>
			<p class="mt-6 flex flex-col gap-1 text-[15px]">
				<a href="/{data.coin}-{data.local}" class="underline">See today's {coin}/{data.local} rates</a>
				<a href={marketPath(data.coin, data.local)} class="underline">Open the {coin}/{data.local} market</a>
			</p>
		</article>
		<div class="hidden lg:block"></div>
	</div>

	{#if data.related.length}
		<section aria-labelledby="rel-h" class="mt-16 md:mt-24">
			<p class="label text-[10px]! text-muted">Read more</p>
			<h2 id="rel-h" class="mt-2.5 mb-6 text-[length:clamp(28px,calc(22.742px_+_1.348vw),40px)] tracking-[-0.03em]">Related articles</h2>
			<div class="grid gap-6 md:grid-cols-3">
				{#each data.related as r (r.slug)}
					<a href="/blog/{r.slug}" class="group flex flex-col gap-2.5 border-t border-line-strong pt-4.5">
						<span class="text-xl leading-[1.3] tracking-[-0.01em] group-hover:text-accent-fg">{r.title}</span>
						<span class="text-sm leading-normal text-muted">{r.description}</span>
						<span class="label text-[9px]! text-muted">{r.category}</span>
					</a>
				{/each}
			</div>
		</section>
	{/if}
</main>
