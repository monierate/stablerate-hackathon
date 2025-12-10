<script lang="ts">
  import CurrencyDropdown from "../CurrencyDropdown.svelte";

  export let value = "";
  export let selectedCurrency = "USD";
  export let isSelected = false;
  export let onDone = () => {};
  export let onSelect = () => {};
  export let currencySymbols: any | null = null;
  export let currencyList: string[] = [];
  export let onChange: () => void = () => {};

  const handleInput = (e: any) => {
    value = e.target.value;
    onDone();
  };
</script>

<div
  class="
    border rounded-xl px-4 py-3 flex items-center justify-between cursor-pointer
    bg-white
    transition
    hover:border-gray-400
    whitespace-nowrap
    {isSelected ? 'border-blue-500 shadow-sm' : 'border-gray-300'}
  "
  on:click={onSelect}
  on:keydown={() => {}}
  role="button"
  tabindex="0"
>
  <div class="w-[60%] flex items-center">
    {#if currencySymbols}
      <span class="text-2xl font-semibold"
        >{currencySymbols[selectedCurrency] || selectedCurrency}</span
      >
    {/if}
    <input
      type="text"
      bind:value
      on:input={handleInput}
      class="text-2xl font-semibold focus:outline-none bg-transparent"
    />
  </div>
  <div class="w-[40%]">
    <CurrencyDropdown bind:selected={selectedCurrency} options={currencyList} onChange={onChange} />
  </div>
</div>
