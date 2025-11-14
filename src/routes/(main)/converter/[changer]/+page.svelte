<script lang="ts">
  import Header from "$lib/components/Header.svelte";
  import BottomNav from "$lib/components/BottomNav.svelte";
  import CurrencyDropdown from "$lib/components/CurrencyDropdown.svelte";
  import AutoRefresh from "$lib/components/AutoRefresh.svelte";

  export let data;

  const { changer, changerInfo } = data;
  $: from = data.from as string;
  $: to = data.to as string;
  $: amount = data.amount as number;

  function format(n: number) {
    return Intl.NumberFormat().format(n);
  }
</script>

<Header
  title={`${changerInfo.displayName} Converter`}
  showLogo={false}
  allowBack={true}
/>

<div class="app-container min-h-screen bg-white flex flex-col pb-24">
  <div class="px-5 pt-10 pb-6 border-b border-gray-100">
    <div class="flex items-center space-x-3">
      <img
        src={changerInfo.logo}
        class="w-10 h-10 rounded-lg object-contain"
        alt={changerInfo.displayName}
      />

      <div>
        <h1 class="text-xl font-bold text-gray-800 capitalize">
          {changerInfo.displayName}
        </h1>
        <p class="text-sm text-gray-500">
          {from} to {to} conversion on {changerInfo.displayName}
        </p>
      </div>
    </div>

    <p class="text-gray-500 text-sm mt-2">{changerInfo.tagline}</p>
  </div>

  <div class="px-5 py-6 space-y-6">
    <!-- AMOUNT -->
    <div class="space-y-2">
      <label class="block text-sm text-gray-600" for="amount">Amount</label>
      <input
        id="amount"
        type="number"
        value={amount}
        class="w-full bg-gray-100 rounded-xl px-4 py-4 text-lg outline-none border border-transparent focus:border-blue-400 transition"
      />
    </div>

    <!-- FROM -->
    <div class="space-y-2">
      <label class="block text-sm text-gray-600" for="from">From</label>
      <CurrencyDropdown
        bind:selected={from}
        options={["USDT", "USDC"]}
        className="!w-full rounded-xl py-4"
        parentClassName="max-w-full mt-2"
        hideOpenIcon={false}
        id="from"
      />
    </div>

    <!-- TO -->
    <div class="space-y-2">
      <label class="block text-sm text-gray-600" for="to">To</label>
      <CurrencyDropdown
        bind:selected={to}
        options={["NGN", "USD"]}
        className="!w-full rounded-xl py-4"
        parentClassName="max-w-full mt-2"
        hideOpenIcon={false}
        id="to"
      />
    </div>

    <!-- RATE CONVERSION -->
    <div
      class="bg-gray-50 rounded-2xl p-4 space-y-1 text-sm text-gray-700 border border-gray-100"
    >
      <p class="font-semibold text-lg">
        1 {from} =
      </p>
      <p class="font-semibold text-2xl">
        {format(changerInfo.rate.base)}
        {to}
      </p>
      <div>
        <p>1 {from} = {format(changerInfo.rate.base)} {to}</p>
        <p>1 {to} = {changerInfo.rate.inverse.toFixed(8)} {from}</p>
      </div>
    </div>

    <AutoRefresh />
  </div>

  <div class="p-4">
    <a href={`/changer/${changer}`} class="block w-full button">
      Open {changerInfo.displayName}
    </a>
  </div>
</div>

<BottomNav currentPage="" />
