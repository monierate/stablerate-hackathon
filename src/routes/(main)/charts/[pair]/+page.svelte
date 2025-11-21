<script lang="ts">
  import Header from "$lib/components/Header.svelte";
  import BottomNav from "$lib/components/BottomNav.svelte";
  import PriceTickerView from "$lib/components/charts/PriceTickerView.svelte";
  import LightConverter from "$lib/components/converter/LightConverter.svelte";
  import { goto } from "$app/navigation";
  import { abbrNumber } from "$lib";
  import PriceHistory from "$lib/components/charts/PriceHistory.svelte";
  import PricePerformance from "$lib/components/charts/PricePerformance.svelte";
  import PriceMarketStat from "$lib/components/charts/PriceMarketStat.svelte";
  import ReadMore from "$lib/components/ReadMore.svelte";

  export let data;

  const priceData = data.priceData as any;
  const currencySymbols = data.currencySymbols as any;

  let base = data.base;
  let quote = data.quote;
  const currencies = data.currencies as any[];
  const baseCurrency = currencies.find((c) => c.code === base.toLowerCase());
  const quoteCurrency = currencies.find((c) => c.code === quote.toLowerCase());
  const baseSymbol = currencySymbols[base.toUpperCase()] || base.toUpperCase();
  const quoteSymbol =
    currencySymbols[quote.toUpperCase()] || quote.toUpperCase();
  const marketData = baseCurrency?.market_data_in_usd;
  const rate = priceData.ticker_info.price.current;

  $: isLoading = data.isLoading as Boolean;

  const updatePage = () => {
    isLoading = true;
    goto(`/charts/${base.toUpperCase()}-${quote.toUpperCase()}`, {
      keepFocus: true,
      noScroll: true,
    });
  };
</script>

<Header title="Price Chart" showLogo={false} />

<div class="app-container p-5 space-y-8">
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

  <div class="mt-10">
    <LightConverter
      rate={priceData.ticker_info.price.current}
      bind:base
      bind:quote
      onBaseChange={updatePage}
      onQuoteChange={updatePage}
      cryptoList={data.cryptoCurrencyCodes}
      fiatList={data.fiatCurrencyCodes}
    />
  </div>

  <div class="space-y-4">
    <h3 class="text-xl font-bold">Price of {baseCurrency?.name} Today</h3>
    <p class="text-gray-500">
      The live price of {baseCurrency?.name} is {quoteSymbol}{rate} per ({base} /
      {quote}) with a current market cap of {abbrNumber(
        (marketData.market_cap || 0) * rate,
        quoteSymbol
      )}. 24-hour trading volume is {abbrNumber(
        (marketData.volume_24h || 0) * rate,
        quoteSymbol
      )}. {base} to {quote} price is updated in real-time. {baseCurrency?.name} is
      {marketData.price_change_24h.toFixed(2)}% {marketData.price_change_24h > 0
        ? "increase"
        : "decrease"} in the last 24 hours.
    </p>
  </div>

  <div class="space-y-3">
    <PriceHistory tickerInfo={priceData} {quote} {quoteSymbol} {base} />
  </div>

  <div class="space-y-3">
    <PricePerformance tickerInfo={priceData} {quote} {quoteSymbol} {base} />
  </div>

  <div class="space-y-3">
    <PriceMarketStat {marketData} {quote} {quoteSymbol} {base} {rate} />
  </div>

  <div class="space-y-3">
    <h3 class="text-xl font-bold">What is {baseCurrency?.name} ({base})?</h3>
    <p class="text-gray-500">
      <ReadMore text={baseCurrency?.description} />
    </p>
  </div>
</div>

<br />
<br />
<br />
<br />

<BottomNav currentPage="/charts" />
