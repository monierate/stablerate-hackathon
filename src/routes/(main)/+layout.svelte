<script lang="ts">
  import db from "$lib/db";
  import { onMount } from "svelte";
  import SideNav from "$lib/components/SideNav.svelte";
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

<svelte:head>
  <title>Stablerate App</title>
  <meta name="description" content="Stablecoin exchange rate aggregator" />
  <meta name="og:title" content="Stablerate App" />
  <meta name="og:description" content="Stablecoin exchange rate aggregator" />
  	<meta property="og:url" content="stablerate.app" />
	<meta property="og:image" content="https://stablerate.app/og-images/default.jpg" />
</svelte:head>

<div class="md:flex ">
  <dov class="hidden md:block w-1/4 relative">
    <SideNav currentPage="{ page.url.pathname }" />
  </dov>
  <dov class="w-full md:w-2/4">
    <slot />
  </dov>
</div>

