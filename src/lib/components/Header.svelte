<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import { browser } from "$app/environment";

  export let title: string = "";
  export let allowBack: boolean = false;
  export let onBack: () => void = () => {};
  export let showLogo: boolean = true;

  let scrolled = false;

  const goBack = () => {
    onBack();
    window.history.back();
  };

  const handleScroll = () => {
    scrolled = window.scrollY > 0;
  };

  onMount(() => {
    if (browser) {
      window.addEventListener("scroll", handleScroll);
    }
  });

  onDestroy(() => {
    if (browser) {
      window.removeEventListener("scroll", handleScroll);
    }
  });
</script>

<header class="sticky top-0 z-50 w-full bg-white transition-all duration-200">
  <div
    class="app-container flex items-center justify-between h-16 px-4 bg-white border-b transition-colors duration-200"
    class:border-gray-200={scrolled}
    class:border-transparent={!scrolled}
  >
    {#if allowBack || title !== "" || showLogo}
      <div class="flex items-center space-x-3">
        {#if allowBack}
          <button
            class="flex items-center justify-center w-10 h-10 text-gray-800 active:opacity-70"
            on:click={goBack}
            aria-label="Go back"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              class="w-6 h-6"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M15 19l-7-7 7-7"
              />
            </svg>
          </button>
        {/if}

        {#if title !== ""}
          <h1
            class="{allowBack ? 'text-gray-500 text-xl font-bold' : 'text-primary drop-shadow-sm text-2xl font-extrabold'} tracking-tight select-none"
          >
            {title}
          </h1>
        {/if}
        {#if showLogo}
          <div class="h-12">
            <img
              src="/logo/full-stablerate-logo.svg"
              alt="Stablerate Logo"
              class="w-full h-full object-contain"
            />
          </div>
        {/if}
      </div>
    {/if}

    <slot />
  </div>
</header>

<style>
  header {
    backdrop-filter: blur(6px);
  }
</style>
