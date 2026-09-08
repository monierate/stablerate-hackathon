<script lang="ts">
  import { formatNumber } from "$lib";
  import { loadImage } from "$lib/loadImage";

  export let rate: any;

  const formatrate = (a: number) => `${formatNumber(a, "en-US", 0, 0)}`;
</script>

<a
  href={`/converter/${rate.changer_code}`}
  class="flex items-center justify-between gap-4 p-4 bg-white rounded-xl border border-gray-200"
>
  <div class="flex items-center gap-3">
    <div
      class={`w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center`}
    >
      {#await loadImage(rate.logo, "/icons/provider-default.png") then logoSrc}
        <img
          src={logoSrc}
          alt={rate.provider}
          class="w-10 h-10 rounded-full object-contain"
        />
      {:catch error}
        <img
          src="/icons/provider-default.png"
          alt={rate.provider}
          class="w-10 h-10 rounded-full object-contain"
        />
      {/await}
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
      class={`inline-flex items-center text-sm font-semibold ${
        rate.changeAmount > 0
          ? "text-green-600"
          : rate.changeAmount < 0
            ? "text-red-600"
            : "text-gray-300"
      }`}
    >
      {#if rate.changeAmount > 0}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="12"
          height="12"
          viewBox="0 0 24 24"
          role="img"
          aria-labelledby="upTitle"
        >
          <title id="upTitle">Up</title>
          <polygon points="12,5 5,19 19,19" fill="#28a745" />
        </svg>
      {:else if rate.changeAmount < 0}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="12"
          height="12"
          viewBox="0 0 24 24"
          role="img"
          aria-labelledby="downTitle"
        >
          <title id="downTitle">Down</title>
          <polygon points="12,19 5,5 19,5" fill="#dc3545" />
        </svg>
      {/if}
      {rate.changeAmount > 0 ? "+" : rate.changeAmount < 0 ? "-" : ""}{rate.currencySymbol}{formatrate(
        Math.abs(rate.changeAmount)
      )}
    </div>
  </div>
</a>
