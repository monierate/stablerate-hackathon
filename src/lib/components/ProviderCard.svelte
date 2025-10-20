<script lang="ts">
  import { formatNumber } from "$lib";

  export let rate: any;

  const formatrate = (a: number) => `${formatNumber(a, "en-US", 0, 0)}`;
</script>

<div
  class="flex items-center justify-between gap-4 p-4 bg-white rounded-xl border border-gray-200"
>
  <div class="flex items-center gap-3">
    <div
      class={`w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center`}
    >
      <img
        src={rate.logo}
        alt={rate.provider}
        class="w-10 h-10 rounded-full object-contain"
      />
    </div>

    <div class="min-w-0">
      <div class="text-md font-bold text-gray-600">{rate.provider}</div>
      <div class="text-xs text-gray-400">{rate.pair}</div>
    </div>
  </div>

  <div class="text-right min-w-[84px]">
    <div class="text-md font-bold text-gray-700">
      {#if rate.rate > 0}
      {rate.currencySymbol}{formatrate(rate.rate)}
      {:else}
      -
      {/if}
    </div>
    <div
      class={`text-sm font-semibold ${
        rate.changePct > 0
          ? "text-green-600"
          : rate.changePct < 0
            ? "text-red-600"
            : "text-gray-300"
      }`}
    >
      {rate.changePct > 0 ? "+" : ""}
      {rate.changePct.toFixed(2)}%
    </div>
  </div>
</div>
