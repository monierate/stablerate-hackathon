<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import ProviderIcon from '#lib/components/ProviderIcon.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import Icon from '#lib/components/Icon.svelte';
	let { data } = $props();
</script>

<Seo title="{data.q ? `“${data.q}” · ` : ''}Search · Stablerate" noindex />
<Breadcrumbs items={[['Home', '/'], ['Search']]} />
<main class="wrap flex flex-col gap-6 pt-2 md:pt-4">
	<h1 class="sr-only">Search Stablerate</h1>
	<form role="search" class="max-w-xl">
		<label class="field h-14!"><span class="text-muted"><Icon name="search" /></span><span class="sr-only">Search</span><input type="search" name="q" value={data.q} placeholder="Search exchange or coin" class="text-lg!" /></label>
	</form>
	{#if data.q}
		<section class="card overflow-hidden" aria-labelledby="sc-h">
			<h2 id="sc-h" class="px-4 pt-4 text-lg md:px-6">Stablecoins <span class="text-sm text-muted">· {data.coins.length}</span></h2>
			{#if data.coins.length}
				<ul class="mt-3">{#each data.coins as c (c.symbol)}<li class="border-t border-line-soft"><a href="/stablecoins/{c.symbol.toLowerCase()}" class="flex justify-between gap-3 px-4 py-3 hover:bg-surface-2 md:px-6"><span>{c.name} <span class="font-mono text-xs text-muted">{c.display}</span></span><span class="text-sm text-muted">{c.issuer ?? ''}</span></a></li>{/each}</ul>
			{:else}<Empty>No stablecoins match “{data.q}”.</Empty>{/if}
		</section>
		<section class="card overflow-hidden" aria-labelledby="se-h">
			<h2 id="se-h" class="px-4 pt-4 text-lg md:px-6">Exchanges <span class="text-sm text-muted">· {data.exchanges.length}</span></h2>
			{#if data.exchanges.length}
				<ul class="mt-3">{#each data.exchanges as e (e.code)}<li class="border-t border-line-soft"><a href="/exchanges/{e.code}" class="flex items-center gap-3 px-4 py-3 hover:bg-surface-2 md:px-6"><ProviderIcon src={e.icon} name={e.name} /><span class="min-w-0"><span class="block">{e.name}</span>{#if e.bio}<span class="block truncate text-xs text-muted">{e.bio}</span>{/if}</span></a></li>{/each}</ul>
			{:else}<Empty>No exchanges match “{data.q}”.</Empty>{/if}
		</section>
	{/if}
</main>
