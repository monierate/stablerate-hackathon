import { LEADS_EMAIL_TO, MAIL_FROM, MAILGUN_API_KEY, MAILGUN_DOMAIN, MAILGUN_REGION } from '$app/env/private';

/**
 * Sends form submissions by email through Mailgun's HTTP API (MAILGUN_API_KEY,
 * MAILGUN_DOMAIN, and MAILGUN_REGION=eu for an EU account). Returns false if it
 * isn't configured or sending fails, so the caller can still rely on the copy
 * saved in the database.
 */
export async function sendMail(msg: { subject: string; text: string; html: string; replyTo?: string }): Promise<boolean> {
	if (!MAILGUN_API_KEY || !MAILGUN_DOMAIN) {
		console.warn('[mail] MAILGUN_API_KEY / MAILGUN_DOMAIN not set; email not sent');
		return false;
	}
	const host = MAILGUN_REGION?.toLowerCase() === 'eu' ? 'api.eu.mailgun.net' : 'api.mailgun.net';
	const body = new FormData();
	body.set('from', MAIL_FROM || `Stablerate <notifications@${MAILGUN_DOMAIN}>`);
	body.set('to', LEADS_EMAIL_TO || 'hello@monierate.com');
	body.set('subject', msg.subject);
	body.set('text', msg.text);
	body.set('html', msg.html);
	if (msg.replyTo) body.set('h:Reply-To', msg.replyTo);

	try {
		const r = await fetch(`https://${host}/v3/${encodeURIComponent(MAILGUN_DOMAIN)}/messages`, {
			method: 'POST',
			headers: { authorization: `Basic ${btoa(`api:${MAILGUN_API_KEY}`)}` },
			body,
			signal: AbortSignal.timeout(15000)
		});
		if (!r.ok) throw new Error(`mailgun ${r.status}: ${await r.text().catch(() => '')}`);
		return true;
	} catch (e) {
		console.error('[mail] send failed', (e as Error).message);
		return false;
	}
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** A plain two-column email listing the submitted fields. */
export function leadEmail(title: string, rows: [string, string][]) {
	const shown = rows.filter(([, v]) => v);
	const text = `${title}\n\n` + shown.map(([k, v]) => `${k}: ${v}`).join('\n');
	const html =
		`<div style="font-family:Arial,sans-serif;font-size:14px;color:#0d0d0f"><h2 style="font-weight:500;font-size:18px">${esc(title)}</h2><table cellpadding="8" style="border-collapse:collapse">` +
		shown.map(([k, v]) => `<tr><td style="color:#565e66;vertical-align:top;border-top:1px solid #e5e9ef">${esc(k)}</td><td style="border-top:1px solid #e5e9ef;white-space:pre-wrap">${esc(v)}</td></tr>`).join('') +
		`</table><p style="color:#565e66;font-size:12px">Sent from the Stablerate website. Reply to this email to answer the sender.</p></div>`;
	return { text, html };
}
