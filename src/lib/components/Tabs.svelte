<script lang="ts">
  export let selected: string = "USDT";
  export let onSelect: (tab: string) => void;
</script>

<div>
  <div class="inline-flex gap-2 space-x-2 bg-gray-100 rounded-xl p-1">
    {#each ["USDT", "USDC"] as tab}
      <button
        class="px-3 py-1 font-semibold rounded-lg cursor-pointer
        {selected === tab ? 'bg-white shadow-sm text-gray-600 hover:text-gray-500' : ''}"
        on:click={() => onSelect(tab)}
      >
        {tab}
      </button>
    {/each}
  </div>
</div>
