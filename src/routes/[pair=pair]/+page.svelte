<script lang="ts">
	// The homepage for the coin and currency in the address.
	import Home from '../+page.svelte';

	let { data } = $props();
</script>

<Home {data} />
