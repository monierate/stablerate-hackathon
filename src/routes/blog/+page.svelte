<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import { canonical } from '#lib/seo.ts';
	// Blog index, as on the Blog / Blog-mobile boards.
	import type { Post } from '#lib/types.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { money, change, ago, longDate } from '#lib/format.ts';
	import { displayCoin } from '#lib/coins.ts';

	let { data } = $props();
	const when = (p: Post) => (Date.now() - Date.parse(p.date + 'T00:00:00Z') < 7 * 86400000 ? ago(p.date + 'T00:00:00Z') : longDate(p.date));
	const catHref = (c: string) => (c === 'All' ? '/blog' : `/blog?category=${encodeURIComponent(c.toLowerCase())}`);
	const pageHref = (n: number) => {
		const q = new URLSearchParams();
		if (data.cat !== 'All') q.set('category', data.cat.toLowerCase());
		if (n > 1) q.set('page', String(n));
		const s = q.toString();
		return s ? `/blog?${s}` : '/blog';
	};
</script>

<Seo title="Stablecoin news, research and guides · Stablerate" description="News, research and guides on stablecoin prices in local markets: USDT and USDC rates, spreads, P2P markets and on-ramps across Africa and beyond." canonical={canonical('/blog')} />

{#snippet cover(p: Post, cls: string)}
	{#if p.cover}<img src={p.cover} alt="" loading="lazy" class="w-full object-cover {cls}" />{:else}<div class="dots {cls}" aria-hidden="true"></div>{/if}
{/snippet}

<main class="wrap flex flex-col gap-8 pt-8 md:gap-12 md:pt-12">
	<div class="flex flex-wrap items-end justify-between gap-6">
		<div>
			<h1 class="text-[length:clamp(36px,calc(23.73px_+_3.146vw),64px)] leading-[1.05] tracking-[-0.03em] md:leading-[1.02]">The <span class="text-accent">Stablerate</span> journal</h1>
		</div>
		<p class="max-w-95 text-sm leading-normal text-muted md:text-[15px]">News, research and guides on stablecoin prices in local markets.</p>
	</div>

	{#if data.featured}
		<section aria-label="Featured" class="grid grid-cols-[minmax(0,1fr)] gap-8 md:grid-cols-[minmax(0,2fr)_minmax(0,1.1fr)_minmax(0,1fr)] md:gap-6">
			<a href="/blog/{data.featured.slug}" class="group flex flex-col gap-3 md:gap-4">
				{@render cover(data.featured, 'h-55 rounded-2xl md:h-105')}
				<span class="label text-[9px]! text-accent-fg md:text-[10px]!">{data.featured.category}</span>
				<span class="text-[length:clamp(24px,calc(18.742px_+_1.348vw),36px)] leading-[1.2] tracking-[-0.02em] group-hover:text-accent-fg md:leading-[1.12] md:tracking-[-0.03em]">{data.featured.title}</span>
				<span class="text-xs text-muted md:text-[13px]">{data.featured.author} · {when(data.featured)} · {data.featured.readingMinutes} min read</span>
			</a>
			<div class="hidden flex-col gap-6 md:flex">
				{#each data.side as p (p.slug)}
					<a href="/blog/{p.slug}" class="group flex flex-col gap-2.5">
						{@render cover(p, 'h-42.5 rounded-xl')}
						<span class="label text-[9px]! text-accent-fg">{p.category}</span>
						<span class="text-[19px] leading-[1.3] tracking-[-0.01em] group-hover:text-accent-fg">{p.title}</span>
						<span class="text-xs text-muted">{p.author} · {when(p)}</span>
					</a>
				{/each}
			</div>
			{#if data.headlines.length}
				<aside aria-labelledby="th-h" class="card p-4 md:rounded-none md:border-0 md:border-l md:border-line-mid md:bg-transparent md:p-0 md:pl-6">
					<h2 id="th-h" class="label text-[10px]! md:text-[11px]!">Top headlines</h2>
					<ul class="mt-2 md:mt-3">
						{#each data.headlines as h (h.slug)}
							<li class="border-t border-line-soft"><a href="/blog/{h.slug}" class="flex gap-3 py-3.5 text-sm leading-[1.4] hover:text-accent-fg md:py-4 md:text-[15px]"><span aria-hidden="true" class="mt-1.75 h-1.5 w-1.5 shrink-0 bg-accent md:mt-2"></span>{h.title}</a></li>
						{/each}
					</ul>
				</aside>
			{/if}
		</section>
	{/if}

	<section aria-labelledby="ln-h" class="grid grid-cols-[minmax(0,1fr)] items-start gap-8 border-line-mid md:grid-cols-[minmax(0,2.4fr)_minmax(300px,1fr)] md:gap-12 md:border-t md:pt-12">
		<div>
			<div class="mb-3 flex flex-col gap-3.5 md:flex-row md:flex-wrap md:items-center md:justify-between md:gap-4">
				<h2 id="ln-h" class="text-[length:clamp(32px,calc(24.989px_+_1.798vw),48px)] tracking-[-0.03em]">Latest</h2>
				<div role="group" aria-label="Category" class="noscroll -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
					{#each ['All', ...data.cats] as c (c)}
						<a href={catHref(c)} data-sveltekit-reset="false" aria-current={c === data.cat ? 'true' : undefined} class="btn btn-sm shrink-0 text-[10px]! max-md:h-11! {c === data.cat ? 'btn-on' : ''}">{c}</a>
					{/each}
				</div>
			</div>
			{#each data.latest as p (p.slug)}
				<a href="/blog/{p.slug}" class="group flex items-center gap-3.5 border-t border-line-soft py-4.5 hover:bg-surface-2 md:gap-6">
					{@render cover(p, 'h-18 w-22 shrink-0 rounded-lg md:h-26 md:w-42')}
					<span class="flex min-w-0 flex-col gap-1.5">
						<span class="label text-[9px]! text-accent-fg">{p.category}</span>
						<span class="text-[15px] leading-[1.35] tracking-[-0.01em] group-hover:text-accent-fg md:text-[19px]">{p.title}</span>
						<span class="text-xs text-muted">{p.author} · {when(p)}</span>
					</span>
				</a>
			{:else}
				<p class="border-t border-line-soft py-6 text-sm text-muted">No posts in {data.cat} yet.</p>
			{/each}
			<div class="flex items-center justify-between border-t border-line-soft pt-4 md:pt-6">
				<span class="text-[13px] text-muted">Page {data.page} of {data.pages}</span>
				<div class="flex gap-2">
					{#if data.page > 1}<a href={pageHref(data.page - 1)} class="btn btn-sm text-[10px]! md:text-[11px]!">Previous</a>{/if}
					{#if data.page < data.pages}<a href={pageHref(data.page + 1)} class="btn btn-sm text-[10px]! md:text-[11px]!">Next <Icon name="arrow" size={12} /></a>{/if}
				</div>
			</div>
		</div>

		<div class="flex flex-col gap-6">
			<section class="card border-accent! p-5" aria-labelledby="mr-h">
				<h2 id="mr-h" class="text-2xl tracking-[-0.02em]">Most <span class="text-accent">read</span></h2>
				<ol class="mt-3">
					{#each data.mostRead as p, i (p.slug)}
						<li class="border-t border-line-soft"><a href="/blog/{p.slug}" class="flex gap-3.5 py-3.5 text-sm leading-[1.4] hover:text-accent-fg"><span class="label pt-0.75 text-[10px]! text-muted">0{i + 1}</span><span>{p.title}</span></a></li>
					{:else}
						<li class="border-t border-line-soft py-3.5 text-sm text-muted">Not enough reads yet. This fills in as people open posts.</li>
					{/each}
				</ol>
			</section>
			{#if data.rate}
				<section class="card hidden p-5 md:block">
					<p class="label text-[9px]! text-muted">Live rate</p>
					<p class="mt-2.5 text-sm">{displayCoin(data.coin)}/{data.local} market rate</p>
					<p class="num mt-1.5 text-[32px] tracking-[-0.02em]">{money(data.rate.avg, data.local)}{#if data.rate.change !== null}{' '}<span class="text-[13px] {data.rate.change >= 0 ? 'text-up' : 'text-down'}">{change(data.rate.change)}</span>{/if}</p>
					<a href="/{data.coin}-{data.local}" class="btn btn-cta mt-4 w-full">Compare exchanges</a>
				</section>
			{/if}
		</div>
	</section>
</main>
