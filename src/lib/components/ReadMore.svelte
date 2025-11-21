<script lang="ts">
  import { slide } from "svelte/transition";

  export let text: string = "";
  export let length: number = 100;

  let isExpanded = false;

  // Compute the displayed text based on expansion state
  $: displayedText = isExpanded
    ? text
    : text.length > length
      ? text.slice(0, length) + "..."
      : text;

  const toggle = () => {
    isExpanded = !isExpanded;
  };
</script>

<div>
  <!-- Wrap text in a container and use transition -->
  {#if isExpanded || text.length <= length}
    <p transition:slide>{displayedText}</p>
  {:else}
    <p transition:slide>{displayedText}</p>
  {/if}

  {#if text.length > length}
    <button
      class="mt-2 text-primary hover:underline focus:outline-none"
      on:click={toggle}
    >
      {isExpanded ? "Read Less" : "Read More"}
    </button>
  {/if}
</div>
