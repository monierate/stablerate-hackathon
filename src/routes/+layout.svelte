<script lang="ts">
  import "../app.css";

  let { children } = $props();
</script>

<svelte:head>
  <link rel="icon" type="image/svg" href="favicon.svg" />
  <title>Stablerate</title>
</svelte:head>

{@render children?.()}
