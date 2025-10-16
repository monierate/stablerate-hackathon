<script lang="ts">
  export let rates: number[] = [
    65, 62, 58, 55, 60, 58, 55, 52, 48, 45, 42, 38, 35, 40, 45, 50, 55, 58, 62,
    65, 70, 75, 72, 68, 65, 60, 55, 58, 62, 68, 72, 75, 70, 65, 62, 58, 55, 52,
    48, 52, 55, 60, 65, 70, 75, 80, 85,
  ];

  // Generate path from data
  const generatePath = (values: number[]) => {
    if (values.length < 2) return "";
    const width = 350;
    const height = 120;
    const max = Math.max(...values);
    const min = Math.min(...values);
    const range = max - min || 1;
    const step = width / (values.length - 1);

    const points = values.map((v, i) => {
      const x = i * step;
      const y = height - ((v - min) / range) * height;
      return `${x},${y}`;
    });

    return `M${points.join(" L")}`;
  };

  $: pathData = generatePath(rates);
  $: max = Math.max(...rates);
  $: min = Math.min(...rates);
  $: range = max - min || 1;
  $: lastValue = rates[rates.length - 1];
  $: lastY = 120 - ((lastValue - min) / range) * 120;
</script>

<div class="w-full max-w-md mx-auto">
  <div class="relative">
    <svg viewBox="0 0 350 120" class="w-full h-auto" style="overflow: visible;">
      <defs>
        <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0%"
            stop-color="rgb(191, 219, 254)"
            stop-opacity="0.6"
          />
          <stop
            offset="100%"
            stop-color="rgb(239, 246, 255)"
            stop-opacity="0.1"
          />
        </linearGradient>
      </defs>

      <!-- Filled area under the line -->
      <path d="{pathData} L350,120 L0,120 Z" fill="url(#fade)" />

      <!-- Line -->
      <path
        d={pathData}
        stroke="rgb(59, 130, 246)"
        stroke-width="2.5"
        fill="none"
        stroke-linecap="round"
        stroke-linejoin="round"
      />

      <!-- Circle at last point -->
      {#if rates.length}
        <circle
          cx="350"
          cy={lastY}
          r="8"
          fill="white"
          stroke="rgb(59, 130, 246)"
          stroke-width="2"
        />
        <circle cx="350" cy={lastY} r="4" fill="rgb(59, 130, 246)" />
      {/if}
    </svg>
  </div>

  <!-- Bottom labels -->
  <div class="flex justify-between text-sm text-gray-400 mt-2 px-1">
    <span>A month ago</span>
    <span>Today</span>
  </div>
</div>
