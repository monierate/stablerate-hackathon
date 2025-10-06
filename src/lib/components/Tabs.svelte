<script lang="ts">
  type Tab = "Compare" | "Calculate";

  export let active: Tab = "Compare";
  export let onChange: (tab: Tab) => void;
</script>

<div class="flex justify-center items-center w-full border-b border-gray-200">
  <span class="flex-1 flex justify-center">
    <button
      class="py-2 text-center font-medium text-sm transition-colors relative flex flex-col gap-1 items-center cursor-pointer"
      class:text-blue-600={active === "Compare"}
      on:click={() => onChange("Compare" as Tab)}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        role="img"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="w-6"
      >
        <title>Compare</title>
        <path
          d="M10 3H5a2 2 0 0 0-2 2v5h2V5h5V3zM14 21h5a2 2 0 0 0 2-2v-5h-2v5h-5v2z"
        />
        <path d="M3 9l4-4 4 4M21 15l-4 4-4-4" />
      </svg>
  
      <span class="text-gray-800">Compare</span>
      {#if active === "Compare"}
        <span
          class="absolute bottom-0 left-0 w-full h-[4px] bg-blue-600 rounded-full"
        ></span>
      {/if}
    </button>
  </span>

  <span class="flex-1 flex justify-center">
    <button
      class="py-1 text-center font-medium transition-colors relative flex flex-col gap-1 items-center cursor-pointer m-0"
      class:text-blue-600={active === "Calculate"}
      on:click={() => onChange("Calculate" as Tab)}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        role="img"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="w-6"
      >
        <title>Calculate</title>
        <rect x="4" y="3" width="16" height="18" rx="2" ry="2" />
        <rect x="8" y="7" width="8" height="2" />
        <path d="M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01" />
      </svg>
  
      <span class="text-gray-800">Calculate</span>
      {#if active === "Calculate"}
        <span
          class="absolute bottom-0 left-0 w-full h-[4px] bg-blue-600 rounded-full"
        ></span>
      {/if}
    </button>
  </span>
</div>
