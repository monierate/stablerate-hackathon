import { LEADS_EMAIL_TO, MAIL_FROM, MAILGUN_API_KEY, MAILGUN_DOMAIN, MAILGUN_REGION, ZOHO_CPAAS_API_KEY, ZOHO_CPAAS_HOST } from '$app/env/private';

type Mail = { subject: string; text: string; html: string; replyTo?: string };

const from = () => MAIL_FROM || 'Stablerate <hello@stablerate.co>';

/**
 * Sends form submissions by email to LEADS_EMAIL_TO (default hello@stablerate.co),
 * through Mailgun when MAILGUN_API_KEY and MAILGUN_DOMAIN are set, otherwise
 * through Zoho CPaaS when ZOHO_CPAAS_API_KEY is set. Returns false if neither is
 * configured or sending fails, so the caller can still rely on the copy saved in
 * the database.
 */
export async function sendMail(msg: Mail): Promise<boolean> {
	const to = LEADS_EMAIL_TO || 'hello@stablerate.co';
	try {
		if (MAILGUN_API_KEY && MAILGUN_DOMAIN) await viaMailgun(msg, to);
		else if (ZOHO_CPAAS_API_KEY) await viaZoho(msg, to);
		else {
			console.warn('[mail] no email provider configured (Mailgun or Zoho CPaaS); email not sent');
			return false;
		}
		return true;
	} catch (e) {
		console.error('[mail] send failed', (e as Error).message);
		return false;
	}
}

// https://documentation.mailgun.com/docs/mailgun/api-reference/send/mailgun/messages
async function viaMailgun(msg: Mail, to: string) {
	const host = MAILGUN_REGION?.toLowerCase() === 'eu' ? 'api.eu.mailgun.net' : 'api.mailgun.net';
	const body = new FormData();
	body.set('from', from());
	body.set('to', to);
	body.set('subject', msg.subject);
	body.set('text', msg.text);
	body.set('html', msg.html);
	if (msg.replyTo) body.set('h:Reply-To', msg.replyTo);
	const r = await fetch(`https://${host}/v3/${encodeURIComponent(MAILGUN_DOMAIN!)}/messages`, {
		method: 'POST',
		headers: { authorization: `Basic ${btoa(`api:${MAILGUN_API_KEY}`)}` },
		body,
		signal: AbortSignal.timeout(15000)
	});
	if (!r.ok) throw new Error(`mailgun ${r.status}: ${await r.text().catch(() => '')}`);
}

// https://www.zoho.com/cpaas/help/api/email-sending.html
async function viaZoho(msg: Mail, to: string) {
	// Accepts the host with or without https:// and a trailing slash.
	const host = (ZOHO_CPAAS_HOST || 'cpaas.zoho.com').trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
	const r = await fetch(`https://${host}/v1.1/email`, {
		method: 'POST',
		headers: {
			// The key alone; a pasted "Zoho-enczapikey <key>" also works.
			authorization: `Zoho-enczapikey ${ZOHO_CPAAS_API_KEY!.trim().replace(/^Zoho-enczapikey\s+/i, '')}`,
			'content-type': 'application/json',
			accept: 'application/json'
		},
		body: JSON.stringify({
			from: parseAddress(from()),
			to: [{ email_address: { address: to } }],
			subject: msg.subject,
			htmlbody: msg.html,
			textbody: msg.text,
			...(msg.replyTo ? { reply_to: [{ address: msg.replyTo }] } : {})
		}),
		signal: AbortSignal.timeout(15000)
	});
	const text = await r.text().catch(() => '');
	const json = (() => {
		try {
			return JSON.parse(text) as { message?: string };
		} catch {
			return null;
		}
	})();
	if (!r.ok || json?.message === 'error') throw new Error(`zoho ${r.status}: ${text}`);
}

/** "Name <address>" or a bare address → { address, name? }. */
function parseAddress(value: string): { address: string; name?: string } {
	const m = value.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
	return m ? { address: m[2].trim(), ...(m[1] ? { name: m[1].replace(/^"|"$/g, '') } : {}) } : { address: value.trim() };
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
