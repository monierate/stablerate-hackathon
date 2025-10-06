<script lang="ts">
  export let selectedFilter: string = "Off-ramp";
  export let onFilterChange: (f: typeof selectedFilter) => void;

  export let selectedCurrency: string = "USDT";
  export let onCurrencyChange: (c: typeof selectedCurrency) => void;

  const currencies = ["USDT", "USDC"];
</script>

<div class="px-4 pb-3 space-y-4">

  <div class="inline-flex items-center gap-1 overflow-x-auto bg-gray-100 rounded-xl">
    {#each currencies as c}
      <button
        class={`px-3 py-1.5 font-semibold rounded-full cursor-pointer ${
          selectedCurrency === c ? "text-white bg-blue-600" : "text-gray-600"
        } whitespace-nowrap`}
        on:click={() => onCurrencyChange(c as any)}
      >
        {c}
      </button>
    {/each}
  </div>

   <div class="flex items-center gap-2">
    {#each ["Off-ramp", "On-ramp"] as f}
      <button
        class={`px-3 py-1.5 rounded-full font-medium transition border cursor-pointer ${
          selectedFilter === f
            ?  "bg-blue-600 text-white"
              : "bg-gray-100 text-gray-800 border-gray-300 hover:bg-gray-200"
        }`}
        on:click={() => onFilterChange(f as any)}
      >
        {f === selectedFilter ? "✓" : ""}
        {f}
      </button>
    {/each}
  </div>
  
</div>
