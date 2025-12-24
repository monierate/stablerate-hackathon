<script lang="ts">
  import { formatNumber } from "$lib";

  // ------------------------------
  // Types
  // ------------------------------
  interface MarketRate {
    code: string;
    rate_mode?: string;
    buy?: number | null;
    sell?: number | null;
    last_updated?: number | null;
    // any other rate fields...
  }

  interface ChangerInfo {
    _id?: string;
    code: string;
    name?: string;
    bio?: string;
    icon?: string;
    link?: string;
    // other metadata...
    createdAt?: string;
    updatedAt?: string;
  }

  interface MergedChanger extends ChangerInfo {
    buy: number | null;
    sell: number | null;
    last_updated: number | null;
  }

  // ------------------------------
  // Props (passed in)
  // ------------------------------
  export let changers: ChangerInfo[] = []; // contains metadata (name, icon, code)
  export let markets: MarketRate[] = []; // contains rates (code, buy, sell, last_updated)
  export let base: string;
  export let quote: string;
  export let currencySymbols: any = {};

  // ------------------------------
  // Utility: normalize code safely
  // ------------------------------
  const normalize = (x: unknown) =>
    x === null || x === undefined ? "" : String(x).trim().toLowerCase();

  // ------------------------------
  // Reactive merge - reacts to async data
  // ------------------------------
  // merged will be recomputed whenever changers or markets change
  export let merged: MergedChanger[] = [];

  $: merged = changers
    .map((c): MergedChanger => {
      const cCode = normalize(c.code);

      // find market rate matching this changer's code
      const rate = markets.find((m) => normalize(m.code) === cCode) as
        | MarketRate
        | undefined;

      return {
        ...c,
        buy: rate?.buy ?? null,
        sell: rate?.sell ?? null,
        last_updated: rate?.last_updated ?? null,
      };
    })
    // keep only those with at least one price
    .filter(
      (m) =>
        (m.buy !== null && m.buy !== undefined) ||
        (m.sell !== null && m.sell !== undefined)
    )
    // sort by buy price ascending (nulls already filtered out, but keep safe guard)
    .sort((a, b) => {
      const aa = a.buy ?? Number.POSITIVE_INFINITY;
      const bb = b.buy ?? Number.POSITIVE_INFINITY;
      return aa - bb;
    });

  // Optional: expose debug readouts (uncomment if needed)
  // $: console.log("merged:", merged);
  // $: console.log("changers:", changers);
  // $: console.log("markets:", markets);
</script>

<div class="w-full text-gray-900">
  <h2 class="text-xl font-bold mb-4">Trade {base} in {quote}</h2>

  {#if merged.length === 0}
    <div class="text-sm text-gray-500">
      No matched changers with rates found.
    </div>
  {/if}

  <table class="w-full text-sm mt-2">
    <thead class="font-medium text-gray-500 border-b border-gray-200">
      <tr>
        <th class="text-left py-2">Exchanges</th>
        <th class="text-right py-2">Buy</th>
        <th class="text-right py-2">Sell</th>
      </tr>
    </thead>

    <tbody>
      {#each merged as item}
        <tr class="border-b border-gray-200 last:border-0">
          <td class="py-3">
            <a
              href={`/converter/${item.code}`}
              class="flex items-center gap-3 text-gray-700"
            >
              {#if item.icon}
                <!-- adjust path to your icons folder -->
                <img
                  src={`/icons/${item.icon}`}
                  alt={item.name ?? item.code}
                  class="icon"
                />
              {:else}
                <!-- fallback icon / initials -->
                <div
                  class="icon bg-gray-100 flex items-center justify-center text-xs text-gray-600"
                >
                  {item.name
                    ? item.name.charAt(0).toUpperCase()
                    : item.code.charAt(0).toUpperCase()}
                </div>
              {/if}
              <div>
                <div class="font-medium">{item.name ?? item.code}</div>
              </div>
            </a>
          </td>

          <td class="py-3 text-right font-medium text-gray-500">
            {#if item.buy !== null && item.buy !== 0}
              <span
                >{currencySymbols[quote] || quote}{formatNumber(item.buy)}</span
              >
            {:else}
              <span>—</span>
            {/if}
          </td>

          <td class="py-3 text-right font-medium text-gray-500">
            {#if item.sell !== null && item.sell !== 0}
              <span
                >{currencySymbols[quote] || quote}{formatNumber(
                  item.sell
                )}</span
              >
            {:else}
              <span>—</span>
            {/if}
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  .icon {
    width: 24px;
    height: 24px;
    border-radius: 4px;
    object-fit: contain;
  }
</style>
