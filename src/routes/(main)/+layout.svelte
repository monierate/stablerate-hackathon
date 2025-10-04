<script lang="ts">
  let menuOpen = false;

  const toggleMenu = () => {
    menuOpen = !menuOpen;
  };
</script>

<!-- Header -->
<header
  class="sticky top-0 left-0 right-0 z-30 bg-white/90 backdrop-blur-md border-b border-gray-200"
>
  <div
    class="flex flex-col md:flex-row md:items-center md:justify-between app-container !my-0 py-4 transition-all"
  >
    <!-- Logo -->
    <div class="flex items-center justify-between w-full md:w-auto">
      <h1 class="text-lg sm:text-xl font-semibold tracking-tight text-gray-800">
        Stable<span class="text-primary">Rate</span>
      </h1>

      <!-- Mobile Menu Button -->
      <button
        class="md:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30"
        on:click={toggleMenu}
        aria-label="Toggle menu"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="h-6 w-6 text-gray-700"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          {#if menuOpen}
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M6 18L18 6M6 6l12 12"
            />
          {:else}
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M4 6h16M4 12h16M4 18h16"
            />
          {/if}
        </svg>
      </button>
    </div>

    <!-- Navigation -->
    <nav
      class="flex-col md:flex-row md:items-center gap-6 text-[15px] font-medium mt-6 md:mt-0 transition-all duration-200 {menuOpen ? 'flex' : 'hidden md:flex'}"
    >
      <a href="/" class="text-gray-700 hover:text-primary transition-colors">Home</a>
      <a href="/about" class="text-gray-700 hover:text-primary transition-colors">About</a>
      <a href="/rates" class="text-gray-700 hover:text-primary transition-colors">Rates</a>
      <a href="/contact" class="text-gray-700 hover:text-primary transition-colors">Contact</a>

      <a
        href="/alert"
        class="button"
      >
        Get alert
      </a>
    </nav>
  </div>
</header>

<!-- Main Content -->
<main class="min-h-[80vh]">
    <slot />
</main>

<!-- Footer -->
<footer class="app-container py-10 text-sm text-gray-500 border-t border-gray-200">
  © {new Date().getFullYear()} 
  <span class="font-semibold text-gray-700">
    Stable<span class="text-primary">Rate</span>
  </span>. 
  All rights reserved.
</footer>
