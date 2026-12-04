<script lang="ts">
	// Exchange page, as on the Exchange / Exchange-mobile boards.
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import RateChart from '#lib/components/RateChart.svelte';
	import ProviderIcon from '#lib/components/ProviderIcon.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import SocialIcon, { type SocialKind } from '#lib/components/SocialIcon.svelte';
	import PairIcon from '#lib/components/PairIcon.svelte';
	import { displayCoin } from '#lib/coins.ts';
	import { currencyMeta } from '#lib/currencies.ts';
	import { money, signed, ago, shortDate, longDate, num, pct, change } from '#lib/format.ts';
	import { loader, setQuery } from '#lib/inplace.ts';
	import type { PairView } from '#lib/server/exchange-pair.ts';

	let { data } = $props();
	const p = $derived(data.ex.profile);

	// The pair picker, the pairs table and the range buttons switch in place: a
	// year of history is already here, so a range only slices it; another pair
	// comes from /data/exchange (the others preloaded). The address updates
	// without a new history entry, so Back leaves the page.
	let view = $derived<PairView | null>(data.chosen ? { chosen: data.chosen, board: data.board!, history: data.history, official: data.official } : null);
	let range = $derived(data.range);
	const pairKey = (x: { coin: string; local: string }) => `${x.coin}/${x.local}`;
	const pairData = $derived.by(() => {
		const l = loader<PairView>((k) => {
			const [cc, ll] = k.split('/');
			return `/data/exchange?code=${data.ex.profile.code}&coin=${cc}&cur=${ll}`;
		});
		if (data.chosen) l.seed(pairKey(data.chosen), { chosen: data.chosen, board: data.board!, history: data.history, official: data.official });
		return l;
	});
	let loadingPair = $state<string | null>(null);
	async function choosePair(cc: string, ll: string) {
		const k = `${cc}/${ll}`;
		if (view && k === pairKey(view.chosen)) return;
		setQuery({ coin: cc, cur: ll, range });
		loadingPair = k;
		const v = await pairData.get(k);
		if (loadingPair !== k) return; // another pair was picked meanwhile
		loadingPair = null;
		if (v) view = v;
		else location.href = `/exchanges/${p.code}?coin=${cc}&cur=${ll}&range=${range}`; // fall back to a normal load
	}
	function pickRange(r: string) {
		range = r as typeof range;
		setQuery({ range: r });
	}
	$effect(() => pairData.preload(data.pairs.filter((x) => !data.chosen || pairKey(x) !== pairKey(data.chosen)).slice(0, 8).map(pairKey)));
	/** A plain click switches in place; modified clicks (new tab etc.) follow the link. */
	const inPlace = (e: MouseEvent, run: () => void) => {
		if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
		e.preventDefault();
		run();
	};

	const c = $derived(view?.chosen ?? null);
	const b = $derived(view?.board ?? null);
	const coin = $derived(c ? displayCoin(c.coin) : '');
	const local = $derived(c?.local ?? data.local);
	const meta = $derived(currencyMeta(local));
	const me = $derived(b?.providers.find((r) => r.code === p.code) ?? null);
	const buy = $derived(me?.buy ?? c?.rate.rate_buy ?? null);
	const sell = $derived(me?.sell ?? c?.rate.rate_sell ?? null);
	const mid = $derived(buy && sell ? (buy + sell) / 2 : (buy ?? sell));
	const spread = $derived(buy && sell ? buy - sell : null);
	const PRO = 'https://pro.monierate.com';
	const site = $derived(p.link ?? p.links?.[0]?.url ?? null);
	const now = Date.now();

	// Ranks among every exchange quoting this pair.
	const quoting = $derived(b?.providers.length ?? 0);
	const buyRank = $derived(b && buy ? [...b.providers].filter((r) => r.buy).sort((x, y) => x.buy! - y.buy!).findIndex((r) => r.code === p.code) + 1 : null);
	const sellRank = $derived(b && sell ? [...b.providers].filter((r) => r.sell).sort((x, y) => y.sell! - x.sell!).findIndex((r) => r.code === p.code) + 1 : null);
	const vsMarket = $derived(buy && b?.stats.buy ? buy - b.stats.buy : null);

	// History (daily, oldest first) and the slices the page needs.
	const RANGE_DAYS: Record<string, number> = { '7D': 7, '30D': 30, '90D': 90, '1Y': 365 };
	const since = (days: number) => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
	const h = $derived(view?.history ?? []);
	const last = (days: number) => h.filter((x) => x.date > since(days + 1));
	const chartH = $derived(last(RANGE_DAYS[range]));
	const month = $derived(last(30));
	const hi30 = $derived(month.length ? month.reduce((a, x) => (x.high > a.high ? x : a)) : null);
	const lo30 = $derived(month.length ? month.reduce((a, x) => (x.low < a.low ? x : a)) : null);
	const monthAgo = $derived(month[0]?.open ?? null);
	const monthChange = $derived(buy && monthAgo ? (buy / monthAgo - 1) * 100 : null);
	const dates = $derived(chartH.map((x) => x.date));
	const official = $derived(dates.map((d) => (view?.official ?? []).find((o) => o.date === d)?.close ?? null));
	const hasOfficial = $derived(official.some((v) => v !== null));
	const ohlc = $derived(
		[...month].reverse().slice(0, 7).map((x, i, arr) => {
			const prevClose = [...month].reverse()[i + 1]?.close;
			return { ...x, chg: prevClose ? (x.close / prevClose - 1) * 100 : null };
		})
	);
	const stats = $derived(
		[7, 30, 90].map((d) => {
			const s = last(d);
			if (!s.length) return { d, hi: null, lo: null, avg: null, chg: null };
			return {
				d,
				hi: Math.max(...s.map((x) => x.high)),
				lo: Math.min(...s.map((x) => x.low)),
				avg: s.reduce((a, x) => a + x.close, 0) / s.length,
				chg: (s[s.length - 1].close / s[0].open - 1) * 100
			};
		})
	);

	// Quick convert.
	let side = $state<'buy' | 'sell'>('buy');
	let text = $state('1,000');
	const amount = $derived(Number(text.replace(/,/g, '')) || 0);
	const quick = $derived(side === 'buy' ? (buy ? amount / buy : null) : sell ? amount * sell : null);

	const coinSteps = [1, 5, 10, 20, 50, 100, 500, 1000];
	const localSteps = $derived.by(() => {
		const unit = buy ? 10 ** Math.max(0, Math.round(Math.log10(buy))) : 1;
		return [1, 5, 10, 20, 50, 100, 500, 1000].map((k) => k * unit);
	});

	const coins = $derived([...new Set([...data.pairs, ...data.crossPairs].map((x) => displayCoin(x.coin)))]);
	const extras = $derived(data.ex.extras as { kind: string; paymentMethods: string[]; faq: { q: string; a: string }[]; platforms?: string; kyc?: string });

	// Extra profile fields Monierate keeps for some exchanges (empty ones are skipped).
	type MrProfile = {
		legal_name?: string; rc_number?: string; headquarters?: string; operating_status?: string; platforms?: string[]; payment_methods?: string[];
		kyc_required?: boolean | null; countries?: string[]; settlement_time?: string; fees_note?: string; min_ticket_size?: string;
		pros?: string[]; cons?: string[]; featured_publications?: { url: string; title: string; description?: string | null }[];
	};
	const mp = $derived(p as typeof p & MrProfile);
	const words = (v: string) => v.replace(/[_-]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
	const list = (v?: string[]) => (v?.length ? v.map(words).join(', ') : null);
	const facts = $derived(
		[
			['Type', extras.kind],
			['Legal name', mp.legal_name],
			['Registration (RC)', mp.rc_number],
			['Headquarters', mp.headquarters],
			['Status', mp.operating_status ? words(mp.operating_status) : null],
			['Platforms', list(mp.platforms) ?? extras.platforms],
			['KYC required', mp.kyc_required === true ? 'Yes' : mp.kyc_required === false ? 'No' : extras.kyc],
			['Countries', list(mp.countries)],
			['Settlement', mp.settlement_time],
			['Minimum', mp.min_ticket_size],
			['Fees', mp.fees_note],
			['Stablecoins', coins.join(', ')]
		].filter(([, v]) => v) as [string, string][]
	);
	const payMethods = $derived([...new Set([...(mp.payment_methods ?? []).map(words), ...extras.paymentMethods])]);
	const press = $derived((mp.featured_publications ?? []).filter((x) => x.url && x.title).slice(0, 4));

	// Social accounts as brand icons with @handles; a handle that's already a link is used as is.
	const SOCIAL: Record<string, { kind: SocialKind; url: (h: string) => string }> = {
		x: { kind: 'x', url: (h) => `https://x.com/${h}` },
		twitter: { kind: 'x', url: (h) => `https://x.com/${h}` },
		instagram: { kind: 'instagram', url: (h) => `https://www.instagram.com/${h}` },
		linkedin: { kind: 'linkedin', url: (h) => `https://www.linkedin.com/company/${h}` },
		telegram: { kind: 'telegram', url: (h) => `https://t.me/${h}` },
		facebook: { kind: 'facebook', url: (h) => `https://www.facebook.com/${h}` },
		tiktok: { kind: 'tiktok', url: (h) => `https://www.tiktok.com/@${h}` },
		youtube: { kind: 'youtube', url: (h) => `https://www.youtube.com/@${h}` },
		whatsapp: { kind: 'whatsapp', url: (h) => `https://wa.me/${h}` },
		discord: { kind: 'discord', url: (h) => `https://discord.gg/${h}` }
	};
	const handles = $derived(
		(p.media_handles ?? []).flatMap((m) => {
			const s = SOCIAL[m.media.toLowerCase()];
			const h = m.handle.trim().replace(/^@/, '');
			if (!s || !h) return [];
			const link = /^https?:\/\//.test(h);
			return [{ kind: s.kind, url: link ? h : s.url(h), label: link ? h.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') : `@${h}` }];
		})
	);
	const apps = $derived((p.links ?? []).filter((l) => /play\.google|apps\.apple/.test(l.url)));
	const storeName = (u: string) => (u.includes('play.google') ? 'Google Play' : 'App Store');
	const quickBlurb = $derived(p.about ?? p.bio ?? null);

	const faq = $derived(
		c
			? [
					{ q: `What is ${p.name}'s ${coin} to ${local} rate today?`, a: `1 ${coin} costs about ${money(buy, local)} to buy and pays about ${money(sell, local)} when you sell on ${p.name}, based on the latest quote Stablerate recorded${me ? ` (${ago(me.updated, now)})` : ''}.` },
					{ q: `How often does ${p.name} update its ${coin}/${local} rate?`, a: `Monierate collects ${p.name}'s quotes throughout the day, and Stablerate refreshes them every 2 minutes. The time of the latest quote is shown in the pairs table.` },
					{ q: `How much is 100 ${coin} on ${p.name}?`, a: `Selling 100 ${coin} on ${p.name} gets you about ${money(sell ? sell * 100 : null, local)}; buying 100 ${coin} costs about ${money(buy ? buy * 100 : null, local)}. Fees are not included.` },
					{ q: `Which stablecoins does ${p.name} support?`, a: `Stablerate sees ${p.name} quoting ${coins.join(', ')} against local currencies. Check ${p.name} directly for networks and limits.` },
					{ q: `Is ${p.name} the best place to buy ${coin} in ${meta.country}?`, a: buyRank ? `Right now ${p.name} ranks #${buyRank} of ${quoting} exchanges for buying ${coin} and #${sellRank ?? '—'} for selling. Compare every exchange on today's rates before you trade.` : `Compare every exchange on today's rates before you trade.` },
					...extras.faq
				]
			: extras.faq
	);
	let open = $state(0);

	function pickPair(e: Event) {
		const [cc, ll] = (e.currentTarget as HTMLSelectElement).value.split('/');
		choosePair(cc, ll);
	}
</script>

<svelte:head>
	<title>{p.name} {coin} rates{c ? ` in ${meta.country}` : ''} · Stablerate</title>
	<meta name="description" content="{p.name}'s live stablecoin buy and sell prices, history and how it compares with other exchanges." />
</svelte:head>

<Breadcrumbs items={[['Home', '/'], [p.name]]} />

<!-- Header -->
<div class="wrap flex flex-wrap items-end justify-between gap-6 pt-4 pb-6">
	<div class="flex items-center gap-4">
		<ProviderIcon src={data.ex.icon} name={p.name} size={56} />
		<div>
			<div class="flex flex-wrap items-center gap-2.5">
				<h1 class="text-[30px] leading-[1.1] tracking-[-0.03em] md:text-[40px]">{p.name}</h1>
				<span class="tag">{extras.kind}</span>
				{#if me && now - Date.parse(me.updated) < 3600000}<span class="tag border-accent! text-accent-fg!">Live feed</span>{/if}
			</div>
			{#if c}
				<p class="mt-1.5 text-sm text-muted">
					Quoting {coin}/{local} at {money(buy, local)} to buy{#if monthChange !== null}, {monthChange >= 0 ? 'up' : 'down'} {num(Math.abs(monthChange), 1)}% from {money(monthAgo, local)} a month ago{/if}.
				</p>
			{/if}
		</div>
	</div>
	<div class="flex gap-2">
		{#if data.pairs.length > 1 && c}
			<label class="btn relative bg-surface font-sans text-[13px]! normal-case! tracking-normal!">
				<span aria-hidden="true">{coin}/{local}</span><span class="text-muted" aria-hidden="true"><Icon name="chev" size={12} /></span>
				<select class="absolute inset-0 cursor-pointer opacity-0" aria-label="Pair" value="{c.coin}/{c.local}" onchange={pickPair}>
					{#each data.pairs as x (x.coin + x.local)}<option value="{x.coin}/{x.local}">{displayCoin(x.coin)}/{x.local}</option>{/each}
				</select>
			</label>
		{/if}
		{#if site}<a href={site} target="_blank" rel="noopener" class="btn btn-cta">Visit {p.name} <Icon name="ext" size={12} /></a>{/if}
	</div>
</div>

<div role="tablist" aria-label="Exchange sections" class="wrap flex gap-1 border-b border-line-mid">
	<a href="#analytics" role="tab" aria-selected="true" class="label border-b-2 border-cta px-3 py-3.5 text-[11px]!">Analytics</a>
	<a href="#profile" role="tab" aria-selected="false" class="label border-b-2 border-transparent px-3 py-3.5 text-[11px]! text-muted hover:text-fg">Profile</a>
</div>

<main class="wrap flex flex-col gap-6 pt-6 md:pt-8">
	{#if !c}
		<p class="card p-6 text-sm text-muted">{p.name} has no stablecoin pairs on Stablerate right now.</p>
	{:else}
		<section id="analytics" aria-label="Analytics" aria-busy={!!loadingPair} class="flex scroll-mt-6 flex-col gap-6 transition-opacity {loadingPair ? 'opacity-40' : ''}">
			<div class="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
				{#each [['Buy rate', money(buy, local), `${local} per ${coin}`], ['Sell rate', money(sell, local), `${local} per ${coin}`], ['Mid rate', money(mid, local), 'average of both'], ['Spread', money(spread, local), spread && mid ? `${num((spread / mid) * 100, 2)}% buy vs sell` : 'buy minus sell'], ['30D high', money(hi30?.high, local), hi30 ? shortDate(hi30.date) : 'no history yet'], ['30D low', money(lo30?.low, local), lo30 ? shortDate(lo30.date) : 'no history yet']] as [label, value, sub] (label)}
					<div class="card p-4">
						<p class="label text-[9px]! text-muted">{label}</p>
						<p class="num mt-2.5 text-[22px] tracking-[-0.02em] md:text-2xl">{value}</p>
						<p class="mt-1 text-[11px] text-muted">{sub}</p>
					</div>
				{/each}
			</div>

			<div class="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
				<section class="card min-w-0 p-4 md:p-5" aria-labelledby="rh-h">
					<div class="mb-4.5 flex flex-wrap items-center justify-between gap-3">
						<h2 id="rh-h" class="text-[17px] md:text-lg">Rate history</h2>
						<div class="flex flex-wrap gap-4 text-xs">
							<span class="inline-flex items-center gap-1.5"><span class="h-0.5 w-3.5 bg-(--chart-buy)"></span>{p.name}</span>
							{#if hasOfficial}<span class="inline-flex items-center gap-1.5"><span class="w-3.5 border-t-2 border-dashed border-(--chart-ref)"></span>{b?.reference.label ?? 'Official rate'}</span>{/if}
						</div>
						<div role="group" aria-label="Time range" class="flex gap-1.5">
							{#each Object.keys(RANGE_DAYS) as r (r)}
								<a href="?coin={c.coin}&cur={c.local}&range={r}" data-sveltekit-preload-data="off" onclick={(e) => inPlace(e, () => pickRange(r))} aria-current={range === r ? 'true' : undefined} class="btn h-11! px-2! text-[10px]! md:h-8! md:px-2.5! {range === r ? 'btn-on' : ''}">{r}</a>
							{/each}
						</div>
					</div>
					<RateChart {dates} height={300} format={(n) => money(n, local, 0)} label="{coin}/{local} on {p.name}, daily" series={[{ label: p.name, color: 'var(--chart-buy)', values: chartH.map((x) => x.close) }, ...(hasOfficial ? [{ label: b?.reference.label ?? 'Official rate', color: 'var(--chart-ref)', values: official, dashed: true }] : [])]} />
				</section>

				<section class="card flex flex-col gap-3.5 p-5" aria-labelledby="qc-h">
					<div class="flex items-center justify-between">
						<h2 id="qc-h" class="label text-[10px]!">Quick convert</h2>
						<div role="group" aria-label="Side" class="flex gap-1 rounded-lg border border-line p-0.75">
							<button type="button" aria-pressed={side === 'buy'} class="btn h-8! font-sans text-xs! normal-case! tracking-normal! {side === 'buy' ? '' : 'border-transparent!'}" onclick={() => (side = 'buy')}>Buy</button>
							<button type="button" aria-pressed={side === 'sell'} class="btn h-8! font-sans text-xs! normal-case! tracking-normal! {side === 'sell' ? '' : 'border-transparent!'}" onclick={() => (side = 'sell')}>Sell</button>
						</div>
					</div>
					<label class="flex flex-col gap-1.5"><span class="label text-[9px]! text-muted">You pay</span>
						<span class="field bg-bg!"><input bind:value={text} inputmode="decimal" class="num" aria-label="Amount in {side === 'buy' ? local : coin}" /><span class="label text-[11px]!">{side === 'buy' ? local : coin}</span></span></label>
					<label class="flex flex-col gap-1.5"><span class="label text-[9px]! text-muted">You get</span>
						<span class="field bg-bg!"><input value={quick === null ? '—' : num(quick, side === 'buy' ? 4 : 2)} readonly class="num" aria-label="Amount in {side === 'buy' ? coin : local}" /><span class="label text-[11px]!">{side === 'buy' ? coin : local}</span></span></label>
					<p class="text-xs text-muted">1 {coin} = {money(side === 'buy' ? buy : sell, local)} · {side} rate · fees not included</p>
					{#if site}<a href={site} target="_blank" rel="noopener" class="btn btn-cta h-11!">{side === 'buy' ? 'Buy' : 'Sell'} on {p.name} <Icon name="ext" size={12} /></a>{/if}
				</section>
			</div>

			<div class="grid grid-cols-3 gap-2 md:gap-4">
				<div class="card p-3 text-center md:p-4.5 md:text-left"><p class="label text-[8px]! text-muted md:text-[9px]!"><span class="md:hidden">Buy rank</span><span class="hidden md:inline">Rank · buying {coin}</span></p><p class="mt-1.5 text-lg md:mt-2 md:text-2xl">{buyRank ? `#${buyRank}` : '—'} <span class="hidden text-sm text-muted md:inline">of {quoting} exchanges</span></p></div>
				<div class="card p-3 text-center md:p-4.5 md:text-left"><p class="label text-[8px]! text-muted md:text-[9px]!"><span class="md:hidden">Sell rank</span><span class="hidden md:inline">Rank · selling {coin}</span></p><p class="mt-1.5 text-lg md:mt-2 md:text-2xl">{sellRank ? `#${sellRank}` : '—'} <span class="hidden text-sm text-muted md:inline">of {quoting} exchanges</span></p></div>
				<div class="card p-3 text-center md:p-4.5 md:text-left"><p class="label text-[8px]! text-muted md:text-[9px]!"><span class="md:hidden">Vs avg</span><span class="hidden md:inline">Vs market average</span></p><p class="num mt-1.5 text-lg md:mt-2 md:text-2xl">{signed(vsMarket, local, 2)} <span class="hidden text-sm text-muted md:inline">buy price</span></p></div>
			</div>

			<section class="card relative overflow-hidden" aria-labelledby="ohlc-h">
				<div class="flex items-center justify-between gap-3 px-4 py-4.5 md:px-5">
					<h2 id="ohlc-h" class="text-lg">Daily OHLC</h2>
					<span class="text-xs text-muted">Last {ohlc.length} of {month.length} days</span>
				</div>
				{#if ohlc.length}
					<div class="overflow-x-auto">
						<table class="num w-full text-[13px]">
							<thead><tr class="label text-[9px]! text-muted"><th scope="col" class="px-4 py-3 text-left font-normal md:px-5">Date</th><th scope="col" class="hidden px-3 py-3 text-right font-normal md:table-cell">Open</th><th scope="col" class="px-3 py-3 text-right font-normal">High</th><th scope="col" class="px-3 py-3 text-right font-normal">Low</th><th scope="col" class="px-3 py-3 text-right font-normal">Close</th><th scope="col" class="hidden px-4 py-3 text-right font-normal md:table-cell md:px-5">Change</th></tr></thead>
							<tbody>
								{#each ohlc as r (r.date)}
									<tr class="border-t border-line-soft hover:bg-surface-2"><td class="px-4 py-3 md:px-5"><span class="md:hidden">{shortDate(r.date)}</span><span class="hidden md:inline">{longDate(r.date)}</span></td><td class="hidden px-3 py-3 text-right md:table-cell">{money(r.open, local)}</td><td class="px-3 py-3 text-right">{money(r.high, local)}</td><td class="px-3 py-3 text-right">{money(r.low, local)}</td><td class="px-3 py-3 text-right">{money(r.close, local)}</td><td class="hidden px-4 py-3 text-right md:table-cell md:px-5 {r.chg === null ? 'text-muted' : r.chg >= 0 ? 'text-up' : 'text-down'}">{r.chg === null ? '—' : change(r.chg)}</td></tr>
									{/each}
							</tbody>
						</table>
					</div>
					<div class="relative -mt-14 flex flex-col items-center gap-2.5 bg-linear-to-b from-transparent to-surface to-45% px-4 pt-12 pb-7 text-center">
						<span class="tag border-accent! text-accent-fg!">Stablerate Pro</span>
						<p class="text-[15px]">Unlock the full year of {p.name} history</p>
						<p class="max-w-90 text-[13px] leading-normal text-muted">Sign in to see 12 months of daily data and export it as CSV.</p>
						<div class="flex gap-2"><a href={PRO} target="_blank" rel="noopener" class="btn btn-cta">Sign in to unlock</a><a href={PRO} target="_blank" rel="noopener" class="btn">Get Pro</a></div>
					</div>
				{:else}
					<p class="border-t border-line-soft px-5 py-6 text-sm text-muted">No daily history for {coin}/{local} on {p.name} yet.</p>
				{/if}
			</section>

			<div class="grid gap-6 lg:grid-cols-[2fr_1fr]">
				<section class="card px-4 py-5 md:px-6" aria-labelledby="ct-h">
					<h2 id="ct-h" class="text-lg">{coin} to {local} conversion table</h2>
					<p class="mt-1.5 text-[13px] text-muted">Common amounts at {p.name}'s current buy rate of {money(buy, local)}.</p>
					<div class="mt-3 flex flex-wrap gap-8">
						<div class="min-w-0 flex-[1_1_280px]">
							<div class="label flex justify-between py-2.5 text-[9px]! text-muted"><span>{coin}</span><span>{local}</span></div>
							{#each coinSteps as a (a)}<div class="num flex justify-between border-t border-line-soft py-2.5 text-[13px]"><span class="text-muted">{num(a, 0)} {coin}</span><span>{money(buy ? a * buy : null, local)}</span></div>{/each}
						</div>
						<div class="min-w-0 flex-[1_1_280px]">
							<div class="label flex justify-between py-2.5 text-[9px]! text-muted"><span>{local}</span><span>{coin}</span></div>
							{#each localSteps as a (a)}<div class="num flex justify-between border-t border-line-soft py-2.5 text-[13px]"><span class="text-muted">{money(a, local, 0)}</span><span>{buy ? num(a / buy, 4) : '—'} {coin}</span></div>{/each}
						</div>
					</div>
				</section>
				<section class="card overflow-hidden p-5" aria-labelledby="st-h">
					<h2 id="st-h" class="text-lg">{coin}/{local} statistics on {p.name}</h2>
					{#if stats[1].avg !== null}
						<p class="mt-1.5 text-[13px] leading-normal text-muted">Over the last 30 days the price moved between {money(stats[1].lo, local)} and {money(stats[1].hi, local)}, averaging {money(stats[1].avg, local)} and finishing {stats[1].chg! >= 0 ? 'up' : 'down'} {num(Math.abs(stats[1].chg!), 1)}%.</p>
					{/if}
					<div class="mt-3 overflow-x-auto">
						<table class="num w-full text-[13px]">
							<thead><tr class="label text-[9px]! text-muted"><th scope="col" class="py-2.5 text-left font-normal">Period</th><th scope="col" class="px-2 py-2.5 text-right font-normal">High</th><th scope="col" class="px-2 py-2.5 text-right font-normal">Low</th><th scope="col" class="px-2 py-2.5 text-right font-normal">Average</th><th scope="col" class="py-2.5 text-right font-normal">Change</th></tr></thead>
							<tbody>
								{#each stats as s (s.d)}
									<tr class="border-t border-line-soft"><td class="py-3">{s.d} days</td><td class="px-2 py-3 text-right">{money(s.hi, local)}</td><td class="px-2 py-3 text-right">{money(s.lo, local)}</td><td class="px-2 py-3 text-right">{money(s.avg, local)}</td><td class="py-3 text-right {s.chg === null ? 'text-muted' : s.chg >= 0 ? 'text-up' : 'text-down'}">{s.chg === null ? '—' : change(s.chg)}</td></tr>
								{/each}
							</tbody>
						</table>
					</div>
				</section>
			</div>
		</section>
	{/if}

	<!-- Profile -->
	<section id="profile" aria-labelledby="prof-h" class="mt-6 flex scroll-mt-6 flex-col gap-6 md:mt-12">
		<div class="flex items-baseline gap-4 border-t border-line-mid pt-8 md:pt-12">
			<p class="label text-[11px]! text-muted">02</p>
			<h2 id="prof-h" class="text-[28px] tracking-[-0.02em] md:text-[40px]">Exchange <span class="text-accent">profile</span></h2>
		</div>
		<div class="grid items-start gap-6 lg:grid-cols-[minmax(300px,1fr)_2fr]">
			<div class="card flex flex-col gap-4 p-5">
				<div class="flex items-center justify-between gap-3">
					<span class="flex items-center gap-2.5"><ProviderIcon src={data.ex.icon} name={p.name} size={36} /><span class="text-[17px]">{p.name}</span></span>
					{#if site}<a href={site} target="_blank" rel="noopener" class="btn h-9! font-sans text-xs! normal-case! tracking-normal!">Visit website <Icon name="ext" size={12} /></a>{/if}
				</div>
				{#if quickBlurb}<p class="text-sm leading-[1.6] text-muted">{quickBlurb}</p>{/if}
				<div class="rounded-lg border border-line-mid text-[13px]">
					{#each facts as [k, v], i (k)}<div class="flex justify-between gap-4 p-3 {i ? 'border-t border-line-soft' : ''}"><span class="text-muted">{k}</span><span class="text-right">{v}</span></div>{/each}
				</div>
				{#if handles.length}
					<div class="flex flex-col text-sm">
						{#each handles as m (m.url)}<a href={m.url} target="_blank" rel="noopener nofollow" class="inline-flex items-center gap-2.5 py-1.5 text-accent-fg hover:underline"><span class="text-fg"><SocialIcon kind={m.kind} size={16} /></span>{m.label}</a>{/each}
					</div>
				{/if}
				{#if mp.pros?.length || mp.cons?.length}
					<div class="grid gap-3 text-[13px] sm:grid-cols-2">
						{#if mp.pros?.length}<div><p class="label mb-1.5 text-[9px]! text-muted">Pros</p><ul class="flex flex-col gap-1">{#each mp.pros as x (x)}<li>+ {x}</li>{/each}</ul></div>{/if}
						{#if mp.cons?.length}<div><p class="label mb-1.5 text-[9px]! text-muted">Cons</p><ul class="flex flex-col gap-1">{#each mp.cons as x (x)}<li>− {x}</li>{/each}</ul></div>{/if}
					</div>
				{/if}
				{#if apps.length}
					<div><p class="label mb-2 text-[9px]! text-muted">Download app</p>
						<div class="flex gap-2">{#each apps as a (a.url)}<a href={a.url} target="_blank" rel="noopener" class="btn flex-1 font-sans text-xs! normal-case! tracking-normal!">{storeName(a.url)}</a>{/each}</div></div>
				{/if}
			</div>

			<div class="flex min-w-0 flex-col gap-6">
				<div class="card overflow-hidden">
					<h3 class="px-4 py-4.5 text-lg md:px-5">Pairs on {p.name}</h3>
					<table class="num w-full text-[13px]">
						<thead><tr class="label text-[9px]! text-muted"><th scope="col" class="px-4 py-2.5 text-left font-normal md:px-5">Pair</th><th scope="col" class="px-2 py-2.5 text-right font-normal">Buy</th><th scope="col" class="px-2 py-2.5 text-right font-normal">Sell</th><th scope="col" class="hidden px-4 py-2.5 text-right font-normal md:table-cell md:px-5">Updated</th></tr></thead>
						<tbody>
							{#each data.pairs as x (x.coin + x.local)}
								<tr class="border-t border-line-soft hover:bg-surface-2"><td class="px-4 py-3.5 md:px-5"><a href="?coin={x.coin}&cur={x.local}" data-sveltekit-preload-data="off" onclick={(e) => inPlace(e, () => { choosePair(x.coin, x.local); document.getElementById('analytics')?.scrollIntoView({ behavior: 'smooth' }); })} class="inline-flex items-center gap-2.5 hover:text-accent-fg"><PairIcon coin={x.coin} coinSrc={data.images[x.coin] ?? null} quote={x.local} />{displayCoin(x.coin)}/{x.local}</a></td><td class="px-2 py-3.5 text-right">{money(x.rate.rate_buy, x.local)}</td><td class="px-2 py-3.5 text-right">{money(x.rate.rate_sell, x.local)}</td><td class="hidden px-4 py-3.5 text-right text-muted md:table-cell md:px-5">{ago(x.rate.timestamp, now)}</td></tr>
							{/each}
							{#each data.crossPairs as x (x.coin + x.quote)}
								<tr class="border-t border-line-soft hover:bg-surface-2"><td class="px-4 py-3.5 md:px-5"><a href="/stablecoins/{x.quote.toLowerCase()}" class="inline-flex items-center gap-2.5 hover:text-accent-fg"><PairIcon coin={x.coin} coinSrc={data.images[x.coin] ?? null} quote={x.quote} quoteSrc={data.images[x.quote] ?? null} />{displayCoin(x.coin)}/{displayCoin(x.quote)}</a></td><td class="px-2 py-3.5 text-right">{x.rate.rate_buy ? `${num(x.rate.rate_buy, 2)} ${displayCoin(x.quote)}` : '—'}</td><td class="px-2 py-3.5 text-right">{x.rate.rate_sell ? `${num(x.rate.rate_sell, 2)} ${displayCoin(x.quote)}` : '—'}</td><td class="hidden px-4 py-3.5 text-right text-muted md:table-cell md:px-5">{ago(x.rate.timestamp, now)}</td></tr>
							{/each}
							{#each data.btcPairs as x (x.coin + x.quote)}
								<tr class="border-t border-line-soft hover:bg-surface-2"><td class="px-4 py-3.5 md:px-5"><a href="/?coin={x.coin}&cur={x.quote}" class="inline-flex items-center gap-2.5 hover:text-accent-fg"><PairIcon coin={x.coin} coinSrc={data.images[x.coin] ?? null} quote={x.quote} />{x.coin}/{x.quote}</a></td><td class="px-2 py-3.5 text-right">{money(x.rate.rate_buy, x.quote)}</td><td class="px-2 py-3.5 text-right">{money(x.rate.rate_sell, x.quote)}</td><td class="hidden px-4 py-3.5 text-right text-muted md:table-cell md:px-5">{ago(x.rate.timestamp, now)}</td></tr>
							{/each}
						</tbody>
					</table>
				</div>
				{#if payMethods.length}
					<div class="card p-5"><h3 class="mb-3.5 text-lg">Payment methods</h3><div class="flex flex-wrap gap-2">{#each payMethods as m (m)}<span class="btn h-8! cursor-default font-sans text-xs! normal-case! tracking-normal!">{m}</span>{/each}</div></div>
				{/if}
				{#if data.news.length || press.length}
					<div class="card overflow-hidden">
						<h3 class="px-4 pt-4.5 pb-2 text-lg md:px-5">{p.name} in the news</h3>
						{#each press as n (n.url)}
							<a href={n.url} target="_blank" rel="noopener nofollow" class="flex items-start gap-3.5 border-t border-line-soft px-4 py-3.5 hover:bg-surface-2 md:px-5">
								<span class="flex min-w-0 flex-col gap-1"><span class="text-sm leading-[1.4]">{n.title.replace(/\s+[-–|]\s+[^-–|]+$/, '')}</span><span class="inline-flex items-center gap-1 text-xs text-muted">{new URL(n.url).hostname.replace(/^www\./, '')} <Icon name="ext" size={10} /></span></span>
							</a>
						{/each}
						{#each data.news as n (n.slug)}
							<a href="/blog/{n.slug}" class="flex items-start gap-3.5 border-t border-line-soft px-4 py-3.5 hover:bg-surface-2 md:px-5">
								<span class="dots h-14 w-14 shrink-0 rounded-lg" aria-hidden="true"></span>
								<span class="flex min-w-0 flex-col gap-1"><span class="text-sm leading-[1.4]">{n.title}</span><span class="text-xs text-muted">{n.author} · {longDate(n.date)}</span></span>
							</a>
						{/each}
					</div>
				{/if}
			</div>
		</div>

		<section class="card px-4 py-2 md:px-6" aria-labelledby="faq-h">
			<h2 id="faq-h" class="py-4 text-xl tracking-[-0.01em] md:text-2xl">Frequently asked questions</h2>
			{#each faq as f, i (f.q)}
				<div class="border-t border-line-soft">
					<button type="button" aria-expanded={open === i} class="flex min-h-13 w-full items-center justify-between gap-3 py-3 text-left text-[15px]" onclick={() => (open = open === i ? -1 : i)}>{f.q}<span aria-hidden="true" class="text-lg text-muted">{open === i ? '−' : '+'}</span></button>
					{#if open === i}<p class="pb-4 text-sm leading-[1.6] text-muted">{f.a}</p>{/if}
				</div>
			{/each}
		</section>
		<p class="text-xs leading-normal text-muted">Rates are aggregated from the exchange through Monierate and shown for information only. {p.name} may charge network, transfer or merchant fees that are not included. Confirm the final amount on the platform before you trade.</p>
	</section>
</main>
