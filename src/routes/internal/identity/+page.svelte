<script lang="ts">
	// Internal: the daily identity check's report (docs/asset-identity.md).
	// Plain site styles; not a public page, not in the menu or the sitemap.
	import Seo from '#lib/components/Seo.svelte';

	let { data } = $props();
	const r = $derived(data.report);
	const findingsFor = (symbol: string) => r?.findings.filter((f) => f.symbol === symbol) ?? [];
	const general = $derived(r?.findings.filter((f) => !f.symbol) ?? []);
	const status = (a: { symbol: string; coingecko: string | null }) =>
		!r ? 'Not checked yet' : a.coingecko && r.held.includes(a.coingecko) ? 'Held' : findingsFor(a.symbol).some((f) => f.level === 'warn') ? 'Check' : a.coingecko ? 'OK' : 'No CoinGecko id';
</script>

<Seo title="Identity check · Stablerate" description="Internal report: does every name for every coin still lead to the right coin?" noindex />

<main class="wrap flex flex-col gap-6 py-10">
	<div>
		<p class="label text-[10px]! text-muted">Internal</p>
		<h1 class="mt-2 text-[length:clamp(30px,calc(23.865px_+_1.573vw),44px)] leading-[1.1] tracking-[-0.03em]">Identity check</h1>
		<p class="mt-3 max-w-160 text-[15px] leading-[1.6] text-muted">
			Every name a coin goes by in Monierate and CoinGecko must lead to that coin. A coin that fails is <strong class="text-fg">held</strong>: its CoinGecko data isn't shown until the registry in <code>src/lib/data/stablecoins.json</code> or <code>crypto.json</code> is fixed. Method: <code>docs/asset-identity.md</code>.
		</p>
		<p class="mt-3 text-sm">
			{#if r}Last run {new Date(r.at).toUTCString()} · {r.passed} of {r.checked} coins passed · {r.held.length} held{:else}The check hasn't run yet. It runs once a day from the Worker's cron.{/if}
		</p>
	</div>

	{#if general.length}
		<section class="card p-5">
			<h2 class="card-title">Monierate</h2>
			<ul class="mt-3 flex flex-col gap-2 text-sm">
				{#each general as f, i (i)}<li><span class="label mr-2 text-[10px]! {f.level === 'fail' ? 'text-down' : 'text-muted'}">{f.level === 'fail' ? 'Fail' : 'Check'}</span>{f.message}</li>{/each}
			</ul>
		</section>
	{/if}

	<section class="card overflow-x-auto p-5">
		<table class="w-full min-w-180 text-left text-sm">
			<thead>
				<tr class="label text-[10px]! text-muted">
					<th class="py-2 pr-4 font-normal">Coin</th>
					<th class="py-2 pr-4 font-normal">Status</th>
					<th class="py-2 pr-4 font-normal">CoinGecko</th>
					<th class="py-2 pr-4 font-normal">Monierate</th>
					<th class="py-2 pr-4 font-normal">Contracts</th>
					<th class="py-2 pr-4 font-normal">Confirmed</th>
					<th class="py-2 font-normal">Findings</th>
				</tr>
			</thead>
			<tbody>
				{#each data.assets as a (a.symbol)}
					{@const st = status(a)}
					<tr class="border-t border-line-soft align-top">
						<td class="py-2.5 pr-4">{a.symbol} <span class="text-muted">· {a.kind}</span></td>
						<td class="py-2.5 pr-4 {st === 'Held' ? 'text-down' : st === 'OK' ? '' : 'text-muted'}">{st}</td>
						<td class="py-2.5 pr-4"><code>{a.coingecko ?? '—'}</code></td>
						<td class="py-2.5 pr-4"><code>{a.monierate.join(', ')}</code></td>
						<td class="num py-2.5 pr-4">{a.contracts || '—'}</td>
						<td class="num py-2.5 pr-4">{a.checked}</td>
						<td class="py-2.5 text-muted">
							{#each findingsFor(a.symbol) as f, i (i)}<p>{f.message}</p>{/each}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</section>
</main>
