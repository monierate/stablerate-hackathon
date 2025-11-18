<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import {
    Chart,
    LineController,
    LineElement,
    PointElement,
    LinearScale,
    CategoryScale,
    LogarithmicScale,
    Tooltip,
    Filler,
    type ChartConfiguration,
  } from "chart.js";

  Chart.register(
    LineController,
    LineElement,
    PointElement,
    LinearScale,
    LogarithmicScale,
    CategoryScale,
    Tooltip,
    Filler
  );

  interface PriceData {
    price: number;
    date: string;
  }

  type RangeType = "24H" | "7D" | "1M" | "3M" | "1Y" | "MAX";

  export let data: PriceData[] = [];

  let canvas: HTMLCanvasElement;
  let chart: Chart | null = null;
  let selectedRange: RangeType = "7D";
  let isLog: boolean = false;
  let showDatePicker: boolean = false;
  let hoveredPrice: number | null = null;
  let hoveredDate: string | null = null;

  // Range configurations
  function getRangeData(range: RangeType): PriceData[] {
    const rangeMap: Record<RangeType, number | null> = {
      "24H": 24,
      "7D": 7,
      "1M": 30,
      "3M": 90,
      "1Y": 365,
      "MAX": null,
    };
    
    const count = rangeMap[range];
    return count === null ? data : data.slice(-count);
  }

  $: currentData = getRangeData(selectedRange);
  $: labels = currentData.map((d: PriceData) => d.date);
  $: prices = currentData.map((d: PriceData) => d.price);
  $: currentPrice = prices.length > 0 ? prices[prices.length - 1] : 0;
  $: firstPrice = prices.length > 0 ? prices[0] : 0;
  $: priceChange = currentPrice - firstPrice;
  $: percentChange = firstPrice !== 0 ? ((priceChange / firstPrice) * 100).toFixed(2) : "0.00";
  $: isPositive = priceChange >= 0;

  function createChart(): void {
    if (!canvas || chart) return;

    const ctx = canvas.getContext("2d") as any;
    if (!ctx) return;

    const lineColor = isPositive
      ? "rgba(23,43,237,0.3)"
      : "rgba(239,68,68,0.3)";

    const topFill = isPositive
      ? "rgba(23,43,237,0.4)"
      : "rgba(239,68,68,0.4)";

    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height) as any;
    gradient.addColorStop(0, topFill);
    gradient.addColorStop(0.5, topFill.replace("0.4", "0.2"));
    gradient.addColorStop(1, "rgba(0,0,0,0)");

    const config: ChartConfiguration = {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Price",
            data: prices,
            borderColor: lineColor,
            borderWidth: 2,
            backgroundColor: gradient,
            pointRadius: 0,
            pointHoverRadius: 6,
            pointHoverBackgroundColor: isPositive ? "#172BED" : "#ef4444",
            pointHoverBorderColor: "#fff",
            pointHoverBorderWidth: 2,
            fill: true,
            tension: 0.4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          intersect: false,
          mode: "index",
        },
        scales: {
          x: {
            ticks: {
              display: true,
              maxRotation: 0,
              autoSkipPadding: 20,
              color: "#6b7280",
              font: { size: 11 },
            },
            grid: { display: false },
            border: { display: false },
          },
          y: {
            type: isLog ? "logarithmic" : "linear",
            position: "right",
            ticks: {
              color: "#6b7280",
              font: { size: 11 },
              callback: (value) => `$${Number(value).toLocaleString()}`,
            },
            grid: {
              color: "rgba(0,0,0,0.05)",
            },
            border: { display: false },
          },
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: true,
            backgroundColor: "rgba(0,0,0,0.8)",
            padding: 12,
            titleColor: "#fff",
            bodyColor: "#fff",
            borderColor: isPositive ? "#22c55e" : "#ef4444",
            borderWidth: 1,
            displayColors: false,
            callbacks: {
              title: (items) => items[0]?.label || "",
              label: (context) => `$${Number(context.parsed.y).toLocaleString()}`,
            },
          },
        },
        onHover: (event, elements) => {
          if (elements && elements.length > 0) {
            const index = elements[0].index;
            hoveredPrice = prices[index] ?? null;
            hoveredDate = labels[index] ?? null;
          } else {
            hoveredPrice = null;
            hoveredDate = null;
          }
        },
      },
    };

    chart = new Chart(ctx, config);
  }

  function updateChart(): void {
    if (!chart) return;

    chart.data.labels = labels;
    chart.data.datasets[0].data = prices;

    const ctx = canvas.getContext("2d") as any;
    if (ctx) {
      const lineColor = isPositive
        ? "rgba(23,43,237,0.3)"
        : "rgba(239,68,68,0.3)";
      const topFill = isPositive
        ? "rgba(23,43,237,0.4)"
        : "rgba(239,68,68,0.4)";

      const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      gradient.addColorStop(0, topFill);
      gradient.addColorStop(0.5, topFill.replace("0.4", "0.2"));
      gradient.addColorStop(1, "rgba(0,0,0,0)");

      chart.data.datasets[0].borderColor = lineColor;
      chart.data.datasets[0].backgroundColor = gradient;
    }

    if (chart.options.scales?.y) {
      chart.options.scales.y.type = isLog ? "logarithmic" : "linear";
    }

    chart.update("none");
  }

  function handleRangeClick(range: RangeType): void {
    selectedRange = range;
    isLog = false;
    showDatePicker = false;
  }

  function handleLogToggle(): void {
    isLog = !isLog;
  }

  function handleCalendarClick(): void {
    showDatePicker = !showDatePicker;
  }

  onMount(() => {
    createChart();
  });

  onDestroy(() => {
    if (chart) {
      chart.destroy();
      chart = null;
    }
  });

  $: if (chart && selectedRange) {
    updateChart();
  }

  $: if (chart && isLog !== undefined) {
    updateChart();
  }
