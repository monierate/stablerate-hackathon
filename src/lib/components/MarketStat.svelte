<script lang="ts">
  import { abbrNumber, formatPrice } from "$lib";

  export let marketData: any;
  export let quotedRate: number;
  export let quoteSymbol: string; // e.g. "$", "₦", "€", etc.
  export let peggedTo: string;
  export let priceChange: number | undefined = undefined;

  const depeg = ((marketData?.current_price ?? 0) - 1) * 100;

  // Reactive data — multiplies USD data by quotedRate
  $: price = {
    label: "Price",
    value: formatPrice(
      (marketData?.current_price ?? 0) * quotedRate,
      quoteSymbol
    ),
    change: `${Math.abs(priceChange ?? marketData?.price_change_percentage_24h ?? 0).toFixed(2)}%`,
    isNegative: (priceChange ?? marketData?.price_change_percentage_24h ?? 0) < 0,
  };

  $: marketCap = {
    label: "Market Cap",
    value: abbrNumber((marketData?.market_cap ?? 0) * quotedRate, quoteSymbol),
    change: `${Math.abs(marketData?.market_cap_change_percentage_24h ?? 0).toFixed(2)}%`,
    isNegative: (marketData?.market_cap_change_percentage_24h ?? 0) < 0,
  };

  $: volume = {
    label: "Volume (24 hrs)",
    value: abbrNumber((marketData?.volume_24h ?? 0) * quotedRate, quoteSymbol),
    change: `${Math.abs(marketData?.price_change_percentage_24h ?? 0).toFixed(2)}%`,
    isNegative: (marketData?.price_change_percentage_24h ?? 0) < 0,
  };

  $: volatility = {
    label: "Peg Price (%)",
    displayValue: `${peggedTo}${Math.abs(marketData?.current_price ?? 0).toFixed(2)}`,
    displayPercent: `(${depeg.toFixed(1)}%)`,
    data: [1, 1, 1, 1, volatilityDataChange],
    isNegative: (depeg ?? 0) < 0,
  };

  const volatilityDataChange =
    (depeg ?? 0) < 0 ? -1.2 : (depeg ?? 0) > 0 ? 1.2 : 1;

  // Chart path (same as before)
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

<div
  class="grid grid-cols-4 gap-1 p-3 w-full text-[10px] md:text-[12px] bg-gray-50/75 rounded-lg"
>
  <!-- Price -->
  <div class="metric-box">
    <span class=" text-gray-500 whitespace-nowrap">{price.label}</span>
    <div class="flex flex-col items-start leading-tight">
      <span class="text-sm font-bold text-gray-900 whitespace-nowrap"
        >{price.value}</span
      >
      {#if price.change}
        <span
          class="text-[10px] md:text-[12px] {price.isNegative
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
    <span class=" text-gray-500 whitespace-nowrap">{marketCap.label}</span>
    <div class="flex flex-col items-start leading-tight">
      <span class="text-sm font-bold text-gray-900 whitespace-nowrap"
        >{marketCap.value}</span
      >
      {#if marketCap.change}
        <span
          class="text-[10px] md:text-[12px] {marketCap.isNegative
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
    <span class=" text-gray-500 whitespace-nowrap">{volume.label}</span>
    <div class="flex flex-col items-start leading-tight">
      <span class="text-sm font-bold text-gray-900 whitespace-nowrap"
        >{volume.value}</span
      >
      {#if volume.change}
        <span
          class="text-[10px] md:text-[12px] {volume.isNegative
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
    <span class=" text-gray-500 whitespace-nowrap">{volatility.label}</span>
    <div class="flex flex-col items-start leading-tight">
      <span class="text-sm font-bold text-gray-900 whitespace-nowrap"
        >{volatility.displayValue}
        <span class="text-[10px] md:text-[12px] text-gray-500"
          >{volatility.displayPercent}</span
        >
      </span>
      <svg class="w-full" viewBox="0 0 140 25">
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
    @apply bg-white border border-gray-100 shadow-xs rounded-xl p-2 flex flex-col justify-start items-start text-left;
  }
</style>
