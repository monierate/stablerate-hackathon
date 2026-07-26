<script lang="ts">
  import Breadcrumb from "$lib/components/layout/Breadcrumb.svelte";
  import BottomNav from "$lib/components/layout/BottomNav.svelte";
  import Sparkline from "$lib/components/charts/Sparkline.svelte";
  import { formatNumber } from "$lib";
  import { goto } from "$app/navigation";

  export let data: any;

  const quote = data.quote as string;
  const listings = data.listings as Array<{
    code: string;
    name: string;
    icon: string;
    price: number;
    priceChangePercent: number;
    sparkline: { price: number }[];
    hasData: boolean;
  }>;
  const currencySymbols = data.currencySymbols as Record<string, string>;
  const quoteSymbol = currencySymbols[quote.toUpperCase()] || quote.toUpperCase();

  const crumbs = [
    { link: "/", label: "Home" },
    { link: "/charts", label: "Charts" },
  ];

  const openChart = (code: string) => {
    goto(`/charts/${code.toUpperCase()}-${quote.toUpperCase()}`);
  };
</script>

<svelte:head>
  <title>Stablecoin Charts | Stablerate</title>
</svelte:head>

<div class="app-container p-5 space-y-6">
  <Breadcrumb items={crumbs} className="text-sm text-gray-700" />

  <div>
    <h1 class="text-2xl font-bold text-gray-900">Charts</h1>
    <p class="text-gray-500 text-sm mt-1">
      Live stablecoin prices in {quote.toUpperCase()}
    </p>
  </div>

  <div class="space-y-3">
    {#each listings as listing (listing.code)}
      <button
        type="button"
        class="w-full flex items-center justify-between gap-4 p-4 bg-white rounded-2xl border border-gray-100 hover:border-gray-200 transition-colors text-left"
        on:click={() => openChart(listing.code)}
      >
        <div class="flex items-center gap-3 min-w-0">
          <img
            src={`/icons/currencies/${listing.code.toLowerCase()}.png`}
            alt={listing.code}
            class="w-9 h-9 rounded-full object-cover flex-shrink-0"
          />
          <div class="min-w-0">
            <div class="font-bold text-gray-800">{listing.name}</div>
            <div class="text-xs text-gray-400">{listing.code}/{quote.toUpperCase()}</div>
          </div>
        </div>

        {#if listing.hasData}
          <div class="hidden sm:block">
            <Sparkline
              data={listing.sparkline}
              positive={listing.priceChangePercent >= 0}
            />
          </div>
        {/if}

        <div class="text-right flex-shrink-0">
          {#if listing.hasData}
            <div class="font-bold text-gray-800">
              {quoteSymbol}{formatNumber(listing.price)}
            </div>
            <div
              class="text-sm font-semibold {listing.priceChangePercent > 0
                ? 'text-green-600'
                : listing.priceChangePercent < 0
                  ? 'text-red-600'
                  : 'text-gray-300'}"
            >
              {listing.priceChangePercent > 0 ? "+" : ""}{formatNumber(
                listing.priceChangePercent
              )}%
            </div>
          {:else}
            <div class="text-sm text-gray-400 italic">No data yet</div>
          {/if}
        </div>
      </button>
    {/each}
  </div>
</div>

<br />
<br />

<BottomNav currentPage="/charts" />
