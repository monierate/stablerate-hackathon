<script lang="ts">
  export let status: number;
  export let error: { message?: string };

  const errorMessage = error?.message ?? "Something went wrong.";

  const refresh = () => {
    window.location.reload();
  };

  const goBack = () => {
    history.back();
  };
</script>

<div class="error-page">
  <div class="icon">
    <!-- Warning SVG icon -->
    <svg
      width="64"
      height="64"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#f59e0b"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path
        d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"
      ></path>
      <line x1="12" y1="9" x2="12" y2="13"></line>
      <line x1="12" y1="17" x2="12.01" y2="17"></line>
    </svg>
  </div>
  <h1 class="title">Error {status}</h1>
  <p class="message">{errorMessage}</p>
  <div class="buttons">
    <button class="refresh" on:click={refresh}>
      <!-- Refresh SVG icon -->
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <polyline points="23 4 23 10 17 10"></polyline>
        <polyline points="1 20 1 14 7 14"></polyline>
        <path d="M3.51 9a9 9 0 0 1 14.13-3.36L23 10"></path>
        <path d="M20.49 15a9 9 0 0 1-14.13 3.36L1 14"></path>
      </svg>
      Refresh
    </button>
    <button class="back" on:click={goBack}>
      <!-- Back arrow SVG icon -->
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <polyline points="15 18 9 12 15 6"></polyline>
      </svg>
      Go Back
    </button>
  </div>
</div>

<style>
  .error-page {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100vh;
    padding: 2rem;
    text-align: center;
    background-color: #f3f4f6;
    color: #111827;
    font-family:
      system-ui,
      -apple-system,
      BlinkMacSystemFont,
      "Segoe UI",
      Roboto,
      sans-serif;
  }

  .icon {
    margin-bottom: 1rem;
  }

  .title {
    font-size: 1.75rem;
    font-weight: 600;
    margin-bottom: 0.5rem;
  }

  .message {
    color: #6b7280;
    margin-bottom: 1.5rem;
    max-width: 32rem;
    line-height: 1.5;
  }

  .buttons {
    display: flex;
    gap: 1rem;
  }

  .buttons button {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.75rem 1.5rem;
    border-radius: 0.5rem;
    border: none;
    cursor: pointer;
    font-weight: 500;
    transition:
      background-color 0.2s,
      transform 0.1s;
    font-size: 0.95rem;
  }

  .buttons button svg {
    stroke-width: 2;
  }

  .buttons .refresh {
    background-color: #172bed;
    color: white;
  }

  .buttons .refresh:hover {
    background-color: rgb(31, 94, 228);
    transform: scale(1.05);
  }

  .buttons .back {
    background-color: #e5e7eb;
    color: #111827;
  }

  .buttons .back:hover {
    background-color: #d1d5db;
    transform: scale(1.05);
  }
</style>
