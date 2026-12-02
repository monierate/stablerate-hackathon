<script lang="ts">
	import { page } from '$app/state';
	import Logo from './Logo.svelte';
	import Icon from './Icon.svelte';
	import ThemeToggle from './ThemeToggle.svelte';
	import CountryPicker from './CountryPicker.svelte';
	import { money, change } from '$lib/format';
	import { displayCoin } from '$lib/coins';

	type Tick = { coin: string; local: string; avg: number | null; change: number | null };
	let { locals, local, ticker }: { locals: string[]; local: string; ticker: Tick[] } = $props();

	const PRO = 'https://pro.monierate.com';
	const nav = [
		{ href: '/', label: "Today's rates" },
		{ href: '/converter', label: 'Converter' },
		{ href: '/charts', label: 'Charts' },
		{ href: '/stablecoins', label: 'Stablecoins' },
		{ href: '/exchanges', label: 'Exchanges' },
		{ href: '/blog', label: 'Blog' },
		{ href: '/api', label: 'API' }
	];
	const active = (href: string) => (href === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(href));
	let open = $state(false);
	$effect(() => {
		page.url.pathname;
		open = false;
	});
</script>

<div class="hidden border-b border-line md:block">
	<div class="wrap flex items-center justify-between gap-6 py-3">
		<div class="noscroll flex min-w-0 items-center gap-6 overflow-x-auto text-[13px]" aria-label="Live prices">
			{#each ticker.slice(0, 8) as t (t.coin + t.local)}
				<a href="/?coin={t.coin}&cur={t.local}" class="flex shrink-0 items-center gap-2">
					<span class="label !text-[11px] text-muted">{displayCoin(t.coin)}/{t.local}</span>
					<span class="num">{money(t.avg, t.local)}</span>
					{#if t.change !== null}
						<span class="num text-xs {t.change >= 0 ? 'text-up' : 'text-down'}">{change(t.change)}</span>
					{/if}
				</a>
			{/each}
		</div>
		<div class="flex shrink-0 gap-3">
			<a href={PRO} target="_blank" rel="noopener" class="btn btn-sm">Log in</a>
			<a href={PRO} target="_blank" rel="noopener" class="btn btn-sm btn-cta">Sign up</a>
		</div>
	</div>
</div>

<header class="border-b border-line">
	<div class="wrap flex items-center gap-6 py-3 md:py-4 xl:gap-8">
		<a href="/" aria-label="Stablerate home" class="shrink-0"><span class="md:hidden"><Logo size={27} /></span><span class="hidden md:inline"><Logo size={35} /></span></a>
		<nav aria-label="Main" class="hidden flex-1 gap-5 lg:flex xl:gap-6">
			{#each nav as n (n.href)}
				<a href={n.href} aria-current={active(n.href) ? 'page' : undefined} class="label inline-flex items-center gap-1.5 whitespace-nowrap {active(n.href) ? 'text-cta' : 'hover:text-accent-fg'}">
					{#if active(n.href)}<span class="h-[5px] w-[5px] rounded-full bg-cta"></span>{/if}{n.label}
				</a>
			{/each}
		</nav>
		<div class="ml-auto flex items-center gap-2 md:gap-3">
			<form action="/search" class="hidden 2xl:block" role="search">
				<label class="field !h-10 w-56">
					<span class="text-muted"><Icon name="search" size={14} /></span>
					<span class="sr-only">Search</span>
					<input type="search" name="q" placeholder="Search exchange or coin" class="!text-[13px]" />
				</label>
			</form>
			<CountryPicker {locals} value={local} />
			<ThemeToggle />
			<button type="button" class="btn !w-11 !px-0 lg:!hidden" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="mobile-menu" onclick={() => (open = !open)}>
				<Icon name={open ? 'close' : 'menu'} size={18} />
			</button>
		</div>
	</div>
	{#if open}
		<div id="mobile-menu" class="border-t border-line lg:hidden">
			<nav aria-label="Main" class="wrap flex flex-col py-2">
				{#each nav as n (n.href)}
					<a href={n.href} aria-current={active(n.href) ? 'page' : undefined} class="flex min-h-12 items-center border-b border-line text-[17px] {active(n.href) ? 'text-cta' : ''}">{n.label}</a>
				{/each}
				<form action="/search" class="py-4" role="search">
					<label class="field"><span class="text-muted"><Icon name="search" size={14} /></span><span class="sr-only">Search</span><input type="search" name="q" placeholder="Search exchange or coin" /></label>
				</form>
				<div class="grid grid-cols-2 gap-3 pb-4">
					<a href={PRO} target="_blank" rel="noopener" class="btn">Log in</a>
					<a href={PRO} target="_blank" rel="noopener" class="btn btn-cta">Sign up</a>
				</div>
			</nav>
		</div>
	{/if}
</header>
