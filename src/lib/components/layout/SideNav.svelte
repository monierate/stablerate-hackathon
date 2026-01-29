<script lang="ts">
  import { userCurrency } from "$lib/client/userCountry.store";

  const quoteCurrency = $userCurrency ?? "NGN";

  const links = {
    Home: "/",
    Charts: `/charts/USDT-${quoteCurrency}`,
    Convert: "/converter",
    More: "/more",
  } as const;

  export let currentPage: string = links.Home;
</script>

<!-- Side Navigation -->
<nav class="sticky top-0 w-full bg-white flex justify-end pt-18">
  <div class="flex flex-col items-center p-6 space-y-6 w-3/4">
    {#each Object.entries(links) as [label, path]}
      <a
        href={path}
        class="flex flex-row items-center gap-2 w-full py-2 px-4 transition-all duration-200 w-full rounded-lg scale-105 font-semibold
               {currentPage === path
          ? 'text-primary bg-gray-100'
          : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}"
      >
        {#if label === "Home"}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
            class="w-7 h-7 mb-1"
          >
            <path
              fill-rule="evenodd"
              d="M9.293 2.293a1 1 0 0 1 1.414 0l7 7A1 1 0 0 1 17 11h-1v6a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1v-3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-6H3a1 1 0 0 1-.707-1.707l7-7Z"
              clip-rule="evenodd"
            />
          </svg>
        {:else if path.startsWith("/convert")}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
            class="w-7 h-7 mb-1"
          >
            <path
              fill-rule="evenodd"
              d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-8-6a.75.75 0 0 1 .75.75v.316a3.78 3.78 0 0 1 1.653.713c.426.33.744.74.925 1.2a.75.75 0 0 1-1.395.55 1.35 1.35 0 0 0-.447-.563 2.187 2.187 0 0 0-.736-.363V9.3c.698.093 1.383.32 1.959.696.787.514 1.29 1.27 1.29 2.13 0 .86-.504 1.616-1.29 2.13-.576.377-1.261.603-1.96.696v.299a.75.75 0 1 1-1.5 0v-.3c-.697-.092-1.382-.318-1.958-.695-.482-.315-.857-.717-1.078-1.188a.75.75 0 1 1 1.359-.636c.08.173.245.376.54.569.313.205.706.353 1.138.432v-2.748a3.782 3.782 0 0 1-1.653-.713C6.9 9.433 6.5 8.681 6.5 7.875c0-.805.4-1.558 1.097-2.096a3.78 3.78 0 0 1 1.653-.713V4.75A.75.75 0 0 1 10 4Z"
              clip-rule="evenodd"
            />
          </svg>
        {:else if path.startsWith("/charts")}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="currentColor"
            viewBox="0 0 24 24"
            class="w-7 h-7 mb-1"
          >
            <path
              d="M4 22a1 1 0 0 1-1-1V10a1 1 0 1 1 2 0v11a1 1 0 0 1-1 1Zm8 0a1 1 0 0 1-1-1V4a1 1 0 1 1 2 0v17a1 1 0 0 1-1 1Zm8 0a1 1 0 0 1-1-1v-7a1 1 0 1 1 2 0v7a1 1 0 0 1-1 1Z"
            />
          </svg>
        {:else if label === "More"}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="currentColor"
            viewBox="0 0 24 24"
            class="w-7 h-7 mb-1"
          >
            <circle cx="5" cy="12" r="2" />
            <circle cx="12" cy="12" r="2" />
            <circle cx="19" cy="12" r="2" />
          </svg>
        {/if}
        <span class="text-[12px] font-medium tracking-tight">{label}</span>
      </a>
    {/each}
  </div>
</nav>
