<script lang="ts">
  import Header from "$lib/components/Header.svelte";
  import BottomNav from "$lib/components/BottomNav.svelte";
  import PriceTickerView from "$lib/components/charts/PriceTickerView.svelte";
  import LightConverter from "$lib/components/converter/LightConverter.svelte";
  import { goto } from "$app/navigation";

  export let data;

  const priceData = data.priceData as any;

  let base = data.base;
  let quote = data.quote;
  const currencies = data.currencies as any[];
  const baseCurrency = currencies.find((c) => c.code === base.toLowerCase());
  const quoteCurrency = currencies.find((c) => c.code === quote.toLowerCase());

  $: isLoading = data.isLoading as Boolean;

  const updatePage = () => {
    isLoading = true
    goto(`/charts/${base.toUpperCase()}-${quote.toUpperCase()}`, {
      keepFocus: true,
      noScroll: true,
    });
  };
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

  <div class="mt-10">
    <LightConverter
      rate={priceData.ticker_info.price.current}
      bind:base={base}
      bind:quote={quote}
      onBaseChange={updatePage}
      onQuoteChange={updatePage}
      cryptoList={data.cryptoCurrencyCodes}
      fiatList={data.fiatCurrencyCodes}
    />
  </div>
</div>

<br />
<br />
<br />
<br />

<BottomNav currentPage="/charts" />
