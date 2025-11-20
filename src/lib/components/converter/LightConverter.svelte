<script lang="ts">
  import { getQuote } from "$lib/services/calls";
  import { browser } from "$app/environment";
  import MiniCurrencyDropdown from "../MiniCurrencyDropdown.svelte";
  import { NumberFormatter } from "$lib/numberFormatter";

  export let cryptoList = ["USDT"];
  export let fiatList = ["NGN"];

  export let base = "USDT";
  export let quote = "NGN";
  export let rate = 1500;

  export let allowInternalRateUpdate: boolean = false;
  export let onQuoteChange: (currency: string) => void = () => {};
  export let onBaseChange: (currency: string) => void = () => {};

  const buyAmount: any = new NumberFormatter();
  const spendAmount: any = new NumberFormatter();
  let isFetching: boolean = false;

  const fetchRate = async () => {
    if (!browser) return;
    try {
      isFetching = true;
      const res = await getQuote(fetch, base, quote);
      if (res && typeof res.rate === "number") rate = res.rate;
    } catch (e) {
      console.error("Rate fetch error:", e);
    } finally {
      isFetching = false;
    }
  };

  const updateFromBuy = () => {
    const num = parseFloat(buyAmount.raw || "0");
    spendAmount.handler = (num * rate).toString();
  };

  const updateFromSpend = () => {
    const num = parseFloat(spendAmount.raw || "0");
    buyAmount.handler = (num / rate).toFixed(6);
  };

  const updateBase = (currency: string) => {
    onBaseChange(currency);
    if (allowInternalRateUpdate) {
      fetchRate();
    }
  };

  const updateQuote = (currency: string) => {
    onQuoteChange(currency);
    if (allowInternalRateUpdate) {
      fetchRate();
    }
  };
</script>

<!-- CARD -->
<div
  class="w-[360px] mx-auto bg-white border border-gray-200 shadow-md rounded-xl p-5 space-y-5"
>
  <!-- TABS -->
  <!-- <div class="flex gap-6 border-b border-gray-200 pb-3">
    <button class="text-black font-semibold border-b-2 border-yellow-400 pb-1"
      >Buy</button
    >
    <button class="text-gray-500 pb-1 hover:text-black">Trade</button>
  </div> -->

  <!-- YOU BUY -->
  <div class="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-2">
    <div class="flex justify-between items-center">
      <span class="text-gray-700 text-sm font-medium">You Buy</span>

      <div class="flex items-center gap-2 bg-gray-100 rounded-full p-2">
        <MiniCurrencyDropdown
          bind:selected={base}
          onSelect={updateBase}
          options={cryptoList}
        />
      </div>
    </div>

    <!-- Input -->
    <input
      type="text"
      placeholder="0"
      bind:value={buyAmount.handler}
      on:input={updateFromBuy}
      class="w-full bg-transparent text-2xl font-semibold focus:outline-none"
       bind:this={buyAmount.inputElement}
    />
  </div>

  <!-- RATE -->
  <div class="text-center text-gray-500 text-sm">
    1 {base} = {rate.toLocaleString()}
    {quote}
    {#if isFetching}
      <span class="ml-1 text-xs text-gray-400">(updating…)</span>
    {/if}
  </div>

  <!-- YOU SPEND -->
  <div class="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-2">
    <div class="flex justify-between items-center">
      <span class="text-gray-700 text-sm font-medium">You Spend</span>

      <div class="flex items-center gap-2 bg-gray-100 rounded-full p-2">
        <MiniCurrencyDropdown
          bind:selected={quote}
          onSelect={updateQuote}
          options={fiatList}
        />
      </div>
    </div>

    <!-- Input -->
    <input
      type="text"
      placeholder="10 – 50,000"
      bind:value={spendAmount.handler}
      on:input={updateFromSpend}
      class="w-full bg-transparent text-2xl font-semibold focus:outline-none"
      bind:this={spendAmount.inputElement}
    />
  </div>

  <!-- Action -->
  <button class="w-full button disabled:opacity-50 disabled:cursor-not-allowed">
    Buy {base}
  </button>
</div>
