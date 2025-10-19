<script lang="ts">
  import CurrencyDropdown from "./CurrencyDropdown.svelte";
  import RateChart from "./RateChart.svelte";

  export let currencies: any[] = [
    { code: "USDT", flag: "/icons/usdt.png" },
    { code: "USDC", flag: "/icons/usdc.png" },
    { code: "NGN", flag: "/icons/ng.png" },
  ];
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
  export let from: any = currencies[0];
  export let to: any = currencies[2];
  export let exchangeRate = rates[0].rate || 0;
  export let duration = "Today";

  async function handleFromChange(c: any) {
    from = c;
    await getRate();
  }

  async function handleToChange(c: any) {
    to = c;
    await getRate();
  }

  const getRate = async () => {
    const histRate = await getHistoricalRate(`${from.code}${to.code}`);
    if (histRate) {
      rates = histRate;
    }
  };
  const getHistoricalRate = async (pair: string) => {
    const response = await fetch(
      `/api/rates/get_historical_rates?pair=${pair.toLowerCase()}`
    );
    const result = await response.json();
    return result.data || [];
  };
</script>

<div class="bg-white rounded-2xl p-5 border border-gray-100 space-y-6">
  <!-- Header -->
  <div class="flex items-center space-x-2">
    <CurrencyDropdown
      options={currencies}
      bind:selected={from}
      onChange={handleFromChange}
    />
    <span class="text-gray-500">→</span>
    <CurrencyDropdown
      options={currencies}
      bind:selected={to}
      onChange={handleToChange}
    />
  </div>

  <!-- Exchange Rate -->
  <div class="text-xl font-bold flex items-center space-x-2">
    1 {from.code} = {exchangeRate.toFixed(3)}
    {to.code}
    <span class="text-gray-400 font-medium ml-2">{duration}</span>
  </div>

  <!-- Chart -->
  <div>
    <RateChart data={rates} />
  </div>

  <!-- Buttons -->
  <!-- <div class="flex space-x-3">
    <button class="flex-1 button"> Send money </button>
    <button
      class="secondary-button"
    >
      Create alert
    </button>
  </div> -->
</div>
