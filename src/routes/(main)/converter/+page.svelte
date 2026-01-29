<script lang="ts">
  import Header from "$lib/components/layout/Header.svelte";
  import Converter from "$lib/components/converter/Converter.svelte";
  import BottomNav from "$lib/components/layout/BottomNav.svelte";
  import Breadcrumb from "$lib/components/layout/Breadcrumb.svelte";
  import { getQuote } from "$lib/services/calls";
  import { userCountry } from "$lib/client/userCountry.store";
  import { onMount } from "svelte";

  export let data;
  const currencies = data.currencies as any[];
  let rate = data.rate as number;
  let from = data.from as string;
  let to = data.to as string;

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

  const cryptoCurrencyCodes = getCurrencyCodes(cryptoCurrencies);
  $: fiatCurrencyCodes = getQuotedCurrenciesByCode(cryptoCurrencies, from);

  const fetchRate = async () => {
    try {
      const quote = await getQuote(fetch, from, to);
      rate = quote?.rate || 0;
    } catch (error) {
      console.error("Error fetching quote:", error);
    }
  };
  const setQuoteFromUserCountry = (
    $userCountry: string | null,
    data: {
      userCountry?: string | null;
      countryCodeToCurrency: Record<string, string>;
    }
  ) => {
    try {
      // Do nothing if from already exists or userCountry already detected
      if (from || data.userCountry) return;

      if ($userCountry) {
        const code = $userCountry.toUpperCase();

        // Lookup currency
        const userCurrency = data.countryCodeToCurrency[code];

        if (userCurrency) {
          from = userCurrency;
          console.log("Quote set from user country:", code, "→", from);
        } else {
          console.warn(`No currency mapping found for country code: ${code}`);
        }
      }
    } catch (error) {
      console.error("Error setting quote from user country:", error);
    }
  };

  const crumbs = [
    { link: "/", label: "Home" },
    { link: "/converter", label: "Convert" },
  ];

  onMount(async () => {
    setQuoteFromUserCountry($userCountry, data);
  });
</script>

<svelte:head>
  <title
    >Convert {from} to {to} Instantly | Accurate {from}-{to} Exchange Rate | Stablerate</title
  >
  <meta
    name="og:title"
    content="Convert {from} to {to} | Accurate {from}-{to} Exchange Rate | Stablerate"
  />
  <meta
    name="description"
    content="Easily convert {from} to {to} with real-time, accurate exchange rate. Get fast and reliable currency conversions anytime."
  />
  <meta
    name="og:description"
    content="Instantly convert {from} to {to} with live, reliable exchange rates. Stablerate gives you the most accurate currency conversion data in real time."
  />
  <meta property="og:url" content="stablerate.co" />
  <meta
    property="og:image"
    content="https://stablerate.co/og-images/converter.jpg"
  />
</svelte:head>

<!-- <Header showLogo={false} title="Convert" /> -->

<div class="app-container p-4 space-y-6">
  <Breadcrumb items={crumbs} className="text-sm text-gray-700" />

  <h2 class="font-bold text-2xl">Convert</h2>
  <p class="text-gray-600">
    Convert {from} to {to} instantly with our real-time exchange rates.
  </p>

  <Converter
    bind:rate
    bind:base={from}
    bind:quote={to}
    {cryptoCurrencyCodes}
    {fiatCurrencyCodes}
    currencySymbols={data.currencySymbols as any}
    onBaseCurrencyChange={fetchRate}
    onQuoteCurrencyChange={fetchRate}
  />
</div>

<br /><br /><br />
<br /><br /><br />
<BottomNav currentPage="/converter" />
