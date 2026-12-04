<script lang="ts" module>
	type TurnstileApi = {
		render: (el: HTMLElement, options: Record<string, unknown>) => string;
		reset: (id: string) => void;
		remove: (id: string) => void;
	};
	let loading: Promise<TurnstileApi> | null = null;

	// Loads Cloudflare's script once; widgets are rendered explicitly so they also
	// appear after in-app navigation, not only on a full page load.
	function loadTurnstile(): Promise<TurnstileApi> {
		const w = window as unknown as { turnstile?: TurnstileApi };
		if (w.turnstile) return Promise.resolve(w.turnstile);
		return (loading ??= new Promise((resolve, reject) => {
			const s = document.createElement('script');
			s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
			s.async = true;
			s.onload = () => (w.turnstile ? resolve(w.turnstile) : reject(new Error('turnstile missing')));
			s.onerror = () => {
				loading = null;
				reject(new Error('turnstile failed to load'));
			};
			document.head.appendChild(s);
		}));
	}
</script>

<script lang="ts">
	// Cloudflare Turnstile spam check. Renders nothing unless a site key is
	// configured. Pass the form result as `reset` so each new submission gets a
	// fresh token (a token can only be checked once).
	let { siteKey, reset }: { siteKey: string | null; reset?: unknown } = $props();

	let el = $state<HTMLDivElement>();
	let theme = $state<'light' | 'dark'>('dark');
	let widget: { api: TurnstileApi; id: string } | null = null;

	// Follow the site's own theme toggle.
	$effect(() => {
		const html = document.documentElement;
		const read = () => (theme = html.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
		read();
		const watch = new MutationObserver(read);
		watch.observe(html, { attributes: true, attributeFilter: ['data-theme'] });
		return () => watch.disconnect();
	});

	$effect(() => {
		if (!siteKey || !el) return;
		const target = el;
		const options = { sitekey: siteKey, theme, size: 'flexible' };
		let alive = true;
		loadTurnstile()
			.then((api) => {
				if (alive) widget = { api, id: api.render(target, options) };
			})
			.catch((e) => console.warn('[turnstile]', e.message));
		return () => {
			alive = false;
			if (widget) widget.api.remove(widget.id);
			widget = null;
		};
	});

	$effect(() => {
		void reset;
		widget?.api.reset(widget.id);
	});
</script>

{#if siteKey}<div bind:this={el} class="min-h-[65px]"></div>{/if}
