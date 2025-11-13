<script lang="ts">
  import Filters from "$lib/components/Filters.svelte";
  import RateCard from "$lib/components/ProviderCard.svelte";
  import HomeSkeleton from "$lib/components/skeleton/HomeSkeleton.svelte";
  import RatesSkeleton from "$lib/components/skeleton/RatesSkeleton.svelte";
  import ExchangeCard from "$lib/components/ExchangeCard.svelte";
  import db from "$lib/db";
  import { onMount, onDestroy } from "svelte";
  import Header from "$lib/components/Header.svelte";
  import Footer from "$lib/components/Footer.svelte";
  import MarketStat from "$lib/components/MarketStat.svelte";
  import MarketStateSkeleton from "$lib/components/skeleton/MarketStateSkeleton.svelte";
  import { useInactivity } from "$lib/useInactivity";
  import {
    getAllChangers,
    getHistoricalPrices,
    getMarkets,
  } from "$lib/services/calls";
  import RefreshNotice from "$lib/components/RefreshNotice.svelte";
  import BottomNav from "$lib/components/BottomNav.svelte";
    import { RampType } from "$lib/constant";

  export let data: any;

  const currencySymbols = data.currencySymbols;
  let currencies = data.currencies || [];
  let prices = data.prices;
  let tickerInfo = data?.historical.ticker_info;
  let changers = data.changers || [];
  let markets = data?.markets.rates || [];

  let isDataLoading: boolean = true;
  let isRatesLoading: boolean = false;
  let isMarketSateLoading: boolean = false;
  let filter: string = RampType.Onramp;
  let rates: any[] = [];

  const cryptoCurrencies = currencies.filter(
    (currency: any) =>
      currency.type === "crypto" &&
      currency.is_active &&
      currency.quoted_currencies.length > 0
  );

  const getCurrencyCodes = (currencies: any[]) => {
    return currencies.map((item: any) => item.code.toUpperCase());
  };

  const getQuotedCurrenciesByCode = (currencies: any[], base: string) => {
    const currency = currencies.find(
      (item: any) => item.code.toLowerCase() === base.toLowerCase()
    );
    return currency ? currency.quoted_currencies || [] : [];
  };

  const getMarketData = (base: string) => {
    const currency = currencies.find(
      (c: any) => c.code?.toLowerCase() === base.toLowerCase()
    );
    return currency?.market_data_in_usd ?? null;
  };

  const getPeggedTo = (currencyCode: string) => {
    const currency = currencies.find(
      (c: any) => c.code?.toLowerCase() === currencyCode.toLowerCase()
    );
    return currency?.pegged_to[0] || "USD";
  };

  const cryptoCurrencyCodes = getCurrencyCodes(cryptoCurrencies);
  $: quotedCurrencies = getQuotedCurrenciesByCode(cryptoCurrencies, base);
  $: base = cryptoCurrencyCodes[0] || "USDT";
  $: quote = quotedCurrencies[0] || "NGN";
  $: marketData = getMarketData(base);
  $: peggedTo = getPeggedTo(base);
  let quotedRate: number;

  // Filter changers
  const filterChangers = () => {
    return changers.filter((changer: any) => {
      if (!changer.is_active) return false;
      return true;
    });
  };

  // Filter changers by ramp type
  const filterChangersByRamp = (changers: any[]) => {
    return changers.filter((changer: any) => {
      // if (filter === "offramp")
      //   return (
      //     changer?.changer_tags.includes("offramp") && changer.pair.sell > 0
      //   );
      if (filter === RampType.Offramp) return changer.pair.sell > 0;
      if (filter === RampType.Onramp) return changer.pair.buy > 0;
      return true;
    });
  };

  // Filter changers by trading pair
  const filterChangersByPair = (filteredChangers: any[]) => {
    const pairKey = `${base}${quote}`.toLowerCase();
    return filteredChangers.filter((changer: any) => {
      const pairs = changer.pairs || {};
      return Object.keys(pairs).some((key) => key.toLowerCase() === pairKey);
    });
  };

  // Extract and attach only the matching pair
  const getChangersWithPair = (changers: any[], rates: any[]) => {
    return changers
      .map((changer) => {
        const matchingRate = rates.find((rate) => rate.code === changer.code);

        if (!matchingRate) return null; // skip if no match

        // merge changer + rate under "pair"
        return {
          ...changer,
          pair: matchingRate,
        };
      })
      .filter((item) => item !== null); // remove null ones
  };

  // Main orchestrator — uses all global vars and sets global `rates`
  const filterRates = () => {
    // Step 1: Filter by ramp type
    const rampFiltered = filterChangers();

    // Step 2: Filter by trading pair
    const pairFiltered = filterChangersByPair(rampFiltered);

    // Step 3: Attach pair info
    const changersWithPair = getChangersWithPair(pairFiltered, markets);

    const changers = filterChangersByRamp(changersWithPair);

    // Step 4: Map and assign globally to `rates`
    rates = changers.map((changer: any) => ({
      provider: changer.name,
      rate: (filter === RampType.Onramp ? changer.pair.buy : changer.pair.sell) || 0,
      logo: `/icons/${changer.icon}`,
      changePct: changer.pair?.price_change_percent_1hr || 0,
      pair: `${base}/${quote}`,
      url: changer.link,
      currencySymbol: currencySymbols[quote] || quote,
    }));

    rates.sort((a: any, b: any) =>
      filter === RampType.Offramp ? b.rate - a.rate : a.rate - b.rate
    );
  };

  $: {
    try {
      if (filter && markets) filterRates();
    } catch (error) {
      console.error("Error filtering rates:", error);
      rates = [];
    }
  }

  const fetchOfflineData = async () => {
    try {
      console.log("Offline: Fetching data from IndexedDB");
      const currenciesFromDb = await db.get("currencies");
      const changersFromDb = await db.get("changers");
      if (currenciesFromDb && !data.currencies) {
        data.currencies = currenciesFromDb;
      }
      if (changersFromDb && !data.changers) {
        data.changers = changersFromDb;
      }
    } catch (e) {
      console.error("Error fetching data from IndexedDB:", e);
    }
  };

  const changeBaseCurrency = async (newBase: string) => {
    base = newBase;
    getFetchMarkets();
  };
  const changeQuoteCurrency = async (newQuote: string) => {
    quote = newQuote;
    getFetchMarkets();
  };

  const getFetchMarkets = async () => {
    try {
      isRatesLoading = true;
      markets = [];
      const offlineKey = `markets-${base}-${quote}`;
      const offlineMarkets = await db.get(offlineKey);
      if (offlineMarkets) {
        markets = offlineMarkets;
        isRatesLoading = false;
      }
      let data = await getMarkets(fetch, base, quote);
      if (data && data.rates) {
        markets = data.rates;
        db.set(offlineKey, data.rates);
      }
    } catch (e) {
      console.log(e);
    } finally {
      isRatesLoading = false;
    }
  };

  const refreshData = async () => {
    isDataLoading = true;
    window.location.reload();
    // try {
    //   isDataLoading = true;
    //   const changersData = await getAllChangers(fetch);
    //   if (changersData && changersData.result.length > 0) {
    //     changers = changersData.result;
    //   }
    // } catch (error) {
    //   console.error("Error fetching changers data:", error);
    // }

    // try {
    //   const pricesData = await getHistoricalPrices(fetch, base, quote);
    //   if (pricesData && pricesData.length > 0) {
    //     prices = pricesData;
    //   }
    // } catch (error) {
    //   console.error("Error fetching prices data:", error);
    // } finally {
    //   isDataLoading = false;
    // }
    // console.log("Data refreshed");
  };

  const { start, stop } = useInactivity(5, refreshData);

  onMount(async () => {
    isDataLoading = false;
    fetchOfflineData();
    start();
  });
  onDestroy(stop);
