<script lang="ts" generics="T extends string">
	// Single-select chip row. Pass `href` to make each chip a link (filters kept in
	// the URL), or `onpick` to keep state on the page.
	let {
		options,
		value,
		label,
		href,
		onpick,
		format = (v: T) => v as string,
		small = false,
		tight = false,
		cls = ''
	}: {
		options: readonly T[];
		value: T;
		label: string;
		href?: (v: T) => string;
		onpick?: (v: T) => void;
		format?: (v: T) => string;
		small?: boolean;
		tight?: boolean; // 10px side padding, as the boards' range buttons
		cls?: string; // extra classes for each chip (e.g. a board's exact height)
	} = $props();
</script>

<div role="group" aria-label={label} class="noscroll -mx-4 flex gap-1.5 overflow-x-auto px-4 md:mx-0 md:px-0">
	{#each options as o (o)}
		{#if href}
			<a href={href(o)} data-sveltekit-reset="false" aria-current={o === value ? 'true' : undefined} class="btn shrink-0 {small ? 'btn-sm' : ''} {tight ? 'px-2.5!' : ''} {cls} {o === value ? 'btn-on' : ''}">{format(o)}</a>
		{:else}
			<button type="button" aria-pressed={o === value} class="btn shrink-0 {small ? 'btn-sm' : ''} {tight ? 'px-2.5!' : ''} {cls}" onclick={() => onpick?.(o)}>{format(o)}</button>
		{/if}
	{/each}
</div>
