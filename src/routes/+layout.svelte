<script lang="ts">
  import "../app.css";

  let { children } = $props();
</script>

<svelte:head>
  <title>Stablerate</title>
</svelte:head>

{@render children?.()}
