<script lang="ts">
  import CurrencyDropdown from "./CurrencyDropdown.svelte";
  import RateChart from "./RateChart.svelte";
  import db from "$lib/db";
  import { onMount } from "svelte";

  // ✅ Simpler: Just use currency codes
  export let currencies: any[] = [];

  const cryptoCurrencies = ["USDC", "USDT"];
  const fiatCurrencies = ["NGN"];

  export let rates = [
    { rate: 1493.16, date: "2025-10-10" },
    { rate: 1494.94, date: "2025-10-11" },
    { rate: 1492.1, date: "2025-10-12" },
    { rate: 1497.45, date: "2025-10-13" },
    { rate: 1498.61, date: "2025-10-14" },
    { rate: 1490.27, date: "2025-10-15" },
    { rate: 1486.17, date: "2025-10-16" },
    { rate: 1495.17, date: "2025-10-17" },
  ];

  export let from: string = cryptoCurrencies[0];
  export let to: string = fiatCurrencies[0];
  export let exchangeRate = rates[0]?.rate || 0;
  export let duration = "Today";
  export let onFromChange: (c: string) => void = () => {};
  export let onToChange: (c: string) => void = () => {};

  async function handleFromChange(c: string) {
    from = c;
    onFromChange(c);
    await getRate();
  }

  async function handleToChange(c: string) {
    to = c;
    onToChange(c);
    await getRate();
  }

  const getRate = async () => {
    try {
      rates = [];
      const pair = `${from}${to}`;
      let savedRate = await db.get(pair);
      if (savedRate) {
        rates = savedRate;
      }
    } catch (e) {
      console.error(e);
    }

    const histRate = await getHistoricalRate(`${from}${to}`);
    if (histRate && histRate.length > 0) {
      rates = histRate.rates;
      saveRateToDb();
    }
  };

  const getHistoricalRate = async (pair: string) => {
    const response = await fetch(
      `/api/rates/get_historical_rates?pair=${pair.toLowerCase()}`
    );
    const result = await response.json();
    return result.data || [];
  };

  const saveRateToDb = async () => {
    await db.set(`${from}${to}`, rates);
  };

  onMount(async () => {
    saveRateToDb();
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

  {#if rates && rates.length > 0}
    <!-- Exchange Rate -->
    <div class="text-xl font-bold flex items-center space-x-2">
      1 {from} = {exchangeRate.toFixed(3)}
      {to}
      <span class="text-gray-400 font-medium ml-2">{duration}</span>
    </div>

    <!-- Chart -->
    <div>
      <RateChart data={rates} />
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
</div>
