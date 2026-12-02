import { currencyMeta } from './currencies';

const nf = new Map<string, Intl.NumberFormat>();
function fmt(min: number, max: number) {
	const k = `${min}:${max}`;
	let f = nf.get(k);
	if (!f) nf.set(k, (f = new Intl.NumberFormat('en-US', { minimumFractionDigits: min, maximumFractionDigits: max })));
	return f;
}

/** Digits to show for a rate: fewer for big numbers, more for small ones. */
export function decimalsFor(n: number) {
	const a = Math.abs(n);
	if (a >= 1) return 2;
	if (a >= 0.01) return 4;
	return 6;
}

export function num(n: number | null | undefined, d?: number) {
	if (n === null || n === undefined || !isFinite(n)) return '—';
	const dd = d ?? decimalsFor(n);
	return fmt(dd, dd).format(n);
}

/** ₦1,611.28 */
export function money(n: number | null | undefined, currency: string, d?: number) {
	if (n === null || n === undefined || !isFinite(n)) return '—';
	const sym = currencyMeta(currency).symbol;
	return sym + (sym.length > 1 && !sym.endsWith(' ') ? ' ' : '') + num(n, d);
}

export function usd(n: number | null | undefined, d = 4) {
	if (n === null || n === undefined || !isFinite(n)) return '—';
	return '$' + num(n, d);
}

/** $182.4B */
export function compact(n: number | null | undefined, prefix = '$') {
	if (n === null || n === undefined || !isFinite(n)) return '—';
	return prefix + new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
}

/** +0.93% / −0.41% */
export function pct(n: number | null | undefined, d = 2) {
	if (n === null || n === undefined || !isFinite(n)) return '—';
	return (n > 0 ? '+' : n < 0 ? '−' : '') + num(Math.abs(n), d) + '%';
}

/** ▲ 0.93% */
export function change(n: number | null | undefined, d = 2) {
	if (n === null || n === undefined || !isFinite(n)) return '—';
	return (n >= 0 ? '▲ ' : '▼ ') + num(Math.abs(n), d) + '%';
}

export function signed(n: number | null | undefined, currency: string, d?: number) {
	if (n === null || n === undefined || !isFinite(n)) return '—';
	return (n > 0 ? '+' : n < 0 ? '−' : '') + money(Math.abs(n), currency, d);
}

export function ago(iso: string | number | null | undefined, now = Date.now()) {
	if (!iso) return '—';
	const t = typeof iso === 'number' ? iso : Date.parse(iso);
	if (!isFinite(t)) return '—';
	const s = Math.max(0, Math.round((now - t) / 1000));
	if (s < 60) return 'just now';
	const m = Math.round(s / 60);
	if (m < 60) return `${m} min ago`;
	const h = Math.round(m / 60);
	if (h < 24) return `${h} hr ago`;
	const dd = Math.round(h / 24);
	return `${dd} day${dd === 1 ? '' : 's'} ago`;
}

export function shortDate(iso: string) {
	return new Date(iso + (iso.length === 10 ? 'T00:00:00Z' : '')).toLocaleDateString('en-US', {
		month: 'short',
		day: 'numeric',
		timeZone: 'UTC'
	});
}

export function longDate(iso: string) {
	return new Date(iso + (iso.length === 10 ? 'T00:00:00Z' : '')).toLocaleDateString('en-US', {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
		timeZone: 'UTC'
	});
}

export function initials(name: string) {
	const w = name.replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/);
	return ((w[0]?.[0] ?? '?') + (w[1]?.[0] ?? '')).toUpperCase();
}
