<script lang="ts">
	// The converter's From / To picker: a button that opens a searchable list
	// (stablecoins, the markets we track, every other currency, crypto) under it,
	// in the site's own style. Keyboard: ↓/↑ move, Enter picks, Esc closes.
	import { tick } from 'svelte';
	import Icon from './Icon.svelte';
	import CurrencyIcon from './CurrencyIcon.svelte';
	import { currencyLabel, currencyName } from '#lib/currencies.ts';
	import { currencyMeta } from '#lib/currencies.ts';

	let {
		label,
		value,
		groups,
		images,
		onpick
	}: {
		label: string;
		value: string;
		groups: { label: string; codes: string[] }[];
		images: Record<string, string>;
		onpick: (code: string) => void;
	} = $props();

	const uid = $props.id();
	let open = $state(false);
	let query = $state('');
	let active = $state(0);
	let root: HTMLDivElement | undefined = $state();
	let trigger: HTMLButtonElement | undefined = $state();
	let search: HTMLInputElement | undefined = $state();
	let list: HTMLDivElement | undefined = $state();

	const matches = (c: string, q: string) => {
		if (!q) return true;
		const hay = `${c} ${currencyLabel(c)} ${currencyName(c)} ${currencyMeta(c).country}`.toLowerCase();
		return q.toLowerCase().split(/\s+/).every((w) => hay.includes(w));
	};
	const shown = $derived(groups.map((g) => ({ ...g, codes: g.codes.filter((c) => matches(c, query.trim())) })).filter((g) => g.codes.length));
	const flat = $derived(shown.flatMap((g) => g.codes));
	const optId = (c: string) => `${uid}-o-${c}`;

	async function show() {
		open = true;
		query = '';
		await tick();
		active = Math.max(0, flat.indexOf(value));
		search?.focus();
		document.getElementById(optId(value))?.scrollIntoView({ block: 'center' });
	}
	function hide(refocus = true) {
		open = false;
		if (refocus) trigger?.focus();
	}
	function pick(c: string) {
		hide();
		if (c !== value) onpick(c);
	}
	function onKey(e: KeyboardEvent) {
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			if (!flat.length) return;
			active = (active + (e.key === 'ArrowDown' ? 1 : -1) + flat.length) % flat.length;
			document.getElementById(optId(flat[active]))?.scrollIntoView({ block: 'nearest' });
		} else if (e.key === 'Enter') {
			e.preventDefault();
			if (flat[active]) pick(flat[active]);
		} else if (e.key === 'Escape') {
			e.preventDefault();
			hide();
		} else if (e.key === 'Tab') hide(false);
	}
	$effect(() => {
		query; // back to the first match whenever the search changes
		active = 0;
	});
	$effect(() => {
		if (!open) return;
		const away = (e: PointerEvent) => {
			if (root && !root.contains(e.target as Node)) hide(false);
		};
		document.addEventListener('pointerdown', away);
		return () => document.removeEventListener('pointerdown', away);
	});
</script>

<div class="relative flex min-w-0 flex-col gap-1.5" bind:this={root}>
	<span class="label text-[9px]! text-muted" id="{uid}-l">{label}</span>
	<button
		bind:this={trigger}
		type="button"
		class="field h-13! w-full cursor-pointer justify-between bg-bg! text-left {open ? 'border-accent!' : ''}"
		aria-haspopup="listbox"
		aria-expanded={open}
		aria-labelledby="{uid}-l {uid}-v"
		onclick={() => (open ? hide() : show())}
		onkeydown={(e) => {
			if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
				e.preventDefault();
				show();
			} else if (open && e.key === 'Escape') {
				e.preventDefault();
				hide();
			}
		}}
	>
		<span class="flex min-w-0 items-center gap-2.5" id="{uid}-v">
			<CurrencyIcon code={value} {images} size={24} />
			<span class="flex min-w-0 flex-col">
				<span class="text-sm">{currencyLabel(value)}</span>
				<span class="truncate text-[11px] text-muted">{currencyName(value)}</span>
			</span>
		</span>
		<span class="inline-flex text-muted transition-transform {open ? 'rotate-180' : ''}" aria-hidden="true"><Icon name="chev" size={12} /></span>
	</button>

	{#if open}
		<div class="absolute top-full right-0 left-0 z-40 mt-2 flex max-h-[min(26rem,65vh)] min-w-full flex-col overflow-hidden rounded-xl border border-line-strong bg-surface md:min-w-80">
			<div class="border-b border-line-soft p-2">
				<label class="field h-10! bg-bg!">
					<span class="text-muted"><Icon name="search" size={14} /></span>
					<input
						bind:this={search}
						bind:value={query}
						type="search"
						placeholder="Search currency or coin"
						autocomplete="off"
						role="combobox"
						aria-label="Search {label.toLowerCase()} currency"
						aria-expanded="true"
						aria-controls="{uid}-list"
						aria-activedescendant={flat[active] ? optId(flat[active]) : undefined}
						class="text-[14px]!"
						onkeydown={onKey}
					/>
				</label>
			</div>
			<div bind:this={list} id="{uid}-list" role="listbox" aria-label="{label} currency" class="overflow-y-auto overscroll-contain py-1">
				{#each shown as g (g.label)}
					<div role="group" aria-labelledby="{uid}-g-{g.label.replace(/\W/g, '')}">
						<p id="{uid}-g-{g.label.replace(/\W/g, '')}" class="label px-3.5 pt-3 pb-1.5 text-[9px]! text-muted">{g.label}</p>
						{#each g.codes as c (c)}
							{@const i = flat.indexOf(c)}
							<div
								id={optId(c)}
								role="option"
								aria-selected={c === value}
								tabindex="-1"
								class="flex min-h-11 cursor-pointer items-center gap-3 px-3.5 py-2 {i === active ? 'bg-surface-2' : ''}"
								onpointerenter={() => (active = i)}
								onclick={() => pick(c)}
								onkeydown={onKey}
							>
								<CurrencyIcon code={c} {images} size={22} />
								<span class="w-14 shrink-0 text-sm {c === value ? 'text-accent-fg' : ''}">{currencyLabel(c)}</span>
								<span class="min-w-0 flex-1 truncate text-[13px] text-muted">{currencyName(c)}</span>
								{#if c === value}<span class="text-accent-fg" aria-hidden="true"><Icon name="check" size={14} /></span>{/if}
							</div>
						{/each}
					</div>
				{:else}
					<p class="px-3.5 py-4 text-sm text-muted">No currency matches “{query}”.</p>
				{/each}
			</div>
		</div>
	{/if}
</div>