</script>

<div class="w-full bg-white">
  <!-- Header with Price Info -->
  <div class="flex items-start justify-between mb-6">
    <div>
      <div class="flex items-baseline gap-3">
        <h2 class="text-3xl font-bold text-gray-900">
          ${(hoveredPrice || currentPrice).toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </h2>
        <div class="flex items-center gap-1 {isPositive ? 'text-blue-600' : 'text-red-600'}">
          {#if isPositive}
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M5.293 9.707a1 1 0 010-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L11 7.414V15a1 1 0 11-2 0V7.414L6.707 9.707a1 1 0 01-1.414 0z" clip-rule="evenodd" />
            </svg>
          {:else}
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M14.707 10.293a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 111.414-1.414L9 12.586V5a1 1 0 012 0v7.586l2.293-2.293a1 1 0 011.414 0z" clip-rule="evenodd" />
            </svg>
          {/if}
          <span class="text-sm font-semibold">
            {isPositive ? '+' : ''}{percentChange}%
          </span>
        </div>
      </div>
      <p class="text-sm text-gray-500 mt-1">
        {hoveredDate || (labels.length > 0 ? labels[labels.length - 1] : "Latest")}
      </p>
    </div>
  </div>

  <!-- Time Range Buttons -->
  <div class="flex items-center gap-2 mb-6">
    <div class="inline-flex items-center gap-1 bg-gray-100 rounded-lg p-1">
      {#each ["24H", "7D", "1M", "3M", "1Y", "MAX"] as range}
        <button
          class="px-3 py-1.5 rounded-md text-xs font-semibold transition-all duration-200 {range ===
          selectedRange
            ? 'bg-white shadow-sm text-gray-900'
            : 'text-gray-600 hover:text-gray-900'}"
          on:click={() => handleRangeClick(range as RangeType)}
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
      >
        LOG
      </button>

      <button
        class="px-2 py-1.5 rounded-md text-xs font-semibold transition-all duration-200 {showDatePicker
          ? 'bg-white shadow-sm text-gray-900'
          : 'text-gray-600 hover:text-gray-900'}"
        on:click={handleCalendarClick}
        aria-label="Select Date Range"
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

  <!-- Chart -->
  <div class="relative h-80">
    <canvas bind:this={canvas}></canvas>
  </div>

  <!-- Stats Footer -->
  <div class="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-gray-100">
    <div>
      <p class="text-xs text-gray-500 mb-1">High</p>
      <p class="text-sm font-semibold text-gray-900">
        ${Math.max(...prices).toLocaleString()}
      </p>
    </div>
    <div>
      <p class="text-xs text-gray-500 mb-1">Low</p>
      <p class="text-sm font-semibold text-gray-900">
        ${Math.min(...prices).toLocaleString()}
      </p>
    </div>
    <div>
      <p class="text-xs text-gray-500 mb-1">Avg</p>
      <p class="text-sm font-semibold text-gray-900">
        ${(prices.reduce((a, b) => a + b, 0) / prices.length).toLocaleString(
          "en-US",
          { maximumFractionDigits: 0 }
        )}
      </p>
    </div>
  </div>
</div>

<style>
  button {
    user-select: none;
  }
</style>
