<script lang="ts">
  import { getHistoricalPrices } from "$lib/services/calls";
  import PriceChart from "./PriceChart.svelte";

  interface PriceData {
    price: number;
    date: string;
  }

  type RangeType = "24H" | "7D" | "1M" | "1Y";

  export let currencySymbols: any = [];
  export let base: string = "USDT";
  export let quote: string = "NGN";
  export let data: PriceData[] = [];
  export let tickerInfo: any;

  let selectedRange: RangeType = "24H";
  let isLog: boolean = false;
  let showDatePicker: boolean = false;
  let hoveredPrice: number | null = null;
  let hoveredDate: string | null = null;
  let isLoading: boolean = false;

  let intervals = {
    "24H": "daily",
    "7D": "weekly",
    "1M": "monthly",
    "1Y": "yearly",
  };

  const fetchData = async (interval: string, intervalType: RangeType) => {
    isLoading = true;
    try {
      const response = await getHistoricalPrices(fetch, base, quote, interval);
      if (response) {
        data = response.prices;
        tickerInfo = response.ticker_info;
        selectedRange = intervalType as RangeType;
        isLog = false;
        showDatePicker = false;
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      isLoading = false;
    }
  };

  const changeInterval = async (range: RangeType) => {
    const interval = intervals[range];
    await fetchData(interval, range);
  };

  // Range configurations
  function getRangeData(range: RangeType): PriceData[] {
    const rangeMap: Record<RangeType, number | null> = {
      "24H": 24,
      "7D": 7,
      "1M": 30,
      "1Y": 365,
    };

    const count = rangeMap[range];
    return count === null ? data : data.slice(-count);
  }

  // Get price change info from ticker based on selected range
  function getPriceChangeInfo(range: RangeType) {
    switch (range) {
      case "24H":
        return {
          change: tickerInfo.price.current - tickerInfo.price_24hr,
          percentChange: tickerInfo.price_change_percent_24hr,
          basePrice: tickerInfo.price_24hr,
        };
      case "7D":
        return {
          change: tickerInfo.price.current - tickerInfo.price_7d,
          percentChange: tickerInfo.price_change_percent_7d,
          basePrice: tickerInfo.price_7d,
        };
      case "1M":
        return {
          change: tickerInfo.price.current - tickerInfo.price_30d,
          percentChange: tickerInfo.price_change_percent_30d,
          basePrice: tickerInfo.price_30d,
        };
      case "1Y":
        return {
          change: tickerInfo.price.current - tickerInfo.price_1yr,
          percentChange: tickerInfo.price_change_percent_1yr,
          basePrice: tickerInfo.price_1yr,
        };
      default:
        return {
          change: 0,
          percentChange: 0,
          basePrice: tickerInfo.price.current,
        };
    }
  }

  function handleChartHover(price: number | null, date: string | null) {
    hoveredPrice = price;
    hoveredDate = date;
  }

  function handleLogToggle(): void {
    isLog = !isLog;
  }

  function handleCalendarClick(): void {
    showDatePicker = !showDatePicker;
  }

  $: currentData = getRangeData(selectedRange);
  $: currentPrice = tickerInfo.price.current;
  $: priceChangeInfo = getPriceChangeInfo(selectedRange);
  $: priceChange = priceChangeInfo.change;
  $: percentChange = priceChangeInfo.percentChange.toFixed(2);
  $: isPositive = priceChange >= 0;
</script>

<div class="w-full bg-white">
  <!-- Header with Price Info -->
  <div class="flex items-start justify-between mb-6">
    <div>
      <div class="flex items-baseline gap-3">
        <h2 class="text-3xl font-bold text-gray-900">
          {currencySymbols[quote.toUpperCase()] || quote.toUpperCase()}{(
            hoveredPrice || currentPrice
          ).toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </h2>
        <div
          class="flex items-center gap-1 {isPositive
            ? 'text-blue-600'
            : 'text-red-600'}"
        >
          {#if isPositive}
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path
                fill-rule="evenodd"
                d="M5.293 9.707a1 1 0 010-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L11 7.414V15a1 1 0 11-2 0V7.414L6.707 9.707a1 1 0 01-1.414 0z"
                clip-rule="evenodd"
              />
            </svg>
          {:else}
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path
                fill-rule="evenodd"
                d="M14.707 10.293a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 111.414-1.414L9 12.586V5a1 1 0 012 0v7.586l2.293-2.293a1 1 0 011.414 0z"
                clip-rule="evenodd"
              />
            </svg>
          {/if}
          <span class="text-medium font-bold">
            {isPositive ? "+" : ""}{percentChange}% ({selectedRange})
          </span>
        </div>
      </div>
      <p class="text-sm text-gray-500 mt-1">
        1 {base}
      </p>
    </div>
  </div>

  <!-- Time Range Buttons -->
  <div class="flex items-center gap-2 mb-6">
    <div class="inline-flex items-center gap-1 bg-gray-100 rounded-lg p-1">
      {#each Object.keys(intervals) as range}
        <button
          class="px-3 py-1.5 rounded-md text-xs font-semibold transition-all duration-200 {range ===
          selectedRange
            ? 'bg-white shadow-sm text-gray-900'
            : 'text-gray-600 hover:text-gray-900'}"
          on:click={() => changeInterval(range as RangeType)}
          disabled={isLoading}
        >
          {range}
        </button>
      {/each}
    </div>

    <div class="w-px h-6 bg-gray-300"></div>

    <div class="inline-flex items-center gap-1 bg-gray-100 rounded-lg p-1">
      <button
        class="px-3 py-1.5 rounded-md text-xs font-semibold transition-all duration-200 {isLog
          ? 'bg-white shadow-sm text-gray-900'
          : 'text-gray-600 hover:text-gray-900'}"
        on:click={handleLogToggle}
        disabled={isLoading || currentData.length === 0}
      >
        LOG
      </button>

      <button
        class="px-2 py-1.5 rounded-md text-xs font-semibold transition-all duration-200 {showDatePicker
          ? 'bg-white shadow-sm text-gray-900'
          : 'text-gray-600 hover:text-gray-900'}"
        on:click={handleCalendarClick}
        aria-label="Select Date Range"
        disabled={isLoading}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 16 16"
          fill="currentColor"
          class="w-4 h-4"
        >
          <path
            d="M5.75 7.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5ZM7.25 8.25A.75.75 0 0 1 8 7.5h2.25a.75.75 0 0 1 0 1.5H8a.75.75 0 0 1-.75-.75ZM5.75 9.5a.75.75 0 0 0 0 1.5H8a.75.75 0 0 0 0-1.5H5.75Z"
          />
          <path
            fill-rule="evenodd"
            d="M4.75 1a.75.75 0 0 0-.75.75V3a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2V1.75a.75.75 0 0 0-1.5 0V3h-5V1.75A.75.75 0 0 0 4.75 1ZM3.5 7a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v4.5a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1V7Z"
            clip-rule="evenodd"
          />
        </svg>
      </button>
    </div>
  </div>

  {#if showDatePicker}
    <div class="mb-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
      <p class="text-sm text-gray-600">
        Custom date range picker would go here
      </p>
    </div>
  {/if}

  <!-- Chart Component -->
  <PriceChart
    data={currentData}
    {isPositive}
    {isLog}
    {isLoading}
    onHover={handleChartHover}
  />
</div>

<style>
  button {
    user-select: none;
  }

  button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
</style>
