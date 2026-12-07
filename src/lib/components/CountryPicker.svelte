<script lang="ts">
	import { refreshAll, goto } from '$app/navigation';
	import { page } from '$app/state';
	import { currencyMeta } from '#lib/currencies.ts';
	import { track } from '#lib/loading.svelte.ts';
	import { currencySwitch } from '#lib/site-currency.svelte.ts';
	import Dropdown from './Dropdown.svelte';

	let { locals, value }: { locals: string[]; value: string } = $props();

	// While the new currency's rates load, the button shows a spinner in place
	// of the flag (and the layout fades the page and shows the top bar).
	let busy = $state(false);
	async function pick(code: string) {
		busy = true;
		try {
			await track(load(code));
		} finally {
			busy = false;
		}
	}

	async function load(code: string) {
		document.cookie = `cur=${code}; path=/; max-age=31536000; samesite=lax`;
		// The homepage and market pages switch in place (no reload).
		const here = currencySwitch();
		if (here) return here.pick(code);
		const url = new URL(page.url.href);
		// On a coin/currency page (/USDT-NGN), go to the same coin in the new currency.
		const pair = /^\/([A-Za-z0-9]{2,10})-[A-Za-z]{3}$/.exec(url.pathname);
		if (pair) {
			const coin = pair[1].toUpperCase();
			const coins = [...(page.data.coverage?.coinsByLocal[code] ?? []), ...(page.data.coverage?.otherCoinsByLocal?.[code] ?? [])];
			await goto(`/${coins.includes(coin) ? coin : (coins[0] ?? coin)}-${code}`, { refreshAll: true, reset: false, replace: true });
		} else if (url.searchParams.has('cur')) {
			url.searchParams.set('cur', code);
			// A new currency needs new rates, but it replaces the current entry so
			// Back doesn't step through every currency tried.
			await goto(url, { refreshAll: true, reset: false, replace: true });
		} else await refreshAll();
	}
</script>

<!-- The visitor's currency: the site's dropdown, searchable, with round flags. -->
<Dropdown variant="compact" align="right" label="Local currency" {value} search={locals.length > 8} searchPlaceholder="Search country or currency" loading={busy} onpreview={(code) => currencySwitch()?.preload?.(code)} groups={[{ items: locals.map((code) => ({ value: code, label: code, sub: currencyMeta(code).country, icon: code })) }]} onpick={pick} />
