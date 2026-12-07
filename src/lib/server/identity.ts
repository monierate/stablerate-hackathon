// The daily identity check (docs/asset-identity.md, part 3b and 3c).
//
// Proves that every name in the registry (src/lib/identity.ts) still leads to
// the right coin: each CoinGecko id must answer with the coin's symbol, an
// official website domain and the token contracts we hold; every code Monierate
// uses must resolve to exactly one thing. A coin that fails is HELD: no
// CoinGecko data is shown for it until a person fixes the registry. A wrong
// number is worse than a missing one.
import * as realCg from './coingecko.ts';
import * as realMr from './monierate.ts';
import { coingecko as sampleCg, monierate as sampleMr } from './sample.ts';
import { usingSample } from './data.ts';
import { cached } from './cache.ts';
import { usdRates } from './convert.ts';
import { cacheGetStored, cacheSet } from './db.ts';
import { sendMail } from './mail.ts';
import { ASSETS, fromMonierate, splitMonieratePair, type Asset } from '#lib/identity.ts';

const cg = () => (usingSample() ? sampleCg : realCg);
const mr = () => (usingSample() ? sampleMr : realMr);
const KEY = () => (usingSample() ? 'sample:' : '') + 'identity:report';

export interface Finding {
	/** Our symbol, or null for something not tied to one coin (a Monierate code). */
	symbol: string | null;
	source: 'coingecko' | 'monierate';
	/** fail: the name may lead to the wrong coin, so the coin is held. warn: worth a look, nothing held. */
	level: 'fail' | 'warn';
	message: string;
}

export interface IdentityReport {
	at: string;
	/** CoinGecko ids whose data isn't shown until the registry is fixed. */
	held: string[];
	/** Coins checked against CoinGecko, and how many passed. */
	checked: number;
	passed: number;
	findings: Finding[];
}

/** The last report (fresh from the database, so every server sees a new one within minutes). */
export async function identityReport(): Promise<IdentityReport | null> {
	return (await cacheGetStored<IdentityReport>(KEY()))?.value ?? null;
}

/** CoinGecko ids currently held. Read on every page that shows CoinGecko data; cached for 5 minutes. */
export async function heldIds(): Promise<Set<string>> {
	const held = await cached(KEY() + ':held', 300, async () => (await identityReport())?.held ?? []).catch(() => [] as string[]);
	return new Set(held);
}

const domainOf = (url: string) => {
	try {
		return new URL(url).hostname.toLowerCase().replace(/^www\./, '');
	} catch {
		return '';
	}
};
const sameSite = (host: string, domain: string) => host === domain || host.endsWith('.' + domain);
const sameAddress = (a: string, b: string) => (a.startsWith('0x') ? a.toLowerCase() === b.toLowerCase() : a === b);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** One coin against its CoinGecko listing. */
/** Units of a currency per US dollar on Monierate: the street (parallel) rate where it has one, else mid-market. */
type LocalRate = (code: string) => { units: number; basis: 'street' | 'mid-market' } | null;

function checkCoinGecko(a: Asset, c: realCg.CgIdentity, localRate: LocalRate): Finding[] {
	const out: Finding[] = [];
	const fail = (message: string) => out.push({ symbol: a.symbol, source: 'coingecko', level: 'fail', message });
	const warn = (message: string) => out.push({ symbol: a.symbol, source: 'coingecko', level: 'warn', message });
	const id = a.ids.coingecko!;
	if (c.id !== id) fail(`CoinGecko answers ${id} with a different coin id, ${c.id}.`);
	if (!a.ids.symbols.some((s) => s.toUpperCase() === c.symbol.toUpperCase())) fail(`CoinGecko's ${id} now trades as ${c.symbol.toUpperCase()} (${c.name}), not ${a.ids.symbols.join(' or ')}.`);
	const domains = a.ids.domains ?? [];
	const homes = (c.links?.homepage ?? []).filter(Boolean).map(domainOf).filter(Boolean);
	if (domains.length && homes.length && !homes.some((h) => domains.some((d) => sameSite(h, d)))) fail(`CoinGecko's ${id} links to ${homes.join(', ')}, not an official site we hold (${domains.join(', ')}).`);
	for (const [chain, address] of Object.entries(a.ids.contracts ?? {})) {
		const theirs = c.detail_platforms?.[chain]?.contract_address;
		if (!theirs) warn(`CoinGecko no longer lists ${a.symbol}'s ${chain} contract (${address}).`);
		else if (!sameAddress(address, theirs)) fail(`CoinGecko lists a different ${chain} contract for ${id}: ${theirs}, not ${address}.`);
	}
	// Off peg is news, not a wrong match: reported, nothing held. A coin pegged
	// to a local currency (cNGN, ZARP, BRZ, XSGD) is measured where it trades:
	// CoinGecko's dollar price at Monierate's rate for that currency (street
	// where there is one). CoinGecko's own naira price uses a rate near the
	// official one, which would flag cNGN whenever the street rate drifts away.
	if (a.kind === 'stablecoin' && a.peg) {
		const prices = c.market_data?.current_price ?? {};
		const local = a.peg !== 'USD' && a.peg !== 'Gold' ? localRate(a.peg) : null;
		const price = local && prices.usd ? prices.usd * local.units : prices[a.peg === 'Gold' ? 'xau' : a.peg.toLowerCase()];
		const basis = local ? `CoinGecko's dollar price at Monierate's ${local.basis} rate` : 'CoinGecko';
		const band = a.peg === 'Gold' ? 0.1 : 0.05;
		if (price && Math.abs(price - 1) > band) warn(`Off peg: 1 ${a.symbol} ≈ ${price.toFixed(4)} ${a.peg === 'Gold' ? 'oz of gold' : a.peg} (${basis}).`);
	}
	return out;
}

