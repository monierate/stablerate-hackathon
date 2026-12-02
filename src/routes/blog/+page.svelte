<script lang="ts">
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import Chips from '#lib/components/Chips.svelte';
	import PostCard from '#lib/components/PostCard.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import { displayCoin } from '#lib/coins.ts';
	import { money, longDate } from '#lib/format.ts';

	let { data } = $props();
	let cat = $state('All');
	const featured = $derived(data.posts.find((p) => p.featured) ?? data.posts[0] ?? null);
	const rest = $derived(data.posts.filter((p) => p !== featured && (cat === 'All' || p.category === cat)));
</script>

<svelte:head>
	<title>Blog · stablecoin news and guides · Stablerate</title>
	<meta name="description" content="Guides and news on stablecoins and local exchange rates." />
</svelte:head>

<Breadcrumbs items={[['Home', '/'], ['Blog']]} />
<main class="wrap flex flex-col gap-8 pt-2 md:gap-12 md:pt-4">
	<h1 class="text-[34px] leading-[1.06] tracking-[-0.03em] md:text-[64px] md:leading-[1.02]">Stablecoin <span class="text-accent">news</span> and guides</h1>
	{#if !featured}
		<div class="card"><Empty>No posts yet.</Empty></div>
	{:else}
		<div class="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
			<PostCard post={featured} large />
			<aside class="flex flex-col gap-6">
				{#if data.rate}
					<section class="card p-5">
						<p class="label !text-[10px] text-muted">Live · {displayCoin(data.coin)}/{data.local}</p>
						<p class="num mt-3 text-3xl tracking-[-0.02em]">{money(data.rate.avg, data.local)}</p>
						<p class="mt-1 text-xs text-muted">Average price · best buy {money(data.rate.best, data.local)}</p>
						<a href="/" class="btn btn-sm mt-4">Compare exchanges</a>
					</section>
				{/if}
				<section class="card p-5" aria-labelledby="latest-h">
					<h2 id="latest-h" class="label !text-[10px] text-muted">Latest</h2>
					<ol class="mt-2">
						{#each data.posts.slice(0, 5) as p, i (p.slug)}
							<li class="border-t border-line first:border-0"><a href="/blog/{p.slug}" class="flex gap-3 py-3 text-sm leading-snug hover:text-accent-fg"><span class="num font-mono text-[10px] text-muted">{String(i + 1).padStart(2, '0')}</span><span>{p.title}<span class="mt-1 block text-xs text-muted">{longDate(p.date)}</span></span></a></li>
						{/each}
					</ol>
				</section>
			</aside>
		</div>
		{#if data.posts.length > 1}
			<section class="flex flex-col gap-5" aria-labelledby="all-h">
				<div class="flex flex-wrap items-center justify-between gap-3">
					<h2 id="all-h" class="text-[26px] md:text-4xl">All posts</h2>
					{#if data.categories.length > 1}<Chips options={['All', ...data.categories]} value={cat} label="Category" onpick={(v) => (cat = v)} small />{/if}
				</div>
				{#if rest.length}
					<div class="grid gap-8 md:grid-cols-2 lg:grid-cols-3">{#each rest as p (p.slug)}<PostCard post={p} />{/each}</div>
				{:else}
					<div class="card"><Empty>No other posts in {cat} yet.</Empty></div>
				{/if}
			</section>
		{/if}
	{/if}
</main>
