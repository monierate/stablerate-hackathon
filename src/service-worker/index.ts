// Makes Stablerate installable as an app (PWA) on desktop and mobile.
//
// What it caches: only the app's own JS/CSS (hashed, never change) and the icons.
// Pages, rates and API data are never cached: they always come from the network,
// so an installed app can't show an old rate. Offline, a page load gets a short
// "you're offline" screen instead of the browser's error page.
import { immutable } from '$app/manifest';
import { version } from '$app/env';

const sw = self as unknown as ServiceWorkerGlobalScope;
const CACHE = `stablerate-${version}`;
const ICONS = ['site.webmanifest', 'android-chrome-192x192.png', 'android-chrome-512x512.png', 'favicon-32x32.png'];
// Paths are relative to the site's base; the worker's scope is that base.
const ASSETS = [...immutable.map((f) => f.path), ...ICONS].map((p) => new URL(p, sw.registration.scope).pathname);
const ASSET_SET = new Set(ASSETS);

sw.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(CACHE)
			.then((cache) => cache.addAll(ASSETS))
			.then(() => sw.skipWaiting())
	);
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
			.then(() => sw.clients.claim())
	);
});

sw.addEventListener('fetch', (event) => {
	const req = event.request;
	if (req.method !== 'GET') return;
	const url = new URL(req.url);
	if (url.origin !== sw.location.origin) return;

	// The app's own files: from the cache, which is replaced on each deploy.
	if (ASSET_SET.has(url.pathname)) {
		event.respondWith(caches.match(req).then((hit) => hit ?? fetch(req)));
		return;
	}

	// Page loads: always the network; the offline screen only when it fails.
	if (req.mode === 'navigate') {
		event.respondWith(fetch(req).catch(() => offline()));
	}
	// Everything else (data, API, images) goes straight to the network as usual.
});

function offline() {
	return new Response(OFFLINE_HTML, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } });
}

const OFFLINE_HTML = `<!doctype html>
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Offline · Stablerate</title>
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
<script>
try {
	var t = localStorage.getItem('theme');
	if (t !== 'light' && t !== 'dark') t = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
	document.documentElement.setAttribute('data-theme', t);
} catch (e) {}
</script>
<style>
	/* The site's tokens and .btn (src/app.css), copied: app.css can't load offline. */
	:root { --bg: #000000; --surface: #0d0d0f; --surface-2: #121317; --fg: #d8eaff; --muted: #8a95a3; --line: rgb(216 234 255 / 14%); --line-strong: rgb(216 234 255 / 20%); color-scheme: dark; }
	[data-theme='light'] { --bg: #ffffff; --surface: #f5f8fc; --surface-2: #eef3fa; --fg: #0d0d0f; --muted: #565e66; --line: rgb(13 13 15 / 14%); --line-strong: rgb(13 13 15 / 20%); color-scheme: light; }
	* { box-sizing: border-box; }
	body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px; background: var(--bg); color: var(--fg);
		font: 400 15px/1.5 Inter, system-ui, -apple-system, 'Segoe UI', sans-serif; text-align: center; }
	img { width: 48px; height: 48px; }
	h1 { font: 600 clamp(20px, 5vw, 24px)/1.25 Onest, Inter, system-ui, sans-serif; margin: 16px 0 8px; }
	p { margin: 0 auto 20px; max-width: 34ch; color: var(--muted); overflow-wrap: anywhere; }
	button { display: inline-flex; align-items: center; justify-content: center; height: 2.5rem; padding: 0 16px; border-radius: 999px;
		border: 1px solid var(--line); background: var(--surface); color: var(--fg); font: 500 14px Onest, Inter, system-ui, sans-serif; cursor: pointer; }
	button:hover { border-color: var(--line-strong); background: var(--surface-2); }
</style>
</head>
<body>
<main>
	<img src="/android-chrome-192x192.png" alt="" />
	<h1>You're offline</h1>
	<p>Stablerate shows live rates, so it needs an internet connection. Reconnect and try again.</p>
	<button type="button" onclick="location.reload()">Try again</button>
</main>
</body>
</html>`;
