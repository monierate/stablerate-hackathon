<script lang="ts">
  export let data: { price: number }[] = [];
  export let positive: boolean = true;
  export let width: number = 96;
  export let height: number = 32;

  $: prices = data.map((d) => d.price).filter((p) => typeof p === "number");
  $: min = prices.length ? Math.min(...prices) : 0;
  $: max = prices.length ? Math.max(...prices) : 0;
  $: range = max - min || 1;
  $: points = prices
    .map((p, i) => {
      const x = prices.length > 1 ? (i / (prices.length - 1)) * width : width / 2;
      const y = height - ((p - min) / range) * height;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");

  $: strokeColor = positive ? "#16a34a" : "#dc2626";
</script>

{#if prices.length > 1}
  <svg {width} {height} viewBox="0 0 {width} {height}" class="overflow-visible">
    <polyline
      points={points}
      fill="none"
      stroke={strokeColor}
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
{:else}
  <div class="text-xs text-gray-300" style="width:{width}px;height:{height}px;"></div>
{/if}
