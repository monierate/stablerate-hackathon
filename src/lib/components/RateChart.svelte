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

  let selected: { index: number; x: number; y: number; date: string } | null =
    null;

  function toggleTooltip(i: number, e: MouseEvent) {
    e.stopPropagation(); // prevent outside click listener
    const p = points[i];
    if (selected && selected.index === i) {
      selected = null; // same point again → hide
    } else {
      selected = { index: i, x: p.x, y: p.y, date: data[i].date };
    }
  }

  // Hide tooltip when clicking anywhere else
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

      <!-- Filled area -->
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
        <circle
          cx={selected.x}
          cy={selected.y}
          r="5"
          fill="rgb(59, 130, 246)"
          stroke="white"
          stroke-width="2"
        />
      {/if}

      <!-- Last point highlight -->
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
