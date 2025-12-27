<script lang="ts">
  import ConverterInput from "$lib/components/converter/ConverterInput.svelte";
  import { NumberFormatter } from "$lib/numberFormat";
  import { onMount } from "svelte";
  import { browser } from "$app/environment";

  let fromInput = new NumberFormatter();
  let toInput = new NumberFormatter();

  let fromResult: string = "";
  let toResult: string = "";

  export let base = "USD";
  export let quote = "EUR";
  export let rate = 0;
  export let currencySymbols: any = {};
  export let cryptoCurrencyCodes: string[] = [];
  export let fiatCurrencyCodes: string[] = [];
  export let onBaseCurrencyChange: (base: string) => void = () => {};
  export let onQuoteCurrencyChange: (quote: string) => void = () => {};
  export let hideActionButtons: boolean = false;
  export let defaultAmount: number = 1;

  let fromIsSelected = true;
  let toIsSelected = false;

  const selectFrom = () => {
    fromIsSelected = true;
    toIsSelected = false;
  };

  const selectTo = () => {
    toIsSelected = true;
    fromIsSelected = false;
  };

  const calculateFromTo = () => {
    const n = Number(fromInput.raw);
    fromResult = (n * rate).toString();
    toInput.handler = fromResult;
  };

  const calculateToFrom = () => {
    const n = Number(toInput.raw);
    toResult = (n / rate).toString();
    fromInput.handler = toResult;
  };

  let oldRate = rate;
  $: if (rate !== oldRate) {
    oldRate = rate;
    if (fromIsSelected) {
      calculateToFrom();
    } else if (toIsSelected) {
      calculateFromTo();
    }
  }
  const onFromChange = (base: string) => {
    onBaseCurrencyChange(base);
    // calculateFromTo();
  };
  const onToChange = (quote: string) => {
    onQuoteCurrencyChange(quote);
    // calculateToFrom();
  };

  onMount(() => {
    if (browser) {
      fromInput.handler = defaultAmount.toString() || "1";
      calculateFromTo();
    }
  });
</script>

<div class="w-full space-y-6">
  <!-- RESPONSIVE INPUT AREA -->
  <div class="space-y-3 md:space-y-0 md:flex md:items-center md:space-x-3">
    <!-- LEFT INPUT -->
    <div class="md:w-1/2">
      <div class="text-sm text-gray-500 mb-1">From</div>

      <ConverterInput
        bind:value={fromInput.handler}
        bind:isSelected={fromIsSelected}
        onDone={calculateFromTo}
        onSelect={selectFrom}
        bind:selectedCurrency={base}
        {currencySymbols}
        currencyList={cryptoCurrencyCodes}
        onChange={() => onFromChange(base)}
      />
    </div>

    <!-- RIGHT INPUT -->
    <div class="md:w-1/2">
      <div class="text-sm text-gray-500 mb-1">To</div>

      <ConverterInput
        bind:value={toInput.handler}
        bind:isSelected={toIsSelected}
        onDone={calculateToFrom}
        onSelect={selectTo}
        bind:selectedCurrency={quote}
        {currencySymbols}
        currencyList={fiatCurrencyCodes}
        onChange={() => onToChange(quote)}
      />
    </div>
  </div>

  <!-- RATE TEXT -->
  <div class="pt-5">
    <p class="text-lg font-semibold">
      1 {base} = {rate.toFixed(6)}
      {quote}
    </p>
    <p class="text-lg font-semibold">
      1 {quote} = {rate !== 0 ? (1 / rate).toFixed(6) : "0"}
      {base}
    </p>
    <p class="text-sm text-gray-500 mt-4">
      Mid-market rate at {new Date().toLocaleString()}
    </p>
  </div>

  <!-- BUTTONS -->
  {#if !hideActionButtons}
    <div class="flex flex-col md:flex-row md:justify-end gap-3 pt-4">
      <a
        class="px-6 py-3 rounded-lg border text-blue-600 bg-blue-50 font-semibold text-center"
        href={`/charts/${base}-${quote}`}
      >
        Track exchange rates
      </a>

      <button
        class="px-6 py-3 rounded-lg bg-blue-600 text-white font-semibold text-center"
      >
        Send money
      </button>
    </div>
  {/if}
</div>
