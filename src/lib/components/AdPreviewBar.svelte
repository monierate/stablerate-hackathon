<script lang="ts">
	import { page } from '$app/state';
	import { SHOW_ADVERTISE_PAGE, SLOTS, type SlotId } from '#lib/ads.ts';
	const slot = $derived(page.url.searchParams.has('frame') ? null : ((page.data.adPreview ?? null) as SlotId | null));
</script>

{#if slot}
	<div class="border-b border-accent bg-accent-soft" role="status">
		<p class="wrap flex flex-wrap items-center justify-center gap-x-3 gap-y-1 py-2 text-center text-xs">
			<span class="tag border-accent! text-accent-fg!">Ad preview</span>
			<span>{SLOTS[slot].name}, shown with a sample ad. It isn't live: visitors only see ads that have been booked.</span>
			{#if SHOW_ADVERTISE_PAGE}<a href="/advertise" class="text-accent-fg underline underline-offset-2">Back to advertising options</a>{/if}
		</p>
	</div>
{/if}
