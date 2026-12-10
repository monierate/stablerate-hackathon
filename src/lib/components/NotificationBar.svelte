<script module lang="ts">
	import Icon from './Icon.svelte';
	// Set to false to hide the bar on every page.
	export const SHOW_NOTIFICATION_BAR = true;
</script>

<!-- Notification bar: one line of news or an offer (its wording changes; today it announces BovaRefill).
     On a narrow phone the message wraps to a second line rather than being cut off.
     On every page, pinned to the top under the sticky header ad (the root layout pins both). -->
<!-- Background in BovaRefill's brand orange (#fe5d1f, from their site's theme-color), deepened on the left so the white text stays readable. -->
<div class="text-white" style="background: linear-gradient(90deg, #8a2d0b, #fe5d1f)">
	<p class="wrap flex items-center gap-2 py-2.5 text-xs leading-snug md:justify-center md:gap-3 md:text-[13px]">
		<!-- Brand names in the bar: the header menu font (Onest), bold. -->
		<span class="shrink-0 font-head font-bold whitespace-nowrap">BovaRefill</span>
		<span class="h-1 w-1 shrink-0 rounded-full bg-white/60" aria-hidden="true"></span>
		<span class="min-w-0 text-white/85">is now on Stablerate</span>
		<a href="https://bovarefill.com/" target="_blank" rel="noopener" class="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full bg-white px-3 font-medium whitespace-nowrap text-[#c94312] hover:bg-white/90 md:h-8 md:px-4">View profile<Icon name="arrow" size={14} /></a>
	</p>
</div>
