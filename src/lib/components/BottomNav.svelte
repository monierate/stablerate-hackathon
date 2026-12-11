<script lang="ts">
	// App-style tab bar for phones and tablets (canvas page "Mobile menu", Option A). lg+ uses the header nav.
	// More opens a sheet above the bar; the bar stays on top so More reads as the open tab.
	import { page } from '$app/state';
	import { tick } from 'svelte';
	import Icon from './Icon.svelte';
	import SponsoredLink from './SponsoredLink.svelte';
	import { SHOW_ADVERTISE_PAGE } from '#lib/ads.ts';
	import { pwa, watchInstall, promptInstall, installHelp } from '#lib/install.svelte.ts';

	const tabs = [
		{ href: '/', label: 'Rates', icon: 'list-details' },
		{ href: '/converter', label: 'Convert', icon: 'arrows-exchange' },
		{ href: '/markets', label: 'Markets', icon: 'chart-line' },
		{ href: '/stablecoins', label: 'Stables', icon: 'coin' }
	];
	const more = [
		{ href: '/networks', label: 'Networks', icon: 'network' },
		{ href: '/blog', label: 'Blog', icon: 'news' },
		{ href: '/api', label: 'API', icon: 'code' },
		{ href: '/list-your-platform', label: 'List your platform', icon: 'plus' },
		...(SHOW_ADVERTISE_PAGE ? [{ href: '/advertise', label: 'Advertise', icon: 'speakerphone' }] : [])
	];

	const path = $derived(page.url.pathname);
	const under = (href: string) => path === href || path.startsWith(href + '/');
	// Same rule as the header: Fear & Greed sits under Markets.
	const active = (href: string) => (href === '/' ? path === '/' || /^\/[A-Za-z0-9]{2,10}-[A-Za-z]{3}$/.test(path) : under(href) || (href === '/markets' && under('/fear-and-greed')));
	const inMore = $derived(more.some((m) => under(m.href)));

	let open = $state(false);
	let barH = $state(0);
	let moreBtn = $state<HTMLButtonElement>();
	let sheet = $state<HTMLElement>();
	let help = $state<{ installed: boolean; heading: string; steps: string } | null>(null);

	$effect(() => {
		path;
		open = false;
	});
	$effect(() => {
		if (!open) help = null;
	});
	// Install app row: the browser's prompt, or the steps under the row (#lib/install.svelte.ts).
	// Not shown inside the installed app (display-mode: standalone).
	let standalone = $state(false);
	$effect(() => {
		standalone = matchMedia('(display-mode: standalone)').matches;
		watchInstall();
	});
	const showInstall = $derived(!pwa.installed && !standalone);
	async function install() {
		if (await promptInstall()) return;
		help = help ? null : await installHelp();
	}

	async function toggle() {
		open = !open;
		if (open) {
			await tick();
			sheet?.querySelector('a')?.focus();
		}
	}
	function close() {
		open = false;
		moreBtn?.focus();
	}
</script>

<svelte:window onkeydown={(e) => open && e.key === 'Escape' && close()} />

<!-- Keeps the footer clear of the fixed bar -->
<div aria-hidden="true" class="lg:hidden" style="height: {barH}px"></div>

{#if open}
	<button type="button" tabindex="-1" aria-label="Close menu" class="fixed inset-0 z-30 cursor-default bg-(--scrim) lg:hidden" onclick={close}></button>
	<div
		bind:this={sheet}
		id="more-sheet"
		class="fixed inset-x-3 z-40 rounded-3xl border border-line-strong bg-surface px-4 pt-3 pb-1.5 shadow-(--sheet-shadow) sm:right-3 sm:left-auto sm:w-80 lg:hidden"
		style="bottom: {barH + 11}px"
	>
		<div aria-hidden="true" class="mx-auto mb-4 h-1 w-9 rounded-sm bg-line-strong"></div>
		<p class="label mb-1 text-[10px]! text-muted">More</p>
		<nav aria-label="More">
			{#each more as m, i (m.href)}
				<a href={m.href} aria-current={under(m.href) ? 'page' : undefined} class="flex min-h-13 items-center gap-3.5 text-base {i < more.length - 1 || showInstall ? 'border-b border-line-soft' : ''} {under(m.href) ? 'text-cta' : ''}">
					<Icon name={m.icon} size={20} />{m.label}
				</a>
			{/each}
			{#if showInstall}
				<div>
					<button type="button" class="flex min-h-13 w-full cursor-pointer items-center gap-3.5 text-left text-base" aria-expanded={!!help} onclick={install}>
						<Icon name="download" size={20} />Install app
					</button>
					{#if help}
						<p class="-mt-2 pb-3 pl-[34px] text-[13px] text-muted">{help.installed ? `${help.heading}. ${help.steps}` : help.steps}</p>
					{/if}
				</div>
			{/if}
			<SponsoredLink variant="menu" />
		</nav>
	</div>
{/if}

<nav aria-label="Main" bind:clientHeight={barH} class="fixed inset-x-0 bottom-0 z-40 border-t border-line-mid bg-surface px-1 pt-1 lg:hidden" style="padding-bottom: max(4px, env(safe-area-inset-bottom))">
	<div class="mx-auto flex max-w-xl">
		{#each tabs as t (t.href)}
			<a href={t.href} aria-current={active(t.href) ? 'page' : undefined} class="flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] {active(t.href) && !open ? 'text-cta' : 'text-muted'}">
				<Icon name={t.icon} size={22} />{t.label}
			</a>
		{/each}
		<button
			bind:this={moreBtn}
			type="button"
			aria-expanded={open}
			aria-controls="more-sheet"
			class="flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] {open || inMore ? 'text-cta' : 'text-muted'}"
			onclick={toggle}
		>
			<Icon name="dots" size={22} />More
		</button>
	</div>
</nav>
