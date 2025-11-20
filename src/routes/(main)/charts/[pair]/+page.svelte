<script lang="ts">
  import Header from "$lib/components/Header.svelte";
  import BottomNav from "$lib/components/BottomNav.svelte";
  import PriceTickerView from "$lib/components/charts/PriceTickerView.svelte";

  export let data;

  const priceData = data.priceData as any;

  const base = data.base;
  const quote = data.quote;
  const currencies = data.currencies as any[];
  const baseCurrency = currencies.find((c) => c.code === base.toLowerCase());
  const quoteCurrency = currencies.find((c) => c.code === quote.toLowerCase());
</script>

<Header title="Price Chart" showLogo={false} />

<div class="app-container p-5">
  <div class="mb-3 flex items-center">
    <san>
      <img
        src={`/icons/currencies/${base.toLowerCase()}.png`}
        alt="{base} icon"
        class="inline w-8 h-8 mr-2"
      />
    </san>
    <span class="text-2xl font-bold">
      {baseCurrency?.name || base.toUpperCase()} ({base.toUpperCase()})
    </span>
  </div>
  <PriceTickerView
    data={priceData.prices}
    tickerInfo={priceData.ticker_info}
    currencySymbols={data.currencySymbols}
    {base}
    {quote}
    baseName={baseCurrency?.name || base.toUpperCase()}
  />
</div>

<BottomNav currentPage="/charts" />
