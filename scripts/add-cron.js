// Runs after `vite build` (see the build script in package.json).
//
// The Cloudflare adapter builds a Worker that only answers requests (fetch).
// Cron triggers (wrangler.jsonc → triggers.crons) need a scheduled() handler,
// so this wraps the built Worker: cron.js re-exports it and adds scheduled(),
// which sends an internal request to /internal/onchain-refresh through the
// same Worker. The token lives only in the running Worker, so nobody outside
// can call that route. The output config is pointed at cron.js.
import fs from 'node:fs';

const dir = '.svelte-kit/cloudflare/worker';
const config = `${dir}/wrangler.json`;
if (!fs.existsSync(config)) {
	console.error(`[add-cron] ${config} not found: was the Cloudflare adapter's output moved?`);
	process.exit(1);
}

fs.writeFileSync(
	`${dir}/cron.js`,
	`import worker from './index.js';

export default {
	...worker,
	async scheduled(controller, env, ctx) {
		// Made here, not when the Worker loads: Workers refuse random values (and
		// any I/O) at load time, so a token made there fails every deploy (10021).
		const token = (globalThis.__STABLERATE_CRON_TOKEN ??= crypto.randomUUID());
		// Same origin and a JSON body type, or SvelteKit's cross-site form check answers 403.
		const req = new Request('https://stablerate.co/internal/onchain-refresh', {
			method: 'POST',
			headers: { 'x-cron-token': token, origin: 'https://stablerate.co', 'content-type': 'application/json' },
			body: '{}'
		});
		const res = await worker.fetch(req, env, ctx);
		console.log('[cron] on-chain refresh', controller.cron, res.status, await res.text());
	}
};
`
);

const cfg = JSON.parse(fs.readFileSync(config, 'utf8'));
cfg.main = 'cron.js';
fs.writeFileSync(config, JSON.stringify(cfg, null, 2));
console.log(`[add-cron] scheduled() added; crons: ${JSON.stringify(cfg.triggers?.crons ?? [])}`);
