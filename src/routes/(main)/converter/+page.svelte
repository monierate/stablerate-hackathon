<script lang="ts">
  import Header from "$lib/components/layout/Header.svelte";
  import Converter from "$lib/components/converter/Converter.svelte";
  import BottomNav from "$lib/components/layout/BottomNav.svelte";

  export let data;
  const cryptoCurrencyCodes = data.cryptoCurrencyCodes as string[];
  const fiatCurrencyCodes = data.fiatCurrencyCodes as string[];
  const rate = data.rate as number;
  const from = data.from as string;
  const to = data.to as string;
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

<Header showLogo={false} title="Convert" />

<div class="app-container p-4 space-y-6">
  <Converter
    {rate}
    base={from}
    quote={to}
    {cryptoCurrencyCodes}
    {fiatCurrencyCodes}
  />
</div>

<br /><br /><br />
<BottomNav currentPage="/converter" />
