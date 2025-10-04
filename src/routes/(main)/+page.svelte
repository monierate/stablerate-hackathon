<script lang="ts">
  import Tabs from "$lib/components/Tabs.svelte";
  import RampSwitch from "$lib/components/RampSwitch.svelte";
  import RateList from "$lib/components/rates/RateList.svelte";
  import ViewMoreText from "$lib/components/ViewMoreText.svelte";
  import SearchBox from "$lib/components/SearchBox.svelte";

  let selectedTab = "USDT";
  let rampMode: "off" | "on" = "off";

  const rates: { provider: string; rate: number; logo: string, lastUpdated: string }[] = [
    {
      provider: "Busha",
      rate: 1495,
      logo: "https://monierate.com/icons/svg/busha.svg",
      lastUpdated: "2025-10-03T10:00:00Z",
    },
    {
      provider: "Bybit",
      rate: 1494,
      logo: "https://monierate.com/icons/svg/bybit.svg",
      lastUpdated: "2025-10-03T10:00:00Z",
    },
    {
      provider: "Quidax",
      rate: 1496,
      logo: "https://monierate.com/icons/svg/quidax.svg",
      lastUpdated: "2025-10-03T10:00:00Z",
    },
    {
      provider: "Remitano",
      rate: 1516,
      logo: "https://monierate.com/icons/svg/remitano.svg",
      lastUpdated: "2025-10-03T10:00:00Z",
    },
    {
      provider: "Cedar.money",
      rate: 1496,
      logo: "https://monierate.com/icons/svg/cedarmoney.svg",
      lastUpdated: "2025-10-03T10:00:00Z",
    },
    {
      provider: "Bitnob",
      rate: 1500,
      logo: "https://monierate.com/icons/svg/bitnob.svg",
      lastUpdated: "2025-10-03T10:00:00Z",
    },
    {
      provider: "Noones",
      rate: 1491,
      logo: "https://monierate.com/icons/svg/noones.svg",
      lastUpdated: "2025-10-03T10:00:00Z",
    },
    {
      provider: "Yellow Card",
      rate: 1515,
      logo: "https://monierate.com/icons/svg/yellowcard.svg",
      lastUpdated: "2025-10-03T10:00:00Z",
    },
    {
      provider: "Luno",
      rate: 1540,
      logo: "https://monierate.com/icons/svg/luno.svg",
      lastUpdated: "2025-10-03T10:00:00Z",
    },
  ];

  let query = "";

  function handleSearch(event: CustomEvent<string>) {
    query = event.detail;
    console.log("Searching for:", query);
  }
</script>

<svelte:head>
  <title>Compare Stablecoins prices across exchanges | Stablerate</title>
</svelte:head>

<div class="app-container space-y-4 md:px-0">
  <h1 class="text-3xl md:text-4xl font-bold text-gray-800/80">Compare Stablecoins prices across exchanges.</h1>
  <ViewMoreText
    text="Secure your digital assets with confidence. Our platform offers transparent, fixed-rate exchanges 
    to protect you from market volatility and ensure predictable outcomes for every transaction. 
    Our system ensures full transparency, low fees, and fast settlement times, making it the preferred 
    choice for stable and reliable digital asset management."
    previewLength={100}
  />
</div>

<!-- Tabs + Switch + Rates Section -->
<div
  class="app-container bg-white rounded-t-[25px] md:rounded-b-[25px] px-0 py-5 md:p-8"
>
  <div class="flex flex-col gap-8">
    <div class="space-y-4 px-4 md:px-0">
      <div class="flex items-center justify-between">
        <!-- Tabs -->
        <Tabs selected={selectedTab} onSelect={(t) => (selectedTab = t)} />
  
        <!-- Search -->
         <div class="hidden md:block">
           <SearchBox placeholder="Search..." on:search={handleSearch} />
         </div>
      </div>
  
      <!-- Ramp Switch -->
      <RampSwitch mode={rampMode} onToggle={(m) => (rampMode = m)} />
    </div>

      <div class="md:hidden px-4 md:px-0">
         <SearchBox placeholder="Search..." on:search={handleSearch} />
       </div>
    <!-- Rates List -->
    <RateList {rates} />
  </div>
</div>
