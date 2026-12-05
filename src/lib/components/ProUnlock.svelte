<script lang="ts">
	// "Stablerate Pro" unlock under a cut-off table: fades the last rows and
	// sends people to Monierate Pro for the full history and CSV export.
	let { title, text = 'Sign in to see 12 months of daily data and export it as CSV.' }: { title: string; text?: string } = $props();
	const PRO = 'https://pro.monierate.com';
</script>

<div class="relative -mt-14 flex flex-col items-center gap-2.5 bg-linear-to-b from-transparent to-surface to-45% px-4 pt-12 pb-7 text-center">
	<span class="tag border-accent! text-accent-fg!">Stablerate Pro</span>
	<p class="text-[15px]">{title}</p>
	<p class="max-w-90 text-[13px] leading-normal text-muted">{text}</p>
	<div class="flex gap-2"><a href={PRO} target="_blank" rel="noopener" class="btn btn-cta">Sign in to unlock</a><a href={PRO} target="_blank" rel="noopener" class="btn">Get Pro</a></div>
</div>
