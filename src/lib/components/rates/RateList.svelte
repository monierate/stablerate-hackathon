<script lang="ts">
  import { timeAgo } from "$lib";

  interface ProviderRate {
    provider: string;
    rate: number;
    logo: string;
    lastUpdated: string;
  }

  export let rates: ProviderRate[] = [];
</script>

<div class="overflow-x-auto">
  <table
    class="min-w-full border-collapse text-sm text-gray-500 whitespace-nowrap"
  >
    <thead class="bg-gray-50 text-gray-700">
      <tr class="text-left font-semibold">
        <th class="px-5 py-4 w-10 rounded-tl-lg">#</th>
        <th class="px-5 py-4">Provider</th>
        <th class="px-5 py-4 text-right">Rate</th>
        <th class="px-5 py-4 text-right rounded-tr-lg">Last Updated</th>
      </tr>
    </thead>

    <tbody>
      {#each rates as r, i}
        <tr class="border-b border-gray-200 last:border-b-0">
          <td class="px-5 py-4 text-gray-400 font-medium align-middle"
            >{i + 1}</td
          >
          <td class="px-5 py-4">
            <a href="/" class="flex items-center space-x-3">
              <img
                src={r.logo}
                alt={r.provider}
                class="w-8 h-8 rounded-full object-cover bg-white"
              />
              <span class="font-medium text-gray-700 truncate"
                >{r.provider}</span
              >
            </a>
          </td>
          <td class="px-5 py-4 font-semibold text-lg text-gray-700 text-right"
            >₦{r.rate}</td
          >
          <td class="px-5 py-4 text-gray-400 text-sm text-right"
            >{timeAgo(r.lastUpdated)}</td
          >
        </tr>
      {/each}
    </tbody>
  </table>
</div>
