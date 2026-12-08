<script lang="ts">
	// Stablerate's Crypto Fear & Greed Index (board: canvas page "Fear & Greed").
	// The method is in docs/fear-greed-index.md. The page holds the whole history,
	// so the range and market buttons switch in place with no request at all.
	import Seo from '#lib/components/Seo.svelte';
	import { ORGANIZATION, canonical } from '#lib/seo.ts';
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import Chips from '#lib/components/Chips.svelte';
	import Dropdown from '#lib/components/Dropdown.svelte';
	import Faq from '#lib/components/Faq.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import IndexGauge from '#lib/components/IndexGauge.svelte';
	import StackedTimeline from '#lib/components/StackedTimeline.svelte';
	import Sparkline from '#lib/components/Sparkline.svelte';
	import { BANDS, INPUTS, MOOD_COLOR, moodOf, toneOf, type Mood } from '#lib/feargreed.ts';
	import { currencyMeta } from '#lib/currencies.ts';
	import { compact, longDate, num, pct } from '#lib/format.ts';
	import { setQuery } from '#lib/inplace.ts';
	import Marked from '#lib/components/Marked.svelte';

	let { data } = $props();
	const fg = $derived(data.fg);

	// ---------- switching in place ----------
	let market = $derived(data.market);
	let range = $derived(data.range);
	const q = (o: Record<string, string>) => '?' + new URLSearchParams({ range, ...(market ? { market } : {}), ...o }).toString();
	function pickRange(r: typeof range) {
		range = r;
		setQuery({ range: r });
	}
	function pickMarket(m: string) {
		market = m;
		setQuery({ market: m });
	}
	const inPlace = (e: MouseEvent, run: () => void) => {
		if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
		e.preventDefault();
		run();
	};

	// ---------- the chosen market (each has its own score: method v1.2) ----------
	const mk = $derived(fg?.markets.find((m) => m.local === market) ?? null);
	const meta = $derived(market ? currencyMeta(market) : null);

	// ---------- today and the current mood spell ----------
	const idx = $derived(mk?.index ?? []);
	const n = $derived(fg?.dates.length ?? 0);
	/** The last day with a score (a day with too many inputs missing has none). */
	const L = $derived.by(() => {
		let i = idx.length - 1;
		while (i >= 0 && idx[i] === null) i--;
		return i;
	});
	const score = $derived(L >= 0 ? Math.round(idx[L]!) : null);
	const mood = $derived(score === null ? null : moodOf(score));
	/** The index is published at 00:00 UTC from the day before's data. */
	const published = $derived(L >= 0 ? new Date(Date.parse(fg!.dates[L] + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10) : null);
	const streak = $derived.by(() => {
		if (!mood) return 0;
		let k = 0;
		for (let i = L; i >= 0 && idx[i] !== null && moodOf(idx[i]!) === mood; i--) k++;
		return k;
	});
	const startI = $derived(Math.max(0, L - streak + 1)); // first day of this spell
	const beforeI = $derived(Math.max(0, startI - 1)); // the day before it began
	const moodWord = $derived(!mood ? '' : mood.includes('fear') || mood === 'Fear' ? 'fear' : mood.includes('reed') ? 'greed' : 'calm');
	const began = $derived(n ? longDate(fg!.dates[startI]).replace(/, \d{4}$/, '') : '');
	const scoreAt = (i: number) => (i >= 0 && idx[i] !== null ? Math.round(idx[i]!) : null);
	const history = $derived.by(() => {
		const rows: { label: string; s: number | null }[] = [
			{ label: 'Yesterday', s: scoreAt(L - 1) },
			{ label: 'Last week', s: scoreAt(L - 7) },
			{ label: 'Last month', s: scoreAt(L - 30) }
		];
		// The last time the mood was on the other side.
		const wantGreed = score === null || score <= 55;
		for (let i = L; i >= 0; i--) {
			const s = scoreAt(i);
			if (s !== null && (wantGreed ? s > 55 : s < 45)) {
				rows.push({ label: `Last time in ${wantGreed ? 'greed' : 'fear'} · ${longDate(fg!.dates[i]).replace(/, \d{4}$/, '')}`, s });
				break;
			}
		}
		return rows;
	});

	// ---------- the local market's figures ----------
	const lastOf = (xs: (number | null)[], i = L) => {
		for (let j = i; j >= 0; j--) if (xs[j] !== null) return xs[j];
		return null;
	};
	const domNow = $derived(fg ? lastOf(fg.dominance) : null);
	const domBefore = $derived(fg ? lastOf(fg.dominance, beforeI) : null);
	const capNow = $derived(fg ? lastOf(fg.stableCap) : null);
	const cap30 = $derived(fg ? lastOf(fg.stableCap, L - 30) : null);
	const premNow = $derived(mk ? lastOf(mk.premium) : null);
	const premBefore = $derived(mk ? lastOf(mk.premium, beforeI) : null);
	const sprNow = $derived(mk ? lastOf(mk.spread) : null);
	const sprBefore = $derived(mk ? lastOf(mk.spread, beforeI) : null);
	const pts = (a: number | null, b: number | null, d = 2) => (a === null || b === null ? null : `${a - b >= 0 ? '▲' : '▼'} ${num(Math.abs(a - b), d)} pts`);
	const since = $derived(streak > 1 ? `since this ${moodWord === 'calm' ? 'calm' : moodWord} began` : 'since yesterday');
	const kpis = $derived([
		{ label: 'Stablecoin dominance', src: 'CoinGecko', value: domNow === null ? '—' : num(domNow, 2) + '%', sub: pts(domNow, domBefore) ? `${pts(domNow, domBefore)} ${since}` : 'Share of the crypto market' },
		{ label: 'Stablecoin supply', src: 'CoinGecko', value: compact(capNow), sub: capNow !== null && cap30 !== null ? `${capNow >= cap30 ? '▲' : '▼'} ${compact(Math.abs(capNow - cap30))} in 30 days` : 'Largest stablecoins' },
		{ label: `USDT/${market ?? '—'} premium`, src: 'Monierate', value: pct(premNow), sub: pts(premNow, premBefore) ? `${pts(premNow, premBefore)} ${since}` : premNow === null ? 'No rate history yet' : `Over the ${mk?.refLabel ?? 'official'} rate` },
		{ label: `USDT/${market ?? '—'} spread`, src: 'Monierate', value: sprNow === null ? '—' : num(sprNow, 2) + '%', sub: pts(sprNow, sprBefore) ? `${pts(sprNow, sprBefore)} ${since}` : sprNow === null ? 'Not enough history yet' : 'Gap from the market rate' }
	]);
	const notes = $derived.by(() => {
		const out: string[] = [];
		const when = streak > 1 ? `since ${began}` : 'since yesterday';
		if (domNow !== null && domBefore !== null) {
			const rose = domNow >= domBefore;
			out.push(`Stablecoin dominance ${rose ? 'rose' : 'fell'} from ${num(domBefore, 2)}% to ${num(domNow, 2)}% ${when}: ${rose ? 'traders are selling other coins and waiting in dollars' : 'traders are spending stablecoins on other coins'}.`);
		}
		if (premNow !== null && premBefore !== null && meta && mk)
			out.push(`In ${meta.country}, USDT now trades at ${pct(premNow)} against the ${mk.refLabel} rate, ${premNow >= premBefore ? 'up' : 'down'} from ${pct(premBefore)} ${streak > 1 ? `before this ${moodWord} began` : 'a day earlier'}.`);
		if (sprNow !== null && sprBefore !== null) {
			const wider = sprNow > sprBefore;
			out.push(`Spreads have ${wider ? 'widened' : 'narrowed'}, so buying and selling USDT costs ${wider ? 'more' : 'less'} than ${streak > 1 ? `before ${began}` : 'yesterday'}.`);
		}
		return out;
	});

	// ---------- timeline ----------
	const DAYS = { '30D': 30, '90D': 90, '1Y': 365, All: Infinity } as const;
	const from = $derived(Math.max(0, n - Math.min(n, DAYS[range])));
	const cut = <T,>(xs: T[]) => xs.slice(from);
	const panes = $derived(
		fg
			? [
					{ title: `Stablerate Fear & Greed Index · ${meta?.country ?? ''}`, sub: '0 is extreme fear, 100 is extreme greed.', values: cut(idx), format: (v: number) => String(Math.round(v)), text: (v: number) => `${Math.round(v)} · ${moodOf(v)}`, tipLabel: 'Fear & Greed', height: 200, color: 'var(--fg)', zones: true },
					{ title: 'Stablecoin dominance', sub: 'Stablecoins’ share of the whole crypto market cap. Rises when traders sell into dollars.', values: cut(fg.dominance), format: (v: number) => num(v, 1) + '%', text: (v: number) => num(v, 2) + '%', tipLabel: 'Stablecoin dominance', height: 140, color: 'var(--chart-buy)', area: true },
					...(mk && mk.premium.some((v) => v !== null)
						? [{ title: `USDT/${market} premium over the ${mk.refLabel} rate`, sub: `How much more USDT costs in ${meta?.country} than the ${mk.refLabel} dollar rate.`, values: cut(mk.premium), format: (v: number) => pct(v, 1), text: (v: number) => pct(v), tipLabel: `USDT/${market} premium`, height: 140, color: 'var(--chart-buy)', area: true }]
						: [])
				]
			: []
	);

	// ---------- what each mood has meant ----------
	const moods = $derived.by(() => {
		if (!fg) return [];
		const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
		return BANDS.map((b) => {
			const days: number[] = [];
			idx.forEach((v, i) => v !== null && moodOf(v) === b.mood && days.push(i));
			const pick = (xs: (number | null)[] | undefined) => avg(days.map((i) => xs?.[i] ?? null).filter((v): v is number => v !== null));
			const supply = avg(days.map((i) => (i + 30 <= L && fg.stableCap[i] !== null && fg.stableCap[i + 30] !== null ? fg.stableCap[i + 30]! - fg.stableCap[i]! : null)).filter((v): v is number => v !== null));
			return { ...b, days: days.length, dom: pick(fg.dominance), supply, prem: pick(mk?.premium), spread: pick(mk?.spread) };
		});
	});
	const period = $derived(n ? `${longDate(fg!.dates[0])} to ${longDate(fg!.dates[L])}` : '');

	// ---------- local premium during this mood ----------
	const markets = $derived(
		(fg?.markets ?? [])
			.filter((m) => m.premium.some((v) => v !== null))
			.map((m) => {
				const now = lastOf(m.premium, m.premium.length - 1), before = lastOf(m.premium, beforeI);
				const spark = m.premium.slice(beforeI).filter((v): v is number => v !== null);
				return { local: m.local, country: currencyMeta(m.local).country, now, before, diff: now !== null && before !== null ? now - before : null, spark };
			})
			.filter((m) => m.now !== null)
			.sort((a, b) => (b.now ?? 0) - (a.now ?? 0))
	);
	// The market you picked always has a row, even before it has any premium history,
	// so the table never shows only other countries.
	const marketRows = $derived(
		market && !markets.some((m) => m.local === market)
			? [{ local: market, country: currencyMeta(market).country, now: null, before: null, diff: null, spark: [] as number[], none: true }, ...markets.map((m) => ({ ...m, none: false }))]
			: markets.map((m) => ({ ...m, none: false }))
	);
	// Whether the picked market has any premium / spread history at all (else the mood table says so).
	const hasPrem = $derived(!!mk?.premium.some((v) => v !== null));
	const hasSpread = $derived(!!mk?.spread.some((v) => v !== null));
	const maxPrem = $derived(Math.max(1, ...markets.map((m) => Math.abs(m.now ?? 0))));
	const beforeDate = $derived(n ? longDate(fg!.dates[beforeI]).replace(/, \d{4}$/, '') : '');

	const FAQ = [
		{ q: 'What is the Crypto Fear & Greed Index?', a: 'Stablerate’s own daily score from 0 to 100 for how fearful or greedy crypto traders are. It combines market data from CoinGecko with local stablecoin rates from Monierate, so it also shows how fear reaches the price of dollars in each country.' },
		{ q: 'Why does fear change stablecoin prices?', a: 'When traders are afraid they sell other coins for stablecoins, so stablecoin supply and dominance tend to rise. Where the local currency is weak, more people want USDT, which can push its price further above the official rate.' },
		{ q: 'Is it a signal to buy or sell?', a: 'No. It describes the mood of the market; it doesn’t predict prices. For information only, not financial advice.' },
		{ q: 'Where does the data come from?', a: 'Stablerate calculates the index once a day. Market data (price swings, momentum, volume, stablecoin dominance and supply) comes from CoinGecko. Local USDT rates, premium and spread come from Monierate; on the rest of the site they update every 2 minutes.' }
	];
	const toneCls = (s: number | null) => (s === null ? 'text-muted' : toneOf(s) === 'down' ? 'text-down' : toneOf(s) === 'up' ? 'text-up' : 'text-muted');
	const swatch = (m: Mood) => `background: ${MOOD_COLOR[m]}`;
</script>

<Seo
	title="Crypto Fear & Greed Index today: market mood and stablecoins · Stablerate"
	description="Stablerate’s Crypto Fear & Greed Index, updated daily: today’s market mood, its history, and what fear and greed do to stablecoin supply and local USDT prices."
	canonical={canonical('/fear-and-greed')}
	image="/og-images/markets.jpg"
	faq={FAQ}
	jsonld={[{ '@context': 'https://schema.org', '@type': 'Dataset', name: 'Stablerate Crypto Fear & Greed Index', description: 'A daily 0–100 score of crypto market mood calculated by Stablerate from six inputs: Bitcoin volatility, market momentum and trading volume, stablecoin dominance (CoinGecko), and local USDT premiums and spreads (Monierate). Updated once a day.', url: canonical('/fear-and-greed'), creator: ORGANIZATION, isAccessibleForFree: true, variableMeasured: ['Fear & Greed Index', 'Stablecoin dominance', 'Local USDT premium'], ...(n ? { temporalCoverage: `${fg!.dates[0]}/${fg!.dates[L]}` } : {}) }]}
/>

<Breadcrumbs items={[['Home', '/'], ['Markets', '/markets'], ['Fear & Greed']]} />
<main class="wrap flex flex-col gap-4 pt-2 md:gap-6 md:pt-8">
	<div>
		<div>
			<p class="label mb-2.5 text-[10px]! text-muted md:mb-3.5 md:text-[11px]!"><span class="md:hidden">Stablerate index · daily, 00:00 UTC</span><span class="hidden md:inline">Stablerate index · updated daily at 00:00 UTC</span></p>
			<h1 class="text-[length:clamp(34px,calc(24.36px_+_2.472vw),56px)] leading-[1.06] tracking-[-0.03em] md:leading-[1.04]">Crypto <span class="text-accent">Fear &amp; Greed</span> Index</h1>
			<p class="mt-3.5 max-w-140 text-sm leading-relaxed text-muted md:mt-5 md:text-base">Stablerate’s daily score of crypto market mood, built from CoinGecko market data and Monierate local stablecoin rates.</p>
		</div>
	</div>

	<!-- The range and market bar stays pinned under the site's top bar while the sections it
	     changes are on screen; this wrapper ends after the last of them, the local premium table. -->
	<div class="flex flex-col gap-4 md:gap-6">
	<div class="fg-bar sticky z-20 -my-2.5 flex flex-wrap items-center justify-between gap-2 bg-bg py-2.5 md:my-0 md:gap-3 md:border-y md:border-line-mid md:py-3.5" style="top: var(--pin-h, 0px)">
		<Chips options={data.ranges} value={range} label="Time range" href={(r) => q({ range: r })} onpick={pickRange} />
		{#if fg?.markets.length}
			<div class="flex items-center gap-2.5">
				<span class="label hidden text-[10px]! text-muted md:inline">Local market</span>
				<Dropdown variant="compact" align="right" label="Local market" value={market ?? ''} search={fg.markets.length > 8} searchPlaceholder="Search country or currency" groups={[{ items: fg.markets.map((m) => ({ value: m.local, label: `USDT/${m.local}`, sub: currencyMeta(m.local).country, icon: m.local })) }]} onpick={pickMarket} />
			</div>
		{/if}
	</div>

	{#if !fg || !n || score === null || !mood}
		<section class="card"><Empty>The index needs 90 days of history before its first score. It will appear here once there is enough data.</Empty></section>
	{:else}
		<div class="grid grid-cols-[minmax(0,1fr)] gap-4 md:gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]" data-nosnippet>
			<section class="card flex flex-col gap-3.5 p-4 md:gap-4.5 md:p-6" aria-labelledby="fg-h">
				<div class="flex items-center justify-between gap-3"><h2 id="fg-h" class="text-[17px] md:text-xl">Fear &amp; Greed today</h2>{#if published}<span class="tag">{longDate(published)}</span>{/if}</div>
				<IndexGauge value={score} />
				<p class="text-center text-[13px] text-muted">{#if streak > 1}{mood} for <span class="text-fg">{streak} days in a row</span>, since {began}.{:else}<span class="text-fg">{mood}</span> today, after {moodOf(idx[L - 1] ?? score).toLowerCase()} yesterday.{/if}</p>
				<div>
					{#each history as h (h.label)}
						<div class="flex justify-between gap-3 border-t border-line-soft py-2.75 text-[13px] md:py-3 md:text-sm"><span class="text-muted">{h.label}</span><span class="num whitespace-nowrap {toneCls(h.s)}">{h.s === null ? '—' : `${moodOf(h.s)} (${h.s})`}</span></div>
					{/each}
				</div>
			</section>
			<div class="flex min-w-0 flex-col gap-4 md:gap-6">
				<div class="grid grid-cols-2 gap-2.5 md:gap-3">
					{#each kpis as k (k.label)}
						<div class="card fit-box p-3.5 md:p-5">
							<div class="flex items-center justify-between gap-2"><p class="card-title">{k.label}</p><span class="tag hidden md:inline">{k.src}</span></div>
							<p class="num fit mt-2 tracking-[-0.02em] [--fit-max:22px] md:mt-3 md:[--fit-max:32px]" style="--n: {k.value.length}">{k.value}</p>
							<p class="mt-1 text-[11px] leading-[1.4] md:mt-1.5 md:text-xs {k.sub.startsWith('▲') ? 'text-up' : k.sub.startsWith('▼') ? 'text-down' : 'text-muted'}">{k.sub}</p>
							<p class="label mt-2 text-[8px]! text-muted md:hidden">{k.src}</p>
						</div>
					{/each}
				</div>
				<section class="card flex-1 p-4 md:px-6 md:py-5" aria-labelledby="wf-h">
					<h2 id="wf-h" class="text-[17px] md:text-lg">What the {moodWord === 'calm' ? 'current mood' : moodWord} is doing to stablecoins</h2>
					<ul class="mt-2 flex flex-col md:mt-3">
						{#each notes as t (t)}<li class="flex gap-2.5 border-t border-line-soft py-3 text-sm leading-normal md:gap-3"><span aria-hidden="true" class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent"></span><span>{t}</span></li>{/each}
					</ul>
				</section>
			</div>
		</div>

		<section class="card p-4 md:p-6" aria-labelledby="tl-h" data-nosnippet>
			<h2 id="tl-h" class="text-[17px] md:text-xl">Sentiment and stablecoins, on one timeline</h2>
			<p class="mt-1 mb-2 text-[13px] leading-normal text-muted">Three charts, same dates. <span class="md:hidden">Touch</span><span class="hidden md:inline">Hover</span> any of them to read that day in all three.</p>
			<div class="hidden md:block"><StackedTimeline dates={cut(fg.dates)} {panes} /></div>
			<div class="md:hidden"><StackedTimeline dates={cut(fg.dates)} {panes} compact /></div>
		</section>

		<section class="card overflow-hidden" aria-labelledby="md-h" data-nosnippet>
			<div class="px-4 pt-4 pb-2 md:px-6 md:pt-5">
				<h2 id="md-h" class="text-[17px] md:text-lg">What each mood has meant for stablecoins</h2>
				<p class="mt-1 text-[13px] leading-normal text-muted">Averages from {period}, grouped by that day’s Fear &amp; Greed score. Supply change is over the 30 days that followed. Stablecoin dominance, the local premium and spreads are three of the index’s six inputs, so part of these differences comes from how the score is built.</p>
			</div>
			<Marked rows={(moods).length} top={0} class="md:hidden">
			<ul>
				{#each moods as m (m.mood)}
					<li class="border-t border-line-soft px-4 py-3">
						<div class="flex items-center justify-between gap-2"><span class="inline-flex items-center gap-2 text-sm"><span aria-hidden="true" class="h-2.5 w-2.5 rounded-[3px]" style={swatch(m.mood)}></span>{m.mood}{#if m.mood === mood}<span class="tag border-accent! text-accent-fg!">Now</span>{/if}</span><span class="num text-xs text-muted">{m.from}–{m.to} · {m.days} days</span></div>
						<div class="num mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[13px]">
							<span class="text-muted">Dominance</span><span class="text-right">{m.dom === null ? '—' : num(m.dom, 1) + '%'}</span>
							<span class="text-muted">Supply, next 30 days</span><span class="text-right">{m.supply === null ? '—' : (m.supply >= 0 ? '+' : '−') + compact(Math.abs(m.supply))}</span>
							<span class="text-muted">USDT/{market} premium</span><span class="text-right {hasPrem ? '' : 'text-xs text-muted'}">{hasPrem ? pct(m.prem, 1) : 'No history yet'}</span>
							<span class="text-muted">USDT/{market} spread</span><span class="text-right {hasSpread ? '' : 'text-xs text-muted'}">{hasSpread ? (m.spread === null ? '—' : num(m.spread, 2) + '%') : 'No history yet'}</span>
						</div>
					</li>
				{/each}
			</ul>
			</Marked>
			<Marked rows={(moods).length} top={36} class="hidden md:block">
			<div class="overflow-x-auto">
				<table class="num w-full min-w-225 text-sm">
					<thead><tr class="label text-[9px]! text-muted"><th scope="col" class="px-6 py-2.5 text-left font-normal">Mood</th><th scope="col" class="px-3 py-2.5 text-left font-normal">Score</th><th scope="col" class="px-3 py-2.5 text-right font-normal">Days</th><th scope="col" class="px-3 py-2.5 text-right font-normal">Stablecoin dominance</th><th scope="col" class="px-3 py-2.5 text-right font-normal">Supply, next 30 days</th><th scope="col" class="px-3 py-2.5 text-right font-normal">USDT/{market} premium</th><th scope="col" class="px-6 py-2.5 text-right font-normal">USDT/{market} spread</th></tr></thead>
					<tbody>
						{#each moods as m (m.mood)}
							<tr class="border-t border-line-soft hover:bg-surface-2">
								<td class="px-6 py-3"><span class="inline-flex items-center gap-2.5"><span aria-hidden="true" class="h-2.5 w-2.5 rounded-[3px]" style={swatch(m.mood)}></span>{m.mood}{#if m.mood === mood}<span class="tag ml-2 border-accent! text-accent-fg!">Now</span>{/if}</span></td>
								<td class="px-3 py-3 text-muted">{m.from}–{m.to}</td>
								<td class="px-3 py-3 text-right">{m.days}</td>
								<td class="px-3 py-3 text-right">{m.dom === null ? '—' : num(m.dom, 1) + '%'}</td>
								<td class="px-3 py-3 text-right">{m.supply === null ? '—' : (m.supply >= 0 ? '+' : '−') + compact(Math.abs(m.supply))}</td>
								<td class="px-3 py-3 text-right {hasPrem ? '' : 'text-xs text-muted'}">{hasPrem ? pct(m.prem, 1) : 'No history yet'}</td>
								<td class="px-6 py-3 text-right {hasSpread ? '' : 'text-xs text-muted'}">{hasSpread ? (m.spread === null ? '—' : num(m.spread, 2) + '%') : 'No history yet'}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			</Marked>
		</section>

		{#if marketRows.length}
			<section class="card overflow-hidden" aria-labelledby="lm-h" data-nosnippet>
				<div class="px-4 pt-4 pb-2 md:px-6 md:pt-5">
					<h2 id="lm-h" class="text-[17px] md:text-lg">Local USDT premium during this {moodWord}</h2>
					<p class="mt-1 text-[13px] leading-normal text-muted">How much more USDT costs than each country’s official or mid-market dollar rate, now and the day before this {moodWord} began ({beforeDate}).</p>
				</div>
				<Marked rows={(marketRows).length} top={0} class="md:hidden">
				<ul>
					{#each marketRows as m (m.local)}
						<li class="border-t border-line-soft"><a href={q({ market: m.local })} data-sveltekit-preload-data="off" onclick={(e) => inPlace(e, () => pickMarket(m.local))} class="num grid min-h-11 grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 px-4 py-3">
							<span class="text-sm">{m.country} <span class="label ml-1 text-[10px]! text-muted">{m.local}</span></span>{#if m.none}<span class="text-right text-xs text-muted">No rate history yet</span>{:else}<span class="text-right text-sm">{pct(m.now)}</span>
							<span class="text-xs text-muted">Before {pct(m.before)}</span><span class="text-right text-xs {m.diff === null ? 'text-muted' : m.diff >= 0 ? 'text-up' : 'text-down'}">{pts(m.now, m.before) ?? '—'}</span>{/if}
						</a></li>
					{/each}
				</ul>
				</Marked>
				<Marked rows={(marketRows).length} top={36} class="hidden md:block">
				<div class="overflow-x-auto">
					<table class="num w-full min-w-225 text-sm">
						<thead><tr class="label text-[9px]! text-muted"><th scope="col" class="px-6 py-2.5 text-left font-normal">Market</th><th scope="col" class="w-60 px-3 py-2.5 text-left font-normal">Premium now</th><th scope="col" class="px-3 py-2.5 text-right font-normal">Before the {moodWord}</th><th scope="col" class="px-3 py-2.5 text-right font-normal">Change</th><th scope="col" class="px-6 py-2.5 text-right font-normal">Since {began}</th></tr></thead>
						<tbody>
							{#each marketRows as m (m.local)}
								<tr class="border-t border-line-soft {m.local === market ? 'bg-accent-soft' : 'hover:bg-surface-2'}">
									<td class="px-6 py-3"><a href={q({ market: m.local })} data-sveltekit-preload-data="off" onclick={(e) => inPlace(e, () => pickMarket(m.local))} class="hover:text-accent-fg">{m.country} <span class="label ml-1.5 text-[10px]! text-muted">{m.local}</span></a></td>
									{#if m.none}
										<td colspan="4" class="px-6 py-3 text-right text-xs text-muted">No rate history yet. Premiums appear once we have a few days of {m.local} rates.</td>
									{:else}
									<td class="px-3 py-3"><span class="flex items-center gap-2.5"><span class="h-1.5 flex-1 overflow-hidden rounded-full bg-(--chart-grid)"><span class="block h-full rounded-full bg-(--chart-buy)" style="width: {(Math.abs(m.now ?? 0) / maxPrem) * 100}%"></span></span><span class="w-13 text-right">{pct(m.now)}</span></span></td>
									<td class="px-3 py-3 text-right text-muted">{pct(m.before)}</td>
									<td class="px-3 py-3 text-right {m.diff === null ? 'text-muted' : m.diff >= 0 ? 'text-up' : 'text-down'}">{pts(m.now, m.before) ?? '—'}</td>
									<td class="px-6 py-2 text-right">{#if m.spark.length > 1}<Sparkline values={m.spark} width={100} height={28} label="{m.country} premium since {beforeDate}" />{:else}<span class="text-xs text-muted">—</span>{/if}</td>
									{/if}
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				</Marked>
			</section>
		{/if}
	{/if}
	</div>

	<div class="grid grid-cols-[minmax(0,1fr)] items-start gap-4 md:gap-6 lg:grid-cols-2">
		<section class="card p-4 md:p-6" aria-labelledby="hr-h">
			<h2 id="hr-h" class="text-[17px] md:text-lg">How to read the score</h2>
			<p class="mt-1 hidden text-[13px] leading-normal text-muted md:block">The index sums up the crypto market’s mood in one number from 0 to 100, once a day.</p>
			<div class="mt-2 md:mt-3">
				{#each BANDS as b (b.mood)}
					<div class="grid grid-cols-[14px_minmax(0,1fr)] items-center gap-x-2.5 gap-y-1 border-t border-line-soft py-3 text-sm md:grid-cols-[14px_64px_112px_minmax(0,1fr)] md:gap-3">
						<span aria-hidden="true" class="h-2.5 w-2.5 rounded-[3px]" style={swatch(b.mood)}></span>
						<span class="num hidden text-muted md:inline">{b.from}–{b.to}</span>
						<span>{b.mood}<span class="num ml-1 text-xs text-muted md:hidden">{b.from}–{b.to}</span></span>
						<span class="col-start-2 text-[13px] leading-normal text-muted md:col-start-auto">{b.text}</span>
					</div>
				{/each}
			</div>
		</section>
		<section class="card p-4 md:p-6" aria-labelledby="hc-h">
			<h2 id="hc-h" class="text-[17px] md:text-lg">How we calculate it</h2>
			<p class="mt-1 text-[13px] leading-normal text-muted">Six inputs, each scored 0 to 100 against its own last 90 days, then weighted and added up. Crypto market inputs count for 60%, stablecoin and local inputs for 40%. The first four are the same for every market; premium and spreads come from the market you pick. Where a market doesn’t have enough history for one of them yet, its score uses the other inputs.</p>
			<div class="mt-2 md:mt-3">
				{#each INPUTS as x (x.key)}
					<div class="border-t border-line-soft py-3 md:grid md:grid-cols-[minmax(0,1fr)_88px_48px] md:items-center md:gap-3">
						<div class="flex justify-between gap-2 text-sm md:block"><span>{x.name}</span><span class="num text-xs text-muted md:hidden">{Math.round(x.weight * 100)}%</span><span class="mt-1 block text-xs leading-[1.4] text-muted max-md:hidden">{x.text}</span></div>
						<p class="mt-1 text-xs leading-[1.4] text-muted md:hidden">{x.text}</p>
						<span class="tag mt-2 inline-block md:mt-0 md:justify-self-start">{x.source}</span>
						<span class="num hidden text-right text-sm text-muted md:block">{Math.round(x.weight * 100)}%</span>
					</div>
				{/each}
			</div>
		</section>
	</div>

	<Faq items={FAQ} title="Questions" />
	<p class="text-xs leading-relaxed text-muted">Fear &amp; Greed Index calculated by Stablerate once a day from CoinGecko market data and Monierate local rates. For information only, not financial advice.</p>
</main>

<style>
	/* Phones: the range chips drop their edge-to-edge scroll bleed here, so they and the market
	   picker share one row and the pinned bar stays short. */
	@media (max-width: 47.999rem) {
		.fg-bar :global(.noscroll) {
			margin-inline: 0;
			padding-inline: 0;
		}
	}
</style>
