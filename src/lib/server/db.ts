import postgres from 'postgres';
import { env } from '$env/dynamic/private';

/**
 * Storage for cached API responses and daily candles.
 *
 * With DATABASE_URL set, everything is saved in Postgres so restarts and
 * multiple instances share one copy and we never pay Monierate twice for the
 * same history. Without it, a per-process in-memory store is used.
 */

type Sql = ReturnType<typeof postgres>;

let sql: Sql | null = null;
let ready: Promise<void> | null = null;

function db(): Sql | null {
	if (!env.DATABASE_URL) return null;
	if (!sql) {
		sql = postgres(env.DATABASE_URL, { max: 5, idle_timeout: 30, onnotice: () => {} });
		ready = migrate(sql);
	}
	return sql;
}

async function migrate(s: Sql) {
	await s`
		create table if not exists api_cache (
			key text primary key,
			value jsonb not null,
			fetched_at timestamptz not null default now()
		)`;
	await s`
		create table if not exists candles (
			series text not null,
			date date not null,
			open double precision,
			high double precision,
			low double precision,
			close double precision,
			avg double precision,
			primary key (series, date)
		)`;
	await s`
		create table if not exists rate_snapshots (
			pair text not null,
			provider text not null,
			buy double precision,
			sell double precision,
			taken_at timestamptz not null default now()
		)`;
	await s`create index if not exists rate_snapshots_pair_time on rate_snapshots (pair, taken_at desc)`;
	await s`
		create table if not exists leads (
			id bigserial primary key,
			kind text not null,
			data jsonb not null,
			created_at timestamptz not null default now()
		)`;
}

async function conn(): Promise<Sql | null> {
	const s = db();
	if (s && ready) await ready;
	return s;
}

// ---------- key/value cache ----------

const memory = new Map<string, { value: unknown; at: number }>();

export async function cacheGet<T>(key: string): Promise<{ value: T; at: number } | null> {
	const m = memory.get(key);
	if (m) return m as { value: T; at: number };
	const s = await conn().catch(() => null);
	if (!s) return null;
	try {
		const rows = await s`select value, fetched_at from api_cache where key = ${key}`;
		if (!rows.length) return null;
		const hit = { value: rows[0].value as T, at: new Date(rows[0].fetched_at).getTime() };
		memory.set(key, hit);
		return hit;
	} catch (e) {
		console.error('[db] cacheGet failed', e);
		return null;
	}
}

export async function cacheSet(key: string, value: unknown) {
	const at = Date.now();
	memory.set(key, { value, at });
	const s = await conn().catch(() => null);
	if (!s) return;
	try {
		await s`
			insert into api_cache (key, value, fetched_at) values (${key}, ${s.json(value as never)}, now())
			on conflict (key) do update set value = excluded.value, fetched_at = excluded.fetched_at`;
	} catch (e) {
		console.error('[db] cacheSet failed', e);
	}
}

// ---------- daily candles ----------

export interface Candle {
	date: string; // YYYY-MM-DD
	open: number;
	high: number;
	low: number;
	close: number;
	avg?: number | null;
}

const memCandles = new Map<string, Map<string, Candle>>();

export async function candlesGet(series: string, from: string, to: string): Promise<Candle[]> {
	const s = await conn().catch(() => null);
	if (!s) {
		const m = memCandles.get(series);
		if (!m) return [];
		return [...m.values()].filter((c) => c.date >= from && c.date <= to).sort((a, b) => a.date.localeCompare(b.date));
	}
	const rows = await s`
		select to_char(date, 'YYYY-MM-DD') as date, open, high, low, close, avg
		from candles where series = ${series} and date between ${from} and ${to}
		order by date`;
	return rows as unknown as Candle[];
}

export async function candlesPut(series: string, candles: Candle[]) {
	if (!candles.length) return;
	const s = await conn().catch(() => null);
	if (!s) {
		const m = memCandles.get(series) ?? new Map<string, Candle>();
		for (const c of candles) m.set(c.date, c);
		memCandles.set(series, m);
		return;
	}
	const rows = candles.map((c) => ({
		series,
		date: c.date,
		open: c.open,
		high: c.high,
		low: c.low,
		close: c.close,
		avg: c.avg ?? null
	}));
	await s`
		insert into candles ${s(rows, 'series', 'date', 'open', 'high', 'low', 'close', 'avg')}
		on conflict (series, date) do update set
			open = excluded.open, high = excluded.high, low = excluded.low, close = excluded.close, avg = excluded.avg`;
}

// ---------- intraday snapshots (our own history of every provider's quote) ----------

export async function snapshotPut(pair: string, rows: { provider: string; buy: number | null; sell: number | null }[]) {
	const s = await conn().catch(() => null);
	if (!s || !rows.length) return;
	try {
		await s`insert into rate_snapshots ${s(rows.map((r) => ({ pair, ...r })), 'pair', 'provider', 'buy', 'sell')}`;
	} catch (e) {
		console.error('[db] snapshotPut failed', e);
	}
}

// ---------- form submissions (advertising and listing requests) ----------

const memLeads: { kind: string; data: unknown; at: string }[] = [];

/** Saves a request. Returns false when there is nowhere durable to put it. */
export async function leadPut(kind: string, data: Record<string, unknown>): Promise<boolean> {
	const s = await conn().catch(() => null);
	if (!s) {
		memLeads.push({ kind, data, at: new Date().toISOString() });
		console.warn(`[leads] DATABASE_URL not set; ${kind} request kept in memory only`, data);
		return false;
	}
	await s`insert into leads (kind, data) values (${kind}, ${s.json(data as never)})`;
	return true;
}
