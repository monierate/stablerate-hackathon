<script lang="ts">
  import CurrencyDropdown from "../CurrencyDropdown.svelte";
  import db from "$lib/db";
  import { onMount } from "svelte";
  import PriceSkeleton from "../skeleton/PriceSkeleton.svelte";
  import PriceChart from "../charts/PriceChart.svelte";
  import { getHistoricalPrices } from "$lib/services/calls";

  export let cryptoCurrencies = ["USDC", "USDT"];
  export let fiatCurrencies = ["NGN"];

  export let prices = [
    { price: 1493.16, date: "2025-10-10" },
    { price: 1494.94, date: "2025-10-11" },
    { price: 1492.1, date: "2025-10-12" },
    { price: 1497.45, date: "2025-10-13" },
    { price: 1498.61, date: "2025-10-14" },
    { price: 1490.27, date: "2025-10-15" },
    { price: 1486.17, date: "2025-10-16" },
    { price: 1495.17, date: "2025-10-17" },
  ];

  export let from: string = cryptoCurrencies[0];
  export let to: string = fiatCurrencies[0];
  export let currentPrice = 0;
  export let exchangePrice = prices[prices?.length - 1]?.price || currentPrice || 0;
  export let duration = "Today";
  export let onFromChange: (c: string) => void = () => {};
  export let onToChange: (c: string) => void = () => {};
  export let isLoading: boolean = false;
  export let priceChange: number = 0;
  export let currencySymbols: any = {};

  async function handleFromChange(c: string) {
    from = c;
    onFromChange(c);
    await getPrice();
  }

  async function handleToChange(c: string) {
    to = c;
    onToChange(c);
    await getPrice();
  }

  const now = Math.floor(Date.now() / 1000); // current time in seconds
  const startDate = now - 24 * 60 * 60;
  const endDate = now;

  const getPrice = async () => {
    try {
      isLoading = true;
      prices = [];
      exchangePrice = 0;
      const pair = `prices-${from}${to}`;
      let savedPrice = await db.get(pair);
      if (savedPrice) {
        prices = savedPrice;
        exchangePrice = prices[prices?.length - 1]?.price || 0;
        isLoading = false;
      }

      const { histPrice, latestPrice } = await getHistoricalPricesHandler(from, to);
      currentPrice = latestPrice;
      if (histPrice && histPrice.length > 0) {
        prices = histPrice;
        exchangePrice = prices[prices?.length - 1]?.price || 0;
        savePriceToDb();
      } else {
        exchangePrice = latestPrice || 0;
      }
    } catch (e) {
      console.error(e);
    } finally {
      isLoading = false;
    }
  };

  const getHistoricalPricesHandler = async (
    base: string = "USDT",
    quote: string = "NGN"
  ) => {
    const result = await getHistoricalPrices(fetch, {
      base,
      quote,
      interval: "hourly",
      startDate,
      endDate,
    });
    priceChange = result?.ticker_info?.price_change_percent_24hr;
    return {
      histPrice: result?.prices,
      latestPrice: result?.ticker_info?.price?.current || 0,
    };
  };

  const savePriceToDb = async () => {
    await db.set(`prices-${from}${to}`, prices);
  };

  onMount(async () => {
    savePriceToDb();
  });
</script>

<div class="bg-white rounded-2xl p-5 border border-gray-100 space-y-6">
  <!-- Header -->
  <div class="flex items-center space-x-2">
    <CurrencyDropdown
      options={cryptoCurrencies}
      bind:selected={from}
      onChange={handleFromChange}
    />
    <span class="text-gray-500">→</span>
    <CurrencyDropdown
      options={fiatCurrencies}
      bind:selected={to}
      onChange={handleToChange}
    />
  </div>

  {#if prices.length === 0 && isLoading}
    <PriceSkeleton />
  {:else}
    {#if exchangePrice > 0}
      <!-- Exchange price -->
      <div class="text-xl font-bold flex items-center space-x-2">
        1 {from} = {exchangePrice.toFixed(3)}
        {to}
        <span class="text-gray-400 font-medium ml-2">{duration}</span>
      </div>
    {/if}

    {#if prices && prices.length > 0}
      <!-- Chart -->
      <div>
        <PriceChart
          data={prices}
          {isLoading}
          quote={currencySymbols[to.toUpperCase()] || to.toUpperCase()}
        />
      </div>
    {:else}
      <div
        class="flex flex-col items-center justify-center h-50 border border-dashed border-gray-200 rounded-xl bg-gray-50"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="w-10 h-10 text-gray-300 mb-2"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M3 3v18h18M7 14l3-3 4 4 5-6"
          />
        </svg>
        <p class="text-gray-400 font-medium">No historical data</p>
      </div>
    {/if}
  {/if}
</div>
