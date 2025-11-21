<script lang="ts">
  export let title: string = "Frequently Asked Questions";
  export let faqItems: Array<{ question: string; answer: string }>;
  let openQuestion: number | null = null;

  function toggleQuestion(index: number) {
    openQuestion = openQuestion === index ? null : index;
  }
</script>

<div>
  <h3 class="text-xl font-bold mb-4">
    {title}
  </h3>

  {#each faqItems as { question, answer }, index}
    <div class="border-b border-gray-300 last:border-0">
      <button
        on:click={() => toggleQuestion(index)}
        class="w-full text-left py-4 flex justify-between items-center"
      >
        <span
          class="text-medium font-medium {openQuestion === index
            ? 'text-gray-900'
            : 'text-gray-700'}"
        >
          {question}
        </span>

        <svg
          class={`w-6 h-6 transition-transform duration-300 ease-in-out ${openQuestion === index ? "rotate-180" : ""}`}
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      <div
        class={`overflow-hidden transition-all duration-500 ease-in-out ${openQuestion === index ? "max-h-screen py-4" : "max-h-0"}`}
      >
        <p class="px-2 text-gray-600">{@html answer}</p>
      </div>
    </div>
  {/each}
</div>
