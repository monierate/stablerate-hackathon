<script lang="ts">
  import { onMount } from "svelte";
  import { formatTime } from "$lib";

  export let lastUpdatedAt: Date = new Date();
  export let isFetching: boolean = false;

  // NEW: Optional callback
  export let onExpire: (() => void) | null = null;

  export let initialAutoUpdateTime: number = 60 * 5;
  let autoUpdateTime: number = initialAutoUpdateTime;
  let autoUpdateInterval: any;

  // Small circle radius for w-8 h-8
  const radius = 12;
  const circumference = 2 * Math.PI * radius;

  const autoUpdateRate = () => {
    try {
      autoUpdateInterval = setInterval(() => {
        if (isFetching) {
          // ── Fetching in progress ───────────────────────
          autoUpdateTime = initialAutoUpdateTime;
          return;
        };

        if (autoUpdateTime > 0) {
          autoUpdateTime -= 1;
        } else {
          // ── Timer expired ───────────────────────────────
          if (onExpire) onExpire();   // ← CALLBACK
          // ───────────────────────────────────────────────

          autoUpdateTime = initialAutoUpdateTime;
          clearInterval(autoUpdateInterval);
          lastUpdatedAt = new Date();
          autoUpdateRate();
        }
      }, 1000);
    } catch (e) {
      console.error(e);
    }
  };

  onMount(autoUpdateRate);

  $: offset = circumference - (autoUpdateTime / initialAutoUpdateTime) * circumference;
</script>

<div class="flex items-center gap-2">
  {#if isFetching}
    <span
      class="border border-3 border-gray-200 border-r-primary w-8 h-8 flex items-center justify-center rounded-full animate-spin"
    ></span>
  {:else}
    <div class="relative w-10 h-10 flex items-center justify-center">
      <!-- Circular background -->
      <svg class="absolute top-0 left-0 w-full h-full -rotate-90">
        <!-- Background circle -->
        <circle
          cx="50%"
          cy="50%"
          r={radius}
          class="stroke-gray-300"
          stroke-width="3"
          fill="none"
        />
        <!-- Progress circle -->
        <circle
          cx="50%"
          cy="50%"
          r={radius}
          class="stroke-blue-500 transition-all duration-300"
          stroke-width="3"
          fill="none"
          stroke-dasharray={circumference}
          stroke-dashoffset={offset}
          stroke-linecap="round"
        />
      </svg>

      <!-- Countdown number -->
      <span class="relative text-gray-700 text-xs font-semibold"
        >{formatTime(autoUpdateTime)}</span
      >
    </div>
  {/if}
  <span class="text-gray-500 text-sm"
    >Last updated: {lastUpdatedAt.toDateString()}
    {lastUpdatedAt.toLocaleTimeString()}</span
  >
</div>
