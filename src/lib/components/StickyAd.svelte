<script lang="ts">
	// Sticky header ad: one line of text and a link, pinned to the top of every page
	// (the root layout pins it, with the notification bar under it).
	import { page } from '$app/state';
	import { adFor, type Ad } from '#lib/ads.ts';
	import Icon from './Icon.svelte';

	const ad = $derived(adFor('sticky-header', (page.data.ads ?? []) as Ad[], page.data.adPreview ?? null));
	let closed = $state(false);
</script>

{#if ad && !closed}
	<aside aria-label="Advertisement" class="border-b border-line-mid bg-surface {ad.sample ? 'outline-2 -outline-offset-2 outline-accent outline-dashed' : ''}">
		<div class="wrap flex items-center gap-3 py-2 text-[13px]">
			<span class="tag shrink-0 text-[8px]!">Sponsored</span>
			<a href={ad.href} target={ad.sample ? undefined : '_blank'} rel={ad.sample ? undefined : 'sponsored noopener'} class="min-w-0 flex-1 truncate hover:text-accent-fg">
				<span class="font-medium">{ad.brand}</span> · {ad.text}
				<span class="ml-1 inline-flex items-center gap-1 text-accent-fg">{ad.cta ?? 'Learn more'} <Icon name="arrow" size={11} /></span>
			</a>
			<button type="button" class="-mr-2 inline-flex h-8 w-8 shrink-0 items-center justify-center text-muted hover:text-fg" aria-label="Hide this ad" onclick={() => (closed = true)}><Icon name="close" size={14} /></button>
		</div>
	</aside>
{/if}
