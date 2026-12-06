<script module lang="ts">
	// Hidden since 6 Dec 2026. Set to true to bring the bar back on every page.
	export const SHOW_NOTIFICATION_BAR = false;
</script>

<!-- Notification bar: one line of news or an offer (its wording changes; today it points to the API).
     On a narrow phone the message wraps to a second line rather than being cut off.
     On every page, pinned to the top under the sticky header ad (the root layout pins both). -->
<div class="border-b border-line-mid bg-surface">
	<p class="wrap flex items-center gap-2 py-2.5 text-xs leading-snug md:justify-center md:gap-3 md:text-[13px]">
		<span class="label shrink-0 text-[10px]! whitespace-nowrap md:text-[11px]!">Stablerate API</span>
		<span class="h-1 w-1 shrink-0 rounded-full bg-muted/60" aria-hidden="true"></span>
		<span class="min-w-0 text-muted"><span class="md:hidden">Stablecoin rates for every market.</span><span class="hidden md:inline">Stablecoin-to-local-currency rates for every market, in one feed.</span></span>
		<a href="/api" class="shrink-0 whitespace-nowrap text-accent-fg underline underline-offset-3">Get access</a>
	</p>
</div>
