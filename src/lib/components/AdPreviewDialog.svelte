<script lang="ts">
	// Pop-up that shows a slot on the real page (in a frame) with a sample ad.
	import { SLOTS, type SlotId } from '#lib/ads.ts';
	import Icon from './Icon.svelte';
	import Chips from './Chips.svelte';

	let { slot = $bindable(null) }: { slot: SlotId | null } = $props();
	let dialog = $state<HTMLDialogElement>();
	let device = $state<'Desktop' | 'Mobile'>('Desktop');
	let loading = $state(true);

	$effect(() => {
		if (!dialog) return;
		if (slot && !dialog.open) {
			loading = true;
			dialog.showModal();
		} else if (!slot && dialog.open) dialog.close();
	});
	const src = $derived(slot ? `${SLOTS[slot].path}?ad=${slot}&frame=1` : 'about:blank');
</script>

<dialog
	bind:this={dialog}
	onclose={() => (slot = null)}
	onclick={(e) => e.target === dialog && dialog?.close()}
	aria-labelledby="adp-h"
	class="m-auto h-[min(92vh,900px)] w-[min(96vw,1280px)] max-w-none overflow-hidden rounded-2xl border border-line bg-surface p-0 text-fg backdrop:bg-black/70"
>
	{#if slot}
		<div class="flex h-full flex-col">
			<div class="flex flex-wrap items-center justify-between gap-3 border-b border-line-mid px-4 py-3 md:px-5">
				<div class="min-w-0">
					<h2 id="adp-h" class="text-lg">{SLOTS[slot].name}</h2>
					<p class="text-xs text-muted">{SLOTS[slot].size} · sample ad, not live</p>
				</div>
				<div class="flex items-center gap-2">
					<Chips options={['Desktop', 'Mobile'] as const} value={device} label="Device" onpick={(v) => (device = v)} small />
					<button type="button" class="btn btn-sm w-9! px-0!" aria-label="Close preview" onclick={() => dialog?.close()}><Icon name="close" size={16} /></button>
				</div>
			</div>
			<div class="relative flex-1 overflow-hidden bg-bg">
				{#if loading}<p class="absolute inset-0 flex items-center justify-center text-sm text-muted">Loading preview…</p>{/if}
				{#key slot + device}
					<iframe
						title="{SLOTS[slot].name} preview"
						{src}
						onload={() => (loading = false)}
						class="mx-auto block h-full border-0 {device === 'Mobile' ? 'w-97.5 max-w-full border-x border-line' : 'w-full'}"
					></iframe>
				{/key}
			</div>
		</div>
	{/if}
</dialog>
