<script lang="ts">
  import db from "$lib/db";
  import { onMount } from "svelte";

  export let data: any;

  const currencies = data.currencies;
  const changers = data.changers;
  const pairs = data.pairs;
  const currencyCodes: string[] = data.currencyCodes;

  const saveInitialData = async () => {
    try {
      if (currencies) {
        db.set("currencies", currencies);
      }
      if (changers) {
        db.set("changers", changers);
      }
      if (pairs) {
        db.set("pairs", pairs);
      }
      if (currencyCodes) {
        db.set("currencyCodes", currencyCodes);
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

<slot />
