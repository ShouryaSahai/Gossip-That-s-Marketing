// storage. three operations (insert, select by equality, update by equality) over two backends:
// supabase (postgres, via its REST api, server-side service key) when SUPABASE_URL is set,
// otherwise a json file in .data/ so the whole thing runs on a laptop with no accounts.
import { promises as fs } from 'fs';
import path from 'path';

export type Row = Record<string, unknown>;
type Filter = Record<string, string | number | boolean | null>;

export type Table = 'duels' | 'guests' | 'votes' | 'rewrites' | 'points_ledger' | 'ai_usage';

interface Backend {
  insert(table: Table, row: Row): Promise<Row>;
  select(table: Table, filter?: Filter, opts?: { order?: string; desc?: boolean; limit?: number }): Promise<Row[]>;
  update(table: Table, filter: Filter, patch: Row): Promise<Row[]>;
}

export class UniqueError extends Error {}

// ---------- json file (local dev) ----------
// local file store: .data/db.json. On vercel the project folder is read-only, so it falls back to /tmp,
// which is per-instance and forgets everything: set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY there.
const FILE = process.env.DATA_FILE || (process.env.VERCEL ? '/tmp/jammie-duel-db.json' : path.join(process.cwd(), '.data', 'db.json'));
let cache: Record<string, Row[]> | null = null;
let chain: Promise<unknown> = Promise.resolve();

async function load(): Promise<Record<string, Row[]>> {
  if (cache) return cache;
  try {
    cache = JSON.parse(await fs.readFile(FILE, 'utf8'));
  } catch {
    cache = {};
  }
  return cache!;
}
async function save() {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  const tmp = FILE + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(cache));
  await fs.rename(tmp, FILE);
}
function matches(row: Row, f?: Filter) {
  if (!f) return true;
  return Object.entries(f).every(([k, v]) => row[k] === v);
}
// unique keys the database would enforce
const UNIQUE: Partial<Record<Table, string[][]>> = {
  duels: [['slug'], ['admin_token']],
  guests: [['id'], ['code']],
  votes: [['duel_id', 'guest_id']],
};

const fileBackend: Backend = {
  insert(table, row) {
    const run = chain.then(async () => {
      const db = await load();
      const rows = (db[table] ||= []);
      for (const keys of UNIQUE[table] || []) {
        if (rows.some((r) => keys.every((k) => r[k] === row[k]))) throw new UniqueError(`${table}: ${keys.join(',')}`);
      }
      const full = { id: row.id ?? crypto.randomUUID(), created_at: new Date().toISOString(), ...row };
      rows.push(full);
      await save();
      return full;
    });
    chain = run.catch(() => {});
    return run;
  },
  async select(table, filter, opts) {
    const db = await load();
    let rows = (db[table] || []).filter((r) => matches(r, filter));
    if (opts?.order) {
      const k = opts.order;
      rows = [...rows].sort((a, b) => String(a[k]).localeCompare(String(b[k])) * (opts.desc ? -1 : 1));
    }
    if (opts?.limit) rows = rows.slice(0, opts.limit);
    return rows.map((r) => ({ ...r }));
  },
  update(table, filter, patch) {
    const run = chain.then(async () => {
      const db = await load();
      const out: Row[] = [];
      for (const r of db[table] || []) {
        if (matches(r, filter)) {
          Object.assign(r, patch);
          out.push({ ...r });
        }
      }
      await save();
      return out;
    });
    chain = run.catch(() => {});
    return run;
  },
};

// ---------- supabase (production) ----------
function sb() {
  const url = process.env.SUPABASE_URL!.replace(/\/$/, '') + '/rest/v1/';
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return { url, headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' } };
}
function qs(filter?: Filter, opts?: { order?: string; desc?: boolean; limit?: number }) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(filter || {})) p.set(k, v === null ? 'is.null' : `eq.${v}`);
  if (opts?.order) p.set('order', `${opts.order}.${opts.desc ? 'desc' : 'asc'}`);
  if (opts?.limit) p.set('limit', String(opts.limit));
  return p.toString();
}
const supabaseBackend: Backend = {
  async insert(table, row) {
    const { url, headers } = sb();
    const res = await fetch(url + table, { method: 'POST', headers: { ...headers, Prefer: 'return=representation' }, body: JSON.stringify(row), cache: 'no-store' });
    if (res.status === 409) throw new UniqueError(table);
    if (!res.ok) throw new Error(`db insert ${table} ${res.status}`);
    return (await res.json())[0];
  },
  async select(table, filter, opts) {
    const { url, headers } = sb();
    const res = await fetch(url + table + '?' + qs(filter, opts), { headers, cache: 'no-store' });
    if (!res.ok) throw new Error(`db select ${table} ${res.status}`);
    return res.json();
  },
  async update(table, filter, patch) {
    const { url, headers } = sb();
    const res = await fetch(url + table + '?' + qs(filter), { method: 'PATCH', headers: { ...headers, Prefer: 'return=representation' }, body: JSON.stringify(patch), cache: 'no-store' });
    if (!res.ok) throw new Error(`db update ${table} ${res.status}`);
    return res.json();
  },
};

export const db: Backend = process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY ? supabaseBackend : fileBackend;
export const dbKind = db === supabaseBackend ? 'supabase' : 'file';
