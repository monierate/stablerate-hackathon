<script lang="ts">
  import Header from "$lib/components/Header.svelte";
  import Converter from "$lib/components/converter/Converter.svelte";
  import BottomNav from "$lib/components/BottomNav.svelte";

  export let data;
  const cryptoCurrencyCodes = data.cryptoCurrencyCodes as string[];
  const fiatCurrencyCodes = data.fiatCurrencyCodes as string[];
  const rate = data.rate as number;
  const from = data.from as string;
  const to = data.to as string;
</script>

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
