<script lang="ts">
	import { page } from '$app/state';
	import Logo from './Logo.svelte';
	import Icon from './Icon.svelte';
	import ThemeToggle from './ThemeToggle.svelte';
	import CountryPicker from './CountryPicker.svelte';
	import SponsoredLink from './SponsoredLink.svelte';
	import { money, change } from '#lib/format.ts';
	import { displayCoin } from '#lib/coins.ts';

	type Tick = { coin: string; local: string; avg: number | null; change: number | null };
	let { locals, local, ticker, exchanges = null }: { locals: string[]; local: string; ticker: Tick[]; exchanges?: number | null } = $props();
	// The visitor's own market first, then the rest.
	const ticks = $derived([...ticker.filter((t) => t.local === local), ...ticker.filter((t) => t.local !== local)]);

	const nav = [
		{ href: '/', label: "Today's rates" },
		{ href: '/converter', label: 'Converter' },
		{ href: '/charts', label: 'Charts' },
		{ href: '/stablecoins', label: 'Stablecoins' },
		{ href: '/exchanges', label: 'Exchanges' },
		{ href: '/blog', label: 'Blog' },
		{ href: '/api', label: 'API' }
	];
	const home = $derived(page.url.pathname === '/');
	const active = (href: string) => (href === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(href));
	let open = $state(false);
	$effect(() => {
		page.url.pathname;
		open = false;
	});
</script>

{#snippet tick(t: Tick, small: boolean, copy = false)}
	<a href="/?coin={t.coin}&cur={t.local}" tabindex={copy ? -1 : undefined} class="flex shrink-0 items-center {small ? 'gap-1.5' : 'gap-2'}">
		<span class="label {small ? 'text-[10px]!' : 'text-[11px]!'} text-muted">{displayCoin(t.coin)}/{t.local}</span>
		<span class="num">{money(t.avg, t.local)}</span>
		{#if t.change !== null}<span class="num {small ? 'text-[11px]' : 'text-xs'} {t.change >= 0 ? 'text-up' : 'text-down'}">{change(t.change)}</span>{/if}
	</a>
{/snippet}

<!-- Announcement (homepage board only) -->
{#if home}
<div class="border-b border-line-mid bg-surface">
	<p class="wrap flex items-center gap-2 overflow-hidden py-2.5 text-xs whitespace-nowrap md:justify-center md:gap-3 md:text-[13px]">
		<span class="label text-[10px]! md:text-[11px]!">Stablerate API</span>
		<span class="h-1 w-1 shrink-0 rounded-full bg-muted/60" aria-hidden="true"></span>
		<span class="truncate text-muted"><span class="md:hidden">Stablecoin rates for every market.</span><span class="hidden md:inline">Stablecoin-to-local-currency rates for every market, in one feed.</span></span>
		<a href="/api" class="shrink-0 text-accent-fg underline underline-offset-3">Get access</a>
	</p>
</div>
{/if}

<header class="border-b border-line-mid">
	<!-- lg+: three columns so the menu sits in the true centre of the bar -->
	<div class="wrap flex items-center gap-6 py-3 md:py-4 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-4">
		<a href="/" aria-label="Stablerate home" class="flex shrink-0 justify-self-start"><span class="flex md:hidden"><Logo size={27} text={19} /></span><span class="hidden md:flex"><Logo size={35} /></span></a>
		<nav aria-label="Main" class="hidden gap-5 lg:flex xl:gap-7">
			{#each nav as n (n.href)}
				<a href={n.href} aria-current={active(n.href) ? 'page' : undefined} class="label inline-flex items-center gap-1.5 whitespace-nowrap {active(n.href) ? 'text-cta' : 'hover:text-accent-fg'}">
					{#if active(n.href)}<span class="h-1.25 w-1.25 rounded-full bg-cta"></span>{/if}{n.label}
				</a>
			{/each}
			<SponsoredLink variant="header" />
		</nav>
		<div class="ml-auto flex items-center gap-2 justify-self-end md:gap-3">
			<form action="/search" class="hidden md:max-lg:block min-[1480px]:block" role="search">
				<label class="field h-10! w-48">
					<span class="text-muted"><Icon name="search" size={14} /></span>
					<span class="sr-only">Search</span>
					<input type="search" name="q" placeholder="Search exchange" class="text-[13px]!" />
				</label>
			</form>
			<CountryPicker {locals} value={local} />
			<ThemeToggle />
			<button type="button" class="btn w-11! px-0! lg:hidden!" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="mobile-menu" onclick={() => (open = !open)}>
				<Icon name={open ? 'close' : 'menu'} size={18} />
			</button>
		</div>
	</div>
	{#if open}
		<div id="mobile-menu" class="border-t border-line-mid lg:hidden">
			<nav aria-label="Main" class="wrap flex flex-col py-2">
				{#each nav as n (n.href)}
					<a href={n.href} aria-current={active(n.href) ? 'page' : undefined} class="flex min-h-12 items-center border-b border-line-soft text-[17px] {active(n.href) ? 'text-cta' : ''}">{n.label}</a>
				{/each}
				<SponsoredLink variant="menu" />
			</nav>
		</div>
	{/if}
</header>

<!-- Ticker (desktop) -->
<div class="hidden border-b border-line-mid md:block">
	<div class="wrap overflow-hidden py-3 text-[13px] whitespace-nowrap" aria-label="Live prices">
		<div class="ticker flex w-max" style="--dur:{ticks.length * 9}s">
			{#each [false, true] as copy (copy)}
				<div class="flex shrink-0 items-center gap-6 pr-6" aria-hidden={copy || undefined}>
					{#each ticks as t (t.coin + t.local)}{@render tick(t, false, copy)}{/each}
					{#if home && exchanges}<span class="label shrink-0 text-[11px]! text-muted">Exchanges <span class="num text-fg">{exchanges}</span></span>{/if}
					{#if home}<span class="label shrink-0 text-[11px]! text-muted">Markets <span class="num text-fg">{locals.length}</span></span>{/if}
				</div>
			{/each}
		</div>
	</div>
</div>


<!-- Search and ticker (mobile, homepage board only) -->
{#if home}
<div class="md:hidden">
	<form action="/search" class="wrap pt-3" role="search">
		<label class="field"><span class="text-muted"><Icon name="search" size={14} /></span><span class="sr-only">Search</span><input type="search" name="q" placeholder="Search exchange or coin" /></label>
	</form>
	<div class="mt-3 overflow-hidden border-y border-line-mid px-4 py-2.5 text-xs whitespace-nowrap" aria-label="Live prices">
		<div class="ticker flex w-max" style="--dur:{ticks.length * 8}s">
			{#each [false, true] as copy (copy)}
				<div class="flex shrink-0 gap-5 pr-5" aria-hidden={copy || undefined}>
					{#each ticks as t (t.coin + t.local)}{@render tick(t, true, copy)}{/each}
				</div>
			{/each}
		</div>
	</div>
</div>
{/if}
