// The database: Upstash Redis over its REST API (added from Vercel → Storage, which sets KV_REST_API_URL and
// KV_REST_API_TOKEN). In local preview a JSON file in .data/ stands in for it, with the few commands used here.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { isLocal } from './http.js';

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';

export const storeReady = () => Boolean((URL_ && TOKEN) || isLocal);

/** Run several commands in one round trip; returns their results in order. */
export async function pipe(commands) {
  if (!URL_ || !TOKEN) {
    if (isLocal) return local(commands);
    throw new Error('The database is not connected (KV_REST_API_URL / KV_REST_API_TOKEN).');
  }
  const res = await fetch(`${URL_.replace(/\/$/, '')}/pipeline`, {
    method: 'POST',
    headers: { authorization: `Bearer ${TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify(commands.map((c) => c.map(String))),
  });
  if (!res.ok) throw new Error(`Database error ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return (await res.json()).map((r) => { if (r.error) throw new Error(`Database error: ${r.error}`); return r.result; });
}
export const cmd = async (...args) => (await pipe([args]))[0];

/** Count a hit in a window; returns the count so far (the window starts at the first hit). */
export async function hit(key, seconds) {
  // the first SET starts the window (and its expiry); INCR keeps the expiry
  const [, n] = await pipe([['SET', key, 0, 'EX', seconds, 'NX'], ['INCR', key]]);
  return Number(n);
}

/* ---------- local stand-in ---------- */
const DIR = join(process.env.JJC_ROOT || process.cwd(), '.data');
const FILE = join(DIR, 'store.json');
function local(commands) {
  let db = {};
  try { db = JSON.parse(readFileSync(FILE, 'utf8')); } catch { /* new */ }
  const now = Date.now();
  for (const [k, v] of Object.entries(db)) if (v.exp && v.exp < now) delete db[k];
  const get = (k) => db[k]?.v;
  const zset = (k) => (db[k] ??= { v: {} }).v;
  const out = commands.map(([c, ...a]) => {
    switch (c.toUpperCase()) {
      case 'GET': return get(a[0]) ?? null;
      case 'MGET': return a.map((k) => get(k) ?? null);
      case 'SET': {
        const opts = a.slice(2).map((x) => String(x).toUpperCase());
        if (opts.includes('NX') && a[0] in db) return null;
        db[a[0]] = { v: String(a[1]) };
        const ex = opts.indexOf('EX'); if (ex >= 0) db[a[0]].exp = now + Number(a[2 + ex + 1]) * 1000;
        return 'OK';
      }
      case 'DEL': return a.reduce((n, k) => n + (k in db ? (delete db[k], 1) : 0), 0);
      case 'INCR': { const n = Number(get(a[0]) || 0) + 1; db[a[0]] = { ...db[a[0]], v: String(n) }; return n; }
      case 'ZADD': { const z = zset(a[0]); for (let i = 1; i < a.length; i += 2) z[a[i + 1]] = Number(a[i]); return 1; }
      case 'ZREM': { const z = zset(a[0]); return a.slice(1).reduce((n, m) => n + (m in z ? (delete z[m], 1) : 0), 0); }
      case 'ZCARD': return Object.keys(zset(a[0])).length;
      case 'ZREVRANGE': { const list = Object.entries(zset(a[0])).sort((x, y) => y[1] - x[1]).map(([m]) => m); const s = +a[1], e = +a[2]; return list.slice(s, e < 0 ? list.length + e + 1 : e + 1); }
      default: throw new Error(`Local store: ${c} is not supported`);
    }
  });
  mkdirSync(DIR, { recursive: true });
  writeFileSync(FILE, JSON.stringify(db));
  return out;
}
