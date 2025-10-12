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

  const isDataLoading: boolean = false;

  const currencies: string[] = data.currencyCodes;

  let mainTab: any = "Compare";
  let filter: string = "Off-ramp";
  let currency: string = "USDT";

  const rates = [
    {
      provider: "Busha",
      rate: 1495,
      logo: "https://monierate.com/icons/svg/busha.svg",
      changePct: 0.5,
      pair: "USDT/NGN",
    },
    {
      provider: "Bybit",
      rate: 1494,
      logo: "https://monierate.com/icons/svg/bybit.svg",
      changePct: -0.5,
      pair: "USDT/NGN",
    },
    {
      provider: "Quidax",
      rate: 1496,
      logo: "https://monierate.com/icons/svg/quidax.svg",
      changePct: 1,
      pair: "USDT/NGN",
    },
    {
      provider: "Remitano",
      rate: 1516,
      logo: "https://monierate.com/icons/svg/remitano.svg",
      changePct: 2,
      pair: "USDT/NGN",
    },
    {
      provider: "Cedar.money",
      rate: 1496,
      logo: "https://monierate.com/icons/svg/cedarmoney.svg",
      changePct: 3,
      pair: "USDT/NGN",
    },
    {
      provider: "Bitnob",
      rate: 1500,
      logo: "https://monierate.com/icons/svg/bitnob.svg",
      changePct: -4,
      pair: "USDT/NGN",
    },
    {
      provider: "Noones",
      rate: 1491,
      logo: "https://monierate.com/icons/svg/noones.svg",
      changePct: 2,
      pair: "USDT/NGN",
    },
    {
      provider: "Yellow Card",
      rate: 1515,
      logo: "https://monierate.com/icons/svg/yellowcard.svg",
      changePct: 6,
      pair: "USDT/NGN",
    },
    {
      provider: "Luno",
      rate: 1540,
      logo: "https://monierate.com/icons/svg/luno.svg",
      changePct: 0,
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
      console.log(currenciesFromDb);
      console.log(changersFromDb);
      console.log(pairsFromDb);
      console.log(currencyCodesFromDb);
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
