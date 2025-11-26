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

  interface PriceData {
    price: number;
    date?: string;
    hour?: string;
  }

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

  export let data: PriceData[] = [];
  export let isPositive: boolean = true;
  export let isLog: boolean = false;
  export let isLoading: boolean = false;
  export let onHover: (
    price: number | null,
    date: string | null
  ) => void = () => {};
  export let quote: string;
  export let interval: "24H" | "7D" | "1M" | "3M" | "1Y" = "24H";

  let canvas: HTMLCanvasElement;
  let chart: Chart | null = null;

  // full date always stored here
  const formatFullDate = (str: string) =>
    new Date(str).toLocaleString("en-US");

  let lastDateDisplayed = "";

  function formatLabel(dateStr: string): string {
    const date = new Date(dateStr);

    switch (interval) {
      case "24H":
        return date.toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        });

      case "7D":
        return `${date.getDate()}`;

      case "1M":
      case "3M":
        return date.toLocaleDateString([], { day: "numeric", month: "short" });

      case "1Y":
        const lbl = date.toLocaleDateString([], { month: "short" });
        if (lastDateDisplayed === lbl) return "";
        lastDateDisplayed = lbl;
        return lbl;

      default:
        return dateStr;
    }
  }

  // labels object: { label: "...", tooltip: "FULL DATE" }
  $: labels = data.map((d) => {
    const raw = d.date || d.hour;
    return {
      tooltip: formatFullDate(raw as string),
      label: formatLabel(raw as string),
    };
  });

  $: prices = data.map((d) => d.price);
  $: hasData = prices.length > 0;

  function createChart(): void {
    if (!canvas || chart || !hasData) return;

    const ctx = canvas.getContext("2d") as any;
    if (!ctx) return;

    const lineColor = isPositive
      ? "rgba(23,43,237,0.3)"
      : "rgba(239,68,68,0.3)";
    const topFill = isPositive ? "rgba(23,43,237,0.4)" : "rgba(239,68,68,0.4)";

    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, topFill);
    gradient.addColorStop(0.5, topFill.replace("0.4", "0.2"));
    gradient.addColorStop(1, "rgba(0,0,0,0)");

    const config: ChartConfiguration = {
      type: "line",
      data: {
        labels: labels.map((l) => l.label), // FIXED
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
            offset: false,
            ticks: {
              display: true,
              maxRotation: 0,
              autoSkipPadding: 20,
              color: "#6b7280",
              font: { size: 11 },
              align: "start",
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
              callback: (value) =>
                `${quote}${Number(value).toLocaleString()}`,
            },
            grid: { color: "rgba(0,0,0,0.05)" },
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
              // FULL DATE FIX
              title: (items) => {
                const index = items[0].dataIndex;
                return labels[index].tooltip;
              },
              label: (context) =>
                `${quote}${Number(context.parsed.y).toLocaleString()}`,
            },
          },
        },
        onHover: (event, elements) => {
          if (elements && elements.length > 0) {
            const index = elements[0].index;
            onHover(prices[index] ?? null, labels[index].tooltip);
          } else {
            onHover(null, null);
          }
        },
      },
    };

    chart = new Chart(ctx, config);
  }

  function updateChart(): void {
    if (!chart || !hasData) return;

    chart.data.labels = labels.map((l) => l.label); // FIXED
    chart.data.datasets[0].data = prices;

    const ctx = canvas.getContext("2d");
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

    if (chart.options.plugins?.tooltip) {
      chart.options.plugins.tooltip.borderColor = isPositive
        ? "#22c55e"
        : "#ef4444";
    }

    chart.update("none");
  }

  onMount(() => {
    if (hasData) createChart();
  });

  onDestroy(() => {
    if (chart) {
      chart.destroy();
      chart = null;
    }
  });

  $: if (hasData && chart && data) updateChart();
  $: if (hasData && chart && isLog !== undefined) updateChart();
  $: if (hasData && chart && isPositive !== undefined) updateChart();
  $: if (hasData && !chart && canvas) createChart();
</script>

<div class="relative h-80">
  {#if isLoading}
    <div
      class="absolute inset-0 flex items-center justify-center bg-gray-50 rounded-lg"
    >
      <div class="text-center">
        <div
          class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"
        ></div>
        <p class="text-sm text-gray-600">Loading chart data...</p>
      </div>
    </div>
  {:else if !hasData}
    <div
      class="absolute inset-0 flex items-center justify-center bg-gray-50 rounded-lg border-2 border-dashed border-gray-300"
    >
      <div class="text-center px-4">
        <svg
          class="w-12 h-12 text-gray-400 mx-auto mb-3"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
          />
        </svg>
        <p class="text-sm font-medium text-gray-900 mb-1">No data available</p>
        <p class="text-xs text-gray-500">
          Price history data is not available for this period
        </p>
      </div>
    </div>
  {/if}
  <canvas bind:this={canvas} class={hasData && !isLoading ? "" : "hidden"}
  ></canvas>
</div>

{#if hasData && !isLoading}
  <div class="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-gray-100">
    <div>
      <p class="text-xs text-gray-500 mb-1">High</p>
      <p class="text-sm font-semibold text-gray-900">
        {quote}{Math.max(...prices).toLocaleString()}
      </p>
    </div>
    <div>
      <p class="text-xs text-gray-500 mb-1">Low</p>
      <p class="text-sm font-semibold text-gray-900">
        {quote}{Math.min(...prices).toLocaleString()}
      </p>
    </div>
    <div>
      <p class="text-xs text-gray-500 mb-1">Avg</p>
      <p class="text-sm font-semibold text-gray-900">
        {quote}{(
          prices.reduce((a, b) => a + b, 0) / prices.length
        ).toLocaleString("en-US", { maximumFractionDigits: 0 })}
      </p>
    </div>
  </div>
{/if}
