<script lang="ts">
  import Tabs from "$lib/components/Tabs.svelte";
  import Filters from "$lib/components/Filters.svelte";
  import RateCard from "$lib/components/ProviderCard.svelte";
  import ViewMoreText from "$lib/components/ViewMoreText.svelte";
  import NetworkIndicator from "$lib/components/skeleton/HomeSkeleton.svelte";
  import db from "$lib/db";
  import { onMount } from "svelte";
  import { listenForNetworkChanges, getNetworkStatus } from "$lib/network";

  export let data: any;
  
  const currencies: string[] = data.currencyCodes;
  const changers = data.changers || [];
  const pair = data.pair || [];
  
  let isDataLoading: boolean = true;
  let mainTab: any = "Compare";
  let filter: string = "offramp";
  let currency: string = "USDT";
  let rates: any[] = [];

  const filterChangers = () => {
   
  };

  const filterRates = () => {
    try {

      isDataLoading = false;
    } catch (error) {
      console.error("Error filtering rates:", error);
    }
  }

  const rate = [
    {
      provider: "Busha",
      rate: 1495,
      logo: "https://monierate.com/icons/svg/busha.svg",
      changePct: 0.5,
      pair: "USDT/NGN",
    },
  ];

  const fetchDataWhenOffline = async () => {
    const initialStatus = await getNetworkStatus();
    if (!initialStatus) {
      console.log("Offline: Fetching data from IndexedDB");
      const currenciesFromDb = await db.get("currencies");
      const changersFromDb = await db.get("changers");
      const pairsFromDb = await db.get("pairs");
      const currencyCodesFromDb = await db.get("currencyCodes");
      if (currenciesFromDb && !data.currencies) {
        data.currencies = currenciesFromDb;
      }
      if (changersFromDb && !data.changers) {
        data.changers = changersFromDb;
      }
      if (pairsFromDb && !data.pairs) {
        data.pairs = pairsFromDb;
      }
      if (currencyCodesFromDb && !data.currencyCodes) {
        data.currencyCodes = currencyCodesFromDb;
      }
    }
  };

  onMount(async () => {
    fetchDataWhenOffline();
  });
</script>

<svelte:head>
  <title>Compare Stablecoins prices across exchanges | Stablerate</title>
</svelte:head>

{#if isDataLoading}
  <NetworkIndicator />
{:else}
  <div class="min-h-screen flex items-start justify-center py-6">
    <div class="w-full max-w-md md:max-w-xl">
      <Tabs active={mainTab} onChange={(t) => (mainTab = t)} />

      <div class="app-container space-y-4">
        <h1 class="text-3xl md:text-4xl font-bold text-gray-800/80">
          Compare Stablecoins prices across exchanges.
        </h1>
        <ViewMoreText
          text="The price of USDT is N1,594, a 1.2% change in the last 30 days. \nStablecoins are cryptocurrencies designed to maintain a stable value, typically pegged to a fiat currency like the US dollar. USDT (Tether) is a prime example, aiming to hold a 1:1 value with the USD. Stablerate currently tracks the two biggest stablecoins, USDT and USDC, both dominates with over 80% of the stablecoin market share."
          previewLength={63}
        />
      </div>

      <Filters
        bind:selectedFilter={filter}
        bind:selectedCurrency={currency}
        onFilterChange={(f) => (filter = f)}
        onCurrencyChange={(c) => (currency = c)}
        {currencies}
      />

      <div class="border-t border-gray-100"></div>

      <div class="px-4 py-4 space-y-3">
        {#each rates as r}
          <RateCard rate={r} />
        {/each}
      </div>
    </div>
  </div>
{/if}
