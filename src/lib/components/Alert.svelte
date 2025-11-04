<script lang="ts">
  import { cubicIn } from "svelte/easing";
  import { fade, scale } from "svelte/transition";

  export let show = false;
  export let title: string = "Modal Title";
  export let closeText: string = "Got it";
  export let onClose: () => void = () => {};

  const close = () => {
    show = false;
    onClose();
  };
</script>

{#if show}
  <!-- Overlay -->
  <div
    class="fixed inset-0 z-[200] flex items-center justify-center bg-black/40 backdrop-blur-sm"
    on:click={close}
    tabindex="0"
    on:keydown={() => {}}
    role="dialog"
    transition:fade={{ duration: 120 }}
  >
    <!-- Modal box -->
    <div
      class="bg-white rounded-xl shadow-lg w-80 max-w-[90%] text-center transform-gpu"
      on:click|stopPropagation
      role="button"
      on:keydown={() => {}}
      tabindex="0"
      transition:scale={{
        duration: 220,
        start: 1.85 /* smaller start for stronger “pop” */,
        opacity: 0,
        easing: cubicIn,
      }}
    >
      <div class="p-5 border-b-2 border-gray-200 mb-4">
        <h2 class="text-lg font-semibold mb-3 text-gray-800">
          {title}
        </h2>

        <div class="text-sm text-gray-600 leading-relaxed">
          <slot />
        </div>
      </div>

      <button
        class="text-blue-600 font-medium hover:text-blue-700 transition-colors mb-6"
        on:click={close}
      >
        {closeText}
      </button>
    </div>
  </div>
{/if}
