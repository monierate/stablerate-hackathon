<script lang="ts">
  import { formatNumber } from "$lib";

  export let base: string;
  export let quote: string;
  export let quoteSymbol: string;
  export let tickerInfo: any;

  const t = tickerInfo.ticker_info;

  const current = t.price.current;
  const price24hAgo = t.price_24hr;

  // Low and High for bar
  const low = Math.min(current, price24hAgo);
  const high = Math.max(current, price24hAgo);

  let redPercent, greenPercent;

  if (current === price24hAgo) {
    // Equal prices: 50/50 split
    redPercent = 50;
    greenPercent = 50;
  } else {
    // Calculate the difference as a percentage
    const priceDiff = Math.abs(current - price24hAgo);
    const avgPrice = (current + price24hAgo) / 2;
    const x = (priceDiff / avgPrice) * 50; // x as a percentage of the 50% base

    if (current > price24hAgo) {
      // Current (green) is higher: gets 50 + x
      greenPercent = 50 + x;
      redPercent = 50 - x;
    } else {
      // Price24hAgo (red) is higher: gets 50 + x
      redPercent = 50 + x;
      greenPercent = 50 - x;
    }
  }

  // Array for quick stats
  const quickStats = [
    {
      label: "All Time High",
      value: t.price_ath,
      description: "The highest price ever recorded for this asset.",
      isPercent: false,
    },
    {
      label: "Price Change (1h)",
      value: t.price_change_percent_1hr,
      description:
        "The percentage in price for this asset compared to 1 hour ago.",
      isPercent: true,
    },
    {
      label: "Price Change (24h)",
      value: t.price_change_percent_24hr,
      description:
        "The percentage in price for this asset compared to 24 hours ago.",
      isPercent: true,
    },
    {
      label: "Price Change (7d)",
      value: t.price_change_percent_7d,
      description:
        "The percentage in price for this asset compared to 7 days ago.",
      isPercent: true,
    },
  ];

  // Toggle states dynamically
  let toggleStates = quickStats.map(() => false);
</script>

<div class="w-full text-gray-800 space-y-6">
  <h2 class="text-xl font-bold">{base} Chart Performance</h2>

  <!-- 24h Low / High Section -->
  <div class="space-y-4">
    <p class="text-sm font-medium text-gray-600">24h Low & High</p>

    <div
      class="text-xs flex justify-between items-center text-gray-500 mb-1 whitespace-nowrap"
    >
      <span>Low: {quoteSymbol}{formatNumber(low)}</span>

      <!-- Range Bar -->
      <div class="h-1 bg-gray-200 w-[50%] rounded flex overflow-hidden">
        <div class="h-1 bg-red-500" style="width: {redPercent}%"></div>
        <div class="h-1 bg-green-500" style="width: {greenPercent}%"></div>
      </div>

      <span>High: {quoteSymbol}{formatNumber(high)}</span>
    </div>
  </div>

  <!-- Quick Change Stats -->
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
                : quoteSymbol + formatNumber(stat.value)}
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
