<script lang="ts">
	let {
		name,
		label,
		required = false,
		type = 'text',
		placeholder = '',
		value = '',
		error,
		multiline = false,
		options,
		hint
	}: {
		name: string;
		label: string;
		required?: boolean;
		type?: string;
		placeholder?: string;
		value?: string;
		error?: string;
		multiline?: boolean;
		options?: [string, string][];
		hint?: string;
	} = $props();
	const id = $derived(`f-${name}`);
</script>

<div class="flex flex-col gap-2">
	<label for={id} class="text-[13px]">{label}{#if required}<span class="text-cta" aria-hidden="true"> *</span>{/if}</label>
	{#if multiline}
		<textarea {id} {name} {placeholder} {required} rows="4" aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} class="min-h-28 rounded-lg border bg-bg px-3.5 py-3 text-[15px] outline-none focus:border-accent {error ? 'border-down' : 'border-line-strong'}">{value}</textarea>
	{:else if options}
		<select {id} {name} {required} aria-invalid={!!error} class="h-12 rounded-lg border bg-bg px-3 text-[15px] outline-none focus:border-accent {error ? 'border-down' : 'border-line-strong'}">
			{#each options as [v, l] (v)}<option value={v} selected={v === value}>{l}</option>{/each}
		</select>
	{:else}
		<input {id} {name} {type} {placeholder} {required} {value} aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} class="h-12 rounded-lg border bg-bg px-3.5 text-[15px] outline-none focus:border-accent {error ? 'border-down' : 'border-line-strong'}" />
	{/if}
	{#if hint && !error}<p class="text-xs text-muted">{hint}</p>{/if}
	{#if error}<p id="{id}-e" class="text-xs text-down">{error}</p>{/if}
</div>
