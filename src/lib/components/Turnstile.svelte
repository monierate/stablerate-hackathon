<script lang="ts">
	// Cloudflare Turnstile spam check. Renders nothing unless a site key is configured.
	let { siteKey }: { siteKey: string | null } = $props();
</script>

<svelte:head>
	{#if siteKey}<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>{/if}
</svelte:head>
{#if siteKey}<div class="cf-turnstile" data-sitekey={siteKey} data-theme="auto"></div>{/if}
