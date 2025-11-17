<script lang="ts">
  import BottomSheet from "./BottomSheet.svelte";

  export let options: string[] = []; // e.g. ["USD", "EUR", "JPY"]
  export let selected: string | null = null;
  export let onChange: (option: string) => void = () => {};
  export let className: string = "";
  export let parentClassName: string = "";
  export let hideOpenIcon: boolean = false;
  export let id: string = "";
  export let disabled: boolean = false;

  let open = false;

  function selectOption(option: string) {
    selected = option;
    onChange(option);
    open = false;
  }

  // Helper to get icon URL
  function getIconUrl(currency: string) {
    return `/icons/currencies/${currency.toLowerCase()}.png`;
  }
</script>

<!-- Trigger -->
<div class="relative w-full max-w-[240px] md:max-w-full {parentClassName}">
  <button
    type="button"
    class="flex items-center justify-between w-full px-4 py-3 bg-gray-100 rounded-full active:scale-[0.98] transition-transform duration-100 {className} disabled:opacity-50 disabled:cursor-not-allowed"
    on:click={() => (disabled ? null : (open = !open))}
    {id}
    {disabled}
  >
    <div class="flex items-center space-x-3">
      {#if selected}
        <img
          src={getIconUrl(selected)}
          alt={selected}
          class="w-6 h-6 rounded-full object-cover"
        />
        <span class="font-bold text-base text-gray-800">{selected}</span>
      {:else}
        <span class="text-gray-400 text-base">Select Currency</span>
      {/if}
    </div>

    {#if hideOpenIcon === false}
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
    {/if}
  </button>

  <!-- Desktop Dropdown -->
  {#if open}
    <ul
      class="hidden md:block absolute z-20 mt-2 w-full bg-white border border-gray-200 rounded-xl shadow-lg max-h-56 overflow-auto"
    >
      {#each options as code (code)}
        <li>
          <button
            type="button"
            class="flex items-center w-full px-4 py-3 hover:bg-gray-100 transition-colors text-left"
            on:click={() => selectOption(code)}
          >
            <img
              src={getIconUrl(code)}
              alt={code}
              class="w-6 h-6 rounded-full mr-3 object-cover"
            />
            <span class="text-base text-gray-700">{code}</span>
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<!-- Mobile / Responsive Bottom Sheet -->
<BottomSheet {open} title="Select Currency" on:close={() => (open = false)}>
  <ul class="divide-y divide-gray-100">
    {#each options as code (code)}
      <li>
        <button
          type="button"
          class="flex items-center justify-between w-full py-4 px-2 active:bg-gray-100 transition-colors text-left"
          on:click={() => selectOption(code)}
        >
          <div class="flex items-center space-x-3">
            <img
              src={getIconUrl(code)}
              alt={code}
              class="w-7 h-7 rounded-full"
            />
            <span class="text-base text-gray-800">{code}</span>
          </div>

          {#if selected === code}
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
        </button>
      </li>
    {/each}
  </ul>
</BottomSheet>
