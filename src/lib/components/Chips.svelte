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
		small = false
	}: {
		options: readonly T[];
		value: T;
		label: string;
		href?: (v: T) => string;
		onpick?: (v: T) => void;
		format?: (v: T) => string;
		small?: boolean;
	} = $props();
</script>

<div role="group" aria-label={label} class="noscroll -mx-4 flex gap-1.5 overflow-x-auto px-4 md:mx-0 md:px-0">
	{#each options as o (o)}
		{#if href}
			<a href={href(o)} data-sveltekit-reset="false" aria-current={o === value ? 'true' : undefined} class="btn shrink-0 {small ? 'btn-sm' : ''} {o === value ? 'btn-on' : ''}">{format(o)}</a>
		{:else}
			<button type="button" aria-pressed={o === value} class="btn shrink-0 {small ? 'btn-sm' : ''}" onclick={() => onpick?.(o)}>{format(o)}</button>
		{/if}
	{/each}
</div>
