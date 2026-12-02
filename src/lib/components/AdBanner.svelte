<script lang="ts">
	// A display-banner slot. Renders nothing unless an ad is booked for it, or the
	// page is opened with ?ad=<slot> to preview it.
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import { adFor, SLOTS, type SlotId, type Ad } from '#lib/ads.ts';
	import Icon from './Icon.svelte';

	let { slot }: { slot: SlotId } = $props();
	const ad = $derived(adFor(slot, (page.data.ads ?? []) as Ad[], page.data.adPreview ?? null));
	let el = $state<HTMLElement>();
	onMount(() => {
		if (ad?.sample) el?.scrollIntoView({ block: 'center' });
	});
	const initials = (s: string) => s.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
</script>

{#if ad}
	<aside bind:this={el} aria-label="Advertisement" class={ad.sample ? 'rounded-2xl p-1.5 outline-2 outline-offset-4 outline-accent outline-dashed' : ''}>
		<a href={ad.href} target={ad.sample ? undefined : '_blank'} rel={ad.sample ? undefined : 'sponsored noopener'} class="block">
			{#if ad.image}
				<picture>
					{#if ad.imageMobile}<source media="(max-width: 767px)" srcset={ad.imageMobile} />{/if}
					<img src={ad.image} alt="{ad.brand}: {ad.text}" class="mx-auto h-auto w-full max-w-[970px] rounded-xl" />
				</picture>
			{:else}
				<div class="dots relative mx-auto flex min-h-[100px] max-w-[970px] items-center gap-4 overflow-hidden rounded-xl border border-line px-4 py-3 md:min-h-[90px] md:px-6">
					<span class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-medium text-white md:h-12 md:w-12">{initials(ad.brand)}</span>
					<span class="min-w-0 flex-1">
						<span class="block text-[15px] leading-snug md:text-lg">{ad.text}</span>
						{#if ad.sub}<span class="mt-0.5 hidden text-sm text-muted md:block">{ad.sub}</span>{/if}
					</span>
					{#if ad.cta}<span class="btn btn-sm btn-cta hidden shrink-0 bg-bg sm:inline-flex">{ad.cta} <Icon name="arrow" size={12} /></span>{/if}
					<span class="tag absolute top-1.5 right-2 !border-0 !px-0 !text-[8px]">Sponsored · {ad.brand}</span>
				</div>
			{/if}
		</a>
		{#if ad.sample}<p class="mt-2.5 text-center font-mono text-[10px] tracking-[0.12em] text-accent-fg uppercase">Sample · {SLOTS[slot].name} · {SLOTS[slot].size}</p>{/if}
	</aside>
{/if}
