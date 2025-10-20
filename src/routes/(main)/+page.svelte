<script lang="ts">
  import Tabs from "$lib/components/Tabs.svelte";
  import Filters from "$lib/components/Filters.svelte";
  import RateCard from "$lib/components/ProviderCard.svelte";
  import ViewMoreText from "$lib/components/ViewMoreText.svelte";
  import HomeSkeleton from "$lib/components/skeleton/HomeSkeleton.svelte";
  import RatesSkeleton from "$lib/components/skeleton/RatesSkeleton.svelte";
  import ExchangeCard from "$lib/components/ExchangeCard.svelte";
  import db from "$lib/db";
  import { onMount } from "svelte";
  import { getNetworkStatus } from "$lib/network";
  import Header from "$lib/components/Header.svelte";

  export let data: any;

  const currencies: string[] = data.currencyCodes;
  const changers = data.changers || [];
  let pair = data.pair || [];
  const currencySymbols = data.currencySymbols;
  const historicalRate = data.historicalRate;

  let isDataLoading: boolean = true;
  let isRatesLoading: boolean = false;
  let mainTab: any = "Compare";
  let filter: string = "onramp";
  let currency: string = data.baseCurrency || "USDT";
  let rates: any[] = [];

  const filterChangers = (tag: string = "onramp") => {
    if (tag === "offramp") {
      return changers.filter(
        (changer: any) =>
          changer.is_active && changer?.changer_tags.includes("offramp")
      );
    }
    return changers.filter((changer: any) => changer.is_active);
  };

  const getPairChanger = () => {
    const pairChangers = pair?.changers || [];
    const changers = filterChangers(filter);
    return pairChangers
      .map((p: any) => {
        const changer = changers.find((c: any) => c.code === p.changer_code);
        if (changer) {
          return { pair: p, changer: changer };
        }
        return null;
      })
      .filter((pc: any) => pc !== null);
  };

  const filterRates = () => {
    const pairChangers = getPairChanger();
    return pairChangers.map((pc: any) => {
      return {
        provider: pc.changer.name,
        rate:
          (filter === "onramp" ? pc.pair.price_buy : pc.pair.price_sell) || 0,
        logo: `/icons/${pc.changer.icon}`,
        changePct: pc.pair.price_change_percent_1hr || 0,
        pair: `${currency}/${data.quoteCurrency || "NGN"}`,
        url: pc.changer.url,
        currencySymbol: currencySymbols[data.quoteCurrency] || data.quoteCurrency,
      };
    });
  };

  $: {
    try {
      if (filter) rates = filterRates();
    } catch (error) {
      console.error("Error filtering rates:", error);
      rates = [];
    }
  }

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

  const getPair = async (code: string) => {
    const response = await fetch(
      `/api/pairs/get_pair?code=${code.toLowerCase()}`
    );
    const result = await response.json();
    return result.data;
  };

  const changeCurrency = async (newCurrency: string) => {
    try {
      if (newCurrency !== currency) {
        const pairCode = `${newCurrency}-${data.quoteCurrency}`;
        const getCachedPair = await db.get(pairCode);
        
        // if cached pair exists, use it first
        if (getCachedPair) {
          pair = getCachedPair;
          currency = newCurrency;
          rates = filterRates();
          isRatesLoading = false;
        } else {
          isRatesLoading = true;
        }

        const newPair = await getPair(pairCode);
        if (newPair && newPair?.changers) {
          pair = newPair;
          currency = newCurrency;
          rates = filterRates();
          db.set(pairCode, newPair);
        } else if (!getCachedPair) {
          console.warn("No pair data found for the selected currency.");
          rates = [];
          currency = newCurrency;
          pair = [];
        }
        isRatesLoading = false;
      }
    } catch (error) {
      console.error("Error changing currency:", error);
      isRatesLoading = false;
    }
  };

  onMount(async () => {
    isDataLoading = false;
    if (data.pair) {
      db.set(`${currency}-${data.quoteCurrency}`, data.pair);
    }
    fetchDataWhenOffline();
  });
</script>

<svelte:head>
  <title>Stablecoin prices | Stablerate</title>
  <meta
    name="title"
    content="Stablecoin Prices, Converter and Market Capitalisation."
  />
  <meta
    name="description"
    content="Real stablecoin prices and converter listed by exchanges. Free access to current and historic price data for USDT and USDC."
  />
</svelte:head>

<Header title="Stablecoin"/>

{#if isDataLoading}
  <HomeSkeleton />
{:else}
  <div class="min-h-screen flex items-start justify-center py-6">
    <div class="app-container">
      <!-- <div class="sticky top-0 bg-white z-50">
        <Tabs active={mainTab} onChange={(t) => (mainTab = t)} />
      </div> -->

      <!-- <div class="app-container space-y-4">
        <h1 class="text-2xl md:text-3xl font-bold text-gray-800/80">
          Stablecoin prices
        </h1>
        <ViewMoreText
          text="The price of USDT is N1,594, a 1.2% change in the last 30 days. \nStablecoins are cryptocurrencies designed to maintain a stable value, typically pegged to a fiat currency like the US dollar. USDT (Tether) is a prime example, aiming to hold a 1:1 value with the USD. Stablerate currently tracks the two biggest stablecoins, USDT and USDC, both dominates with over 80% of the stablecoin market share."
          previewLength={63}
        />
      </div> -->

      <div class="p-3 my-6">
        <ExchangeCard
          rates={historicalRate}
          from={{
            code: currency,
            flag: `/icons/${currency.toLowerCase()}.png`,
          }}
        />
      </div>

      <Filters
        bind:selectedFilter={filter}
        bind:selectedCurrency={currency}
        onFilterChange={(f) => (filter = f)}
        onCurrencyChange={changeCurrency}
        {currencies}
      />

      <div class="border-t border-gray-100"></div>

      {#if isRatesLoading}
        <RatesSkeleton />
      {:else if rates.length === 0}
        <div class="px-4 py-16 text-center text-gray-500">
          No rates available for the selected options.
        </div>
      {:else}
        <div class="px-4 py-4 space-y-3">
          {#each rates as r}
              <RateCard rate={r} />
          {/each}
        </div>
      {/if}
    </div>
  </div>
{/if}
