<script lang="ts">
  import { formatNumber } from "$lib";

  type Row = {
    label: string;
    amount: number;
    percent: number;
  };

  export let base: string;
  export let quote: string;
  export let quoteSymbol: string;
  export let tickerInfo: any;

  const t = tickerInfo.ticker_info;

  // Compute difference helper. A mark the API did not carry reads as no change
  // rather than NaN — and `percent` below is always a number, because the cell
  // calls .toFixed() on it and an undefined there throws the page away.
  const diff = (current: number, previous: number) => (
    typeof previous === 'number' ? current - previous : 0
  );
  const pct = (value: number) => (typeof value === 'number' ? value : 0);

  const rows: Row[] = [
    {
      label: "1 Hour",
      amount: diff(t.price.current, t.price_1hr),
      percent: pct(t.price_change_percent_1hr),
    },
    {
      label: "24 Hours",
      amount: diff(t.price.current, t.price_24hr),
      percent: pct(t.price_change_percent_24hr),
    },
    {
      label: "7 Days",
      amount: diff(t.price.current, t.price_7d),
      percent: pct(t.price_change_percent_7d),
    },
    {
      label: "30 Days",
      amount: diff(t.price.current, t.price_30d),
      percent: pct(t.price_change_percent_30d),
    },
    {
      label: "90 Days",
      amount: diff(t.price.current, t.price_90d),
      percent: pct(t.price_change_percent_90d),
    },
  ];
</script>

<div class="w-full text-gray-900">
  <h2 class="text-xl font-bold mb-4">{base} Price History {quote}</h2>

  <table class="w-full text-sm">
    <thead class="font-medium text-gray-500 border-b border-gray-200">
      <tr>
        <th class="text-left py-2">Date Comparison</th>
        <th class="text-right py-2">Amount Change</th>
        <th class="text-right py-2">% Change</th>
      </tr>
    </thead>

    <tbody>
      {#each rows as row}
        <tr class="border-b border-gray-200 last:border-0">
          <td class="py-3 text-gray-700">{row.label}</td>

          <td
            class="py-3 text-right font-medium"
            class:text-green-600={row.amount > 0}
            class:text-red-600={row.amount < 0}
          >
            {quoteSymbol}{formatNumber(row.amount)}
          </td>

          <td
            class="py-3 text-right font-medium"
            class:text-green-600={row.percent > 0}
            class:text-red-600={row.percent < 0}
          >
            {row.percent > 0 ? "+" : ""}{row.percent.toFixed(2)}%
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>
