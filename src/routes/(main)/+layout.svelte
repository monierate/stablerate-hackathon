<script lang="ts">
  import db from "$lib/db";
  import { onMount } from "svelte";
  import SideNav from "$lib/components/layout/SideNav.svelte";
  import LoadingIndicator from "$lib/components/layout/LoadingIndicator.svelte";
  import { page } from "$app/state";

  export let data: any;

  const currencies = data.currencies;
  const changers = data.changers;

  const saveInitialData = async () => {
    try {
      if (currencies) {
        db.set("currencies", currencies);
      }
      if (changers) {
        db.set("changers", changers);
      }
      console.log("Initial data saved to IndexedDB");
    } catch (error) {
      console.error("Error saving initial data to IndexedDB:", error);
    }
  };

  onMount(async () => {
    await saveInitialData();
  });
</script>

<!-- Commented out by Jeremy -->
<!-- <svelte:head>
  <title>Stablerate</title>
  <meta name="description" content="Track and compare stablecoin prices by exchanges." />
  <meta name="og:title" content="Stablerate" />
  <meta name="og:description" content="Track and compare stablecoin prices by exchanges." />
  	<meta property="og:url" content="https://stablerate.co" />
	<meta property="og:image" content="https://stablerate.co/og-images/default.jpg" />
</svelte:head> -->

<LoadingIndicator />

<div class="md:flex">
  <dov class="hidden md:block w-1/4 relative">
    <SideNav currentPage={page.url.pathname} />
  </dov>
  <dov class="w-full md:w-2/4">
    <slot />
  </dov>
</div>
