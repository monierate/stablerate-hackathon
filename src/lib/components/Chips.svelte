<script lang="ts" generics="T extends string">
	// Single-select chip row. Pass `href` to make each chip a link (filters kept in
	// the URL), or `onpick` to keep state on the page. With both, a plain click
	// calls `onpick` (the page switches in place) and the link still works for
	// new tabs, sharing and visitors without JavaScript.
	let {
		options,
		value,
		label,
		href,
		onpick,
		format = (v: T) => v as string
	}: {
		options: readonly T[];
		value: T;
		label: string;
		href?: (v: T) => string;
		onpick?: (v: T) => void;
		format?: (v: T) => string;
	} = $props();
	// Drawn as the homepage stablecoin selector: pills in one rounded track (.seg, app.css).
</script>

<div role="group" aria-label={label} class="noscroll -mx-4 min-w-0 overflow-x-auto px-4 md:mx-0 md:px-0"><div class="seg">
	{#each options as o (o)}
		{#if href}
			<a href={href(o)} data-sveltekit-reset="false" data-sveltekit-preload-data={onpick ? 'off' : undefined} onclick={(e) => {
				if (!onpick || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
				e.preventDefault();
				onpick(o);
			}} aria-current={o === value ? 'true' : undefined} class="seg-item shrink-0">{format(o)}</a>
		{:else}
			<button type="button" aria-pressed={o === value} class="seg-item shrink-0" onclick={() => onpick?.(o)}>{format(o)}</button>
		{/if}
	{/each}
</div></div>
