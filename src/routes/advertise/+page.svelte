<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import { canonical } from '#lib/seo.ts';
	import { enhance } from '$app/forms';
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import FormField from '#lib/components/FormField.svelte';
	import Turnstile from '#lib/components/Turnstile.svelte';
	import Honeypot from '#lib/components/Honeypot.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { AD_OPTIONS, AD_NOTES, BRANDS, LISTING_PERKS, type AdOption } from '#lib/data/marketing.ts';
	import { SLOTS, isSlot, type SlotId } from '#lib/ads.ts';
	import AdPreviewDialog from '#lib/components/AdPreviewDialog.svelte';

	let { data, form } = $props();
	let sending = $state(false);
	let previewing = $state<SlotId | null>(null);
	const v = $derived((form && 'values' in form ? form.values : {}) as Record<string, string>);
	const e = $derived((form && 'errors' in form ? form.errors : {}) as Record<string, string>);

	let selected = $state<string[]>([]);
	let months = $state('1');
	$effect(() => {
		if (form && 'selected' in form && Array.isArray(form.selected)) selected = form.selected as string[];
	});

	const groups = ['Blog sponsorships', 'Video sponsorship', 'Ad units', 'Display banners'] as const;
	const byGroup = (g: (typeof groups)[number]) => AD_OPTIONS.filter((o) => o.group === g);
	const notes: Record<string, string> = { 'Video sponsorship': AD_NOTES.video, 'Display banners': AD_NOTES.banners };

	// Estimate: one-offs once, 30-day units × months; 30% off display banners booked for 3+ months.
	const estimate = $derived.by(() => {
		const m = Number(months) || 1;
		let total = 0;
		let perClick = false;
		for (const id of selected) {
			const o = AD_OPTIONS.find((x) => x.id === id) as AdOption;
			if (o.perClick) perClick = true;
			else if (o.unit) total += o.unit;
			else if (o.monthly) total += o.monthly * m * (o.group === 'Display banners' && m >= 3 ? 0.7 : 1);
		}
		return { total, perClick };
	});
	const usd = (n: number) => '$' + n.toLocaleString('en-US', { maximumFractionDigits: 0 });
	function pick(id: string) {
		selected = selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id];
		document.getElementById('request')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}
</script>

<Seo title="Advertise to stablecoin traders · Stablerate" description="Reach people comparing stablecoin rates across Africa and beyond: sponsored posts, videos, banners and sponsored links on Stablerate. See prices and request a booking." canonical={canonical('/advertise')} />

