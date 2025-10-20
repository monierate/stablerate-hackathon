<script lang="ts">
  export let title: string = "";
  export let allowBack: boolean = false;
  export let onBack: () => void = () => {};
  const goBack = () => {
    onBack();
    window.history.back();
  };
</script>

<header class="sticky top-0 z-50 w-full">
  <div
    class="app-container flex items-center justify-between h-16 px-4 bg-white border-b border-gray-200"
  >
    {#if allowBack || title !== ""}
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
            class="text-primary font-extrabold text-2xl tracking-tight select-none drop-shadow-sm"
          >
            {title}
          </h1>
        {/if}
      </div>
    {/if}

    <slot />
  </div>
</header>
