<script lang="ts">
  export let mode: "off" | "on" = "off";
  export let onToggle: (mode: "off" | "on") => void;
</script>

<div class="flex w-full mb-6 gap-2">
  <button
    class="flex-1 button py-2.5
    {mode === 'off' ? '' : 'bg-transparent text-gray-600 hover:text-gray-500'}"
    on:click={() => onToggle("off")}
  >
    Off-ramp
  </button>
  <button
    class="flex-1 button py-2.5
    {mode === 'on' ? '' : 'bg-transparent text-gray-600 hover:text-gray-500'}"
    on:click={() => onToggle("on")}
  >
    On-ramp
  </button>
</div>
