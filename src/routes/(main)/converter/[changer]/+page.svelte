<script lang="ts">
  import BottomNav from "$lib/components/layout/BottomNav.svelte";
  import Breadcrumb from "$lib/components/layout/Breadcrumb.svelte";
  import Converter from "$lib/components/converter/Converter.svelte";

  import { setQueryParam } from "$lib/url";
  import { loadImage } from "$lib/loadImage";

  interface Market {
    code: string;
    buy?: number;
    sell?: number;
    last_updated: string;
  }
  interface Changer {
    name: string;
    // icon is the filename Monierate records; icon_url resolves it against the
    // Monierate icon CDN and is the one to render.
    icon: string;
    icon_url: string;
    bio?: string;
    link?: string;
    is_active: boolean;
    code: string;
  }

  export let data;

  // --- incoming data ---
  const { changerCode, changer, fiatCurrencyCodes, cryptoCurrencyCodes } =
    data as {
      changerCode: string;
      changer: Changer;
      fiatCurrencyCodes: string[];
      cryptoCurrencyCodes: string[];
    };

  $: from = data.from as string;
  $: to = data.to as string;
  $: amount = data.amount as number;
  $: market = data.market as Market;
  $: isLoading = data.isLoading as boolean;
  $: unsupportedCurrency = data.unsupportedCurrency as boolean;

  $: rate = (market?.buy as number) > 0 ? market?.buy : (market?.sell ?? 0);

  const onFromChange = (value: string) => {
    isLoading = true;
    setQueryParam("From", value);
  };
  const onToChange = (value: string) => {
    isLoading = true;
    setQueryParam("To", value);
  };

  const getQuotedCurrenciesByCode = (currencies: any[], base: string) => {
    const currency = currencies.find(
      (item: any) => item.code.toLowerCase() === base.toLowerCase()
    );
    return currency ? currency.quoted_currencies || [] : [];
  };
  $: fiatCurrencies = getQuotedCurrenciesByCode(data.currencies, from);

  const crumbs = [
    { link: "/", label: "Home" },
    { link: "/converter", label: "Convert" },
    { link: `/converter/${changerCode}`, label: changer.name },
  ];
</script>

<svelte:head>
  <title>
    Convert {from} to {to} on {changer.name} | Stablerate
  </title>
  <meta
    name="description"
    content="Convert {from} to {to} on {changer.name} using real stablecoin prices."
  />
</svelte:head>

<div class="app-container p-4 space-y-6 pb-32">
  <!-- BREADCRUMB -->
  <Breadcrumb items={crumbs} className="text-sm text-gray-700" />

  {#if unsupportedCurrency}
    <div class="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
      <strong>Unsupported Currency Pair:</strong>
      <p class="mt-2">
        Unfortunately, {changer.name} does not support the selected pairs.
      </p>
    </div>
  {/if}

  <!-- PAGE HEADING LIKE NORMAL CONVERTER -->
  <h2 class="font-bold text-2xl">{changer.name} Converter</h2>
  <p class="text-gray-600">
    Convert {from} to {to} instantly using real prices from {changer.name}.
  </p>

  <!-- CHANGER HEADER BOX -->
  <div class="p-4 rounded-xl border border-gray-200 bg-gray-50 flex space-x-4">
    {#await loadImage(changer.icon_url, "/icons/provider-default.png") then logoSrc}
      <img
        src={logoSrc}
        class="w-14 h-14 rounded-lg object-contain"
        alt="{changer.name} logo"
      />
    {:catch}
      <img
        src="/icons/provider-default.png"
        class="w-14 h-14 rounded-lg object-contain"
        alt="changer logo"
      />
    {/await}

    <div class="flex-1">
      <h3 class="font-bold text-lg">{changer.name}</h3>
      <p class="text-sm text-gray-600">{changer.bio}</p>
      <p class="text-xs text-gray-400 mt-1">
        Last updated: {new Date(market?.last_updated).toLocaleString()}
      </p>
    </div>
  </div>

  <!-- MAIN CONVERTER (your original UI) -->
  <Converter
    {rate}
    bind:base={from}
    bind:quote={to}
    {cryptoCurrencyCodes}
    fiatCurrencyCodes={fiatCurrencies}
    currencySymbols={data.currencySymbols}
    hideActionButtons={true}
    onBaseCurrencyChange={(base) => {
      isLoading = true;
      onFromChange(base);
    }}
    onQuoteCurrencyChange={(quote) => {
      isLoading = true;
      onToChange(quote);
    }}
    defaultAmount={amount}
  />

  <!-- OPEN CHANGER BUTTON -->
  <div class="pt-4">
    <a
      href={`${changer.link}?utm_source=stablerate&utm_medium=website&utm_campaign=stablerate`}
      target="_blank"
      class="w-full block px-6 py-4 bg-blue-600 text-white rounded-xl text-center font-semibold"
    >
      Open {changer.name}
    </a>
  </div>
</div>

<br /><br /><br />
<br /><br /><br />
<BottomNav currentPage="/converter" />
