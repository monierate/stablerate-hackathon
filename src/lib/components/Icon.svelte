<script lang="ts">
	// Small stroke icons used across the site.
	let { name, size = 16, class: cls = '' }: { name: string; size?: number; class?: string } = $props();
	const paths: Record<string, string> = {
		sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
		moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
		search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
		chev: '<path d="m6 9 6 6 6-6"/>',
		ext: '<path d="M7 17 17 7M8 7h9v9"/>',
		arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
		swap: '<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
		menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
		close: '<path d="M6 6l12 12M18 6 6 18"/>',
		check: '<path d="m5 12 5 5 9-10"/>',
		info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
		'chart-line': '<path d="M3 17l5-6 4 3 4-6 5 5"/><path d="M3 21h18"/>',
		'chart-candle': '<path d="M7 3v18M17 3v18"/><rect x="5" y="7" width="4" height="8" rx="0.5"/><rect x="15" y="10" width="4" height="6" rx="0.5"/>',
		'chart-bar': '<path d="M3 21h18"/><path d="M6 17v-5M10 17V8M14 17v-7M18 17V5"/>'
	};
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class={cls}>
	{@html paths[name] ?? ''}
</svg>
