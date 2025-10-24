<script lang="ts">
  import { fly, fade } from "svelte/transition";
  import { onMount, onDestroy } from "svelte";

  export let intervalMinutes: number = 10;
  export let label: string = "New data - Refresh";
  export let onClick: () => void = () => {};

  let visible = false;
  let interval: ReturnType<typeof setInterval> | null = null;

  function showButton() {
    visible = true;
  }

  function handleClick() {
    onClick();
    visible = false;
  }

  onMount(() => {
    const intervalMs = intervalMinutes * 60_000;
    interval = setInterval(showButton, intervalMs);
  });

  onDestroy(() => {
    if (interval) clearInterval(interval);
  });
</script>

{#if visible}
  <div
    in:fly={{ y: 40, duration: 300 }}
    out:fade={{ duration: 200 }}
    class="fixed bottom-6 left-1/2 -translate-x-1/2 z-50"
  >
    <button
      on:click={handleClick}
      class="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-white shadow-md transition-all duration-300 animate-pulse-slight"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        stroke-width="2"
        stroke="currentColor"
        class="h-4 w-4"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          d="M4 4v6h6M20 20v-6h-6M4 10a8 8 0 0116 0 8 8 0 01-16 0z"
        />
      </svg>
      <span>{label}</span>
    </button>
  </div>
{/if}

<style>
  @keyframes pulse-slight {
    0%,
    100% {
      transform: scale(1);
      opacity: 1;
    }
    50% {
      transform: scale(1.05);
      opacity: 0.95;
    }
  }
  .animate-pulse-slight {
    animation: pulse-slight 2.5s infinite;
  }
</style>
