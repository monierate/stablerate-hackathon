<script lang="ts">
  import { abbrNumber } from "$lib";

  export let base: string;
  export let quote: string;
  export let quoteSymbol: string;
  export let marketData: any;
  export let rate;

  // Quick stats
  const quickStats = [
    {
      label: "Current Price",
      value: marketData.current_price,
      description: "The latest price of the asset.",
      isPercent: false,
    },
    {
      label: "Market Cap",
      value: marketData.market_cap * rate,
      description: "The total market capitalization of the asset.",
      isPercent: false,
    },
    {
      label: "Market Cap Change (24h)",
      value: marketData.market_cap_change_percentage_24h,
      description: "The market cap change over the last 24 hours.",
      isPercent: true,
    },
    {
      label: "24h Volume",
      value: marketData.volume_24h * rate,
      description: "The total trading volume in the last 24 hours.",
      isPercent: false,
    },
  ];

  let toggleStates = quickStats.map(() => false);
</script>

<div class="w-full text-gray-800 space-y-6">
  <h2 class="text-xl font-bold">{base} Market Stats</h2>

  <div class="text-sm space-y-4">
    {#each quickStats as stat, i}
      <div class="flex flex-col">
        <div class="flex items-center justify-between">
          <p class="text-gray-600">{stat.label}</p>
          <p class="font-medium inline-flex items-center gap-2">
            <span
              class={stat.isPercent
                ? stat.value > 0
                  ? "text-green-600"
                  : "text-red-600"
                : ""}
            >
              {stat.isPercent
                ? stat.value.toFixed(2) + "%"
                : abbrNumber(stat.value, quoteSymbol)}
            </span>
            <button
              on:click={() => (toggleStates[i] = !toggleStates[i])}
              aria-label="toggle"
              class="transition-transform duration-300"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
                class="w-5 h-5 transform {toggleStates[i]
                  ? 'rotate-180'
                  : 'rotate-0'} transition-transform duration-300"
              >
                <path
                  fill-rule="evenodd"
                  d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z"
                  clip-rule="evenodd"
                />
              </svg>
            </button>
          </p>
        </div>
        <div
          class={`overflow-hidden transition-all duration-300 ${toggleStates[i] ? "max-h-20 mt-2" : "max-h-0"}`}
        >
          <p class="text-gray-500 text-sm">{stat.description}</p>
        </div>
      </div>
    {/each}
  </div>
</div>
