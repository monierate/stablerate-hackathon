<script lang="ts">
	/**
	 * Line chart with optional shaded band, dashed reference series and a hover
	 * crosshair, or candlesticks (`candles`, one per date) drawn under the series
	 * with an open/high/low/close legend and a dotted line at the latest close.
	 * One y-axis only (design.md → Charts). Axis labels are HTML.
	 */
	import { longDate, shortDate, shortTime } from '#lib/format.ts';
	import Watermark from './Watermark.svelte';

	type Series = { label: string; color: string; values: (number | null)[]; dashed?: boolean };
	type Candle = { o: number; h: number; l: number; c: number };
	let {
		dates,
		series,
		band,
		height = 280,
		format,
		label,
		area = false,
		candles,
		fit = false
	}: {
		dates: string[];
		series: Series[];
		band?: { label: string; lo: (number | null)[]; hi: (number | null)[] };
		height?: number;
		format: (n: number) => string;
		label: string;
		area?: boolean;
		candles?: Candle[];
		/** Fill the parent, which must be positioned and given a height (`height` is ignored). */
		fit?: boolean;
	} = $props();

	// In `fit` mode the chart sits absolutely inside its parent, so its own size
	// never feeds back into the space it measures.
	let avail = $state(0);
	let legendH = $state(0);
	let axisH = $state(0);
	const plotH = $derived(fit && avail ? Math.max(120, avail - legendH - axisH - 4) : height);

	let width = $state(600);
	let hover = $state<number | null>(null);

	const n = $derived(dates.length);
	const range = $derived.by(() => {
		const all: number[] = [];
		for (const s of series) for (const v of s.values) if (v !== null && isFinite(v)) all.push(v);
		if (band) for (const v of [...band.lo, ...band.hi]) if (v !== null && isFinite(v)) all.push(v);
		if (candles) for (const c of candles) all.push(c.h, c.l);
		if (!all.length) return { lo: 0, hi: 1 };
		let lo = Math.min(...all), hi = Math.max(...all);
		const pad = (hi - lo || Math.abs(hi) * 0.01 || 1) * 0.08;
		lo -= pad;
		hi += pad;
		if (area && lo > 0 && Math.min(...all) >= 0) lo = Math.max(0, lo);
		return { lo, hi };
	});
	const x = (i: number) => (n <= 1 ? width / 2 : (i / (n - 1)) * width);
	const y = (v: number) => plotH - ((v - range.lo) / (range.hi - range.lo)) * plotH;

	function path(vals: (number | null)[]) {
		let d = '';
		let pen = false;
		vals.forEach((v, i) => {
			if (v === null || !isFinite(v)) {
				pen = false;
				return;
			}
			d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`;
			pen = true;
		});
		return d;
	}
	function bandPath(lo: (number | null)[], hi: (number | null)[]) {
		const idx = lo.map((_, i) => i).filter((i) => lo[i] !== null && hi[i] !== null);
		if (idx.length < 2) return '';
		const top = idx.map((i, k) => `${k ? 'L' : 'M'}${x(i).toFixed(1)} ${y(hi[i]!).toFixed(1)}`).join('');
		const bot = [...idx].reverse().map((i) => `L${x(i).toFixed(1)} ${y(lo[i]!).toFixed(1)}`).join('');
		return top + bot + 'Z';
	}
	function areaPath(vals: (number | null)[]) {
		const idx = vals.map((_, i) => i).filter((i) => vals[i] !== null);
		if (idx.length < 2) return '';
		const base = y(Math.max(range.lo, 0));
		return `M${x(idx[0])} ${base}` + idx.map((i) => `L${x(i).toFixed(1)} ${y(vals[i]!).toFixed(1)}`).join('') + `L${x(idx[idx.length - 1])} ${base}Z`;
	}

	// Candle legend (top left): the hovered candle, or the latest one; change is
	// against the previous candle's close.
	const shown = $derived(candles?.length ? Math.min(hover ?? candles.length - 1, candles.length - 1) : -1);
	const legend = $derived.by(() => {
		if (!candles || shown < 0) return null;
		const c = candles[shown];
		const prev = shown > 0 ? candles[shown - 1].c : c.o;
		const diff = c.c - prev;
		return { c, diff, pct: prev ? (diff / prev) * 100 : 0, up: diff >= 0 };
	});
	const last = $derived(candles?.length ? candles[candles.length - 1] : null);

	// Candle body width: most of the gap between days, within sensible bounds.
	const bodyW = $derived(n > 1 ? Math.max(1, Math.min(14, (width / (n - 1)) * 0.6)) : 8);

	const yTicks = $derived([0, 1, 2, 3, 4].map((k) => range.hi - (k * (range.hi - range.lo)) / 4));
	// Intraday data spanning under two days is labelled with times, not dates.
	const timeLabels = $derived(n > 1 && dates[0].length === 16 && Date.parse(dates[n - 1] + ':00Z') - Date.parse(dates[0] + ':00Z') < 2 * 86400000);
	// Five evenly spaced dates; with five or fewer points each date shows once (rounding repeated a date).
	const xTicks = $derived(n <= 5 ? dates : [0, 1, 2, 3, 4].map((k) => dates[Math.round((k * (n - 1)) / 4)]));

	function move(e: PointerEvent) {
		const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
		const t = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
		hover = Math.round(t * (n - 1));
	}
	function key(e: KeyboardEvent) {
		if (e.key === 'ArrowRight') hover = Math.min(n - 1, (hover ?? -1) + 1);
		else if (e.key === 'ArrowLeft') hover = Math.max(0, (hover ?? n) - 1);
		else if (e.key === 'Escape') hover = null;
	}
</script>

<div class={fit ? 'absolute inset-0' : ''} bind:clientHeight={avail}>
{#if n < 2}
	<p class="flex items-center justify-center text-sm text-muted" style="height: {plotH}px">Not enough history yet for this pair.</p>
{:else}
	{#if legend}
		{@const tone = legend.up ? 'text-(--candle-up)' : 'text-(--candle-down)'}
		<p bind:offsetHeight={legendH} class="num -mt-1 mb-2 flex min-h-9 flex-wrap content-start items-baseline gap-x-3 gap-y-0.5 text-xs sm:min-h-5" aria-live="polite">
			{#each [['O', legend.c.o], ['H', legend.c.h], ['L', legend.c.l], ['C', legend.c.c]] as [k, v] (k)}<span><span class="text-muted">{k}</span> <span class={tone}>{format(v as number)}</span></span>{/each}
			<span class={tone}>{legend.diff >= 0 ? '+' : '−'}{format(Math.abs(legend.diff))} ({legend.diff >= 0 ? '+' : '−'}{Math.abs(legend.pct).toFixed(2)}%)</span>
			{#if hover !== null}<span class="text-muted">{longDate(dates[hover])}</span>{/if}
		</p>
	{/if}
	<div class="flex gap-2">
		<div class="num flex w-14 shrink-0 flex-col justify-between text-right font-mono text-[9px] tracking-[0.16em] text-muted md:w-16" style="height: {plotH}px" aria-hidden="true">
			{#each yTicks as t, i (i)}<span>{format(t)}</span>{/each}
		</div>
		<div class="min-w-0 flex-1">
			<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
			<div
				class="relative touch-pan-y outline-none"
				style="height: {plotH}px"
				bind:clientWidth={width}
				onpointermove={move}
				onpointerleave={() => (hover = null)}
				onkeydown={key}
				tabindex="0"
				role="img"
				aria-label={label}
			>
				<svg {width} height={plotH} class="block overflow-visible">
					{#each [0, 1, 2, 3, 4] as k (k)}
						<path d="M0 {(k * plotH) / 4}H{width}" stroke="var(--chart-grid)" />
					{/each}
					{#if band}<path d={bandPath(band.lo, band.hi)} fill="var(--chart-band)" />{/if}
					{#if candles}
						{#each candles as c, i (i)}
							{@const up = c.c >= c.o}
							{@const top = y(Math.max(c.o, c.c))}
							<g stroke={up ? 'var(--candle-up)' : 'var(--candle-down)'} fill={up ? 'var(--candle-up)' : 'var(--candle-down)'}>
								<path d="M{x(i).toFixed(1)} {y(c.h).toFixed(1)}V{y(c.l).toFixed(1)}" stroke-width="1" />
								<rect x={x(i) - bodyW / 2} y={top} width={bodyW} height={Math.max(1, y(Math.min(c.o, c.c)) - top)} stroke="none" />
							</g>
						{/each}
						{#if last}<path d="M0 {y(last.c).toFixed(1)}H{width}" stroke={last.c >= last.o ? 'var(--candle-up)' : 'var(--candle-down)'} stroke-width="1" stroke-dasharray="1 3" />{/if}
					{/if}
					{#each series as s (s.label)}
						{#if area && !s.dashed}<path d={areaPath(s.values)} fill={s.color} fill-opacity="0.12" />{/if}
						<path d={path(s.values)} fill="none" stroke={s.color} stroke-width={s.dashed ? 1.5 : 2} stroke-dasharray={s.dashed ? '4 4' : undefined} stroke-linejoin="round" />
					{/each}
					{#if hover !== null}
						<path d="M{x(hover)} 0V{plotH}" stroke="var(--muted)" stroke-opacity="0.6" />
						{#each series as s (s.label)}
							{#if s.values[hover] !== null && s.values[hover] !== undefined}
								<circle cx={x(hover)} cy={y(s.values[hover]!)} r="4" fill={s.color} stroke="var(--surface)" stroke-width="2" />
							{/if}
						{/each}
					{/if}
				</svg>
				<div class="pointer-events-none absolute inset-0 flex items-center justify-center"><Watermark size={26} /></div>
				{#if hover !== null && !candles}
					<div
						class="card pointer-events-none absolute top-2 z-10 min-w-40 rounded-lg! px-3 py-2.5 text-xs"
						style={x(hover) > width * 0.6 ? `right: ${width - x(hover) + 10}px` : `left: ${x(hover) + 10}px`}
					>
						<p class="label mb-1.5 text-[9px]! text-muted">{longDate(dates[hover])}</p>
						{#each series as s (s.label)}
							<p class="flex justify-between gap-4 py-0.5">
								<span class="inline-flex items-center gap-1.5"><span class="h-0.5 w-2.5" style="background: {s.color}"></span>{s.label}</span>
								<span class="num">{s.values[hover] !== null && s.values[hover] !== undefined ? format(s.values[hover]!) : '—'}</span>
							</p>
						{/each}
						{#if band && band.lo[hover] !== null && band.hi[hover] !== null}
							<p class="flex justify-between gap-4 py-0.5 text-muted"><span>{band.label}</span><span class="num">{format(band.lo[hover]!)} – {format(band.hi[hover]!)}</span></p>
						{/if}
					</div>
				{/if}
			</div>
			<div bind:offsetHeight={axisH} class="flex justify-between pt-2 font-mono text-[9px] tracking-[0.16em] text-muted uppercase" aria-hidden="true">
				{#each xTicks as t, i (i)}<span>{timeLabels ? shortTime(t) : shortDate(t)}</span>{/each}
			</div>
		</div>
	</div>
{/if}
</div>
