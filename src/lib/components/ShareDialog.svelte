<script lang="ts">
	// "Share this list" (the Watermark & share boards): draws an image of the top
	// 15 rows (SHARE_ROWS) with the Stablerate logo, the date and time and our link, shows it
	// as the preview, and offers Save image · Share (the device's share sheet) ·
	// Copy link. A pop-up on desktop, a sheet from the bottom on mobile.
	import type { HomeRow } from '#lib/types.ts';
	import { money, initials } from '#lib/format.ts';
	import { LOGO_PATHS, LOGO_VIEWBOX } from '#lib/logo.ts';
	import { SITE } from '#lib/seo.ts';
	import Icon from './Icon.svelte';

	// How many platforms the shared image lists.
	const SHARE_ROWS = 15;

	let {
		open = $bindable(false),
		rows,
		local,
		coinWord,
		localWord,
		link
	}: { open?: boolean; rows: HomeRow[]; local: string; coinWord: string; localWord: string; link: string } = $props();

	let dialog = $state<HTMLDialogElement>();
	let src = $state<string | null>(null);
	let file = $state<File | null>(null);
	let copied = $state(false);
	// Which list the image ranks: best buy price (cheapest first, the default) or best sell price (highest first).
	let order = $state<'buy' | 'sell'>('buy');
	let failed = $state(false);

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) {
			dialog.showModal();
			order = 'buy';
			draw();
		} else if (!open && dialog.open) dialog.close();
	});
	$effect(() => () => {
		if (src) URL.revokeObjectURL(src);
	});
	function pickOrder(o: 'buy' | 'sell') {
		if (o === order) return;
		order = o;
		draw();
	}

	const host = SITE.replace(/^https?:\/\//, '');
	const name = $derived(`stablerate-${coinWord}-${local}`.toLowerCase());

	function stamp(d: Date) {
		const day = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
		const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' });
		return `${day} · ${time}`;
	}
	function loadImage(url: string) {
		return new Promise<HTMLImageElement | null>((done) => {
			const img = new Image();
			img.crossOrigin = 'anonymous';
			img.onload = () => done(img);
			img.onerror = () => done(null);
			img.src = url;
		});
	}

	async function draw() {
		failed = false;
		try {
			const css = getComputedStyle(document.documentElement);
			const v = (k: string) => css.getPropertyValue(k).trim();
			const C = { bg: v('--bg'), fg: v('--fg'), muted: v('--muted'), soft: v('--line-soft'), line: v('--line-mid'), accent: v('--accent'), logo: v('--logo'), wm: Number(v('--wm')) || 0.07 };
			const SANS = 'Inter, ui-sans-serif, system-ui, sans-serif';
			const MONO = "'JetBrains Mono', ui-monospace, monospace";
			await Promise.all([document.fonts.load(`400 26px Inter`), document.fonts.load(`500 18px Inter`), document.fonts.load(`400 9px 'JetBrains Mono'`)]).catch(() => {});
			const byBuy = order === 'buy';
			const top = [...rows]
				.filter((r) => (byBuy ? r.buy : r.sell) !== null)
				.sort((a, b) => (byBuy ? a.buy! - b.buy! : b.sell! - a.sell!))
				.slice(0, SHARE_ROWS);
			// A computer gets a wide image, a phone the narrow card.
			const wide = matchMedia('(min-width: 768px)').matches;
			const icons = await Promise.all(top.map((r) => (r.icon ? loadImage(r.icon) : Promise.resolve(null))));

			const W = wide ? 1040 : 600, PAD = wide ? 40 : 28, ROW = 48, S = 2;
			const rowsTop = PAD + 29 + 22 + 30 + 18 + 17;
			const H = rowsTop + ROW * top.length + 18 + 14 + 14 + PAD;
			const canvas = document.createElement('canvas');
			canvas.width = W * S;
			canvas.height = H * S;
			const ctx = canvas.getContext('2d')!;
			ctx.scale(S, S);
			const spacing = (px: number) => ('letterSpacing' in ctx ? ((ctx as unknown as { letterSpacing: string }).letterSpacing = `${px}px`) : null);

			ctx.fillStyle = C.bg;
			ctx.fillRect(0, 0, W, H);

			const mark = (x: number, y: number, h: number, color: string) => {
				const [vx, vy, , vh] = LOGO_VIEWBOX;
				const k = h / vh;
				ctx.save();
				ctx.translate(x, y);
				ctx.scale(k, k);
				ctx.translate(-vx, -vy);
				ctx.fillStyle = color;
				for (const d of LOGO_PATHS) ctx.fill(new Path2D(d));
				ctx.restore();
				return (LOGO_VIEWBOX[2] * h) / vh;
			};
			const logo = (x: number, cy: number, size: number, markColor: string, textColor: string) => {
				const h = Math.round((size * 35) / 22);
				const w = mark(x, cy - h / 2, h, markColor);
				ctx.font = `500 ${size}px ${SANS}`;
				spacing(-0.03 * size);
				ctx.fillStyle = textColor;
				ctx.textBaseline = 'middle';
				ctx.fillText('stablerate', x + w + Math.round(size * 0.45), cy);
				spacing(0);
				return w + Math.round(size * 0.45) + ctx.measureText('stablerate').width;
			};

			// Header: logo, then the date and time on the right.
			logo(PAD, PAD + 14.5, 18, C.logo, C.fg);
			ctx.font = `400 9px ${MONO}`;
			spacing(1.44);
			ctx.fillStyle = C.muted;
			ctx.textAlign = 'right';
			ctx.fillText(stamp(new Date()).toUpperCase(), W - PAD, PAD + 14.5);
			ctx.textAlign = 'left';
			spacing(0);

			// Title, with the coin and the currency in the accent colour; shrinks to fit.
			const parts: [string, string][] = [['Best ', C.fg], [coinWord, C.accent], [' to ', C.fg], [localWord, C.accent], [' rates', C.fg]];
			let size = 26;
			const width = () => parts.reduce((a, [t]) => a + ctx.measureText(t).width, 0);
			do {
				ctx.font = `400 ${size}px ${SANS}`;
				spacing(-0.02 * size);
			} while (width() > W - PAD * 2 && --size > 14);
			ctx.textBaseline = 'top';
			let tx = PAD;
			const ty = PAD + 29 + 22;
			for (const [t, c] of parts) {
				ctx.fillStyle = c;
				ctx.fillText(t, tx, ty);
				tx += ctx.measureText(t).width;
			}
			spacing(0);

			// Columns: # · Exchange · Buy · Sell.
			ctx.font = `400 14px ${SANS}`;
			const sells = top.map((r) => money(r.sell, local));
			const buys = top.map((r) => money(r.buy, local));
			const sellW = Math.max(40, ...sells.map((t) => ctx.measureText(t).width));
			const buyW = Math.max(40, ...buys.map((t) => ctx.measureText(t).width));
			const sellR = W - PAD, buyR = wide ? sellR - 200 : sellR - sellW - 16;
			const xName = PAD + 36;
			const headY = rowsTop - 17;
			ctx.font = `400 9px ${MONO}`;
			spacing(1.44);
			ctx.fillStyle = C.muted;
			ctx.fillText('#', PAD, headY);
			ctx.fillText('EXCHANGE', xName, headY);
			ctx.textAlign = 'right';
			ctx.fillText(wide ? 'BUY PRICE' : 'BUY', buyR, headY);
			ctx.fillText(wide ? 'SELL PRICE' : 'SELL', sellR, headY);
			ctx.textAlign = 'left';
			spacing(0);
			void buyW;

			top.forEach((r, i) => {
				const y = rowsTop + i * ROW;
				ctx.fillStyle = C.soft;
				ctx.fillRect(0 + PAD, y, W - PAD * 2, 1);
				const cy = y + ROW / 2;
				ctx.textBaseline = 'middle';
				ctx.font = `400 14px ${SANS}`;
				ctx.fillStyle = C.muted;
				ctx.fillText(String(i + 1), PAD, cy);
				// Exchange logo in a circle, or its initials.
				const ix = xName, r0 = 12;
				ctx.save();
				ctx.beginPath();
				ctx.arc(ix + r0, cy, r0, 0, Math.PI * 2);
				ctx.clip();
				const img = icons[i];
				if (img) {
					ctx.fillStyle = '#ffffff';
					ctx.fillRect(ix, cy - r0, r0 * 2, r0 * 2);
					const k = Math.min((r0 * 2) / img.width, (r0 * 2) / img.height);
					ctx.drawImage(img, ix + r0 - (img.width * k) / 2, cy - (img.height * k) / 2, img.width * k, img.height * k);
				} else {
					ctx.fillStyle = v('--surface-2');
					ctx.fillRect(ix, cy - r0, r0 * 2, r0 * 2);
					ctx.fillStyle = C.fg;
					ctx.font = `500 9px ${SANS}`;
					ctx.textAlign = 'center';
					ctx.fillText(initials(r.name), ix + r0, cy);
					ctx.textAlign = 'left';
				}
				ctx.restore();
				ctx.font = `400 14px ${SANS}`;
				ctx.fillStyle = C.fg;
				let label = r.name;
				const room = buyR - buyW - 16 - (ix + r0 * 2 + 8);
				while (label.length > 3 && ctx.measureText(label).width > room) label = label.slice(0, -2) + '…';
				ctx.fillText(label, ix + r0 * 2 + 8, cy);
				// The ranked column in full colour, the other one muted and a little faded.
				ctx.textAlign = 'right';
				const faded = (text: string, x: number) => {
					ctx.save();
					ctx.fillStyle = C.muted;
					ctx.globalAlpha = 0.75;
					ctx.fillText(text, x, cy);
					ctx.restore();
				};
				if (byBuy) {
					ctx.fillStyle = C.fg;
					ctx.fillText(buys[i], buyR, cy);
					faded(sells[i], sellR);
				} else {
					faded(buys[i], buyR);
					ctx.fillStyle = C.fg;
					ctx.fillText(sells[i], sellR, cy);
				}
				ctx.textAlign = 'left';
			});

			// The faint logo across the middle.
			ctx.save();
			ctx.globalAlpha = C.wm;
			const wmSize = 44;
			ctx.font = `500 ${wmSize}px ${SANS}`;
			const wmW = (LOGO_VIEWBOX[2] * Math.round((wmSize * 35) / 22)) / LOGO_VIEWBOX[3] + Math.round(wmSize * 0.45) + ctx.measureText('stablerate').width;
			logo((W - wmW) / 2, H * 0.46, wmSize, C.fg, C.fg);
			ctx.restore();

			// Footer: our link.
			const fy = rowsTop + ROW * top.length + 18;
			ctx.fillStyle = C.line;
			ctx.fillRect(PAD, fy, W - PAD * 2, 1);
			ctx.textBaseline = 'middle';
			ctx.font = `400 12px ${SANS}`;
			const footY = fy + 14 + 7;
			ctx.fillStyle = C.muted;
			ctx.fillText('Live rates at ', PAD, footY);
			ctx.fillStyle = C.fg;
			ctx.fillText(host, PAD + ctx.measureText('Live rates at ').width, footY);

			const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'));
			if (!blob) throw new Error('no image');
			if (src) URL.revokeObjectURL(src);
			src = URL.createObjectURL(blob);
			file = new File([blob], `${name}.png`, { type: 'image/png' });
		} catch {
			failed = true;
		}
	}

	function save() {
		if (!src) return;
		const a = document.createElement('a');
		a.href = src;
		a.download = `${name}.png`;
		a.click();
	}
	const title = $derived(`Best ${coinWord} to ${localWord} rates · Stablerate`);
	async function share() {
		try {
			if (file && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title, text: `${title}: ${link}` });
			else if (navigator.share) await navigator.share({ title, url: link });
			else await copy();
		} catch {
			// Closed the share sheet: nothing to do.
		}
	}
	async function copy() {
		try {
			await navigator.clipboard.writeText(link);
			copied = true;
			setTimeout(() => (copied = false), 2000);
		} catch {
			prompt('Copy this link', link);
		}
	}
