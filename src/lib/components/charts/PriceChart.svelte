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
  } from "chart.js";
  import type { ChartConfiguration } from "chart.js";

  // Register Chart.js components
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
    date?: string;
    hour?: string;
    month?: string;
  }

  export let data: PriceData[] = [];
  export let isPositive: boolean = true;
  export let isLog: boolean = false;
  export let isLoading: boolean = false;
  export let error: string | null = null;
  export let onHover: (
    price: number | null,
    date: string | null
  ) => void = () => {};
  export let quote: string = "$";
  export let interval: "24H" | "7D" | "1M" | "3M" | "1Y" = "24H";

  let canvas: HTMLCanvasElement;
  let chart: Chart | null = null;
  let crosshairX: number | null = null;
  let crosshairY: number | null = null;
  let showCrosshair = false;
  let hoverPrice: string = "";
  let hoverDate: string = "";
  let tooltipX: number = 0;
  let tooltipY: number = 0;

  const formatFullDate = (str: string) => new Date(str).toLocaleString("en-US");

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
    const raw = d.date || d.hour || d.month;
    return {
      tooltip: formatFullDate(raw as string),
      label: formatLabel(raw as string),
    };
  });

  $: prices = data.map((d) => d.price);
  $: hasData = prices.length > 0;

  // Custom plugin to draw crosshair lines with borders
  const crosshairPlugin = {
    id: "crosshair",
    afterDatasetsDraw: (chart: any) => {
      if (!showCrosshair || crosshairX === null || crosshairY === null) return;

      const ctx = chart.ctx;
      const chartArea = chart.chartArea;

      ctx.save();

      // Draw border for vertical line (darker/thicker)
      ctx.setLineDash([]);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(0,0,0,0.1)";
      ctx.beginPath();
      ctx.moveTo(crosshairX, chartArea.top);
      ctx.lineTo(crosshairX, chartArea.bottom);
      ctx.stroke();

      // Draw main vertical line
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(23,43,237,0.6)";
      ctx.beginPath();
      ctx.moveTo(crosshairX, chartArea.top);
      ctx.lineTo(crosshairX, chartArea.bottom);
      ctx.stroke();

      // Draw border for horizontal line
      ctx.setLineDash([]);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(0,0,0,0.1)";
      ctx.beginPath();
      ctx.moveTo(chartArea.left, crosshairY);
      ctx.lineTo(chartArea.right, crosshairY);
      ctx.stroke();

      // Draw main horizontal line
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(23,43,237,0.6)";
      ctx.beginPath();
      ctx.moveTo(chartArea.left, crosshairY);
      ctx.lineTo(chartArea.right, crosshairY);
      ctx.stroke();

      ctx.restore();
    },
  };

  Chart.register(crosshairPlugin);

  function handleCanvasMouseMove(event: MouseEvent) {
    if (!chart || !canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const chartArea = chart.chartArea;

    // Check if mouse is within chart area
    if (
      x >= chartArea.left &&
      x <= chartArea.right &&
      y >= chartArea.top &&
      y <= chartArea.bottom
    ) {
      showCrosshair = true;
      crosshairX = x;
      crosshairY = y;
      tooltipX = x;
      tooltipY = y;

      // Get the nearest data point for the date label
      const yScale = chart.scales.y;

      // Find the closest data point index
      const datasetMeta = chart.getDatasetMeta(0);
      let closestIndex = 0;
      let minDistance = Infinity;

      datasetMeta.data.forEach((point: any, index: number) => {
        const distance = Math.abs(point.x - x);
        if (distance < minDistance) {
          minDistance = distance;
          closestIndex = index;
        }
      });

      // Get the price at the Y position
      const priceAtY = yScale.getValueForPixel(y);
      hoverPrice = `${quote}${Number(priceAtY).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
      hoverDate = labels[closestIndex]?.tooltip || "";

      chart.update("none");
    } else {
      showCrosshair = false;
      hoverPrice = "";
      hoverDate = "";
      chart.update("none");
    }
  }

  function handleCanvasMouseLeave() {
    showCrosshair = false;
    crosshairX = null;
    crosshairY = null;
    hoverPrice = "";
    hoverDate = "";
    if (chart) {
      chart.update("none");
    }
  }

  function createChart(): void {
    if (!canvas || chart || !hasData) return;

    const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
    if (!ctx) return;

    // Colors: blue line and light fill
    const lineColor = "#172BED";
    const fillTop = "rgba(23,43,237,0.12)";

    // gradient fill
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, fillTop);
    gradient.addColorStop(0.6, "rgba(23,43,237,0.06)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");

    const config: ChartConfiguration = {
      type: "line",
      data: {
        labels: labels.map((l) => l.label),
        datasets: [
          {
            label: "Price",
            data: prices,
            borderColor: lineColor,
            borderWidth: 1.6,
            backgroundColor: gradient,
            pointRadius: 0,
            pointHoverRadius: 0,
            fill: true,
            tension: 0.38,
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
            afterBuildTicks: (axis: any) => {
              // Ensure first and last ticks are always included
              if (axis.ticks.length > 0) {
                const allTicks = axis.ticks;
                const firstTick = allTicks[0];
                const lastTick = allTicks[allTicks.length - 1];

                // Mark first and last as major to prevent skipping
                firstTick.major = true;
                lastTick.major = true;
              }
            },
            ticks: {
              display: true,
              maxRotation: 0,
              autoSkipPadding: 20,
              color: "rgba(0,0,0,0.6)",
              font: { size: 11, lineHeight: 3.8 },
              align: "start",
              autoSkip: true,
              major: {
                enabled: true,
              },
            },
            grid: { display: false },
            border: { display: false },
          },
          y: {
            type: isLog ? "logarithmic" : "linear",
            position: "right",
            ticks: {
              color: "rgba(0,0,0,0.6)",
              font: { size: 11 },
              callback: (value: any) =>
                `${quote}${Number(value).toLocaleString()}`,
            },
            grid: {
              display: true,
              color: "rgba(0,0,0,0.08)",
              // drawBorder: false,
              tickLength: 0,
            },
            border: { display: false },
          },
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: false,
          },
        },
        onHover: (event, elements) => {
          if (elements && elements.length > 0) {
            const index = (elements[0] as any).index;
            onHover(prices[index] ?? null, labels[index].tooltip);
          } else {
            onHover(null, null);
          }
        },
      },
      plugins: [crosshairPlugin],
    };

    chart = new Chart(ctx, config);

    // Add mouse event listeners
    canvas.addEventListener("mousemove", handleCanvasMouseMove);
    canvas.addEventListener("mouseleave", handleCanvasMouseLeave);
  }

  function updateChart(): void {
    if (!chart || !hasData) return;

    chart.data.labels = labels.map((l) => l.label);
    chart.data.datasets[0].data = prices;

    const ctx = canvas.getContext("2d");
    if (ctx) {
      const fillTop = "rgba(23,43,237,0.12)";
      const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      gradient.addColorStop(0, fillTop);
      gradient.addColorStop(0.6, "rgba(23,43,237,0.06)");
      gradient.addColorStop(1, "rgba(255,255,255,0)");

      chart.data.datasets[0].borderColor = "#172BED";
      chart.data.datasets[0].backgroundColor = gradient;
    }

    chart.update("none");
  }

  onMount(() => {
    if (hasData) createChart();
  });

  onDestroy(() => {
    if (canvas) {
      canvas.removeEventListener("mousemove", handleCanvasMouseMove);
      canvas.removeEventListener("mouseleave", handleCanvasMouseLeave);
    }
    if (chart) {
      chart.destroy();
      chart = null;
    }
  });

  // reactive updates
  $: if (hasData && chart && data) updateChart();
  $: if (hasData && chart && isLog !== undefined) updateChart();
  $: if (hasData && chart && isPositive !== undefined) updateChart();
  $: if (hasData && !chart && canvas) createChart();
</script>

<div class="relative h-80 chart-container">
  {#if isLoading}
    <div
      class="absolute inset-0 flex items-center justify-center bg-white/80 rounded-lg"
    >
      <div class="text-center">
        <div
          class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"
        ></div>
        <p class="text-sm text-gray-700">Loading chart data...</p>
      </div>
    </div>
  {:else if error && !hasData}
    <div
      class="absolute inset-0 flex items-center justify-center bg-gray-50 rounded-lg border-2 border-dashed border-gray-300"
    >
      <div class="text-center px-4">
        <p class="text-sm font-medium text-red-700 mb-1">Couldn't load chart</p>
        <p class="text-xs text-gray-500">{error}</p>
      </div>
    </div>
  {:else if !hasData}
    <div
      class="absolute inset-0 flex items-center justify-center bg-gray-50 rounded-lg border-2 border-dashed border-gray-300"
    >
      <div class="text-center px-4">
        <p class="text-sm font-medium text-gray-700 mb-1">No data available</p>
        <p class="text-xs text-gray-500">
          Price history data is not available for this period
        </p>
      </div>
    </div>
  {/if}

  {#if error && hasData}
    <div
      class="absolute top-2 right-2 text-xs text-red-700 bg-red-50 border border-red-200 px-2 py-1 rounded"
    >
      {error}
    </div>
  {/if}

  <canvas bind:this={canvas} class={hasData && !isLoading ? "" : "hidden"}
  ></canvas>

  {#if showCrosshair && crosshairY !== null && hoverPrice}
    <div class="price-label" style="top: {crosshairY}px;">
      {hoverPrice}
    </div>
  {/if}

  {#if showCrosshair && crosshairX !== null && hoverDate}
    <div class="date-label" style="left: {crosshairX}px;">
      {labels.find((l) => l.tooltip === hoverDate)?.label || ""}
    </div>
  {/if}

  {#if showCrosshair && hoverPrice && hoverDate}
    <div class="custom-tooltip" style="left: {tooltipX}px; top: {tooltipY}px;">
      <div class="tooltip-price">{hoverPrice}</div>
      <div class="tooltip-divider"></div>
      <div class="tooltip-date">{hoverDate}</div>
    </div>
  {/if}
</div>

{#if hasData && !isLoading}
  <div class="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-gray-200">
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

<style>
  canvas {
    display: block;
    width: 100%;
    height: 100%;
    cursor: crosshair;
  }
  .chart-container {
    background: #ffffff;
    position: relative;
  }

  .price-label {
    position: absolute;
    right: 0px;
    background: #172bed;
    color: #ffffff;
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 11px;
    font-weight: 600;
    pointer-events: none;
    transform: translateY(-50%);
    white-space: nowrap;
    z-index: 10;
  }

  .date-label {
    position: absolute;
    bottom: 0px;
    background: #172bed;
    color: #ffffff;
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 11px;
    font-weight: 600;
    pointer-events: none;
    transform: translateX(-50%);
    white-space: nowrap;
    z-index: 10;
  }

  .custom-tooltip {
    position: absolute;
    background: rgba(255, 255, 255, 0.98);
    border: 1.5px solid #172bed;
    border-radius: 6px;
    padding: 8px 12px;
    pointer-events: none;
    z-index: 20;
    display: flex;
    align-items: center;
    gap: 16px;
    box-shadow: 0 4px 12px rgba(23, 43, 237, 0.15);
    transform: translate(-50%, -100%);
    margin-top: -12px;
  }

  .tooltip-price {
    color: #172bed;
    font-weight: 600;
    font-size: 13px;
    white-space: nowrap;
  }

  .tooltip-divider {
    width: 1px;
    height: 20px;
    background: rgba(23, 43, 237, 0.2);
  }

  .tooltip-date {
    color: rgba(0, 0, 0, 0.75);
    font-size: 12px;
    white-space: nowrap;
  }
</style>
