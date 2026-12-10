<script lang="ts">
	import { onMount } from 'svelte';
	import Icon from './Icon.svelte';

	// Installs Stablerate as an app (PWA). Chrome, Edge and Android give us their
	// install prompt (caught early in app.html as window.__installPrompt); other
	// browsers can't be prompted from the page, so the button shows the steps.
	// Once installed, Chrome stops offering the prompt; the button then says so.
	// Installed is known from getInstalledRelatedApps (Android, Windows) or from
	// the 'pwa' mark in localStorage, set when the app is installed or opened as
	// the app (the app window shares storage with the browser), and cleared in
	// app.html when the browser offers the prompt again (the app was removed).
	type Prompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
	const w = () => window as unknown as { __installPrompt?: Prompt | null };

	let installed = $state(false);
	let open = $state(false);
	let steps = $state('');
	let heading = $state('Install Stablerate');
	let root = $state<HTMLDivElement>();

	const mark = () => {
		try {
			localStorage.setItem('pwa', 'installed');
		} catch {}
	};

	onMount(() => {
		if (matchMedia('(display-mode: standalone)').matches) mark();
		const done = () => {
			installed = true;
			mark();
		};
		window.addEventListener('appinstalled', done);
		return () => window.removeEventListener('appinstalled', done);
	});

	async function alreadyInstalled() {
		try {
			const nav = navigator as Navigator & { getInstalledRelatedApps?: () => Promise<unknown[]> };
			if (localStorage.getItem('pwa') === 'installed') return true;
			return ((await nav.getInstalledRelatedApps?.()) ?? []).length > 0;
		} catch {
			return false;
		}
	}

	async function howTo() {
		const ua = navigator.userAgent;
		const mobile = /Android|iPhone|iPad|iPod/.test(ua);
		heading = 'Install Stablerate';
		if (await alreadyInstalled()) {
			heading = 'Stablerate is installed';
			return mobile ? 'Open it from your home screen.' : 'Open it from your apps, or click Open in app in the address bar.';
		}
		const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
		if (ios) return 'Tap the Share button, then Add to Home Screen.';
		if (/Firefox\//.test(ua)) return /Android/.test(ua) ? 'Open the browser menu, then choose Add to Home screen.' : 'Firefox can’t install sites as apps. Open Stablerate in Chrome, Edge or Safari to install it.';
		if (/Safari\//.test(ua) && !/Chrome|Chromium|Edg\//.test(ua)) return 'In the menu bar, choose File, then Add to Dock.';
		if (/Android/.test(ua)) return 'Open the browser menu, then choose Install app or Add to Home screen.';
		return 'Click the install icon at the right of the address bar, or open the browser menu and choose Install Stablerate.';
	}

	async function install() {
		const p = w().__installPrompt;
		if (p) {
			w().__installPrompt = null; // a prompt can only be shown once
			await p.prompt();
			if ((await p.userChoice).outcome === 'accepted') {
				installed = true;
				mark();
			}
			return;
		}
		if (open) return void (open = false);
		steps = await howTo();
		open = true;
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
				<p class="text-sm">{heading}</p>
				<p class="mt-1 text-[13px] text-muted">{steps}</p>
			</div>
		{/if}
	</div>
{/if}
