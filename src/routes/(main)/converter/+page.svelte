<script lang="ts">
  import Header from "$lib/components/Header.svelte";
  import Converter from "$lib/components/converter/Converter.svelte";

</script>

<Header showLogo={false} allowBack={true} title="Converter" />


<div class="app-container">

    <Converter />

</div>