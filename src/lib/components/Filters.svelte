<script lang="ts">
  import { onMount } from "svelte";

  export let selectedFilter: string = "offramp";
  export let onFilterChange: (f: typeof selectedFilter) => void;

  export let selectedCurrency: string = "USDT";
  export let onCurrencyChange: (c: typeof selectedCurrency) => void;
  export let currencies = ["USDT", "USDC", "BTC"];

  let scrollContainer: HTMLDivElement;
  let canScrollLeft = false;
  let canScrollRight = false;

  const sortCurrencies = (currencies: string[]) => {
    const order = ["USDT", "USDC"];
    return currencies.sort((a, b) => {
      const aIndex = order.indexOf(a);
      const bIndex = order.indexOf(b);
      if (aIndex === -1 && bIndex === -1) return 0;
      if (aIndex === -1) return 1;
      if (bIndex === -1) return -1;
      return aIndex - bIndex;
    });
  };

  const checkScrollButtons = () => {
    if (!scrollContainer) return;
    canScrollLeft = scrollContainer.scrollLeft > 0;
    canScrollRight =
      scrollContainer.scrollLeft + scrollContainer.clientWidth <
      scrollContainer.scrollWidth - 1;
  };

  const scrollByAmount = (amount: number) => {
    scrollContainer.scrollBy({ left: amount, behavior: "smooth" });
  };

  onMount(() => {
    checkScrollButtons();
    const observer = new ResizeObserver(checkScrollButtons);
    observer.observe(scrollContainer);
    scrollContainer.addEventListener("scroll", checkScrollButtons);
    return () => {
      observer.disconnect();
      scrollContainer.removeEventListener("scroll", checkScrollButtons);
    };
  });
</script>

<div class="px-4 pb-3 space-y-4">
  <div class="relative inline-flex items-center">
    <!-- Left Scroll Button -->
    {#if canScrollLeft}
      <button
        class="scroll-btn left-1"
        on:click={() => scrollByAmount(-120)}
        aria-label="Scroll left"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke-width="2"
          stroke="currentColor"
          class="w-5 h-5"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M15 19l-7-7 7-7"
          />
        </svg>
      </button>
    {/if}

    <!-- Scrollable container -->
    <div
      bind:this={scrollContainer}
      class="inline-flex items-center gap-1 overflow-x-auto bg-gray-100 rounded-full scroll-smooth scrollbar-hide w-full"
      style="scrollbar-width: none;"
    >
      {#each sortCurrencies(currencies) as c}
        <button
          class={`px-3 py-1.5 font-semibold rounded-full cursor-pointer ${
            selectedCurrency === c ? "text-white bg-primary" : "text-gray-600"
          } whitespace-nowrap`}
          on:click={() => onCurrencyChange(c as any)}
        >
          {c}
        </button>
      {/each}
    </div>

    <!-- Right Scroll Button -->
    {#if canScrollRight}
      <button
        class="scroll-btn right-1"
        on:click={() => scrollByAmount(120)}
        aria-label="Scroll right"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke-width="2"
          stroke="currentColor"
          class="w-5 h-5"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M9 5l7 7-7 7"
          />
        </svg>
      </button>
    {/if}
  </div>

  <div class="flex items-center gap-2">
    {#each [{key: "On-ramp", value: "onramp"}, {key: "Off-ramp", value: "offramp"}] as f}
      <button
        class={`px-3 py-1.5 rounded-full font-medium transition border cursor-pointer ${
          selectedFilter.toLowerCase() === f.value.toLowerCase()
            ? "bg-primary text-white"
            : "bg-gray-100 text-gray-800 border-gray-300 hover:bg-gray-200"
        }`}
        on:click={() => onFilterChange(f.value as any)}
      >
        {f.value === selectedFilter ? "✓" : ""}
        {f.key}
      </button>
    {/each}
  </div>
</div>

<style>
  @reference "tailwindcss";

  .scrollbar-hide::-webkit-scrollbar {
    display: none;
  }
  .scrollbar-hide {
    -ms-overflow-style: none;
    scrollbar-width: none;
  }

  .scroll-btn {
    @apply absolute top-1/2 -translate-y-1/2 z-10 
         flex items-center justify-center w-8 h-8 
         rounded-full bg-white/80 backdrop-blur-sm 
         border border-gray-200 text-gray-600 
         shadow-sm transition duration-200 
         hover:bg-white hover:shadow-md hover:scale-105 
         active:scale-95;
  }
</style>
