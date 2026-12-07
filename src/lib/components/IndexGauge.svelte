<script lang="ts">
	// Stablerate's Fear & Greed gauge (the /fear-and-greed board): a half circle in
	// the five mood bands, fear in orange and greed in blue (never red/green),
	// a knob at the score, the score and its mood. Used on /fear-and-greed and in the homepage Highlights;
	// size 'xs' is the compact one in the /stablecoins highlight tiles (no axis labels). The watermark overlays the middle of the gauge.
	import { BANDS, MOOD_COLOR, moodOf, toneOf } from '#lib/feargreed.ts';
	import Watermark from './Watermark.svelte';

	let { value, size = 'lg' }: { value: number; size?: 'lg' | 'sm' | 'xs' } = $props();

	const cx = 100, cy = 100, r = 80;
	const point = (s: number) => {
		const a = Math.PI * (1 - Math.min(100, Math.max(0, s)) / 100);
		return [cx + r * Math.cos(a), cy - r * Math.sin(a)];
	};
	const arc = (s0: number, s1: number) => {
		const [x1, y1] = point(s0), [x2, y2] = point(s1);
		return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
	};
	// Small gaps between the bands, as drawn.
	const segs = BANDS.map((b, i) => ({ d: arc(i ? b.from - 0.2 : 0, i < BANDS.length - 1 ? b.to + 0.2 : 100), color: MOOD_COLOR[b.mood] }));
	const score = $derived(Math.round(value));
	const mood = $derived(moodOf(score));
	const knob = $derived(point(score));
	const tone = $derived(toneOf(score) === 'down' ? 'text-down' : toneOf(score) === 'up' ? 'text-up' : 'text-muted');
</script>

<div class="mx-auto w-full {size === 'lg' ? 'max-w-75' : size === 'sm' ? 'max-w-60' : 'max-w-40'}">
	<div class="relative" role="img" aria-label="Fear and Greed Index: {score} out of 100, {mood}">
		<!-- The watermark sits in the middle of the gauge, under the score, not in a row of its own. -->
		<div class="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true"><Watermark size={size === 'xs' ? 14 : 18} /></div>
		<svg viewBox="0 0 200 112" class="block w-full" aria-hidden="true">
			{#each segs as s, i (i)}<path d={s.d} fill="none" stroke={s.color} stroke-width="14" />{/each}
			<circle cx={knob[0]} cy={knob[1]} r="8" fill="var(--bg)" stroke="var(--fg)" stroke-width="3" />
		</svg>
		<div class="absolute inset-x-0 bottom-1 text-center">
			<p class="num leading-none tracking-[-0.03em] {size === 'lg' ? 'text-[48px] md:text-[56px]' : size === 'sm' ? 'text-[36px]' : 'text-[26px]'}">{score}</p>
			<p class="{size === 'xs' ? 'mt-1 text-[11px]' : 'mt-1.5'} {size === 'lg' ? 'text-sm md:text-[15px]' : size === 'sm' ? 'text-[13px]' : ''} {tone}">{mood}</p>
		</div>
	</div>
	{#if size !== 'xs'}
		<div class="num mt-1 flex justify-between font-mono text-[9px] tracking-[0.16em] text-muted uppercase" aria-hidden="true"><span>0 · Fear</span><span>Greed · 100</span></div>
	{/if}
</div>