/** Every code and pair Monierate uses must lead to exactly one thing. */
async function checkMonierate(): Promise<Finding[]> {
	const out: Finding[] = [];
	const warn = (message: string) => out.push({ symbol: null, source: 'monierate', level: 'warn', message });
	const markets = await mr().markets();
	const codes = new Set<string>();
	const glued = new Map<string, string[]>(); // pair code → the listed pairs that spell it
	for (const m of markets) {
		for (const c of m.currencies ?? []) codes.add(c.toUpperCase());
		for (const [base, quotes] of Object.entries(m.pairs ?? {})) {
			codes.add(base.toUpperCase());
			for (const q of quotes) {
				codes.add(q.toUpperCase());
				const t = (base + q).toLowerCase();
				const list = glued.get(t) ?? [];
				if (!list.includes(`${base}+${q}`)) list.push(`${base}+${q}`);
				glued.set(t, list);
			}
		}
		for (const [t, list] of glued) {
			// Two listed pairs glue into the same code (USDC+NGN and USD+CNGN both as usdcngn): Monierate's codes can't tell them apart.
			if (list.length > 1) warn(`Monierate lists ${list.join(' and ')}, which share the pair code ${t}: rates for one could be read as the other. Ask Monierate, or stop using one.`);
			const [base, q] = list[0].split('+');
			const want = { base: fromMonierate(base), quote: fromMonierate(q) };
			const got = splitMonieratePair(t, m.pairs);
			if (want.base && want.quote && (got?.base !== want.base || got?.quote !== want.quote)) warn(`Monierate's pair ${t} (${base} + ${q}) isn't read as listed.`);
		}
		glued.clear();
	}
	for (const c of codes) if (!fromMonierate(c)) warn(`Monierate uses a code we don't recognise: ${c}. Add it to the registry (or currencies.ts) before it can show.`);
	return out;
}

const keyOf = (f: Finding) => `${f.level}|${f.symbol ?? ''}|${f.message}`;

/**
 * Runs the check (at most once a day unless `force`), saves the report and
 * emails anything new. Called by the Worker's cron through /internal/identity-check.
 */
export async function runIdentityCheck({ force = false } = {}): Promise<IdentityReport | { skipped: string }> {
	const last = await identityReport();
	if (!force && last && Date.now() - Date.parse(last.at) < 23 * 3600 * 1000) return { skipped: `last run ${last.at}` };

	const findings: Finding[] = [];
	const held = new Set<string>();
	let checked = 0, passed = 0;
	// The free plan allows about 30 calls a minute; paid plans many more.
	const gap = usingSample() ? 0 : realCg.paidPlan() ? 300 : 2500;
	const usd = await usdRates().catch(() => null);
	const localRate: LocalRate = (code) => (usd?.parallel[code] ? { units: usd.parallel[code], basis: 'street' } : usd?.mid[code] ? { units: usd.mid[code], basis: 'mid-market' } : null);
	for (const a of ASSETS) {
		const id = a.ids.coingecko;
		if (!id) continue;
		checked++;
		const c = await cg().coinIdentity(id).catch((e: Error) => e);
		if (c instanceof Error) {
			// A 404 means the id is gone (renamed or delisted): that's a wrong match. Anything else is CoinGecko being down: nothing held.
			if (/\b404\b/.test(c.message)) {
				findings.push({ symbol: a.symbol, source: 'coingecko', level: 'fail', message: `CoinGecko has no coin ${id} any more (renamed or delisted).` });
				held.add(id);
			} else findings.push({ symbol: a.symbol, source: 'coingecko', level: 'warn', message: `Couldn't reach CoinGecko for ${id} (${c.message}); checked again tomorrow.` });
		} else {
			const f = checkCoinGecko(a, c, localRate);
			findings.push(...f);
			if (f.some((x) => x.level === 'fail')) held.add(id);
			else passed++;
		}
		if (gap) await sleep(gap);
	}
	findings.push(...(await checkMonierate().catch((e: Error) => [{ symbol: null, source: 'monierate' as const, level: 'warn' as const, message: `Couldn't read Monierate's markets (${e.message}).` }])));

	const report: IdentityReport = { at: new Date().toISOString(), held: [...held], checked, passed, findings };
	await cacheSet(KEY(), report);
	await cacheSet(KEY() + ':held', report.held);

	// Email what's new since the last run: one email per new problem, not one a day.
	const before = new Set((last?.findings ?? []).map(keyOf));
	const fresh = findings.filter((f) => !before.has(keyOf(f)) && !f.message.startsWith("Couldn't reach"));
	if (fresh.length) {
		const lines = fresh.map((f) => `${f.level === 'fail' ? 'HELD' : 'Check'} · ${f.symbol ?? f.source}: ${f.message}`);
		const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
		await sendMail({
			subject: `Stablerate identity check: ${fresh.filter((f) => f.level === 'fail').length} held, ${fresh.filter((f) => f.level === 'warn').length} to check`,
			text: `${lines.join('\n')}\n\nFull report: https://stablerate.co/internal/identity\nHow to fix: docs/asset-identity.md`,
			html: `<ul>${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul><p><a href="https://stablerate.co/internal/identity">Full report</a> · How to fix: docs/asset-identity.md</p>`
		});
	}
	return report;
}
