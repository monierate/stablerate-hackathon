<script lang="ts">
	import { invalidateAll, goto } from '$app/navigation';
	import { page } from '$app/state';
	import { currencyMeta } from '$lib/currencies';
	import Icon from './Icon.svelte';

	let { locals, value }: { locals: string[]; value: string } = $props();
	const meta = $derived(currencyMeta(value));

	async function pick(e: Event) {
		const code = (e.currentTarget as HTMLSelectElement).value;
		document.cookie = `cur=${code}; path=/; max-age=31536000; samesite=lax`;
		const url = new URL(page.url);
		if (url.searchParams.has('cur')) {
			url.searchParams.set('cur', code);
			await goto(url, { invalidateAll: true, noScroll: true, keepFocus: true });
		} else await invalidateAll();
	}
</script>

<!-- Shows the short code; the native select underneath opens the full list. -->
<label class="field relative !h-11 cursor-pointer !gap-2 !px-3 md:!h-10">
	<span aria-hidden="true">{meta.flag}</span>
	<span class="font-mono text-[13px]" aria-hidden="true">{value}</span>
	<span class="hidden text-[13px] text-muted xl:inline" aria-hidden="true">{meta.country}</span>
	<span class="text-muted" aria-hidden="true"><Icon name="chev" size={12} /></span>
	<select class="absolute inset-0 cursor-pointer opacity-0" aria-label="Local currency: {meta.country}, {value}" {value} onchange={pick}>
		{#each locals as code (code)}
			<option value={code}>{currencyMeta(code).flag} {code} · {currencyMeta(code).country}</option>
		{/each}
	</select>
</label>
