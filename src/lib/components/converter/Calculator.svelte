<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import { browser } from "$app/environment";
  import { slide } from "svelte/transition";  // ← added

  // Props
  export let input: string = "";
  export let onDone: (result: number | string) => void = () => {};
  export let visible = false;
  export let output: number | string = "";

  let keyboardEl: HTMLDivElement | null = null;

  // Layout definition
  const rows: string[][] = [
    ["7", "8", "9", "AC", "⌫"],
    ["4", "5", "6", "÷", "×"],
    ["1", "2", "3", "-", "+"],
    ["0", ".", "Done"],
  ];

  // Button click handler
  function press(key: string): void {
    switch (key) {
      case "AC":
        input = "";
        break;
      case "⌫":
        input = input.slice(0, -1);
        break;
      case "Done":
        try {
          const expr = input.replace(/×/g, "*").replace(/÷/g, "/");
          const result = Function(`"use strict"; return (${expr})`)();
          output = Number.isFinite(result) ? (result as number) : "Error";
          onDone?.(output);
        } catch {
          output = "Error";
        }
        visible = false;
        break;
      default:
        input += key;
        break;
    }
  }

  // Hide when clicking outside
  function handleClickOutside(e: MouseEvent): void {
    if (visible && keyboardEl && !keyboardEl.contains(e.target as Node)) {
      visible = false;
    }
  }

  onMount(() => {
    if (!browser) return;
    window.addEventListener("click", handleClickOutside);
  });

  onDestroy(() => {
    if (!browser) return;
    window.removeEventListener("click", handleClickOutside);
  });
</script>

{#if visible}
  <!-- Fixed bottom keyboard -->
  <div
    transition:slide="{{ duration: 200 }}"
    class="fixed bottom-0 left-0 w-full flex justify-center bg-white/80 backdrop-blur-sm border-t border-gray-200 py-3 z-[150]"
  >
    <div
      bind:this={keyboardEl}
      class="grid grid-cols-5 gap-x-2 gap-y-4 bg-white p-3 w-full max-w-md"
    >
      {#each rows as row}
        {#each row as key}
          <button
            type="button"
            on:click={(e) => {
              e.stopPropagation();
              press(key);
            }}
            class={`p-4 rounded-md text-lg font-semibold transition 
              ${
                ["AC", "⌫", "÷", "×", "-", "+", "Done"].includes(key)
                  ? "bg-primary text-white"
                  : "bg-white border border-gray-300 text-black"
              }
              ${key === "Done" ? "col-span-2" : ""}
              ${key === "0" ? "col-span-2" : ""}
            `}
          >
            {key}
          </button>
        {/each}
      {/each}
    </div>
  </div>
{/if}
