import { currencyLabel, currencyMeta, isFiat } from './currencies';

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
	// Zero, or a rounding leftover that would show as 0.000000 (a spread when
	// buy equals sell), reads 0.00.
	const dd = d ?? (Math.abs(n) < 5e-7 ? 2 : decimalsFor(n));
	if (Math.abs(n) < 5e-7 && d === undefined) n = 0;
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

/** Reads "YYYY-MM-DD", "YYYY-MM-DDTHH:MM" (both UTC) or a full ISO timestamp. */
const parseIso = (iso: string) => new Date(iso.length === 10 ? iso + 'T00:00:00Z' : iso.length === 16 ? iso + ':00Z' : iso);

export function shortDate(iso: string) {
	return parseIso(iso).toLocaleDateString('en-US', {
		month: 'short',
		day: 'numeric',
		timeZone: 'UTC'
	});
}

/** "14:00" (UTC), for intraday chart labels. */
export function shortTime(iso: string) {
	return parseIso(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
}

/** "Dec 3, 2026", or "Dec 3, 2026, 14:00 UTC" when the value has a time. */
export function longDate(iso: string) {
	const date = parseIso(iso).toLocaleDateString('en-US', {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
		timeZone: 'UTC'
	});
	return iso.length === 16 ? `${date}, ${shortTime(iso)} UTC` : date;
}

export function initials(name: string) {
	const w = name.replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/);
	return ((w[0]?.[0] ?? '?') + (w[1]?.[0] ?? '')).toUpperCase();
}

/** Decimals that keep a converted amount readable: 2 from 1 up, more below (0.00069, 0.0000000045). */
export const amountDecimals = (n: number) => (Math.abs(n) >= 1 || n === 0 ? 2 : Math.min(12, Math.ceil(-Math.log10(Math.abs(n))) + 3));

/** An amount in any converter currency: ₦1,450.12 for money, 0.00069 USDT for coins. */
export function amountIn(n: number | null | undefined, code: string, d?: number) {
	if (n === null || n === undefined || !isFinite(n)) return '—';
	const places = d ?? amountDecimals(n);
	return isFiat(code) ? money(n, code, places) : `${num(n, places)} ${currencyLabel(code)}`;
}
