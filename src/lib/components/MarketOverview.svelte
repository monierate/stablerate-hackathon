<script lang="ts">
  import ChartIcon from "$lib/components/icons/ChartIcon.svelte";
  import FireIcon from "$lib/components/icons/FireIcon.svelte";
  import SRIcon from "$lib/components/icons/SRIcon.svelte";

  interface QuickAction {
    icon: "chart" | "fire" | "SR";
    text: string;
    iconColor?: string;
  }

  export let quickActions: QuickAction[] = [
    {
      icon: "chart",
      text: "Why is the market down today?",
      iconColor: "text-red-500",
    },
    {
      icon: "fire",
      text: "Are altcoins outperforming Bitcoin?",
      iconColor: "text-orange-500",
    },
    {
      icon: "SR",
      text: "What are today's top gainers?",
      iconColor: "text-blue-500",
    },
  ];

  const getIcon = (name: string) => {
    switch (name) {
      case "chart":
        return ChartIcon;
      case "fire":
        return FireIcon;
      case "SR":
        return SRIcon;
      default:
        return null;
    }
  };
</script>

<!-- Quick Actions Bar -->
<div class="flex items-center w-full font-bold relative">
  <div
    class="flex-shrink-0 text-xs text-gray-700 px-4 py-2.5 inline-flex items-center gap-2 z-10 bg-white"
  >
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      stroke-width="1.5"
      stroke="currentColor"
      class="size-5 text-primary"
    >
      <path
        stroke-linecap="round"
        stroke-linejoin="round"
        d="M8.625 12a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H8.25m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H12m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 0 1-2.555-.337A5.972 5.972 0 0 1 5.41 20.97a5.969 5.969 0 0 1-.474-.065 4.48 4.48 0 0 0 .978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25Z"
      />
    </svg>
    <span>SR AI</span>
  </div>

  <div class="overflow-hidden">
    <!-- Scrollable Quick Actions with fading edges -->
    <div class="relative w-full flex">
      <!-- Fade gradient overlays -->
      <div
        class="pointer-events-none absolute -left-1 top-0 h-full w-10 bg-gradient-to-r from-white to-transparent z-10"
      ></div>
      <div
        class="pointer-events-none absolute -right-1 top-0 h-full w-10 bg-gradient-to-l from-white to-transparent z-10"
      ></div>

      <div
        class="flex items-center gap-2 overflow-x-auto px-2 py-2 scrollbar-hide relative z-0 scroll-smooth pr-[100px]"
      >
        {#each quickActions as action}
          {#key action.icon}
            <button
              class="flex-shrink-0 flex items-center gap-2 text-xs text-gray-600 bg-gray-100 rounded-full px-2 py-1.5 hover:bg-gray-200 transition whitespace-nowrap"
            >
              {#if getIcon(action.icon)}
                {@const Icon = getIcon(action.icon)}
                <Icon
                  className={`w-4 h-4 ${action.iconColor || "text-gray-500"}`}
                />
              {/if}
              <span>{action.text}</span>
            </button>
          {/key}
        {/each}
      </div>
    </div>
  </div>
</div>
