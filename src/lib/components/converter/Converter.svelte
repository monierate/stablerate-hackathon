<script lang="ts">
  import { getQuote } from "$lib/services/calls";
  import { browser } from "$app/environment";
  import ConverterInput from "$lib/components/converter/ConverterInput.svelte";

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

  // --- Fetch rate from API ---
  const fetchRate = async () => {
    if (!browser) return;
    try {
      const res = await getQuote(fetch, base, quote);
      if (res && typeof res.rate === "number") {
        rate = res.rate;
        console.log("Rate fetched:", rate);
      }
    } catch (e) {
      console.error("Error fetching quote:", e);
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
</script>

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
