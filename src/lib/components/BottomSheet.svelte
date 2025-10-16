<script lang="ts">
  import { createEventDispatcher, onMount, onDestroy } from "svelte";
  import { browser } from "$app/environment";
  import { pushState, replaceState } from "$app/navigation";

  const dispatch = createEventDispatcher();

  export let open = false;
  export let title = "";
  export let closeOnBackdrop = true;

  let prevOverflow: string;
  let popStateListener: (() => void) | null = null;
  let modalStatePushed = false;

  onMount(() => {
    if (!browser) return;

    if (open) {
      document.body.style.overflow = "hidden";
      pushModalState();
      addPopstateHandler();
    }
  });

  $: if (browser) {
    if (open) {
      prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";

      // Only push once per open action
      if (!modalStatePushed) {
        pushModalState();
      }
      addPopstateHandler();
    } else {
      document.body.style.overflow = prevOverflow || "";
      removePopstateHandler();
    }
  }

  function handleBackdropClick() {
    if (closeOnBackdrop) closeSheet();
  }

  function closeSheet() {
    dispatch("close");

    // Return history to previous state if we pushed one
    if (browser && modalStatePushed) {
      modalStatePushed = false;
      history.back(); // this is safe — triggers popstate, doesn’t conflict with SvelteKit
    }
  }

  function pushModalState() {
    pushState(window.location.pathname, { modalOpen: true });
    modalStatePushed = true;
  }

  function addPopstateHandler() {
    if (popStateListener) return;
    popStateListener = () => {
      if (open) {
        dispatch("close");
      }
    };
    window.addEventListener("popstate", popStateListener);
  }

  function removePopstateHandler() {
    if (popStateListener) {
      window.removeEventListener("popstate", popStateListener);
      popStateListener = null;
    }
  }

  onDestroy(() => {
    removePopstateHandler();
  });
</script>

{#if open}
  <div
    class="fixed inset-0 z-[100] w-full flex items-end md:items-center justify-center bg-black/40 backdrop-blur-sm transition-opacity duration-200"
    on:click={handleBackdropClick}
    on:keydown={() => {}}
    tabindex="0"
    role="dialog"
  >
    <div
      class="w-full bg-white rounded-t-3xl px-4 py-6 pb-8 max-h-[85vh] overflow-y-auto shadow-xl transform transition-all duration-300 sm:w-[90%] md:max-w-[480px] md:rounded-2xl md:p-6 animate-slideUp"
      on:click|stopPropagation
      on:keydown={() => {}}
      tabindex="0"
      role="dialog"
    >
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-lg font-semibold text-gray-800">{title}</h2>
        <button
          class="text-gray-500 text-sm font-medium active:scale-95 transition"
          on:click={closeSheet}
        >
          Done
        </button>
      </div>

      <slot />
    </div>
  </div>
{/if}

<style>
  @keyframes slideUp {
    from {
      transform: translateY(100%);
      opacity: 0;
    }
    to {
      transform: translateY(0);
      opacity: 1;
    }
  }

  @keyframes fadeUp {
    from {
      transform: translateY(20px);
      opacity: 0;
    }
    to {
      transform: translateY(0);
      opacity: 1;
    }
  }

  .animate-slideUp {
    animation: slideUp 0.3s ease-out forwards;
  }
</style>
