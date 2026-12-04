import { defineEnvVars } from '@sveltejs/kit/env';

// Every variable is optional: the app falls back to sample data, the in-memory
// cache or skipping email when one is missing (see .env.example).
export const variables = defineEnvVars({
	COINGECKO_PLAN: { schema: (input) => input },
	COINGECKO_API_KEY: { schema: (input) => input },
	SAMPLE_DATA: { schema: (input) => input },
	MONIERATE_API_KEY: { schema: (input) => input },
	TURNSTILE_SITE_KEY: { schema: (input) => input },
	TURNSTILE_SECRET_KEY: { schema: (input) => input },
	LEADS_WEBHOOK_URL: { schema: (input) => input },
	LEADS_EMAIL_TO: { schema: (input) => input },
	MAIL_FROM: { schema: (input) => input },
	MAILGUN_API_KEY: { schema: (input) => input },
	MAILGUN_DOMAIN: { schema: (input) => input },
	MAILGUN_REGION: { schema: (input) => input },
	ZOHO_CPAAS_API_KEY: { schema: (input) => input },
	ZOHO_CPAAS_HOST: { schema: (input) => input }
});
