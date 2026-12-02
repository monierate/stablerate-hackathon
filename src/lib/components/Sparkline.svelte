<script lang="ts">
	let { values, width = 88, height = 28, label, color = 'var(--chart-buy)', baseline }: { values: number[]; width?: number; height?: number; label: string; color?: string; baseline?: number } = $props();
	const d = $derived.by(() => {
		const v = values.filter((x) => isFinite(x));
		if (v.length < 2) return '';
		const all = baseline !== undefined ? [...v, baseline] : v;
		const lo = Math.min(...all), hi = Math.max(...all);
		const r = hi - lo || 1;
		return v.map((y, i) => `${i ? 'L' : 'M'}${((i / (v.length - 1)) * width).toFixed(1)} ${(height - 2 - ((y - lo) / r) * (height - 4)).toFixed(1)}`).join(' ');
	});
	const base = $derived.by(() => {
		if (baseline === undefined) return null;
		const v = [...values.filter((x) => isFinite(x)), baseline];
		const lo = Math.min(...v), hi = Math.max(...v);
		return height - 2 - ((baseline - lo) / (hi - lo || 1)) * (height - 4);
	});
</script>

<svg {width} {height} viewBox="0 0 {width} {height}" role="img" aria-label={label} class="inline-block">
	{#if base !== null}<path d="M0 {base}H{width}" stroke="var(--line-strong)" stroke-dasharray="3 3" />{/if}
	{#if d}<path {d} fill="none" stroke={color} stroke-width="1.5" stroke-linejoin="round" />{/if}
</svg>
