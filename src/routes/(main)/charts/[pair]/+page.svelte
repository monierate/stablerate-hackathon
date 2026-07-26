<script lang="ts">
  import Breadcrumb from "$lib/components/layout/Breadcrumb.svelte";
  import BottomNav from "$lib/components/layout/BottomNav.svelte";
  import ChartDefaultContent from "$lib/components/charts/ChartDefaultContent.svelte";
  import ChartChangerContent from "$lib/components/charts/ChartChangerContent.svelte";
  import { goto } from "$app/navigation";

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

  const crumbs = [
    { link: "/", label: "Home" },
    { link: "/charts", label: "Charts" },
    { link: `/charts/${base.toUpperCase()}-${quote.toUpperCase()}`, label: `${base}/${quote}` },
  ];
</script>

<!-- <Header title="Price Chart" showLogo={false} /> -->

<div class="app-container p-5 space-y-8">
  <Breadcrumb items={crumbs} className="text-sm text-gray-700" />

  {#if data.changer}
    <ChartChangerContent
      props={{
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
        updatePage,
        changer: data.changer,
      }}
    />
  {:else}
    <ChartDefaultContent
      props={{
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
        updatePage,
      }}
    />
  {/if}
</div>

<br />
<br />
<br />
<br />

<BottomNav currentPage="/charts" />
