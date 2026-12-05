<script lang="ts">
	import { page } from '$app/state';
	import Seo from '#lib/components/Seo.svelte';
</script>

<Seo title="{page.status === 404 ? 'Page not found' : 'Something went wrong'} · Stablerate" noindex />
<main class="wrap py-24 text-center">
	<p class="label text-muted">Error {page.status}</p>
	<h1 class="mt-4 text-4xl md:text-6xl tracking-[-0.03em]">{page.status === 404 ? 'We couldn’t find that page' : 'Something went wrong'}</h1>
	<p class="mt-4 text-muted">{page.status === 404 ? 'The link may be old, or the coin or exchange is no longer listed.' : 'Rates could not be loaded. Please try again in a minute.'}</p>
	<a href="/" class="btn btn-cta mt-8">Back to today’s rates</a>
</main>
