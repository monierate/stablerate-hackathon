<script lang="ts">
  import Header from "$lib/components/layout/Header.svelte";
  import BottomNav from "$lib/components/layout/BottomNav.svelte";
  import CurrencyDropdown from "$lib/components/CurrencyDropdown.svelte";
  import AutoRefresh from "$lib/components/AutoRefresh.svelte";
  import { formatNumber } from "$lib";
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
    icon: string;
    bio?: string;
    link?: string;
    is_active: boolean;
    code: string;
  }

  export let data;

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

  $: rate = market?.buy ?? market?.sell ?? 0;
  $: inverseRate = rate ? 1 / rate : 0;

  const onFromChange = (value: string) => {
    isLoading = true;
    setQueryParam("From", value);
  };
  const onToChange = (value: string) => {
    isLoading = true;
    setQueryParam("To", value);
  };
</script>

<svelte:head>
  <title>Convert {from} to {to} on {changer.name} | Stablerate</title>
  <meta
    name="title"
    content="Convert {from} to {to} on {changer.name} | Stablerate"
  />
  <meta
    name="description"
    content="Convert {from} to {to} on {changer.name} using real stablecoin prices."
  />
  <meta
    name="og:title"
    content="Convert {from} to {to} on {changer.name} | Stablerate"
  />
  <meta
    name="og:description"
    content="Convert {from} to {to} on {changer.name} using real stablecoin prices."
  />
  <meta property="og:url" content="stablerate.co" />
  <meta
    property="og:image"
    content="https://stablerate.co/og-images/converter.jpg"
  />
</svelte:head>

<Header title={`${changer.name} Converter`} showLogo={false} allowBack={true} />

<div class="app-container min-h-screen bg-white flex flex-col pb-24">
  <div class="px-5 pt-10 pb-6 border-b border-gray-100">
    <div class="flex items-center space-x-3">
      {#await loadImage(`/icons/${changer.icon}`, "/icons/provider-default.png") then logoSrc}
        <img
          src={logoSrc}
          class="w-10 h-10 rounded-lg object-contain"
          alt={changer.name}
        />
      {:catch error}
        <img
          src="/icons/provider-default.png"
          alt={changer.name}
          class="w-10 h-10 rounded-lg object-contain"
        />
      {/await}

      <div>
        <h1 class="text-xl font-bold text-gray-800 capitalize">
          {changer.name}
        </h1>
        <p class="text-sm text-gray-500">
          {from} to {to} conversion on {changer.name}
        </p>
      </div>
    </div>

    <p class="text-gray-500 text-sm mt-2">{changer.bio}</p>
  </div>

  <div class="px-5 py-6 space-y-6">
    <!-- AMOUNT -->
    <div class="space-y-2">
      <label class="block text-sm text-gray-600" for="amount">Amount</label>
      <input
        id="amount"
        type="number"
        bind:value={amount}
        class="w-full bg-gray-100 rounded-xl px-4 py-4 text-lg outline-none border border-transparent focus:border-blue-400 transition"
        autocomplete="off"
        on:change={() => setQueryParam("Amount", amount.toString())}
        disabled={isLoading}
      />
    </div>

    <!-- FROM -->
    <div class="space-y-2">
      <label class="block text-sm text-gray-600" for="from">From</label>
      <CurrencyDropdown
        bind:selected={from}
        options={cryptoCurrencyCodes}
        className="!w-full rounded-xl py-4"
        parentClassName="max-w-full mt-2"
        hideOpenIcon={false}
        id="from"
        onChange={onFromChange}
        disabled={isLoading}
      />
    </div>

    <!-- TO -->
    <div class="space-y-2">
      <label class="block text-sm text-gray-600" for="to">To</label>
      <CurrencyDropdown
        bind:selected={to}
        options={fiatCurrencyCodes}
        className="!w-full rounded-xl py-4"
        parentClassName="max-w-full mt-2"
        hideOpenIcon={false}
        id="to"
        onChange={onToChange}
        disabled={isLoading}
      />
    </div>

    <!-- RATE CONVERSION -->
    {#if unsupportedCurrency && !isLoading}
      <div
        class="bg-red-50 rounded-2xl p-4 space-y-1 text-sm text-red-700 border border-red-100"
      >
        <p class="font-semibold text-lg">Unsupported Currency Pair</p>
        <p class="text-red-600">
          The currency pair {from} to {to} is not supported on {changer.name}.
          Please select different currencies.
        </p>
      </div>
    {:else if isLoading}
      <div
        class="bg-gray-100 h-24 rounded-2xl p-4 space-y-1 text-sm text-gray-500 border border-gray-100 animate-pulse"
      ></div>
    {:else}
      <div
        class="bg-gray-50 rounded-2xl p-4 space-y-1 text-sm text-gray-700 border border-gray-100"
      >
        <p class="font-semibold text-lg">
          1 {from} =
        </p>
        <p class="font-semibold text-2xl">
          {formatNumber(rate * amount)}
          {to}
        </p>
        <div>
          <p>1 {from} = {formatNumber(rate)} {to}</p>
          <p>1 {to} = {inverseRate.toFixed(8)} {from}</p>
        </div>
      </div>
    {/if}

    {#if !unsupportedCurrency || (unsupportedCurrency && isLoading)}
      <AutoRefresh
        bind:isFetching={isLoading}
        onExpire={() => setQueryParam("From", from)}
        lastUpdatedAt={new Date(market?.last_updated || new Date())}
      />
    {/if}
  </div>

  <div class="p-4">
    <a
      href={`${changer.link}?utm_source=stablerate&utm_medium=website&utm_campaign=stablerate`}
      class="block w-full button"
      target="_blank"
    >
      Open {changer.name}
    </a>
  </div>
</div>

<!-- <BottomNav currentPage="" /> -->
