<script lang="ts">
  import Header from "$lib/components/Header.svelte";
  import Converter from "$lib/components/converter/Converter.svelte";

  export let data;
  const fiatCurrencyCodes = data.fiatCurrencyCodes as string[];
  const cryptoCurrencyCodes = data.cryptoCurrencyCodes as string[];
</script>

<Header showLogo={false} allowBack={true} title="Converter" />

<div class="app-container p-6 space-y-6">
  <div class="space-y-2">
    <!-- <h2 class="text-xl font-bold text-gray-800">
      Converter
    </h2> -->
    <p class="text-gray-500 text-sm">
      Convert between your favorite cryptocurrencies and fiat currencies
      instantly.
    </p>
  </div>

  <div>
    <Converter fiatCurrencies={fiatCurrencyCodes} cryptoCurrencies={cryptoCurrencyCodes}/>
  </div>
</div>
