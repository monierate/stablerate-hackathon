<script lang="ts">
  import { getQuote } from "$lib/services/calls";
  import { browser } from "$app/environment";
  import ConverterInput from "$lib/components/converter/ConverterInput.svelte";
  import { onMount } from "svelte";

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

  // --- Fetch rate from API ---
  const fetchRate = async () => {
    if (!browser) return;
    try {
      isFetching = true;
      const res = await getQuote(fetch, base, quote);
      if (res && typeof res.rate === "number") {
        rate = res.rate;
        console.log("Rate fetched:", rate);
      }
    } catch (e) {
      console.error("Error fetching quote:", e);
    } finally {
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

  let time: number = 60;
  let interval: any;

  // Small circle radius for w-8 h-8
  const radius = 12; // smaller radius
  const circumference = 2 * Math.PI * radius;

  const autoUpdateRate = () => {
    try {
      interval = setInterval(() => {
        if(isFetching) return;
        if (time > 0) {
          time -= 1;
        } else {
          time = 60;
          clearInterval(interval);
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

  $: offset = circumference - (time / 60) * circumference;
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
        <span class="relative text-gray-700 text-sm font-semibold">{time}</span>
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
</div>
