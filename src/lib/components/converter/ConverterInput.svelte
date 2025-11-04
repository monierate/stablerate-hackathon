<script lang="ts">
  import Calculator from "./Calculator.svelte";
  import CurrencyDropdown from "../CurrencyDropdown.svelte";
  import { formatNumber } from "$lib";

  export let input: string = "";
  export let value: string = "";
  export let currencies: string[] = ["USDT", "NGN"];
  export let selectedCurrency: string = currencies[0];
  export let isSelected: boolean = false;
  export let result: {
    from: string;
    to: string;
    rate: number;
    output: number;
  } = {
    from: "USDT",
    to: "NGN",
    rate: 1500,
    output: 0,
  };
  export let onDone: () => void = () => {};
  export let onSelect: () => void = () => {};
  export let currencySymbols: Record<string, string> = {
    NGN: "₦",
    USD: "$",
    USDT: "$",
    EUR: "€",
  };

  let openCalculator: boolean = false;

  const handleDone = () => {
    onDone();
    openCalculator = false;
    if (input === "") input = "";
  };

  const handleSelect = () => {
    onSelect();
    if (!openCalculator) input = "";
    openCalculator = true;
    isSelected = true;
  };
</script>

<div
  class="border border-gray-200 rounded-xl flex justify-between items-stretch space-x-2 {isSelected
    ? 'border-primary'
    : ''}"
  on:click={handleSelect}
  on:keydown={() => {}}
  role="button"
  tabindex="0"
>
  <!-- Currency Selector -->
  <div class="p-3 flex items-center space-x-2">
    <CurrencyDropdown
      bind:selected={selectedCurrency}
      options={currencies}
      className="bg-transparent !w-[140px]"
      parentClassName="max-w-auto"
      hideOpenIcon={isSelected}
    />
  </div>

  <!-- Value Display -->
  <div class="flex items-stretch">
    <div class="text-right flex items-center">
      {#if openCalculator}
        <span class="inline-flex items-center text-xl whitespace-nowrap">
          <span class="mr-1">
            {currencySymbols[selectedCurrency] || selectedCurrency}
          </span>
          {#if input !== ""}
            {input}
          {:else}
            <span class="text-gray-400">{formatNumber(value)}</span>
          {/if}
          <span class="cursor-blink font-mono text-gray-800 select-none">|</span
          >
        </span>
      {:else if isSelected}
        <span class="text-xl whitespace-nowrap">
          {currencySymbols[selectedCurrency] || selectedCurrency}
          {value === "" ? "1" : formatNumber(value)}
        </span>
      {:else}
        <span class="flex flex-col text-sm">
          <span class="font-semibold text-lg whitespace-nowrap">
            {currencySymbols[result.from] || result.from}
            {formatNumber(result.output)}
          </span>
          <span>
            <span class="text-gray-500 whitespace-nowrap">1 {result.to} =</span>
            <span class="text-gray-500 whitespace-nowrap">
              {result.rate < 1
                ? result.rate.toFixed(4)
                : formatNumber(result.rate)}
              {result.from}
            </span>
          </span>
        </span>
      {/if}
    </div>

    <!-- Icon Section -->
    <div
      class="border-l border-gray-200 ml-2 p-2 text-gray-400 flex items-center"
    >
      {#if isSelected}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke-width="1.5"
          stroke="currentColor"
          class="size-6"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M15.75 15.75V18m-7.5-6.75h.008v.008H8.25v-.008Zm0 2.25h.008v.008H8.25V13.5Zm0 2.25h.008v.008H8.25v-.008Zm0 2.25h.008v.008H8.25V18Zm2.498-6.75h.007v.008h-.007v-.008Zm0 2.25h.007v.008h-.007V13.5Zm0 2.25h.007v.008h-.007v-.008Zm0 2.25h.007v.008h-.007V18Zm2.504-6.75h.008v.008h-.008v-.008Zm0 2.25h.008v.008h-.008V13.5Zm0 2.25h.008v.008h-.008v-.008Zm0 2.25h.008v.008h-.008V18Zm2.498-6.75h.008v.008h-.008v-.008Zm0 2.25h.008v.008h-.008V13.5ZM8.25 6h7.5v2.25h-7.5V6ZM12 2.25c-1.892 0-3.758.11-5.593.322C5.307 2.7 4.5 3.65 4.5 4.757V19.5a2.25 2.25 0 0 0 2.25 2.25h10.5a2.25 2.25 0 0 0 2.25-2.25V4.757c0-1.108-.806-2.057-1.907-2.185A48.507 48.507 0 0 0 12 2.25Z"
          />
        </svg>
      {:else}
        <button aria-label="More options">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 48"
            width="24"
            height="48"
          >
            <g fill="currentColor">
              <circle cx="12" cy="8" r="3" />
              <circle cx="12" cy="24" r="3" />
              <circle cx="12" cy="40" r="3" />
            </g>
          </svg>
        </button>
      {/if}
    </div>
  </div>
</div>

<Calculator
  bind:visible={openCalculator}
  bind:input
  bind:output={value}
  onDone={handleDone}
/>

<style>
  .cursor-blink {
    animation: blink 1s step-start infinite;
  }

  @keyframes blink {
    50% {
      opacity: 0;
    }
  }
</style>
