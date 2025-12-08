<script lang="ts">
  import Header from "$lib/components/layout/Header.svelte";
  import Breadcrumb from "$lib/components/layout/Breadcrumb.svelte";
  import BottomNav from "$lib/components/layout/BottomNav.svelte";
  import PriceTickerView from "$lib/components/charts/PriceTickerView.svelte";
  import LightConverter from "$lib/components/converter/LightConverter.svelte";
  import PriceHistory from "$lib/components/charts/PriceHistory.svelte";
  import PricePerformance from "$lib/components/charts/PricePerformance.svelte";
  import PriceMarketStat from "$lib/components/charts/PriceMarketStat.svelte";
  import ReadMore from "$lib/components/ReadMore.svelte";
  import FAQ from "$lib/components/FAQ.svelte";
  import { goto } from "$app/navigation";
  import { abbrNumber } from "$lib";
  import TradeCard from "$lib/components/prices/TradeCard.svelte";

  export let data;

  const priceData = data.priceData as any;
  const currencySymbols = data.currencySymbols as any;

  const getQuotedCurrenciesByCode = (currencies: any[], base: string) => {
    const currency = currencies.find(
      (item: any) => item.code.toLowerCase() === base.toLowerCase()
    );
    return currency ? currency.quoted_currencies || [] : [];
  };
  const getCurrencyCodes = (currencies: any[]) => {
    return currencies.map((item: any) => item.code.toUpperCase());
  };

  let base = data.base;
  let quote = data.quote;
  const currencies = data.currencies as any[];
  const cryptoCurrencies = currencies.filter(
    (currency: any) =>
      currency.type === "crypto" &&
      currency.is_active &&
      currency.quoted_currencies.length > 0
  );
  const cryptoCurrencyCodes = getCurrencyCodes(cryptoCurrencies);
  $: quotedCurrencies = getQuotedCurrenciesByCode(currencies, base);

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

  export const faqItems = [
    {
      question: `How can I buy ${baseCurrency?.name} (${base})?`,
      answer: `You can buy ${baseCurrency?.name} (${base}) on cryptocurrency exchanges, through peer-to-peer platforms, or via crypto ATMs that support it.`,
    },
    {
      question: `Can ${baseCurrency?.name} (${base}) be used for everyday payments?`,
      answer: `Some merchants and online platforms accept ${baseCurrency?.name} (${base}), but its adoption varies widely, so it may not be universally accepted yet.`,
    },
    {
      question: `How is the value of ${baseCurrency?.name} (${base}) determined?`,
      answer: `The price of ${baseCurrency?.name} (${base}) is driven by supply and demand on exchanges, market sentiment, adoption, and news affecting the crypto industry.`,
    },
    {
      question: `Can I exchange ${baseCurrency?.name} (${base}) for other cryptocurrencies or fiat?`,
      answer: `Yes, ${baseCurrency?.name} (${base}) can be traded for other cryptocurrencies or converted to fiat currencies on exchanges that support it.`,
    },
  ];

  const crumbs = [
    { link: "/", label: "Home" },
    { link: "/charts/USDT-NGN", label: "Charts" },
    { link: "/charts/USDT-NGN", label: `${base}/${quote}` },
  ];
</script>

<!-- <Header title="Price Chart" showLogo={false} /> -->

<div class="app-container p-5 space-y-8">
  <Breadcrumb items={crumbs} className="text-sm text-gray-700" />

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
      cryptoList={cryptoCurrencyCodes}
      fiatList={quotedCurrencies}
    />
  </div>

  <div class="space-y-4">
    <h3 class="text-xl font-bold">Price of {baseCurrency?.name} in {quote}</h3>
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

  <div>
    <TradeCard
      changers={data.changers}
      markets={data.markets}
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
    <h3 class="text-xl font-bold">What is {baseCurrency?.name} ({base})?</h3>
    <div class="text-gray-500">
      <ReadMore text={baseCurrency?.description} />
    </div>
  </div>

  <div class="space-y-3">
    <h3 class="text-xl font-bold">{baseCurrency?.name} ({base}) Resources</h3>
    <ul class="space-y-2">
      <li>
        <a href="/" class="inline-flex items-center text-primary gap-2">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            class="size-6 text-gray-600"
          >
            <path
              d="M21.721 12.752a9.711 9.711 0 0 0-.945-5.003 12.754 12.754 0 0 1-4.339 2.708 18.991 18.991 0 0 1-.214 4.772 17.165 17.165 0 0 0 5.498-2.477ZM14.634 15.55a17.324 17.324 0 0 0 .332-4.647c-.952.227-1.945.347-2.966.347-1.021 0-2.014-.12-2.966-.347a17.515 17.515 0 0 0 .332 4.647 17.385 17.385 0 0 0 5.268 0ZM9.772 17.119a18.963 18.963 0 0 0 4.456 0A17.182 17.182 0 0 1 12 21.724a17.18 17.18 0 0 1-2.228-4.605ZM7.777 15.23a18.87 18.87 0 0 1-.214-4.774 12.753 12.753 0 0 1-4.34-2.708 9.711 9.711 0 0 0-.944 5.004 17.165 17.165 0 0 0 5.498 2.477ZM21.356 14.752a9.765 9.765 0 0 1-7.478 6.817 18.64 18.64 0 0 0 1.988-4.718 18.627 18.627 0 0 0 5.49-2.098ZM2.644 14.752c1.682.971 3.53 1.688 5.49 2.099a18.64 18.64 0 0 0 1.988 4.718 9.765 9.765 0 0 1-7.478-6.816ZM13.878 2.43a9.755 9.755 0 0 1 6.116 3.986 11.267 11.267 0 0 1-3.746 2.504 18.63 18.63 0 0 0-2.37-6.49ZM12 2.276a17.152 17.152 0 0 1 2.805 7.121c-.897.23-1.837.353-2.805.353-.968 0-1.908-.122-2.805-.353A17.151 17.151 0 0 1 12 2.276ZM10.122 2.43a18.629 18.629 0 0 0-2.37 6.49 11.266 11.266 0 0 1-3.746-2.504 9.754 9.754 0 0 1 6.116-3.985Z"
            />
          </svg>

          Official {baseCurrency?.name} Website
        </a>
      </li>
      <li>
        <a href="/" class="inline-flex items-center text-primary gap-2">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke-width="1.5"
            stroke="currentColor"
            class="size-6 text-gray-600"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25"
            />
          </svg>
          Official Whitepaper
        </a>
      </li>
    </ul>
  </div>

  <div class="space-y-3">
    <FAQ
      {faqItems}
      title="Other Questions About {baseCurrency?.name} ({base})"
    />
  </div>
</div>

<br />
<br />
<br />
<br />

<BottomNav currentPage="/charts" />
