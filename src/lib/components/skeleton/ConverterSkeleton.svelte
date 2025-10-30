<div
  class="bg-white p-6 space-y-8 animate-pulse overflow-hidden"
  aria-label="Loading currency converter..."
>
  <!-- Header / Title -->
  <div class="space-y-2 text-left">
    <div class="h-6 w-2/3 bg-gray-200 rounded-lg"></div>
    <div class="h-4 w-1/2 bg-gray-200 rounded-lg"></div>
  </div>

  <!-- Currency Selection Row -->
  <div class="flex items-center space-x-3">
    <div class="h-10 w-28 bg-gray-200 rounded-lg"></div>

    <!-- Swap Icon Placeholder -->
    <div class="h-9 w-9 bg-gray-200 rounded-full"></div>

    <div class="h-10 w-28 bg-gray-200 rounded-lg"></div>
  </div>

  <!-- Amount Input -->
  <div class="space-y-2">
    <div class="h-4 w-1/3 bg-gray-200 rounded-lg"></div>
    <div class="h-10 w-full bg-gray-200 rounded-lg"></div>
  </div>

  <!-- Conversion Summary -->
  <div class="space-y-4 text-left">
    <div class="h-5 w-1/2 bg-gray-200 rounded-lg"></div>
    <div class="h-4 w-1/3 bg-gray-200 rounded-lg"></div>
    <div class="h-3 w-1/4 bg-gray-200 rounded-lg"></div>
  </div>

  <!-- Info Box -->
  <div class="h-16 w-full bg-gray-100 rounded-lg border border-gray-200"></div>

  <!-- Footer Note -->
  <div class="h-3 w-1/2 bg-gray-200 rounded-lg"></div>
</div>

<style>
  /* Subtle shimmer animation */
  .animate-pulse {
    position: relative;
    overflow: hidden;
  }

  .animate-pulse::after {
    content: "";
    position: absolute;
    inset: 0;
    transform: translateX(-100%);
    background: linear-gradient(
      90deg,
      transparent,
      rgba(255, 255, 255, 0.4),
      transparent
    );
    animation: shimmer 1.5s infinite;
  }

  @keyframes shimmer {
    100% {
      transform: translateX(100%);
    }
  }
</style>
