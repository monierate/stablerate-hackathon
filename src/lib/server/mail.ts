import { LEADS_EMAIL_TO, MAIL_FROM, RESEND_API_KEY } from '$app/env/private';

/**
 * Sends form submissions by email through Resend's HTTP API (RESEND_API_KEY).
 * Returns false if it isn't configured or sending fails, so the caller can
 * still rely on the copy saved in the database.
 */
export async function sendMail(
	msg: { 
		subject: string;
		text: string;
		html: string;
		replyTo?: string
	 }
): Promise<boolean> {
	const to = LEADS_EMAIL_TO || 'hello@monierate.com';
	const from = MAIL_FROM || 'Stablerate <notifications@stablerate.co>';

	try {
		if (RESEND_API_KEY) {
			const r = await fetch('https://api.resend.com/emails', {
				method: 'POST',
				headers: {
					authorization: `Bearer ${RESEND_API_KEY}`,
					'content-type': 'application/json'
				},

				body: JSON.stringify({
					from,
					to: [to],
					subject: msg.subject,
					text: msg.text,
					html: msg.html,
					reply_to: msg.replyTo
				}),
				signal: AbortSignal.timeout(15000)
			});
			if (!r.ok) throw new Error(`resend ${r.status}: ${await r.text().catch(() => '')}`);
			return true;
		}
		console.warn('[mail] RESEND_API_KEY not set; email not sent');
		return false;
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
