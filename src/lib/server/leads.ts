import { TURNSTILE_SITE_KEY, TURNSTILE_SECRET_KEY, LEADS_WEBHOOK_URL } from '$app/env/private';
import { leadPut } from './db';
import { sendMail, leadEmail } from './mail';

/**
 * Handles advertising and listing requests: validates, rate-limits, checks the
 * optional Cloudflare Turnstile token, saves to Postgres (`leads` table), emails
 * it to LEADS_EMAIL_TO (default hello@stablerate.co) and, if LEADS_WEBHOOK_URL is
 * set, posts a short message there (Slack-compatible).
 */

const recent = new Map<string, number[]>();
function throttled(ip: string) {
	const now = Date.now();
	const hits = (recent.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
	hits.push(now);
	recent.set(ip, hits);
	return hits.length > 5;
}

export const turnstileSiteKey = () => TURNSTILE_SITE_KEY || null;

async function turnstileOk(token: string | null, ip: string) {
	if (!TURNSTILE_SECRET_KEY) return true;
	if (!token) return false;
	const body = new URLSearchParams({ secret: TURNSTILE_SECRET_KEY, response: token, remoteip: ip });
	const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body }).catch(() => null);
	const j = await r?.json().catch(() => null) as { success?: boolean } | null;
	return !!j?.success;
}

export type Field = { name: string; label: string; required?: boolean; max?: number; email?: boolean; url?: boolean };

export async function submitLead(kind: string, form: FormData, fields: Field[], ip: string, extra: Record<string, unknown> = {}) {
	const values: Record<string, string> = {};
	const errors: Record<string, string> = {};
	for (const f of fields) {
		const v = String(form.get(f.name) ?? '').trim().slice(0, f.max ?? 500);
		values[f.name] = v;

		if (f.required && !v) errors[f.name] = `Enter ${f.label.toLowerCase()}`; else if (v && f.email && !(/^[^\s@]+@[^\s@]+\.[^\s@]+$/).test(v)) errors[f.name] = 'Enter a valid email address'; else if (v && f.url && !(/^https?:\/\/\S+\.\S+/).test(v)) errors[f.name] = 'Enter a full link, starting with https://';
	}
	// Honeypot: real people never fill this hidden field.
	if (String(form.get('company_site') ?? '')) return { ok: true as const, values };
	if (Object.keys(errors).length) return { ok: false as const, values, errors };

	if (throttled(ip)) return {
		ok: false as const,
		values,
		errors: {
			form: 'Too many requests. Please try again in a few minutes.'
		}
	};

	if (!await turnstileOk(form.get('cf-turnstile-response') as string | null, ip)) return {
		ok: false as const,
		values,
		errors: { form: 'Please complete the security check.' }
	};

	const record = {
		...values,
		...extra,
		ip,
		submitted_at: new Date().toISOString()
	};

	await leadPut(kind, record).catch((e) => console.error('[leads] save failed', e));

	const label = (k: string) => fields.find((f) => f.name === k)?.label ?? k.charAt(0).toUpperCase() + k.slice(1);
	const rows: [string, string][] = [
		...Object.entries(values).map(([k, v]) => [label(k), v] as [string, string]),
		...Object.entries(extra).map(([k, v]) => [label(k), Array.isArray(v) ? v.join(', ') : String(v ?? '')] as [string, string]),
		['Submitted', new Date().toUTCString()]
	];
	const who = values[fields[0].name];
	const mail = leadEmail(`New ${kind} request${who ? `: ${who}` : ''}`, rows);
	const emailed = await sendMail({ subject: `[Stablerate] New ${kind} request${who ? ` from ${who}` : ''}`, ...mail, replyTo: values.email || undefined });
	if (!emailed) console.warn(`[leads] ${kind} request saved but not emailed`);
	if (LEADS_WEBHOOK_URL) {
		const lines = Object.entries({ ...values, ...extra }).filter(([, v]) => v !== '' && v !== undefined).map(([k, v]) => `*${k}*: ${Array.isArray(v) ? v.join(', ') : v}`);
		await fetch(LEADS_WEBHOOK_URL, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ text: `New ${kind} request on Stablerate\n${lines.join('\n')}` })
		}).catch((e) => console.error('[leads] webhook failed', e));
	}
	return { ok: true as const, values };
}
