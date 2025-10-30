<script lang="ts">
  import { onMount } from "svelte";
  import CurrencyDropdown from "$lib/components/CurrencyDropdown.svelte";
  import ConverterSkeleton from "$lib/components/skeleton/ConverterSkeleton.svelte";
  import db from "$lib/db";

  interface PriceData {
    timestamp: string;
    price: number;
  }

  export let cryptoCurrencies: string[] = ["USDC", "USDT"];
  export let fiatCurrencies: string[] = ["NGN"];
  export let prices: PriceData[] = [];

  let from: string = "USDT";
  let to: string = "NGN";
  let amount: number = 1;
  let convertedAmount: number = 0;
  let exchangeRate: number = 0;
  let isLoading: boolean = true;
  let errorMessage: string = "";

  /** Fetch historical price data for given currency pair */
  const fetchHistoricalPrices = async (
    base: string,
    quote: string
  ): Promise<PriceData[]> => {
    try {
      const response = await fetch(
        `/api/prices/historical?pair=${base}${quote}`
      );
      const data = await response.json();
      return data?.data?.prices ?? [];
    } catch (error) {
      console.error("Error fetching historical prices:", error);
      return [];
    }
  };

  /** Load prices (from cache or API) and calculate conversion */
  const loadPrice = async (): Promise<void> => {
    try {
      isLoading = true;
      errorMessage = "";

      let cacheKey = `prices-${from}${to}`;
      prices = (await db.get(cacheKey)) || [];

      if (prices.length === 0) {
        prices = await fetchHistoricalPrices(from, to);

        // If not found, try reversed pair
        if (prices.length === 0) {
          const reverseKey = `prices-${to}${from}`;
          let reversePrices = (await db.get(reverseKey)) || [];

          if (reversePrices.length === 0) {
            reversePrices = await fetchHistoricalPrices(to, from);
            if (reversePrices.length > 0)
              await db.set(reverseKey, reversePrices);
          }

          if (reversePrices.length > 0) {
            prices = reversePrices.map((p: any) => ({
              ...p,
              price: 1 / p.price,
            }));
            await db.set(cacheKey, prices);
          }
        } else {
          await db.set(cacheKey, prices);
        }
      }

      if (prices.length === 0) {
        errorMessage = "No historical data available for this currency pair.";
        exchangeRate = 0;
        convertedAmount = 0;
        return;
      }

      exchangeRate = prices[prices.length - 1]?.price ?? 0;
      convertedAmount = amount * exchangeRate;
    } catch (error) {
      console.error("Failed to load prices:", error);
      errorMessage = "An error occurred while loading conversion data.";
    } finally {
      isLoading = false;
    }
  };

  const handleFromChange = (currency: string): void => {
    from = currency;
    loadPrice();
  };

  const handleToChange = (currency: string): void => {
    to = currency;
    loadPrice();
  };

  /** Handle typing — instant convert, allow decimals, allow blank */
  const handleAmountChange = (event: Event): void => {
    const value = (event.target as HTMLInputElement).value;

    // Allow clearing the input
    if (value === "") {
      amount = NaN;
      convertedAmount = 0;
      return;
    }

    // Allow partial decimals like "0.", ".3"
    const input = Number(value);
    if (!isNaN(input)) {
      amount = input;
      convertedAmount = exchangeRate * amount;
    }
  };

  /** Optional: reset empty input to 0 on blur */
  const handleAmountBlur = (): void => {
    if (isNaN(amount)) {
      amount = 0;
      convertedAmount = 0;
    }
  };

  const swapCurrencies = (): void => {
    [from, to] = [to, from];
    if (exchangeRate > 0) {
      exchangeRate = 1 / exchangeRate;
      convertedAmount = amount * exchangeRate;
    }
    loadPrice();
  };

  onMount(async () => {
    const params = new URLSearchParams(window.location.search);
    from = params.get("From") || from;
    to = params.get("To") || to;
    amount = parseFloat(params.get("Amount") || "1") || 1;
    await loadPrice();
  });
</script>

{#if isLoading}
  <ConverterSkeleton />
{:else}
  <div class="bg-white p-6 space-y-6">
    <div class="space-y-2">
      <h2 class="text-xl font-semibold text-gray-800">
        Crypto ↔ Fiat Converter
      </h2>
      <p class="text-gray-500 text-sm">
        Convert between your favorite cryptocurrencies and fiat currencies instantly.
      </p>
    </div>

    <!-- Currency Selection -->
    <div class="flex items-center justify-center space-x-3">
      <CurrencyDropdown
        options={cryptoCurrencies}
        bind:selected={from}
        onChange={handleFromChange}
      />

      <button
        on:click={swapCurrencies}
        class="p-2 rounded-full bg-gray-100 hover:bg-gray-200 transition"
        aria-label="Swap currencies"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="h-5 w-5 text-gray-600"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="2"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M17 10h4m0 0l-4-4m4 4l-4 4M7 14H3m0 0l4 4m-4-4l4-4"
          />
        </svg>
      </button>

      <CurrencyDropdown
        options={fiatCurrencies}
        bind:selected={to}
        onChange={handleToChange}
      />
    </div>

    <!-- Amount Input -->
    <div class="flex flex-col space-y-1 w-full">
      <label for="amount" class="text-sm font-medium text-gray-700">
        Amount ({from})
      </label>

      <div class="relative">
        <input
          id="amount"
          type="number"
          step="any"
          class="w-full border border-gray-300 rounded-lg px-3 py-2 text-gray-900 placeholder-gray-400 
                 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition
                 disabled:bg-gray-100 disabled:cursor-not-allowed"
          value={isNaN(amount) ? '' : amount}
          on:input={handleAmountChange}
          on:blur={handleAmountBlur}
          placeholder="Enter amount"
          aria-label="Amount"
        />
      </div>

      {#if amount < 0}
        <p class="text-sm text-red-500 mt-1">Amount cannot be negative.</p>
      {/if}
    </div>

    <!-- Instant Converted Value -->

    {#if errorMessage}
      <div class="text-center text-sm text-red-500 py-6 border border-dashed border-red-200 rounded-xl bg-red-50">
        {errorMessage}
      </div>
    {:else if prices.length > 0}
      <div class="space-y-4">
        <div>
          <p class="text-sm text-gray-500">1 {from} =</p>
          <h2 class="text-3xl font-bold text-gray-900">
            {convertedAmount === 0 ? exchangeRate : convertedAmount} {to}
          </h2>
        </div>

        <div class="text-sm text-gray-600 space-y-1">
          <p>1 {from} = {exchangeRate.toFixed(6)} {to}</p>
          <p>1 {to} = {(1 / exchangeRate).toFixed(6)} {from}</p>
        </div>

        <div class="bg-gray-50 text-gray-500 text-xs rounded-lg p-3 border border-gray-100">
          <p>
            We aggregate and weigh exchange rates from popular exchanges for this conversion.
            This is for informational purposes only.
          </p>
        </div>

        <div class="text-xs text-gray-400 border-t border-gray-100 pt-3">
          {from} to {to} conversion — Last updated {new Date().toLocaleString()} (local time)
        </div>
      </div>
    {/if}
  </div>
{/if}

<style>
  input::-webkit-outer-spin-button,
  input::-webkit-inner-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }
  input[type="number"] {
    -moz-appearance: textfield;
  }

  @media (max-width: 640px) {
    .text-lg {
      font-size: 1rem;
    }
  }
</style>
