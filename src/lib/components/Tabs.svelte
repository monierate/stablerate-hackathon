<script lang="ts">
  export let selected: string = "USDT";
  export let onSelect: (tab: string) => void;
</script>

<div class="flex space-x-2 mb-6 bg-gray-100 rounded-3xl p-2">
  {#each ["USDT", "USDC"] as tab}
    <button
      class=" button
      {selected === tab ? '' : 'bg-gray-50 text-gray-600 hover:text-gray-500'}"
      on:click={() => onSelect(tab)}
    >
      {tab}
    </button>
  {/each}
</div>
