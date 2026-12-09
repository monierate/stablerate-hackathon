<script lang="ts">
	import type { Post } from '#lib/types.ts';
	import { longDate } from '#lib/format.ts';
	let { post, large = false }: { post: Post; large?: boolean } = $props();
</script>

<a href="/blog/{post.slug}" class="group flex flex-col gap-3">
	{#if post.cover}
		<img src={post.cover} alt={post.coverAlt} class="w-full rounded-xl object-cover {large ? 'aspect-[16/9]' : 'aspect-[16/10]'}" loading="lazy" />
	{:else}
		<div class="dots rounded-xl {large ? 'aspect-[16/9]' : 'aspect-[16/10]'}" aria-hidden="true"></div>
	{/if}
	<span class="label text-[9px]! text-accent-fg">{post.category}</span>
	<span class="{large ? 'text-2xl md:text-[32px]' : 'text-[19px]'} leading-snug tracking-[-0.01em] group-hover:text-accent-fg">{post.title}</span>
	{#if large && post.description}<span class="text-sm leading-relaxed text-muted">{post.description}</span>{/if}
	<span class="text-xs text-muted">{post.author} · {longDate(post.date)} · {post.readingMinutes} min read</span>
</a>
