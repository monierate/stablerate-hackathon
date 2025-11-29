<script lang="ts">
  interface BreadcrumbItem {
    link: string;
    label: string;
  }

  export let items: BreadcrumbItem[] = [];
  export let linkClass = "hover:underline focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500";
  export let className = "text-sm text-gray-700";
</script>

<nav class={className} aria-label="Breadcrumb">
  <ol class="flex items-center space-x-2">
    {#each items as item, i (i)}
      <li class="flex items-center">
        {#if i < items.length - 1}
          <!-- intermediate (clickable) breadcrumb -->
          <a href={item.link} class={`inline-flex items-center ${linkClass}`}>
            {item.label}
          </a>
        {:else}
          <!-- last item: current page -->
          <span aria-current="page" class="inline-flex items-center font-medium">
            {item.label}
          </span>
        {/if}
      </li>

      {#if i < items.length - 1}
        <!-- Chevron separator -->
        <li aria-hidden="true" class="flex items-center px-2 text-gray-400">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </li>
      {/if}
    {/each}
  </ol>
</nav>
