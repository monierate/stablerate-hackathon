<script lang="ts">
  import { getHistoricalPrices } from "$lib/services/calls";
  import PriceChart from "./PriceChart.svelte";

  interface PriceData {
    price: number;
    date?: string;
    hour?: string;
    month?: string;
  }

  type RangeType = "24H" | "7D" | "1M" | "3M" | "1Y";

  export let currencySymbols: any = [];
  export let base: string = "USDT";
  export let quote: string = "NGN";
  export let data: PriceData[] = [];
  export let tickerInfo: any;
  export let baseName: string = "USDT";

  let selectedRange: RangeType = "24H";
  let isLog: boolean = false;
  let showDatePicker: boolean = false;
  let hoveredPrice: number | null = null;
  let hoveredDate: string | null = null;
  let isLoading: boolean = false;
  let fetchError: string | null = null;

  // cache fetched ranges so re-clicking an already-loaded tab doesn't refire the network request
  const priceCache = new Map<RangeType, { prices: PriceData[]; tickerInfo: any }>();
  let cacheKey = `${base}-${quote}`;
  $: {
    const newCacheKey = `${base}-${quote}`;
    if (newCacheKey !== cacheKey) {
      priceCache.clear();
      cacheKey = newCacheKey;
    }
  }

  function getTimeRange(type: RangeType) {
    const now = Math.floor(Date.now() / 1000); // current time in seconds

    switch (type) {
      case "24H":
        return {
          startDate: now - 24 * 60 * 60,
          endDate: now,
        };

      case "7D":
        return {
          startDate: now - 7 * 24 * 60 * 60,
          endDate: now,
        };

      case "1M":
        return {
          startDate: Math.floor(
            new Date(new Date().setMonth(new Date().getMonth() - 1)).getTime() /
              1000
          ),
          endDate: now,
        };
      case "3M":
        return {
          startDate: Math.floor((Date.now() - 90 * 24 * 60 * 60 * 1000) / 1000),
          endDate: now,
        };

      case "1Y":
        return {
          startDate: Math.floor(
            new Date(
              new Date().setFullYear(new Date().getFullYear() - 1)
            ).getTime() / 1000
          ),
          endDate: now,
        };

      default:
        throw new Error("Invalid interval type");
    }
  }

  const intervals = {
    "24H": getTimeRange("24H"),
    "7D": getTimeRange("7D"),
    "1M": getTimeRange("1M"),
    "3M": getTimeRange("3M"),
    "1Y": getTimeRange("1Y"),
  };

  const fetchData = async (
    interval: { startDate: number; endDate: number },
    intervalType: RangeType
  ) => {
    fetchError = null;

    const cached = priceCache.get(intervalType);
    if (cached) {
      data = cached.prices;
      tickerInfo = cached.tickerInfo;
      selectedRange = intervalType;
      isLog = false;
      showDatePicker = false;
      return;
    }

    isLoading = true;
    try {
      let getInterval: string = "daily";
      if (intervalType === "24H") {
        getInterval = "hourly";
      } else if (intervalType === "1Y") {
        getInterval = "monthly";
      }
      const response = await getHistoricalPrices(fetch, {
        base,
        quote,
        interval: getInterval,
        startDate: interval.startDate,
        endDate: interval.endDate,
      });
      const prices = response?.prices ?? [];
      const newTickerInfo = response?.ticker_info ?? tickerInfo;

      priceCache.set(intervalType, { prices, tickerInfo: newTickerInfo });
      data = prices;
      tickerInfo = newTickerInfo;
      selectedRange = intervalType;
      isLog = false;
      showDatePicker = false;
    } catch (error) {
      console.error("Error fetching data:", error);
      fetchError = "Unable to load price history. Please try again.";
    } finally {
      isLoading = false;
    }
  };

  const changeInterval = async (range: RangeType) => {
    const interval = intervals[range];
    console.log(interval);
    await fetchData(interval, range);
  };

  // Range configurations
  function getRangeData(range: RangeType): PriceData[] {
    const rangeMap: Record<RangeType, number | null> = {
      "24H": 24,
      "7D": 7,
      "1M": 30,
      "3M": 90,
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
      case "3M":
        return {
          change: tickerInfo.price.current - tickerInfo.price_90d,
          percentChange: tickerInfo.price_change_percent_90d,
          basePrice: tickerInfo.price_90d,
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
  <div class="mb-6">
    <div class="flex items-baseline gap-3 mb-2">
      <h2 class="text-xl font-bold text-gray-900">
        {base} to {quote}:
      </h2>
    </div>
    <div class="text-sm text-gray-500 mt-1 flex items-center">
      <span>
        1 {baseName} equals {tickerInfo.price.current.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}
        {quote.toUpperCase()}
      </span>
      <span
        class="inline-flex items-center gap-1 {isPositive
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
      </span>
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
    error={fetchError}
    onHover={handleChartHover}
    quote={currencySymbols[quote] || quote}
    interval={selectedRange}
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
