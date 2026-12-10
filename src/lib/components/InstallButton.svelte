<script lang="ts">
	import { onMount } from 'svelte';
	import Icon from './Icon.svelte';
	import { pwa, watchInstall, promptInstall, installHelp } from '#lib/install.svelte.ts';

	// Header install button: the browser's prompt, or the steps (see #lib/install.svelte.ts).
	let open = $state(false);
	let help = $state({ heading: '', steps: '' });
	let root = $state<HTMLDivElement>();

	onMount(watchInstall);

	async function install() {
		if (await promptInstall()) return;
		if (open) return void (open = false);
		help = await installHelp();
		open = true;
	}

	function outside(e: PointerEvent) {
		if (open && !root?.contains(e.target as Node)) open = false;
	}
</script>

<svelte:window onpointerdown={outside} onkeydown={(e) => e.key === 'Escape' && (open = false)} />

<!-- Hidden inside the installed app (display-mode: standalone), and below 360px where the header has no room (the browser menu still installs). -->
{#if !pwa.installed}
	<div class="relative max-[359px]:hidden [@media(display-mode:standalone)]:hidden" bind:this={root}>
		<button type="button" class="btn w-10! px-0!" onclick={install} aria-label="Install the Stablerate app" aria-expanded={open} title="Install app">
			<Icon name="download" />
		</button>
		{#if open}
			<div role="dialog" aria-label="Install the Stablerate app" class="absolute top-full right-0 z-40 mt-2 w-72 max-w-[calc(100vw-1rem)] rounded-xl border border-line-strong bg-surface p-4">
				<p class="text-sm">{help.heading}</p>
				<p class="mt-1 text-[13px] text-muted">{help.steps}</p>
			</div>
		{/if}
	</div>
{/if}
