<script lang="ts" module>
	export type DropdownItem = {
		value: string;
		label: string;
		sub?: string; // second line / muted name
		icon?: string; // a currency or coin code: shows its round flag or logo
	};
	export type DropdownGroup = { label?: string; items: DropdownItem[] };
</script>

<script lang="ts">
	// The site's dropdown (design.md → Components → Dropdown). A button that
	// opens a list under it, in the site's own style: optional search, groups,
	// flags and coin logos, ↑/↓ + Enter, Esc or a click outside to close.
	// Never the browser's native <select> menu.
	import { tick } from 'svelte';
	import Icon from './Icon.svelte';
	import CurrencyIcon from './CurrencyIcon.svelte';

	let {
		value,
		groups,
		label,
		showLabel = false,
		variant = 'field',
		images = {},
		name,
		id,
		search = undefined,
		searchPlaceholder = 'Search',
		align = 'left',
		invalid = false,
		loading = false,
		onpreview,
		onpick
	}: {
		value: string;
		groups: DropdownGroup[];
		label: string; // accessible name (shown above the button when showLabel)
		showLabel?: boolean;
		/** tall: converter currency field · field: form field · compact: header picker · button: outlined button */
		variant?: 'tall' | 'field' | 'compact' | 'button';
		images?: Record<string, string>;
		name?: string; // submits the value with a form
		id?: string;
		search?: boolean; // default: on for lists longer than 10
		searchPlaceholder?: string;
		align?: 'left' | 'right';
		invalid?: boolean;
		loading?: boolean; // the pick is loading: a spinner takes the icon's place
		onpreview?: (value: string) => void; // an option is about to be picked (hovered, pressed, keyed to): load it ahead
		onpick?: (value: string) => void;
	} = $props();

	const uid = $props.id();
	let open = $state(false);
	let query = $state('');
	let active = $state(0);
	let root: HTMLDivElement | undefined = $state();
	let trigger: HTMLButtonElement | undefined = $state();
	let searchBox: HTMLInputElement | undefined = $state();
	let listEl: HTMLDivElement | undefined = $state();
	let panel: HTMLDivElement | undefined = $state();
	let shift = $state(0); // px the open list is nudged sideways to stay on screen

	const all = $derived(groups.flatMap((g) => g.items));
	const current = $derived(all.find((i) => i.value === value) ?? null);
	const searchable = $derived(search ?? all.length > 10);
	const matches = (i: DropdownItem, q: string) => {
		if (!q) return true;
		const hay = `${i.value} ${i.label} ${i.sub ?? ''}`.toLowerCase();
		return q.toLowerCase().split(/\s+/).every((w) => hay.includes(w));
	};
	const shown = $derived(groups.map((g) => ({ ...g, items: g.items.filter((i) => matches(i, query.trim())) })).filter((g) => g.items.length));
	const flat = $derived(shown.flatMap((g) => g.items.map((i) => i.value)));
	const optId = (v: string) => `${uid}-o-${v.replace(/[^\w-]/g, '_')}`;

	// Keep the open list inside the screen: on a phone a list anchored to a
	// button near one edge would otherwise run off the other edge.
	function place() {
		if (!panel) return;
		shift = 0;
		const r = panel.getBoundingClientRect();
		const vw = document.documentElement.clientWidth;
		const pad = 8;
		if (r.left < pad) shift = pad - r.left;
		else if (r.right > vw - pad) shift = Math.max(pad - r.left, vw - pad - r.right);
	}
	$effect(() => {
		if (!open) return;
		window.addEventListener('resize', place);
		return () => window.removeEventListener('resize', place);
	});
	async function show() {
		open = true;
		query = '';
		shift = 0;
		await tick();
		place();
		active = Math.max(0, flat.indexOf(value));
		(searchable ? searchBox : listEl)?.focus();
		document.getElementById(optId(value))?.scrollIntoView({ block: 'center' });
	}
	function hide(refocus = true) {
		open = false;
		if (refocus) trigger?.focus();
	}
	function pick(v: string) {
		hide();
		if (v !== value) {
			value = v;
			onpick?.(v);
		}
	}
	function onKey(e: KeyboardEvent) {
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			if (!flat.length) return;
			active = (active + (e.key === 'ArrowDown' ? 1 : -1) + flat.length) % flat.length;
			document.getElementById(optId(flat[active]))?.scrollIntoView({ block: 'nearest' });
		} else if (e.key === 'Enter' || (e.key === ' ' && !searchable)) {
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
	// An option that stays under the pointer or keyboard for a moment is likely
	// to be picked: let the owner start loading it.
	$effect(() => {
		const v = open ? flat[active] : undefined;
		if (!v || v === value || !onpreview) return;
		const t = setTimeout(() => onpreview(v), 80);
		return () => clearTimeout(t);
	});
	$effect(() => {
		if (!open) return;
		const away = (e: PointerEvent) => {
			if (root && !root.contains(e.target as Node)) hide(false);
		};
		document.addEventListener('pointerdown', away);
		return () => document.removeEventListener('pointerdown', away);
	});

	const triggerCls = $derived(
		{
			tall: 'field h-13! w-full justify-between bg-bg! text-left',
			field: `h-12 w-full justify-between rounded-full border bg-bg px-4 text-left font-[family-name:var(--font-head)] text-[15px] ${invalid ? 'border-down' : 'border-line-strong'}`,
			// Both are the site's one button style (.btn: an Onest pill, like the selectors).
			compact: 'btn gap-1.5! px-2.5! md:gap-2! md:px-3!',
			button: 'btn relative'
		}[variant]
	);
</script>

<div class="relative flex min-w-0 flex-col gap-1.5 {variant === 'compact' || variant === 'button' ? 'w-auto' : ''}" bind:this={root}>
	{#if showLabel}<span class="label text-[9px]! text-muted" id="{uid}-l">{label}</span>{/if}
	{#if name}<input type="hidden" {name} {value} />{/if}
	<button
		bind:this={trigger}
		{id}
		type="button"
		class="flex cursor-pointer items-center outline-none {triggerCls} {open ? 'border-accent!' : ''} focus-visible:border-accent"
		aria-haspopup="listbox"
		aria-expanded={open}
		aria-busy={loading || undefined}
		aria-label={showLabel ? undefined : `${label}: ${current?.label ?? value}`}
		aria-labelledby={showLabel ? `${uid}-l ${uid}-v` : undefined}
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
			{#if loading}<span class="inline-flex shrink-0 text-accent-fg" aria-hidden="true"><Icon name="loader-2" size={variant === 'tall' ? 24 : 18} class="animate-spin motion-reduce:animate-none" /></span>
			{:else if current?.icon}<CurrencyIcon code={current.icon} {images} size={variant === 'tall' ? 24 : 18} />{/if}
			{#if variant === 'tall'}
				<span class="flex min-w-0 flex-col"><span class="text-sm">{current?.label ?? value}</span>{#if current?.sub}<span class="truncate text-[11px] text-muted">{current.sub}</span>{/if}</span>
			{:else}
				<span class="truncate {current ? '' : 'text-muted'}">{current?.label ?? value}</span>
			{/if}
		</span>
		<span class="inline-flex shrink-0 text-muted transition-transform {open ? 'rotate-180' : ''}" aria-hidden="true"><Icon name="chev" size={12} /></span>
	</button>

	{#if open}
		<div bind:this={panel} style="translate: {shift}px 0" class="absolute top-full z-40 mt-2 flex max-h-[min(26rem,65vh)] max-w-[calc(100vw-1rem)] min-w-full flex-col overflow-hidden rounded-xl border border-line-strong bg-surface {align === 'right' ? 'right-0' : 'left-0'} {variant === 'compact' ? 'w-72' : variant === 'tall' ? 'md:min-w-80' : ''}">
			{#if searchable}
				<div class="border-b border-line-soft p-2">
					<label class="field h-10! bg-bg!">
						<span class="text-muted"><Icon name="search" size={14} /></span>
						<input
							bind:this={searchBox}
							bind:value={query}
							type="search"
							placeholder={searchPlaceholder}
							autocomplete="off"
							role="combobox"
							aria-label="Search {label.toLowerCase()}"
							aria-expanded="true"
							aria-controls="{uid}-list"
							aria-activedescendant={flat[active] ? optId(flat[active]) : undefined}
							onkeydown={onKey}
						/>
					</label>
				</div>
			{/if}
			<div
				bind:this={listEl}
				id="{uid}-list"
				role="listbox"
				tabindex={searchable ? undefined : -1}
				aria-label={label}
				aria-activedescendant={!searchable && flat[active] ? optId(flat[active]) : undefined}
				class="overflow-y-auto overscroll-contain py-1 outline-none"
				onkeydown={searchable ? undefined : onKey}
			>
				{#each shown as g, gi (g.label ?? gi)}
					<div role="group" aria-label={g.label}>
						{#if g.label}<p class="label px-3.5 pt-3 pb-1.5 text-[9px]! text-muted" aria-hidden="true">{g.label}</p>{/if}
						{#each g.items as it (it.value)}
							{@const i = flat.indexOf(it.value)}
							<div
								id={optId(it.value)}
								role="option"
								aria-selected={it.value === value}
								tabindex="-1"
								class="flex min-h-11 cursor-pointer items-center gap-3 px-3.5 py-2 {i === active ? 'bg-surface-2' : ''}"
								onpointerenter={() => (active = i)}
								onpointerdown={() => it.value !== value && onpreview?.(it.value)}
								onclick={() => pick(it.value)}
								onkeydown={onKey}
							>
								{#if it.icon}<CurrencyIcon code={it.icon} {images} size={22} />{/if}
								<span class="shrink-0 text-sm {it.sub ? 'min-w-14' : 'flex-1'} {it.value === value ? 'text-accent-fg' : ''}">{it.label}</span>
								{#if it.sub}<span class="min-w-0 flex-1 truncate text-[13px] text-muted">{it.sub}</span>{/if}
								{#if it.value === value}<span class="text-accent-fg" aria-hidden="true"><Icon name="check" size={14} /></span>{/if}
							</div>
						{/each}
					</div>
				{:else}
					<p class="px-3.5 py-4 text-sm text-muted">Nothing matches “{query}”.</p>
				{/each}
			</div>
		</div>
	{/if}
</div>
