<script lang="ts">
  import { getQuote } from "$lib/services/calls";
  import { browser } from "$app/environment";
  import ConverterInput from "$lib/components/converter/ConverterInput.svelte";
  import { onMount } from "svelte";
  import Alert from "../Alert.svelte";
  import { formatTime } from "$lib";

  let fromInput: string = "1";
  let toInput: string = "0";

  type ConversionResult = {
    from: string;
    to: string;
    rate: number;
    output: number;
  };

  let fromResult: ConversionResult = {
    from: "USDT",
    to: "NGN",
    rate: 1500,
    output: 0,
  };
  let toResult: ConversionResult = {
    from: "USDT",
    to: "NGN",
    rate: 1500,
    output: 0,
  };

  export let cryptoCurrencyCodes = ["USDT"];
  export let fiatCurrencyCodes = ["NGN"];
  export let base: string = "USDT";
  export let quote: string = "NGN";
  export let rate: number = 1500;

  // Track previous currencies to fetch quote only when changed
  let previousBase: string = base;
  let previousQuote: string = quote;

  let fromIsSelected: boolean = true;
  let toIsSelected: boolean = false;

  let lastUpdatedAt: Date = new Date();
  let isFetching: boolean = false;

  let initialAutoUpdateTime: number = 60 * 5;
  let autoUpdateTime: number = initialAutoUpdateTime;
  let autoUpdateInterval: any;

  let showMidnightAlert: boolean = false;

  // --- Fetch rate from API ---
  const fetchRate = async () => {
    if (!browser) return;
    try {
      console.log("Fetching quote...");
      isFetching = true;
      const res = await getQuote(fetch, base, quote);
      if (res && typeof res.rate === "number") {
        rate = res.rate;
        console.log("Rate fetched:", rate);
      }
    } catch (e) {
      console.error("Error fetching quote:", e);
    } finally {
      autoUpdateTime = initialAutoUpdateTime;
      isFetching = false;
    }
  };

  // Reactive: fetch rate when currency pair changes
  let debounceTimeout: any;

  $: if ((base !== previousBase || quote !== previousQuote) && browser) {
    previousBase = base;
    previousQuote = quote;

    // Clear the previous timeout if the user is still changing currencies
    clearTimeout(debounceTimeout);

    // Set a new timeout to fetch after 300ms of inactivity
    debounceTimeout = setTimeout(() => {
      fetchRate();
    }, 300);
  }

  const calculateFromTo = () => {
    const numeric = parseFloat(fromInput || "0");

    fromResult = {
      output: numeric,
      rate: 1 / rate,
      from: base,
      to: quote,
    };

    toResult = {
      output: numeric * rate,
      rate: rate,
      from: quote,
      to: base,
    };

    toInput = (numeric * rate).toString();
  };

  const calculateToFrom = () => {
    const numeric = parseFloat(toInput || "0");

    toResult = {
      output: numeric / rate,
      rate: rate,
      from: quote,
      to: base,
    };

    fromResult = {
      output: numeric / rate,
      rate: 1 / rate,
      from: base,
      to: quote,
    };

    fromInput = (numeric / rate).toFixed(4).toString();
  };

  // --- Selection logic ---
  const selectFrom = () => {
    fromIsSelected = true;
    toIsSelected = false;
  };

  const selectTo = () => {
    toIsSelected = true;
    fromIsSelected = false;
  };

  // Initialize conversion
  calculateFromTo();

  // Small circle radius for w-8 h-8
  const radius = 12; // smaller radius
  const circumference = 2 * Math.PI * radius;

  const autoUpdateRate = () => {
    try {
      autoUpdateInterval = setInterval(() => {
        if (isFetching) return;
        if (autoUpdateTime > 0) {
          autoUpdateTime -= 1;
        } else {
          autoUpdateTime = initialAutoUpdateTime;
          clearInterval(autoUpdateInterval);
          fetchRate();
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

<div class="space-y-3">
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

  <div class="space-y-3">
    <ConverterInput
      bind:isSelected={fromIsSelected}
      bind:value={fromInput}
      onSelect={selectFrom}
      bind:selectedCurrency={base}
      result={fromResult}
      onDone={calculateFromTo}
      currencies={cryptoCurrencyCodes}
    />

    <ConverterInput
      bind:isSelected={toIsSelected}
      bind:value={toInput}
      onSelect={selectTo}
      bind:selectedCurrency={quote}
      result={toResult}
      onDone={calculateToFrom}
      currencies={fiatCurrencyCodes}
    />
  </div>

  <div class="text-right">
    <button
      on:click={() => (showMidnightAlert = !showMidnightAlert)}
      class="inline-flex items-center justify-end gap-2 text-gray-400"
    >
      Market rates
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
          d="m11.25 11.25.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z"
        />
      </svg>
    </button>
  </div>
</div>

{#if showMidnightAlert}
  <Alert show={showMidnightAlert} title="Mid-Market Rates">
    The market rate is the mid-point between the rate a currency can be
    bought or sold at. These rates are not available to customers... not even
    Stablerate can buy currency at this rate.
  </Alert>
{/if}
