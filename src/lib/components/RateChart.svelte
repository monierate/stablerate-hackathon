<script lang="ts">
  import { onMount } from "svelte";

  export let data: { rate: number; date: string }[] = [
    { rate: 1493.16, date: "2025-10-10" },
    { rate: 1494.94, date: "2025-10-11" },
    { rate: 1492.1, date: "2025-10-12" },
    { rate: 1497.45, date: "2025-10-13" },
    { rate: 1498.61, date: "2025-10-14" },
    { rate: 1490.27, date: "2025-10-15" },
    { rate: 1486.17, date: "2025-10-16" },
    { rate: 1495.17, date: "2025-10-17" },
  ];

  $: rates = data.map((d) => d.rate);

  const getPoints = (values: number[]) => {
    const width = 350;
    const height = 120;
    const max = Math.max(...values);
    const min = Math.min(...values);
    const range = max - min || 1;
    const step = width / (values.length - 1);
    return values.map((v, i) => ({
      x: i * step,
      y: height - ((v - min) / range) * height,
    }));
  };

  $: points = getPoints(rates);
  $: max = Math.max(...rates);
  $: min = Math.min(...rates);
  $: range = max - min || 1;
  $: lastValue = rates[rates.length - 1];
  $: lastY = 120 - ((lastValue - min) / range) * 120;
  $: firstValue = rates[0];
  $: isUp = lastValue >= firstValue;

  // Generate segments with softer blue and red tones
  $: segments = points.slice(1).map((point, i) => {
    const prevPoint = points[i];
    const isSegmentUp = rates[i + 1] >= rates[i];
    return {
      path: `M${prevPoint.x},${prevPoint.y} L${point.x},${point.y}`,
      color: isSegmentUp ? "rgba(23, 43, 237, 0.6)" : "rgba(239, 68, 68, 0.8)",
      fillPath: `M${prevPoint.x},${prevPoint.y} L${point.x},${point.y} L${point.x},120 L${prevPoint.x},120 Z`,
      gradientId: isSegmentUp ? "fadeUp" : "fadeDown",
    };
  });

  let selected: { index: number; x: number; y: number; date: string } | null =
    null;

  function toggleTooltip(i: number, e: MouseEvent) {
    e.stopPropagation();
    const p = points[i];
    if (selected && selected.index === i) {
      selected = null;
    } else {
      selected = { index: i, x: p.x, y: p.y, date: data[i].date };
    }
  }

  onMount(() => {
    const hide = () => (selected = null);
    document.addEventListener("click", hide);
    return () => document.removeEventListener("click", hide);
  });
</script>

<div class="w-full max-w-md mx-auto">
  <div class="relative">
    <svg
      viewBox="0 0 350 120"
      class="w-full h-auto"
      style="overflow: visible;"
      on:click|stopPropagation
      on:keydown={() => {}}
      role="button"
      tabindex="0"
    >
      <defs>
        <!-- Softer transparent blue gradient -->
        <linearGradient id="fadeUp" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#172BED" stop-opacity="0.3" />
          <stop offset="100%" stop-color="#172BED" stop-opacity="0.05" />
        </linearGradient>

        <!-- Slightly softened red gradient -->
        <linearGradient id="fadeDown" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="rgb(254, 202, 202)" stop-opacity="0.5" />
          <stop offset="100%" stop-color="rgb(254, 226, 226)" stop-opacity="0.05" />
        </linearGradient>
      </defs>

      <!-- Filled areas for each segment -->
      {#each segments as segment}
        <path d={segment.fillPath} fill="url(#{segment.gradientId})" />
      {/each}

      <!-- Line segments with colors -->
      {#each segments as segment}
        <path
          d={segment.path}
          stroke={segment.color}
          stroke-width="2.5"
          fill="none"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      {/each}

      <!-- Clickable points -->
      {#each points as p, i}
        <circle
          cx={p.x}
          cy={p.y}
          r="6"
          fill="transparent"
          on:click={(e) => toggleTooltip(i, e)}
          on:keydown={() => {}}
          role="button"
          tabindex="0"
          style="cursor: pointer;"
        />
      {/each}

      <!-- Selected point indicator -->
      {#if selected}
        {@const pointColor = selected.index > 0 
          ? (rates[selected.index] >= rates[selected.index - 1] ? "rgba(23, 43, 237, 0.6)" : "rgba(239, 68, 68, 0.8)")
          : (rates[selected.index + 1] >= rates[selected.index] ? "rgba(23, 43, 237, 0.6)" : "rgba(239, 68, 68, 0.8)")}
        <circle
          cx={selected.x}
          cy={selected.y}
          r="5"
          fill={pointColor}
          stroke="white"
          stroke-width="2"
        />
      {/if}

      <!-- Last point highlight -->
      {#if rates.length}
        {@const lastColor = rates[rates.length - 1] >= rates[rates.length - 2] 
          ? "rgba(23, 43, 237, 0.6)" 
          : "rgba(239, 68, 68, 0.8)"}
        <circle
          cx="350"
          cy={lastY}
          r="8"
          fill="white"
          stroke={lastColor}
          stroke-width="2"
        />
        <circle cx="350" cy={lastY} r="4" fill={lastColor} />
      {/if}

      <!-- Tooltip -->
      {#if selected}
        <foreignObject
          x={selected.x - 40}
          y={selected.y - 35}
          width="80"
          height="30"
        >
          <div
            xmlns="http://www.w3.org/1999/xhtml"
            class="text-xs text-gray-700 bg-white border border-gray-300 rounded px-2 py-1 text-center shadow-sm"
            style="pointer-events: none;"
          >
            {selected.date}
          </div>
        </foreignObject>
      {/if}
    </svg>
  </div>

  <!-- Bottom labels -->
  <div class="flex justify-between text-sm text-gray-400 mt-2 px-1">
    <span>A month ago</span>
    <span>Today</span>
  </div>
</div>
