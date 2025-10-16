<script lang="ts">
  import BottomSheet from "./BottomSheet.svelte";

  interface Currency {
    code: string;
    flag: string;
  }

  export let options: Currency[] = [];
  export let selected: Currency | null = null;
  export let onChange: (option: Currency) => void = () => {};

  let open = false;

  function selectOption(option: Currency) {
    selected = option;
    onChange(option);
    open = false;
  }
</script>

<!-- Trigger -->
<div class="relative w-full max-w-[240px]">
  <button
    class="flex items-center justify-between w-full px-4 py-3 bg-white rounded-xl shadow-sm border border-gray-200 active:scale-[0.98] transition-transform duration-100"
    on:click={() => (open = !open)}
  >
    <div class="flex items-center space-x-3">
      {#if selected}
        <img
          src={selected.flag}
          alt={selected.code}
          class="w-6 h-6 rounded-full object-cover"
        />
        <span class="font-semibold text-base text-gray-800"
          >{selected.code}</span
        >
      {:else}
        <span class="text-gray-400 text-base">Select Currency</span>
      {/if}
    </div>

    <svg
      xmlns="http://www.w3.org/2000/svg"
      class="w-5 h-5 text-gray-500 transition-transform duration-200"
      class:rotate-180={open}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-width="2"
        d="M19 9l-7 7-7-7"
      />
    </svg>
  </button>

  <!-- Desktop Dropdown -->
  {#if open}
    <ul
      class="hidden md:block absolute z-20 mt-2 w-full bg-white border border-gray-200 rounded-xl shadow-lg max-h-56 overflow-auto"
    >
      {#each options as option (option.code)}
        <li
          class="flex items-center px-4 py-3 hover:bg-gray-100 cursor-pointer transition-colors"
          on:click={() => selectOption(option)}
        >
          <img
            src={option.flag}
            alt={option.code}
            class="w-6 h-6 rounded-full mr-3 object-cover"
          />
          <span class="text-base text-gray-700">{option.code}</span>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<!-- Mobile / Responsive Bottom Sheet -->
<BottomSheet {open} title="Select Currency" on:close={() => (open = false)}>
  <ul class="divide-y divide-gray-100">
    {#each options as option (option.code)}
      <li
        class="flex items-center justify-between py-4 px-2 active:bg-gray-100 cursor-pointer"
        on:click={() => selectOption(option)}
      >
        <div class="flex items-center space-x-3">
          <img
            src={option.flag}
            alt={option.code}
            class="w-7 h-7 rounded-full"
          />
          <span class="text-base text-gray-800">{option.code}</span>
        </div>
        {#if selected?.code === option.code}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="w-5 h-5 text-blue-600"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="3"
              d="M5 13l4 4L19 7"
            />
          </svg>
        {/if}
      </li>
    {/each}
  </ul>
</BottomSheet>
