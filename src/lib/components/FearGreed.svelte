<script lang="ts">
	// Crypto Fear & Greed gauge: a half circle in five bands (CoinGecko's levels),
	// a knob at today's value, the value and its label.
	type Sentiment = 'extreme_fear' | 'fear' | 'neutral' | 'greed' | 'extreme_greed';
	let { value, sentiment }: { value: number; sentiment: Sentiment } = $props();

	const BANDS: { from: number; to: number; color: string; key: Sentiment; label: string }[] = [
		{ from: 0, to: 30, color: '#e5484d', key: 'extreme_fear', label: 'Extreme fear' },
		{ from: 31, to: 45, color: '#f2850d', key: 'fear', label: 'Fear' },
		{ from: 46, to: 55, color: '#f5c518', key: 'neutral', label: 'Neutral' },
		{ from: 56, to: 70, color: '#8bce1a', key: 'greed', label: 'Greed' },
		{ from: 71, to: 100, color: '#16b364', key: 'extreme_greed', label: 'Extreme greed' }
	];
	const cx = 100, cy = 92, r = 74;
	// 0 sits on the left, 100 on the right.
	const point = (v: number) => {
		const a = Math.PI - (Math.min(100, Math.max(0, v)) / 100) * Math.PI;
		return [cx + r * Math.cos(a), cy - r * Math.sin(a)];
	};
	const arc = (from: number, to: number) => {
		const [x1, y1] = point(from), [x2, y2] = point(to);
		return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
	};
	const band = $derived(BANDS.find((b) => b.key === sentiment) ?? BANDS.find((b) => value >= b.from && value <= b.to + 0.99) ?? BANDS[2]);
	const knob = $derived(point(value));
</script>

<div class="relative mx-auto w-full max-w-60" role="img" aria-label="Fear and Greed Index {value} of 100: {band.label}">
	<svg viewBox="0 0 200 104" class="block w-full overflow-visible" aria-hidden="true">
		{#each BANDS as b (b.key)}
			<path d={arc(b.from + (b.from ? 1.6 : 0), b.to - (b.to < 100 ? 1.6 : 0))} fill="none" stroke={b.color} stroke-width="9" stroke-linecap="round" />
		{/each}
		<circle cx={knob[0]} cy={knob[1]} r="7" fill="var(--fg)" stroke="var(--surface)" stroke-width="2.5" />
	</svg>
	<div class="absolute inset-x-0 bottom-0 flex flex-col items-center gap-1.5">
		<span class="num text-[28px] leading-none tracking-[-0.02em]">{value}</span>
		<span class="rounded-full px-2.5 py-0.5 text-xs font-medium" style="background: {band.color}; color: {band.key === 'neutral' || band.key === 'greed' ? '#111' : '#fff'}">{band.label}</span>
	</div>
</div>
