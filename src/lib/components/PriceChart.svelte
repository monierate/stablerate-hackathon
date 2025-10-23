<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import Chart from "chart.js/auto";

  export let data: { price: number; date: string }[] = [
    { price: 1493.16, date: "2025-10-10" },
    { price: 1494.94, date: "2025-10-11" },
    { price: 1492.1, date: "2025-10-12" },
    { price: 1497.45, date: "2025-10-13" },
    { price: 1498.61, date: "2025-10-14" },
    { price: 1490.27, date: "2025-10-15" },
    { price: 1486.17, date: "2025-10-16" },
    { price: 1495.17, date: "2025-10-17" },
  ];
  export let quoteCurrency: string = "₦";

  // Color variables
  const upLineColor = "rgba(23, 43, 237, 0.6)";
  const downLineColor = "rgba(239, 68, 68, 0.8)";
  const upFillColor = "rgba(23, 43, 237, 0.15)";
  const downFillColor = "rgba(239, 68, 68, 0.15)";

  let canvas: HTMLCanvasElement;
  let chart: Chart;

  $: prices = data.map((d) => d.price);
  $: labels = data.map((d) => d.date);

  // Create gradient plugin for dynamic segment fills
  const gradientPlugin = {
    id: "gradientSegments",
    beforeDatasetsDraw(chart: any) {
      const {
        ctx,
        chartArea: { top, bottom },
        scales: { x },
      } = chart;
      const dataset = chart.data.datasets[0];
      const points = dataset.data as number[];

      if (!points || points.length < 2) return;

      ctx.save();

      // Draw each segment with its own fill
      for (let i = 0; i < points.length - 1; i++) {
        const x0 = x.getPixelForValue(i);
        const x1 = x.getPixelForValue(i + 1);
        const y0 = chart.scales.y.getPixelForValue(points[i]);
        const y1 = chart.scales.y.getPixelForValue(points[i + 1]);

        const isUp = points[i + 1] >= points[i];

        // Create gradient
        const gradient = ctx.createLinearGradient(0, top, 0, bottom);
        if (isUp) {
          gradient.addColorStop(0, upFillColor);
          gradient.addColorStop(1, "rgba(23, 43, 237, 0.02)");
        } else {
          gradient.addColorStop(0, downFillColor);
          gradient.addColorStop(1, "rgba(239, 68, 68, 0.02)");
        }

        // Fill the segment area
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x1, bottom);
        ctx.lineTo(x0, bottom);
        ctx.closePath();
        ctx.fillStyle = gradient;
        ctx.fill();
      }

      ctx.restore();
    },
  };

  onMount(() => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    chart = new Chart(ctx, {
      type: "line",
      data: {
        labels: labels,
        datasets: [
          {
            label: "Exchange price",
            data: prices,
            segment: {
              borderColor: function (ctx) {
                const toValue = ctx.p1.parsed.y || 0;
                const fromValue = ctx.p0.parsed.y || 0;
                return toValue >= fromValue ? upLineColor : downLineColor;
              },
            },
            borderWidth: 2.5,
            fill: false,
            tension: 0,
            pointRadius: 0,
            pointHoverRadius: 6,
            pointHoverBackgroundColor: "white",
            pointHoverBorderWidth: 2,
            pointHoverBorderColor: function (context) {
              const index = context.dataIndex;
              if (index === 0) return upLineColor;
              const currentPrice = prices[index];
              const prevPrice = prices[index - 1];
              return currentPrice >= prevPrice ? upLineColor : downLineColor;
            },
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        aspectRatio: 3,
        interaction: {
          mode: "index",
          intersect: false,
        },
        plugins: {
          legend: {
            display: false,
          },
          tooltip: {
            enabled: true,
            backgroundColor: "white",
            titleColor: "#374151",
            bodyColor: "#374151",
            borderColor: "#D1D5DB",
            borderWidth: 1,
            padding: 8,
            displayColors: false,
            callbacks: {
              title: function (context) {
                return context[0].label;
              },
              label: function (context) {
                return `${quoteCurrency}${context.parsed.y?.toFixed(2)}`;
              },
            },
          },
        },
        scales: {
          x: {
            display: false,
          },
          y: {
            position: "right",
            grid: {
              display: false,
            },
            border: {
              display: false,
            },
            min: Math.min(...prices),
            max: Math.max(...prices),
            ticks: {
              color: "#9CA3AF",
              font: {
                size: 10,
              },
              count: 3,
              callback: function (value) {
                return `${quoteCurrency}${Number(value).toFixed(2)}`;
              },
            },
          },
        },
      },
      plugins: [gradientPlugin],
    });
  });

  onDestroy(() => {
    if (chart) {
      chart.destroy();
    }
  });

  // Update chart when data changes
  $: if (chart && data) {
    chart.data.labels = labels;
    chart.data.datasets[0].data = prices;
    chart.update();
  }
</script>

<div class="w-full">
  <div class="relative">
    <canvas bind:this={canvas}></canvas>
  </div>

  <div class="flex justify-between text-sm text-gray-400 mt-2 px-1">
    <span>A month ago</span>
    <span>Today</span>
  </div>
</div>

<style>
  canvas {
    max-height: 150px;
  }
</style>
