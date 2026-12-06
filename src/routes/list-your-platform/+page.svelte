<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import { canonical } from '#lib/seo.ts';
	import { enhance } from '$app/forms';
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import FormField from '#lib/components/FormField.svelte';
	import Turnstile from '#lib/components/Turnstile.svelte';
	import Honeypot from '#lib/components/Honeypot.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { SALES_EMAIL } from '#lib/data/marketing.ts';

	let { data, form } = $props();
	let sending = $state(false);
	const v = $derived((form && 'values' in form ? form.values : {}) as Record<string, string>);
	const e = $derived((form && 'errors' in form ? form.errors : {}) as Record<string, string>);
</script>

<Seo title="List your exchange's stablecoin rates · Stablerate" description="List your exchange, fintech or P2P platform's rates on Stablerate and Monierate, in front of people comparing stablecoin prices." canonical={canonical('/list-your-platform')} />

<Breadcrumbs items={[['Home', '/'], ['List your platform']]} />
<main class="wrap flex flex-col gap-12 pt-4 md:gap-20 md:pt-10">
	<div class="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-2 lg:gap-16">
		<section class="flex flex-col gap-6 lg:pt-6">
			<p class="label text-[11px]! text-accent-fg">List your platform</p>
			<h1 class="text-[34px] leading-[1.04] tracking-[-0.03em] md:text-[56px]">Get in front of people <span class="text-accent">ready to transact</span></h1>
			<p class="text-[15px] leading-relaxed text-muted md:text-[17px]">People come to Stablerate and Monierate to decide where to buy, sell and swap. List your exchange, fintech or P2P platform and put your rates in front of them at the moment they're making a decision.</p>
			<ul class="flex flex-col gap-3 text-[15px]">
				{#each ['Reach high-intent users actively comparing rates and providers.', 'Feature your live rates across relevant currency pairs and markets.', 'We review every request and follow up personally to get you set up.'] as t (t)}
					<li class="flex gap-3"><span class="mt-0.5 text-accent-fg"><Icon name="check" size={16} /></span>{t}</li>
				{/each}
			</ul>
		</section>

		<section id="request" class="card scroll-mt-6 p-5 md:p-8" aria-labelledby="req-h">
			{#if form && 'sent' in form && form.sent}
				<div class="flex flex-col items-start gap-4 py-6" role="status">
					<span class="inline-flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent-fg"><Icon name="check" size={20} /></span>
					<h2 class="text-2xl">Thanks, we've got it</h2>
					<p class="text-[15px] leading-relaxed text-muted">We'll review {form.platform}'s request and reply by email, usually within two working days. You can also reach us at <a class="text-accent-fg underline" href="mailto:{SALES_EMAIL}">{SALES_EMAIL}</a>.</p>
				</div>
			{:else}
				<h2 id="req-h" class="text-[22px] md:text-2xl">Submit a listing request</h2>
				<p class="mt-1 text-sm text-muted">Tell us about your platform and we'll be in touch.</p>
				<form method="POST" class="relative mt-6 flex flex-col gap-5" use:enhance={() => { sending = true; return async ({ update }) => { await update({ reset: false }); sending = false; }; }}>
					<Honeypot />
					<FormField name="platform" label="Platform name" required placeholder="e.g. Acme Exchange" value={v.platform} error={e.platform} />
					<div class="grid gap-5 md:grid-cols-2">
						<FormField name="name" label="Your name" required placeholder="Full name" value={v.name} error={e.name} />
						<FormField name="email" label="Work email" required type="email" placeholder="you@company.com" value={v.email} error={e.email} />
					</div>
					<FormField name="website" label="Website" type="url" placeholder="https://" value={v.website} error={e.website} />
					<FormField name="volume" label="Approx. monthly volume" placeholder="e.g. $500k / month" value={v.volume} />
					<FormField name="message" label="Anything else?" multiline placeholder="Tell us about your platform, the pairs you support, etc." value={v.message} />
					<Turnstile siteKey={data.siteKey} reset={form} />
					{#if e.form}<p class="text-sm text-down" role="alert">{e.form}</p>{/if}
					<button type="submit" class="btn btn-cta h-12!" disabled={sending}>{sending ? 'Sending…' : 'Submit listing request'}</button>
				</form>
			{/if}
		</section>
	</div>
</main>
