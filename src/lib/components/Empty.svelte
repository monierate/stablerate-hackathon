<script lang="ts">
	let { children }: { children: import('svelte').Snippet } = $props();
</script>

<p class="px-4 py-10 text-center text-sm text-muted">{@render children()}</p>
