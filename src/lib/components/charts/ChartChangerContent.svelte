<script lang="ts">
  import PriceTickerView from "$lib/components/charts/PriceTickerView.svelte";
  import LightConverter from "$lib/components/converter/LightConverter.svelte";
  import PriceHistory from "$lib/components/charts/PriceHistory.svelte";
  import PricePerformance from "$lib/components/charts/PricePerformance.svelte";
  import PriceMarketStat from "$lib/components/charts/PriceMarketStat.svelte";
  import ReadMore from "$lib/components/ReadMore.svelte";
  import FAQ from "$lib/components/FAQ.svelte";
  import { abbrNumber } from "$lib";
  import TradeCard from "$lib/components/prices/TradeCard.svelte";

  export let props: {
    data: any;
    priceData: any;
    currencySymbols: any;
    base: string;
    quote: string;
    cryptoCurrencyCodes: any[];
    quotedCurrencies: any[];
    baseCurrency: any;
    quoteSymbol: string;
    marketData: any;
    rate: number;
    changer: any; // changer data
    updatePage: () => void;
  };

  let {
    data,
    priceData,
    currencySymbols,
    base,
    quote,
    cryptoCurrencyCodes,
    quotedCurrencies,
    baseCurrency,
    quoteSymbol,
    marketData,
    rate,
    changer,
    updatePage,
  } = props;

  export const faqItems = [
    {
      question: `How can I use ${changer?.name}?`,
      answer: `${changer?.name} is a stablecoin offramp platform.`,
    },
    {
      question: `Is ${changer?.name} still active?`,
      answer: `${changer?.is_active ? "Yes, it is active." : "No, it has been closed."}`,
    },
  ];
</script>

<div class="mb-3 flex items-center">
  <img
    src={`/icons/${changer?.icon}`}
    alt="{changer?.name} icon"
    class="inline w-8 h-8 mr-2"
  />
  <span class="text-2xl font-bold">
    {changer?.name} ({changer?.code})
  </span>
</div>

<PriceTickerView
  data={priceData?.prices}
  tickerInfo={priceData?.ticker_info}
  {currencySymbols}
  {base}
  {quote}
  baseName={baseCurrency?.name || base.toUpperCase()}
/>

<div class="mt-10">
  <LightConverter
    rate={priceData?.ticker_info?.price?.current}
    bind:base
    bind:quote
    onBaseChange={updatePage}
    onQuoteChange={updatePage}
    cryptoList={cryptoCurrencyCodes}
    fiatList={quotedCurrencies}
  />
</div>

<div class="space-y-4">
  <h3 class="text-xl font-bold">Price of {base} on {changer?.name}</h3>
  <p class="text-gray-500">
    The live price of {base} on {changer?.name} is {quoteSymbol}{rate} per ({base}
    / {quote}) with a current market cap of {abbrNumber(
      (marketData?.market_cap || 0) * rate,
      quoteSymbol
    )}. 24-hour trading volume is {abbrNumber(
      (marketData?.volume_24h || 0) * rate,
      quoteSymbol
    )}. {base} to {quote} price is updated in real-time. {base} is {marketData?.price_change_24h.toFixed(
      2
    )}% {marketData?.price_change_24h > 0 ? "increase" : "decrease"} in the last
    24 hours.
  </p>
</div>

<div>
  <TradeCard
    changers={data?.changers}
    markets={data?.markets}
    {base}
    {quote}
    {currencySymbols}
  />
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
  <h3 class="text-xl font-bold">What is {changer?.name} ({changer?.code})?</h3>
  <div class="text-gray-500">
    <ReadMore text={changer?.bio || changer?.about} />
  </div>
</div>

<div class="space-y-3">
  <h3 class="text-xl font-bold">{changer?.name} ({changer?.code}) Resources</h3>
  <ul class="space-y-2">
    {#if changer?.link}
      <li>
        <a
          href={changer?.link}
          target="_blank"
          class="inline-flex items-center text-primary gap-2"
        >
          Official {changer?.name} Website
        </a>
      </li>
    {/if}
    {#if changer?.links?.length}
      {#each changer.links as resource}
        <li>
          <a
            href={resource.url}
            target="_blank"
            class="inline-flex items-center text-primary gap-2"
          >
            {resource.name}
          </a>
        </li>
      {/each}
    {/if}
  </ul>
</div>

<div class="space-y-3">
  <FAQ
    {faqItems}
    title="Other Questions About {changer?.name} ({changer?.code})"
  />
</div>