<Breadcrumbs items={[['Home', '/'], ['Advertise']]} />
<main class="wrap flex flex-col gap-10 pt-2 md:gap-16 md:pt-4">
	<div>
		<p class="label text-[10px]! text-muted md:text-[11px]!">Advertising options</p>
		<h1 class="mt-3 text-[34px] leading-[1.04] tracking-[-0.03em] md:mt-3.5 md:text-[64px]">Reach people <span class="text-accent">deciding where to trade</span></h1>
		<p class="mt-4 max-w-115 text-sm leading-normal text-muted md:text-[15px]">Reach a highly engaged audience of finance and crypto enthusiasts in Nigeria and beyond, right when they are deciding where to trade.</p>
	</div>

	<section aria-labelledby="brands-h">
		<h2 id="brands-h" class="label text-[10px]! text-muted">Brands we've worked with</h2>
		<div class="marquee mt-4 overflow-hidden border-y border-line-mid py-5">
			<div class="track flex w-max">
				{#each [0, 1] as copy (copy)}
					<ul class="flex shrink-0 items-center" aria-hidden={copy === 1 ? 'true' : undefined}>
						{#each BRANDS as b (b.name)}
							<li class="flex items-center">
								<a href={b.url} target="_blank" rel="noopener nofollow" tabindex={copy === 1 ? -1 : undefined} class="px-6 text-2xl whitespace-nowrap text-muted tracking-[-0.02em] transition-colors hover:text-fg md:px-8 md:text-[32px]">{b.name}</a>
								<span aria-hidden="true" class="text-accent">✦</span>
							</li>
						{/each}
					</ul>
				{/each}
			</div>
		</div>
	</section>

	<div class="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(340px,2fr)] lg:gap-8">
		<!-- On mobile the booking form comes before Platform features, as on the mobile board. -->
		<div class="flex flex-col gap-6 max-lg:contents">
			{#each groups as g (g)}
				<section class="card overflow-hidden" aria-labelledby="g-{g}">
					<h2 id="g-{g}" class="px-4 pt-5 text-lg md:px-6 md:text-xl">{g}</h2>
					<ul class="mt-3">
						{#each byGroup(g) as o (o.id)}
							<li class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t border-line-soft px-4 py-3.5 md:px-6">
								<span class="min-w-0"><span class="block text-[15px]">{o.name}</span>{#if o.description}<span class="mt-0.5 block text-[13px] leading-[1.45] text-muted">{o.description}</span>{/if}{#if isSlot(o.id)}<span class="mt-0.5 block text-xs text-muted">{SLOTS[o.id].size}</span>{/if}<span class="num mt-1.5 block text-sm text-accent-fg md:hidden">{o.price}</span></span>
								<span class="flex items-center gap-2 md:gap-4"><span class="num hidden text-right text-sm md:block">{o.price}</span>{#if isSlot(o.id)}{@const id = o.id}<button type="button" class="btn btn-sm" aria-haspopup="dialog" aria-label="Preview {o.name} on Stablerate" onclick={() => (previewing = id)}>Preview</button>{/if}<button type="button" class="btn btn-sm" aria-pressed={selected.includes(o.id)} onclick={() => pick(o.id)}>{selected.includes(o.id) ? 'Added' : 'Add'}</button></span>
							</li>
						{/each}
					</ul>
					{#if notes[g]}<p class="border-t border-line-soft px-4 py-3 text-xs text-muted md:px-6">Discount: {notes[g].charAt(0).toLowerCase() + notes[g].slice(1)}</p>{/if}
					{#if g === 'Blog sponsorships'}<p class="border-t border-line-soft px-4 py-3 text-xs text-muted md:px-6">We do not accept articles that do not meet our <a href={AD_NOTES.guidelines} target="_blank" rel="noopener" class="text-accent-fg underline underline-offset-2">content guidelines</a>.</p>{/if}
				</section>
			{/each}
			<section aria-labelledby="pf-h" class="flex flex-col gap-4 pt-4 max-lg:order-last">
				<h2 id="pf-h" class="label text-[10px]! text-muted">Platform features</h2>
				<div class="grid gap-4 md:grid-cols-2">
					<div class="card flex flex-col gap-4 p-5">
						<div><h3 class="text-lg">Platform rate listing</h3><p class="mt-1 text-sm text-muted">Get your exchange platform listed and featured.</p></div>
						<a href="/list-your-platform" class="btn btn-sm self-start">Go to rate listing <Icon name="arrow" size={12} /></a>
						<ul class="flex flex-col gap-1.5 text-sm text-muted">{#each LISTING_PERKS as p (p)}<li class="flex gap-2"><span class="text-accent-fg">•</span>{p}</li>{/each}</ul>
					</div>
					<div class="card flex flex-col gap-4 p-5">
						<div><h3 class="text-lg">API access</h3><p class="mt-1 text-sm text-muted">Access to all rates programmatically (tier based).</p></div>
						<a href="/api" class="btn btn-sm self-start">View API pricing <Icon name="arrow" size={12} /></a>
						<p class="rounded-lg border border-line bg-bg p-3.5 text-sm leading-relaxed text-muted">Integrate real-time exchange rates into your application with the REST API. Supports USD, USDT and BTC to NGN, KES, GHS and more.</p>
					</div>
				</div>
			</section>
		</div>

		<section id="request" class="card scroll-mt-6 p-5 md:p-7 lg:sticky lg:top-6" aria-labelledby="req-h">
			{#if form && 'sent' in form && form.sent}
				<div class="flex flex-col items-start gap-4 py-6" role="status">
					<span class="inline-flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent-fg"><Icon name="check" size={20} /></span>
					<h2 class="text-2xl">Thanks, we've got it</h2>
					<p class="text-[15px] leading-relaxed text-muted">We'll get back to {form.company} about {(form.options as string[]).join(', ')} by email, usually within two working days.</p>
				</div>
			{:else}
				<h2 id="req-h" class="text-[22px] md:text-2xl">Request a booking</h2>
				<p class="mt-1 text-sm text-muted">Choose the ads you want and we'll confirm availability and dates.</p>
				<form method="POST" class="relative mt-6 flex flex-col gap-5" use:enhance={() => { sending = true; return async ({ update }) => { await update({ reset: false }); sending = false; }; }}>
					<Honeypot />
					<fieldset class="flex flex-col gap-2" aria-describedby={e.options ? 'opt-e' : undefined}>
						<legend class="mb-2 text-[13px]">Ad options<span class="text-cta" aria-hidden="true"> *</span></legend>
						<div class="flex max-h-72 flex-col overflow-y-auto rounded-lg border {e.options ? 'border-down' : 'border-line-strong'} bg-bg">
							{#each AD_OPTIONS as o (o.id)}
								<label class="flex cursor-pointer items-center gap-3 border-b border-line-soft px-3.5 py-2.5 text-sm last:border-0 hover:bg-surface-2">
									<input type="checkbox" name="options" value={o.id} checked={selected.includes(o.id)} onchange={() => (selected = selected.includes(o.id) ? selected.filter((x) => x !== o.id) : [...selected, o.id])} class="h-4 w-4 accent-(--accent)" />
									<span class="min-w-0 flex-1"><span class="block">{o.name}</span><span class="block text-xs text-muted">{o.group}</span></span>
									<span class="num shrink-0 text-xs text-muted">{o.price.split(' · ')[0]}</span>
								</label>
							{/each}
						</div>
						{#if e.options}<p id="opt-e" class="text-xs text-down">{e.options}</p>{/if}
					</fieldset>
					<div>
						<p class="mb-2 text-[13px]" id="months-l">How long</p>
						<input type="hidden" name="months" value={months} />
						<div role="group" aria-labelledby="months-l" class="noscroll flex gap-1.5 overflow-x-auto">
							{#each [['1', '1 month'], ['2', '2 months'], ['3', '3 months'], ['6', '6 months'], ['12', '12 months']] as [val, label] (val)}
								<button type="button" aria-pressed={months === val} class="btn btn-sm shrink-0 text-[10px]! {months === val ? 'btn-on' : ''}" onclick={() => (months = val)}>{label}</button>
							{/each}
						</div>
					</div>
					<div class="rounded-lg border border-line bg-surface-2 p-4" aria-live="polite">
						<p class="label text-[9px]! text-muted">Estimated cost</p>
						<p class="num mt-1.5 text-[28px] tracking-[-0.02em]">{selected.length ? usd(estimate.total) : '—'}{#if estimate.perClick}<span class="text-sm text-muted"> + $0.20 / click</span>{/if}</p>
						<p class="mt-1 text-xs text-muted">{Number(months) >= 3 ? 'Includes 30% off display banners for 3+ months. ' : ''}Final price is confirmed by our team.</p>
					</div>
					<FormField name="company" label="Company name" required placeholder="e.g. Acme Exchange" value={v.company} error={e.company} />
					<div class="grid gap-5 md:grid-cols-2">
						<FormField name="name" label="Your name" required placeholder="Full name" value={v.name} error={e.name} />
						<FormField name="email" label="Work email" required type="email" placeholder="you@company.com" value={v.email} error={e.email} />
					</div>
					<FormField name="website" label="Website" type="url" placeholder="https://" value={v.website} error={e.website} />
					<FormField name="message" label="Anything else?" multiline placeholder="Campaign goals, markets you want to reach, creative you already have…" value={v.message} />
					<Turnstile siteKey={data.siteKey} reset={form} />
					{#if e.form}<p class="text-sm text-down" role="alert">{e.form}</p>{/if}
					<button type="submit" class="btn btn-cta h-12!" disabled={sending}>{sending ? 'Sending…' : 'Send booking request'}</button>
				</form>
			{/if}
		</section>
	</div>
</main>

<AdPreviewDialog bind:slot={previewing} />

<style>
	.track {
		animation: brands 40s linear infinite;
	}
	.marquee:hover .track,
	.marquee:focus-within .track {
		animation-play-state: paused;
	}
	@keyframes brands {
		to {
			transform: translateX(-50%);
		}
	}
	.marquee {
		mask-image: linear-gradient(to right, transparent, #000 8%, #000 92%, transparent);
	}
	@media (prefers-reduced-motion: reduce) {
		.track {
			animation: none;
		}
		.marquee {
			overflow-x: auto;
		}
	}
</style>