</script>

<svelte:head>
  <title>Stablecoin Price Tracker | Stablerate App</title>
  <meta
    name="title"
    content="Stablecoin Prices, Converter and Market Capitalisation."
  />
  <meta
    name="description"
    content="Real stablecoin prices and converter listed by exchanges. Free access to current and historic price data for USDT , USDC, and cNGN."
  />
  <meta
    name="og:title"
    content="Stablecoin Prices, Converter and Market Capitalisation."
  />
  <meta
    name="og:description"
    content="Real stablecoin prices and converter listed by exchanges. Free access to current and historic price data for USDT, USDC, and cNGN."
  />
  <meta property="og:url" content="stablerate.co" />
  <meta
    property="og:image"
    content="https://stablerate.co/og-images/home.jpg"
  />
</svelte:head>

<Header showLogo={true} />

{#if isDataLoading}
  <HomeSkeleton />
{:else}
  <div class="min-h-screen flex items-start justify-center pb-6 pt-4">
    <div class="app-container">
      <div class="space-y-2 w-full mb-2">
        {#if isMarketSateLoading}
          <MarketStateSkeleton />
        {:else if marketData && quotedRate > 0}
          <MarketStat
            {marketData}
            {quotedRate}
            quoteSymbol={currencySymbols[quote.toUpperCase()] ||
              quote.toUpperCase()}
            peggedTo={currencySymbols[peggedTo.toUpperCase()] ||
              peggedTo.toUpperCase()}
            priceChange={tickerInfo.price_change_percent_24hr}
          />
        {/if}
      </div>

      <div class="p-3 mb-4">
        <ExchangeCard
          {prices}
          from={base}
          to={quote}
          onFromChange={(c) => changeBaseCurrency(c)}
          onToChange={(c) => changeQuoteCurrency(c)}
          cryptoCurrencies={cryptoCurrencyCodes}
          fiatCurrencies={quotedCurrencies}
          bind:exchangePrice={quotedRate}
          bind:isLoading={isMarketSateLoading}
          bind:priceChange={tickerInfo.price_change_percent_24hr}
        />
      </div>

      <Filters
        bind:selectedFilter={filter}
        onFilterChange={(f) => (filter = f)}
      />

      <div class="border-t border-gray-50/10"></div>

      {#if isRatesLoading}
        <RatesSkeleton />
      {:else if rates.length === 0}
        <div class="px-4 py-16 text-center text-gray-500">
          No rates available for the selected options.
        </div>
      {:else}
        <div class="px-4 py-4 space-y-3">
          {#each rates as r}
            <RateCard rate={r} />
          {/each}
        </div>
      {/if}
    </div>
  </div>

  <RefreshNotice onClick={refreshData} />

  <Footer
    {marketData}
    rate={quotedRate}
    base={base.toUpperCase()}
    quoteSymbol={currencySymbols[quote.toUpperCase()] || quote.toUpperCase()}
    baseSymbol={currencySymbols[base.toUpperCase()] || base.toUpperCase()}
  />
{/if}

<br />
<br />
<br />

<BottomNav />
