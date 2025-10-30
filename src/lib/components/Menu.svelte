<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import { browser } from "$app/environment";
  import { pushState } from "$app/navigation";

  export let open = false;

  let popStateListener: (() => void) | null = null;
  let menuStatePushed = false;

  onMount(() => {
    if (!browser) return;
    if (open) {
      pushMenuState();
      addPopstateHandler();
    }
  });

  $: if (browser) {
    if (open) {
      if (!menuStatePushed) pushMenuState();
      addPopstateHandler();
    } else {
      removePopstateHandler();
    }
  }

  function closeMenu() {
    if (browser && menuStatePushed) {
      menuStatePushed = false;
      history.back();
    }
  }

  function hideMenu() {
    if (browser && menuStatePushed) {
      menuStatePushed = false;
      open = false;
    }
  }

  function pushMenuState() {
    pushState(window.location.pathname, { menuOpen: true });
    menuStatePushed = true;
  }

  function addPopstateHandler() {
    if (popStateListener) return;
    popStateListener = () => {
      if (open) open = false;
    };
    window.addEventListener("popstate", popStateListener);
  }

  function removePopstateHandler() {
    if (popStateListener) {
      window.removeEventListener("popstate", popStateListener);
      popStateListener = null;
    }
  }

  onDestroy(removePopstateHandler);
</script>

{#if open}
  <div
    class="fixed inset-0 z-[100] flex flex-col bg-white text-gray-900 animate-slideInLeft"
  >
    <!-- Header -->
    <header
      class="flex items-center justify-between px-6 py-4 border-b border-gray-200"
    >
      <!-- Logo -->
      <div class="h-12">
        <a href="/" on:click={hideMenu}>
          <img
            src="/logo/full-stablerate-logo.svg"
            alt="Stablerate Logo"
            class="w-full h-full object-contain"
          /></a
        >
      </div>

      <!-- Cancel Button -->
      <button
        class="text-gray-600 text-sm font-medium active:scale-95 transition"
        on:click={closeMenu}
        aria-label="Menu"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke-width="1.5"
          stroke="currentColor"
          class="size-6"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M6 18 18 6M6 6l12 12"
          />
        </svg>
      </button>
    </header>

    <!-- Navigation Links -->
    <nav class="flex flex-col px-6 py-8 space-y-6 text-xl font-medium">
      <a href="/converter" on:click={hideMenu} class="hover:text-blue-600"
        >Converter</a
      >
    </nav>
  </div>
{/if}

<style>
  @keyframes slideInLeft {
    from {
      transform: translateX(-100%);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }

  .animate-slideInLeft {
    animation: slideInLeft 0.3s ease-out forwards;
  }
</style>
