<script lang="ts">
  import CurrencyDropdown from "./CurrencyDropdown.svelte";
  import RateChart from "./RateChart.svelte";

  export let currencies: any[] = [
    { code: "USD", flag: "https://flagcdn.com/us.svg" },
    { code: "EUR", flag: "https://flagcdn.com/eu.svg" },
    { code: "INR", flag: "https://flagcdn.com/in.svg" },
    { code: "GBP", flag: "https://flagcdn.com/gb.svg" },
    { code: "JPY", flag: "https://flagcdn.com/jp.svg" },
  ];
  export let rates = [
    1.003, 1.003, 1.002, 1.003, 1.002, 0.997, 0.995, 0.996, 0.998, 0.997, 0.999,
    1.0, 0.998, 0.997, 0.996, 0.997, 0.995, 0.996, 0.997, 0.996, 0.995, 0.996,
    0.997, 0.999, 1.0, 1.001, 1.002, 1.003, 1.004, 1.005,
  ];
  export let from: any = currencies[0];
  export let to: any = currencies[2];
  export let exchangeRate = 90.0;
  export let duration = "Today";

  function handleFromChange(c: any) {
    from = c;
  }

  function handleToChange(c: any) {
    to = c;
  }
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
    <RateChart {rates} />
  </div>

  <!-- Buttons -->
  <div class="flex space-x-3">
    <button
      class="flex-1 bg-primary hover:bg-blue-700 text-white font-medium py-2 rounded-lg"
    >
      Send money
    </button>
    <button
      class="flex-1 bg-primary/10 hover:bg-gray-200 text-primary font-medium py-2 rounded-lg"
    >
      Create alert
    </button>
  </div>
</div>
