<script lang="ts">
	import { onMount } from 'svelte';
	import Icon from './Icon.svelte';

	// Installs Stablerate as an app (PWA). Chrome, Edge and Android give us their
	// install prompt (caught early in app.html as window.__installPrompt); other
	// browsers can't be prompted from the page, so the button shows the steps.
	type Prompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
	const w = () => window as unknown as { __installPrompt?: Prompt | null };

	let installed = $state(false);
	let open = $state(false);
	let steps = $state('');
	let root = $state<HTMLDivElement>();

	onMount(() => {
		const done = () => (installed = true);
		window.addEventListener('appinstalled', done);
		return () => window.removeEventListener('appinstalled', done);
	});

	function howTo() {
		const ua = navigator.userAgent;
		const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
		if (ios) return 'Tap the Share button, then Add to Home Screen.';
		if (/Firefox\//.test(ua)) return /Android/.test(ua) ? 'Open the browser menu, then choose Add to Home screen.' : 'Firefox can’t install sites as apps. Open Stablerate in Chrome, Edge or Safari to install it.';
		if (/Safari\//.test(ua) && !/Chrome|Chromium|Edg\//.test(ua)) return 'In the menu bar, choose File, then Add to Dock.';
		return 'Open the browser menu, then choose Install Stablerate or Add to Home screen.';
	}

	async function install() {
		const p = w().__installPrompt;
		if (p) {
			w().__installPrompt = null; // a prompt can only be shown once
			await p.prompt();
			if ((await p.userChoice).outcome === 'accepted') installed = true;
			return;
		}
		steps = howTo();
		open = !open;
	}

	function outside(e: PointerEvent) {
		if (open && !root?.contains(e.target as Node)) open = false;
	}
</script>

<svelte:window onpointerdown={outside} onkeydown={(e) => e.key === 'Escape' && (open = false)} />

<!-- Hidden inside the installed app (display-mode: standalone), and below 360px where the header has no room (the browser menu still installs). -->
{#if !installed}
	<div class="relative max-[359px]:hidden [@media(display-mode:standalone)]:hidden" bind:this={root}>
		<button type="button" class="btn w-10! px-0!" onclick={install} aria-label="Install the Stablerate app" aria-expanded={open} title="Install app">
			<Icon name="download" />
		</button>
		{#if open}
			<div role="dialog" aria-label="Install the Stablerate app" class="absolute top-full right-0 z-40 mt-2 w-72 max-w-[calc(100vw-1rem)] rounded-xl border border-line-strong bg-surface p-4">
				<p class="text-sm">Install Stablerate</p>
				<p class="mt-1 text-[13px] text-muted">{steps}</p>
			</div>
		{/if}
	</div>
{/if}
