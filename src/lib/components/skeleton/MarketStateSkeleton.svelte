<div class="flex justify-between items-center gap-2 w-full bg-gray-50/75 p-3 rounded-lg animate-pulse overflow-hidden">
  <div class="skeleton-box"></div>
  <div class="skeleton-box"></div>
  <div class="skeleton-box"></div>
  <div class="skeleton-box"></div>
</div>

<style>
  @reference 'tailwindcss';

  .skeleton-box {
    @apply bg-white border border-gray-100 shadow-sm rounded-xl p-3 flex flex-col justify-center items-start w-1/4 min-w-0;
  }

  .skeleton-box::before {
    content: '';
    @apply block h-3 w-2/4 bg-gray-200 rounded mb-2;
  }

  .skeleton-box::after {
    content: '';
    @apply block h-5 w-3/4 bg-gray-300 rounded;
  }
</style>
