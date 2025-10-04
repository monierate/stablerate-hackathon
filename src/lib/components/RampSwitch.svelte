<script lang="ts">
  import OnRampIcon from "./icons/OnRampIcon.svelte";
  import OffRampIcon from "./icons/OffRampIcon.svelte";

  export let mode: "off" | "on" = "off";
  export let onToggle: (mode: "off" | "on") => void;
</script>

<div>
  <div class="flex md:inline-flex gap-2">
    <button
      class="tab
      {mode === 'off' ? 'active-tab' : ''}"
      on:click={() => onToggle("off")}
    >
      <OffRampIcon />

      Off-ramp
    </button>
    <button
      class="tab
      {mode === 'on' ? 'active-tab' : ''}"
      on:click={() => onToggle("on")}
    >
      <OnRampIcon />
      On-ramp
    </button>
  </div>
</div>

<style>
  @reference "tailwindcss";

  .tab {
    @apply py-1 px-3 flex items-center justify-center gap-1 bg-transparent transition-colors duration-300 cursor-pointer text-gray-500 rounded-xl text-sm font-bold w-1/2 md:w-auto;
  }
  .active-tab {
    @apply bg-[#2563EB]/10 text-[#2563EB];
  }
</style>
