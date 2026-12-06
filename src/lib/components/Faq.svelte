<script lang="ts">
	let { items, title = 'Frequently asked questions' }: { items: { q: string; a: string }[]; title?: string } = $props();
</script>

<section class="card px-4 py-2 md:px-6" aria-labelledby="faq-h">
	<h2 id="faq-h" class="py-4 text-[length:clamp(20px,calc(18.247px_+_0.449vw),24px)] tracking-[-0.019em]">{title}</h2>
	{#each items as it, i (it.q)}
		<details class="group border-t border-line-soft" open={i === 0}>
			<summary class="flex min-h-13 cursor-pointer list-none items-center justify-between gap-3 py-3 text-[15px] [&::-webkit-details-marker]:hidden">
				{it.q}<span aria-hidden="true" class="text-lg text-muted group-open:hidden">+</span><span aria-hidden="true" class="hidden text-lg text-muted group-open:inline">−</span>
			</summary>
			<p class="pb-4 text-sm leading-relaxed text-muted">{it.a}</p>
		</details>
	{/each}
</section>
