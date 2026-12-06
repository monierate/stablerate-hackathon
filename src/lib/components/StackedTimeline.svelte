<script lang="ts">
	/**
	 * Several line charts on one time axis (the /fear-and-greed timeline). Each
	 * pane has its own y-axis (design.md → Charts: one axis per chart); hovering
	 * or arrow-keying any pane moves one crosshair through all of them, updates
	 * every pane's header value and shows the day's values in a tooltip.
	 */
	import { longDate, shortDate } from '#lib/format.ts';
	import Watermark from './Watermark.svelte';

	type Pane = {
		title: string;
		sub?: string;
		values: (number | null)[];
		format: (n: number) => string;
		/** Header and tooltip text for a value (defaults to `format`). */
		text?: (n: number) => string;
		tipLabel: string;
		height: number;
		color: string;
		area?: boolean;
		/** Fixed 0–100 scale with the extreme-fear and extreme-greed zones shaded. */
		zones?: boolean;
	};
	let { dates, panes, compact = false }: { dates: string[]; panes: Pane[]; compact?: boolean } = $props();

	const W = 600, H = 200;
	let hover = $state<number | null>(null);
	let hoverPane = $state<number | null>(null);
	const n = $derived(dates.length);
	const shown = $derived(hover ?? n - 1);

	function scale(p: Pane) {
		if (p.zones) return { lo: 0, hi: 100, ticks: [100, 75, 50, 25, 0] };
		const v = p.values.filter((x): x is number => x !== null && isFinite(x));
		if (!v.length) return { lo: 0, hi: 1, ticks: [1, 0.5, 0] };
		let lo = Math.min(...v), hi = Math.max(...v);
		const pad = (hi - lo || Math.abs(hi) * 0.05 || 1) * 0.12;
		lo -= pad;
		hi += pad;
		return { lo, hi, ticks: [0, 1, 2, 3].map((k) => hi - (k * (hi - lo)) / 3) };
	}
	const scales = $derived(panes.map(scale));
	const x = (i: number) => (n <= 1 ? W / 2 : (i / (n - 1)) * W);
	function path(vals: (number | null)[], s: { lo: number; hi: number }) {
		let d = '', pen = false;
		vals.forEach((v, i) => {
			if (v === null || !isFinite(v)) return void (pen = false);
			d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)} ${(H - ((v - s.lo) / (s.hi - s.lo)) * H).toFixed(1)}`;
			pen = true;
		});
		return d;
	}
	function area(vals: (number | null)[], s: { lo: number; hi: number }) {
		const idx = vals.map((_, i) => i).filter((i) => vals[i] !== null);
		if (idx.length < 2) return '';
		return `M${x(idx[0])} ${H}` + idx.map((i) => `L${x(i).toFixed(1)} ${(H - ((vals[i]! - s.lo) / (s.hi - s.lo)) * H).toFixed(1)}`).join('') + `L${x(idx[idx.length - 1])} ${H}Z`;
	}
	/** The value on day i, or the last one before it (for series with gaps). */
	function at(vals: (number | null)[], i: number) {
		for (let j = i; j >= 0; j--) if (vals[j] !== null) return vals[j];
		return null;
	}
	const pct = $derived(hover === null || n < 2 ? 0 : (hover / (n - 1)) * 100);
	const xTicks = $derived(n < 2 ? dates : [0, 1, 2, 3, 4].map((k) => dates[Math.round((k * (n - 1)) / 4)]));
	const long = $derived(n > 120);

	function move(e: PointerEvent, p: number) {
		const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
		hover = Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (n - 1));
		hoverPane = p;
	}
	function key(e: KeyboardEvent, p: number) {
		hoverPane = p;
		if (e.key === 'ArrowRight') hover = Math.min(n - 1, (hover ?? -1) + 1);
		else if (e.key === 'ArrowLeft') hover = Math.max(0, (hover ?? n) - 1);
		else if (e.key === 'Escape') hover = null;
		else return;
		e.preventDefault();
	}
	const leave = () => ((hover = null), (hoverPane = null));
</script>

{#if n < 2}
	<p class="py-10 text-center text-sm text-muted">Not enough history yet.</p>
{:else}
	{#each panes as p, k (p.title)}
		{@const s = scales[k]}{@const v = at(p.values, shown)}
		<div class="border-t border-line-soft {compact ? 'mt-3 pt-4 pb-1' : 'pt-4.5 pb-1.5'}">
			<div class="mb-3 flex items-end justify-between gap-3 {compact ? '' : 'md:gap-4'}">
				<div class="min-w-0">
					<h3 class="text-sm leading-[1.35] md:text-[15px]">{p.title}</h3>
					{#if p.sub && !compact}<p class="mt-1 text-xs text-muted">{p.sub}</p>{/if}
				</div>
				<div class="shrink-0 text-right" aria-live={k === 0 ? 'polite' : undefined}>
					<p class="num tracking-[-0.02em] {compact ? 'text-base' : 'text-xl'}">{v === null ? '—' : (p.text ?? p.format)(v)}</p>
					<p class="mt-1 font-mono text-[8px] tracking-[0.16em] text-muted uppercase md:text-[9px]">{hover === null ? 'Latest' : longDate(dates[shown])}</p>
				</div>
			</div>
			<div class="flex gap-1.5 md:gap-2">
				<div class="num flex shrink-0 flex-col justify-between text-right font-mono text-[8px] tracking-[0.16em] text-muted md:w-12 md:text-[9px] {compact ? 'w-9' : 'w-12'}" style="height: {p.height}px" aria-hidden="true">
					{#each s.ticks as t, i (i)}<span>{p.format(t)}</span>{/each}
				</div>
				<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
				<div
					class="relative min-w-0 flex-1 touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-accent"
					style="height: {p.height}px"
					role="img"
					aria-label="{p.title}, {longDate(dates[0])} to {longDate(dates[n - 1])}. Use the arrow keys to read each day."
					tabindex="0"
					onpointermove={(e) => move(e, k)}
					onpointerleave={leave}
					onkeydown={(e) => key(e, k)}
					onblur={leave}
				>
					<svg width="100%" height="100%" viewBox="0 0 {W} {H}" preserveAspectRatio="none" class="block" aria-hidden="true">
						{#if p.zones}
							<rect x="0" y="0" width={W} height={H * 0.25} fill="color-mix(in srgb, var(--chart-buy) 10%, transparent)" />
							<rect x="0" y={H * 0.75} width={W} height={H * 0.25} fill="color-mix(in srgb, var(--chart-sell) 12%, transparent)" />
						{/if}
						<path d="M0 0H{W}M0 {H / 4}H{W}M0 {H / 2}H{W}M0 {(H * 3) / 4}H{W}M0 {H}H{W}" stroke="var(--chart-grid)" vector-effect="non-scaling-stroke" />
						{#if p.area}<path d={area(p.values, s)} fill="color-mix(in srgb, {p.color} 14%, transparent)" />{/if}
						<path d={path(p.values, s)} fill="none" stroke={p.color} stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
					</svg>
					<div class="pointer-events-none absolute inset-0 flex items-center justify-center"><Watermark size={p.height < 140 ? 18 : 26} /></div>
					{#if p.zones}
						<span class="pointer-events-none absolute top-1.5 left-2 font-mono text-[8px] tracking-[0.16em] text-up uppercase md:text-[9px]">Extreme greed</span>
						<span class="pointer-events-none absolute bottom-1.5 left-2 font-mono text-[8px] tracking-[0.16em] text-down uppercase md:text-[9px]">Extreme fear</span>
					{/if}
					{#if hover !== null}
						<div class="pointer-events-none absolute inset-y-0 w-px bg-line-strong" style="left: {pct}%" aria-hidden="true"></div>
						{#if hoverPane === k && !compact}
							<div class="card pointer-events-none absolute top-2 z-10 min-w-52.5 px-3 py-2.5 text-xs" style={pct > 60 ? `right: ${100 - pct + 2}%` : `left: ${pct + 2}%`} aria-hidden="true">
								<p class="mb-1.5 font-mono text-[9px] tracking-[0.16em] text-muted uppercase">{longDate(dates[shown])}</p>
								{#each panes as q, j (q.title)}
									{@const qv = at(q.values, shown)}
									<p class="flex justify-between gap-3 {j ? 'mt-1' : ''}"><span>{q.tipLabel}</span><span class="num">{qv === null ? '—' : (q.text ?? q.format)(qv)}</span></p>
								{/each}
							</div>
						{/if}
					{/if}
				</div>
			</div>
		</div>
	{/each}
	<div class="flex justify-between pt-2 font-mono text-[8px] tracking-[0.16em] text-muted uppercase md:pl-14 md:text-[9px] {compact ? 'pl-10.5' : 'pl-14'}" aria-hidden="true">
		{#each xTicks as d, i (i)}<span>{long ? longDate(d) : shortDate(d)}</span>{/each}
	</div>
{/if}
