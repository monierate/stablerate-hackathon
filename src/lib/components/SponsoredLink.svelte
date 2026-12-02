<script lang="ts">
	// Sponsored menu link, shown in the header nav, mobile menu and footer.
	import { page } from '$app/state';
	import { adFor, type Ad } from '#lib/ads.ts';
	import Icon from './Icon.svelte';

	let { variant }: { variant: 'header' | 'menu' | 'footer' } = $props();
	const ad = $derived(adFor('sponsored-link', (page.data.ads ?? []) as Ad[], page.data.adPreview ?? null));
	const mark = $derived(ad?.sample ? 'rounded outline-2 outline-offset-4 outline-accent outline-dashed' : '');
</script>

{#if ad}
	{#if variant === 'header'}
		<a href={ad.href} target={ad.sample ? undefined : '_blank'} rel={ad.sample ? undefined : 'sponsored noopener'} class="label inline-flex items-center gap-1.5 whitespace-nowrap text-accent-fg {mark}">{ad.brand}<span class="tag !px-1 !py-0 !text-[8px]">Ad</span></a>
	{:else if variant === 'menu'}
		<a href={ad.href} target={ad.sample ? undefined : '_blank'} rel={ad.sample ? undefined : 'sponsored noopener'} class="flex min-h-12 items-center gap-2 border-b border-line text-[17px] text-accent-fg {mark}">{ad.brand}<span class="tag !text-[8px]">Ad</span></a>
	{:else}
		<a href={ad.href} target={ad.sample ? undefined : '_blank'} rel={ad.sample ? undefined : 'sponsored noopener'} class="inline-flex items-center gap-1.5 py-0.5 text-accent-fg {mark}">{ad.brand} <Icon name="ext" size={11} /><span class="tag !px-1 !py-0 !text-[8px]">Ad</span></a>
	{/if}
{/if}