</script>

<dialog
	bind:this={dialog}
	onclose={() => (open = false)}
	onclick={(e) => e.target === dialog && dialog?.close()}
	aria-labelledby="share-h"
	class="m-0 mt-auto w-full max-w-none rounded-t-[20px] border border-line bg-surface p-4 text-fg backdrop:bg-black/70 md:m-auto md:max-w-200 md:rounded-2xl md:p-6"
>
	{#if open}
		<div aria-hidden="true" class="mx-auto mb-3 h-1 w-9 rounded-sm bg-line-strong md:hidden"></div>
		<div class="flex items-center justify-between gap-3">
			<div>
				<h2 id="share-h" class="text-[17px] tracking-[-0.01em] md:text-xl">Share this list</h2>
				<p class="mt-1 text-[13px] text-muted">An image of the top {SHARE_ROWS}, with our logo and link.</p>
			</div>
			<button type="button" class="btn w-11! shrink-0 px-0!" aria-label="Close" onclick={() => dialog?.close()}><Icon name="close" size={16} /></button>
		</div>
		<div role="group" aria-label="Rank the image by" class="mt-4 flex gap-2">
			<button type="button" aria-pressed={order === 'buy'} class="btn h-11! flex-1 text-[13px]! tracking-normal! normal-case {order === 'buy' ? 'btn-on' : ''}" onclick={() => pickOrder('buy')}>Best buy price</button>
			<button type="button" aria-pressed={order === 'sell'} class="btn h-11! flex-1 text-[13px]! tracking-normal! normal-case {order === 'sell' ? 'btn-on' : ''}" onclick={() => pickOrder('sell')}>Best sell price</button>
		</div>
		<div class="mt-4 max-h-[48svh] overflow-y-auto rounded-xl md:max-h-[60svh]">
			{#if src}
				<img {src} alt="Stablerate logo, the top {SHARE_ROWS} {coinWord} to {localWord} rates, the date and time, and {host}" class="block w-full rounded-xl border border-line" />
			{:else if failed}
				<p class="rounded-xl border border-line px-4 py-10 text-center text-sm text-muted">The image couldn't be made in this browser. You can still copy the link.</p>
			{:else}
				<p class="rounded-xl border border-line px-4 py-16 text-center text-sm text-muted" aria-live="polite">Making the image…</p>
			{/if}
		</div>
		<div class="mt-4 flex flex-wrap gap-2">
			<button type="button" class="btn btn-cta h-11! flex-1 text-[13px]! tracking-normal! normal-case" disabled={!src} onclick={save}><Icon name="download" size={16} />Save image</button>
			<button type="button" class="btn h-11! flex-1 text-[13px]! tracking-normal! normal-case" onclick={share}><Icon name="share" size={16} />Share</button>
			<button type="button" class="btn h-11! flex-1 text-[13px]! tracking-normal! normal-case" onclick={copy}><Icon name={copied ? 'check' : 'link'} size={16} /><span aria-live="polite">{copied ? 'Copied' : 'Copy link'}</span></button>
		</div>
	{/if}
</dialog>
