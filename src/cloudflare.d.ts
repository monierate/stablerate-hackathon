// The parts of Cloudflare's `cloudflare:workers` module the server code uses.
// Bindings are declared in wrangler.jsonc; secrets come in through $app/env.
declare module 'cloudflare:workers' {
	export const env: {
		HYPERDRIVE?: { connectionString: string };
	};
	export function waitUntil(promise: Promise<unknown>): void;
}
