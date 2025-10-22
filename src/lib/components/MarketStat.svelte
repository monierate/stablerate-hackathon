<script lang="ts">
  interface StatItem {
    label: string;
    value: string;
    change?: string;
    isNegative?: boolean;
  }

  interface IndexItem {
    label: string;
    displayValue?: string;
    change?: string;
    isNegative?: boolean;
    data: number[];
  }

  // Updated data
  export let price: StatItem = {
    label: "Price",
    value: "$0.99",
    change: "0.22%",
    isNegative: false,
  };

  export let marketCap: StatItem = {
    label: "Market Cap",
    value: "$3.2T",
    change: "1.2%",
    isNegative: false,
  };

  export let volume: StatItem = {
    label: "Volume (24 hrs)",
    value: "$21B",
    change: "1.3%",
    isNegative: false,
  };

  export let volatility: IndexItem = {
    label: "Volatility",
    displayValue: "1.3%",
    data: [2.1, 1.8, 1.5, 1.9, 1.6, 1.4, 1.7, 1.3, 1.5, 1.8, 1.4, 1.3],
    isNegative: false,
  };

  // Generate simple line path
  function generatePath(data: number[], height: number): string {
    const width = 140;
    const max = Math.max(...data);
    const min = Math.min(...data);
    const range = max - min || 1;

    const points = data.map((value, index) => {
      const x = (index / (data.length - 1)) * width;
      const y = height - ((value - min) / range) * height;
      return `${x},${y}`;
    });

    return `M ${points.join(" L ")}`;
  }

  $: volatilityPath = generatePath(volatility.data, 20);
</script>

<div class="grid grid-cols-4 gap-1 px-5 py-3 w-full">
  <!-- Price -->
  <div class="metric-box">
    <span class="text-[11px] text-gray-500 whitespace-nowrap font-bold"
      >{price.label}</span
    >
    <div class="flex flex-col items-start leading-tight">
      <span class="text-lg font-bold text-gray-900 whitespace-nowrap"
        >{price.value}</span
      >
      {#if price.change}
        <span
          class="text-xs {price.isNegative
            ? 'text-red-500'
            : 'text-green-500'} flex items-center gap-0.5 whitespace-nowrap"
        >
          <svg class="w-2.5 h-2.5" viewBox="0 0 10 10" fill="currentColor">
            {#if price.isNegative}
              <path d="M5 8L2 5h6z" />
            {:else}
              <path d="M5 2L2 5h6z" />
            {/if}
          </svg>
          {price.change}
        </span>
      {/if}
    </div>
  </div>

  <!-- Market Cap -->
  <div class="metric-box">
    <span class="text-[11px] text-gray-500 whitespace-nowrap font-bold"
      >{marketCap.label}</span
    >
    <div class="flex flex-col items-start leading-tight">
      <span class="text-lg font-bold text-gray-900 whitespace-nowrap"
        >{marketCap.value}</span
      >
      {#if marketCap.change}
        <span
          class="text-xs {marketCap.isNegative
            ? 'text-red-500'
            : 'text-green-500'} flex items-center gap-0.5 whitespace-nowrap"
        >
          <svg class="w-2.5 h-2.5" viewBox="0 0 10 10" fill="currentColor">
            {#if marketCap.isNegative}
              <path d="M5 8L2 5h6z" />
            {:else}
              <path d="M5 2L2 5h6z" />
            {/if}
          </svg>
          {marketCap.change}
        </span>
      {/if}
    </div>
  </div>

  <!-- Volume -->
  <div class="metric-box">
    <span class="text-[11px] text-gray-500 whitespace-nowrap font-bold"
      >{volume.label}</span
    >
    <div class="flex flex-col items-start leading-tight">
      <span class="text-lg font-bold text-gray-900 whitespace-nowrap"
        >{volume.value}</span
      >
      {#if volume.change}
        <span
          class="text-xs {volume.isNegative
            ? 'text-red-500'
            : 'text-green-500'} flex items-center gap-0.5 whitespace-nowrap"
        >
          <svg class="w-2.5 h-2.5" viewBox="0 0 10 10" fill="currentColor">
            {#if volume.isNegative}
              <path d="M5 8L2 5h6z" />
            {:else}
              <path d="M5 2L2 5h6z" />
            {/if}
          </svg>
          {volume.change}
        </span>
      {/if}
    </div>
  </div>

  <!-- Volatility (Simple Line Chart) -->
  <div class="metric-box">
    <span class="text-[11px] text-gray-500 whitespace-nowrap font-bold"
      >{volatility.label}</span
    >
    <div class="flex flex-col items-start leading-tight">
      <span class="text-lg font-bold text-gray-900 whitespace-nowrap"
        >{volatility.displayValue}</span
      >
      <svg class="w-full h-[20px] mt-0.5" viewBox="0 0 140 20">
        <path
          d={volatilityPath}
          fill="none"
          stroke={volatility.isNegative ? "#ef4444" : "#22c55e"}
          stroke-width="2"
          stroke-linecap="round"
        />
      </svg>
    </div>
  </div>
</div>

<style>
  @reference 'tailwindcss';

  .metric-box {
    @apply bg-white border border-gray-100 shadow-sm rounded-xl p-2 flex flex-col justify-start items-start text-left;
    height: 90px;
  }
</style>
