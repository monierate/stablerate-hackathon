<script lang="ts">
  import { createEventDispatcher } from "svelte";

  const dispatch = createEventDispatcher();

  export let placeholder: string = "Search...";
  export let query: string = "";

  // emit query changes
  function handleInput(event: Event) {
    const target = event.target as HTMLInputElement;
    query = target.value;
    dispatch("search", query);
  }

  function clear() {
    query = "";
    dispatch("search", query);
  }
</script>

<div class="relative w-full max-w-md">
  <svg
    xmlns="http://www.w3.org/2000/svg"
    class="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400 pointer-events-none"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
  >
    <path
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-width="2"
      d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 104.5 4.5a7.5 7.5 0 0012.15 12.15z"
    />
  </svg>

  <!-- Input -->
  <input
    type="text"
    bind:value={query}
    {placeholder}
    on:input={handleInput}
    class="w-full rounded-3xl border border-gray-200 bg-gray-50 pl-10 pr-10 py-2 text-gray-700 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/50"
  />

  <!-- ✕ Clear Button -->
  {#if query}
    <button
      class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
      on:click={clear}
      aria-label="Clear search"
    >
      ✕
    </button>
  {/if}
</div>

<style>
  input {
    transition: all 0.2s ease-in-out;
  }
</style>
