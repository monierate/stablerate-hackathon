<script lang="ts">
  import { slide } from "svelte/transition";
  import { cubicOut } from "svelte/easing";

  export let text: string;
  export let previewLength: number = 130; // default truncation length

  let expanded: boolean = false;

  $: shortText =
    text.length > previewLength ? text.slice(0, previewLength) + "..." : text;
</script>

<div class="space-y-2">
  <div class="overflow-hidden max-w-4xl text-gray-700/90">
    {#if expanded}
      <p transition:slide={{ duration: 400, easing: cubicOut }}>
        {@html text.replaceAll(/\\n/g, "<br /><br />")}

        {#if text.length > previewLength}
          <button
            class="text-primary hover:text-blue-800 font-medium transition"
            on:click={() => (expanded = !expanded)}
          >
            View Less
          </button>
        {/if}
      </p>
    {:else}
      <p transition:slide={{ duration: 400, easing: cubicOut }}>
        {shortText}

        {#if text.length > previewLength}
          <button
            class="text-primary hover:text-blue-800 font-medium transition"
            on:click={() => (expanded = !expanded)}
          >
            View More
          </button>
        {/if}
      </p>
    {/if}
  </div>
</div>

<style>
  button {
    cursor: pointer;
  }
</style>
