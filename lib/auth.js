// The admin's one password and its session cookie.
// ADMIN_PASSWORD_HASH is an scrypt hash made by `node scripts/admin-password.mjs` (the password itself is never stored);
// ADMIN_SESSION_SECRET signs the cookie. Sessions last 7 days; "Sign out everywhere" bumps a version in the database.
import { scrypt, timingSafeEqual, createHmac, randomBytes } from 'node:crypto';
import { HttpError, isLocal, clientIp, ipKey, sameOrigin } from './http.js';
import { cmd, hit, storeReady } from './store.js';

const WEEK = 7 * 24 * 3600;
const DEV_PASSWORD = process.env.ADMIN_DEV_PASSWORD || 'jjc-local-admin';   // local preview only, see .env.example

export const authReady = () => Boolean((process.env.ADMIN_PASSWORD_HASH && (process.env.ADMIN_SESSION_SECRET || '').length >= 32) || isLocal);
const secret = () => process.env.ADMIN_SESSION_SECRET || (isLocal ? 'local-preview-secret-not-for-production' : '');

const b64u = (buf) => Buffer.from(buf).toString('base64url');
const scryptAsync = (pw, salt, len, o) => new Promise((ok, no) => scrypt(pw, salt, len, o, (e, k) => (e ? no(e) : ok(k))));

/** "scrypt:N:r:p:salt:hash" (base64url, so it pastes anywhere without quoting) */
export async function makeHash(password) {
  const salt = randomBytes(16), N = 16384, r = 8, p = 1;
  const key = await scryptAsync(password.normalize('NFC'), salt, 64, { N, r, p, maxmem: 64 * 1024 * 1024 });
  return ['scrypt', N, r, p, salt.toString('base64url'), key.toString('base64url')].join(':');
}

async function checkPassword(password) {
  if (isLocal && !process.env.ADMIN_PASSWORD_HASH) return safeEqual(password, DEV_PASSWORD);
  const [kind, N, r, p, salt, hash] = (process.env.ADMIN_PASSWORD_HASH || '').trim().split(/[:$]/);
  if (kind !== 'scrypt' || !hash) throw new HttpError(503, 'The admin password is not set up yet.', { setup: true });
  const want = Buffer.from(hash, 'base64url');
  const got = await scryptAsync(String(password).normalize('NFC'), Buffer.from(salt, 'base64url'), want.length, { N: +N, r: +r, p: +p, maxmem: 64 * 1024 * 1024 });
  return timingSafeEqual(got, want);
}
function safeEqual(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

const sign = (payload) => b64u(createHmac('sha256', secret()).update(payload).digest());
const version = async () => (storeReady() ? Number(await cmd('GET', 'admin:ver')) || 1 : 1);

export const cookieName = (request) => (new URL(request.url).protocol === 'https:' ? '__Host-jjc_admin' : 'jjc_admin');
function cookie(request, value, maxAge) {
  const secure = new URL(request.url).protocol === 'https:';
  return `${cookieName(request)}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
}

/* in-memory backstop for login throttling when the database is not connected yet */
const memory = new Map();
async function throttle(key, seconds) {
  if (storeReady()) return hit(key, seconds);
  const now = Date.now(), e = memory.get(key);
  const next = e && e.until > now ? { n: e.n + 1, until: e.until } : { n: 1, until: now + seconds * 1000 };
  memory.set(key, next);
  return next.n;
}

/** POST login: returns the Set-Cookie header value, or throws. */
export async function login(request, password) {
  if (!authReady()) throw new HttpError(503, 'The admin is not set up yet: add ADMIN_PASSWORD_HASH and ADMIN_SESSION_SECRET in Vercel.', { setup: true });
  const ip = ipKey(clientIp(request));
  const tries = await throttle(`admin:fail:${ip}`, 900);
  const all = await throttle('admin:fail:all', 900);
  if (tries > 8 || all > 60) throw new HttpError(429, 'Too many attempts. Wait 15 minutes and try again.');
  if (!password || !(await checkPassword(password))) throw new HttpError(401, 'That password is not right.');
  if (storeReady()) await cmd('DEL', `admin:fail:${ip}`);
  else memory.delete(`admin:fail:${ip}`);
  const now = Math.floor(Date.now() / 1000);
  const payload = b64u(JSON.stringify({ v: await version(), iat: now, exp: now + WEEK, n: b64u(randomBytes(9)) }));
  return cookie(request, `${payload}.${sign(payload)}`, WEEK);
}

export const logoutCookie = (request) => cookie(request, '', 0);
export async function logoutEverywhere() { if (storeReady()) await cmd('INCR', 'admin:ver'); }

/** The signed-in session, or null. */
export async function session(request) {
  if (!authReady()) return null;
  const raw = (request.headers.get('cookie') || '').split(/;\s*/).find((c) => c.startsWith(`${cookieName(request)}=`));
  if (!raw) return null;
  const [payload, sig] = raw.slice(raw.indexOf('=') + 1).split('.');
  if (!payload || !sig || !safeEqual(sig, sign(payload))) return null;
  let s;
  try { s = JSON.parse(Buffer.from(payload, 'base64url').toString()); } catch { return null; }
  if (!s.exp || s.exp < Date.now() / 1000) return null;
  if (s.v !== (await version())) return null;
  return s;
}

/** Throws 401 unless signed in; for changes, also requires this site's own page to have sent the request. */
export async function requireAdmin(request) {
  if (request.method !== 'GET' && (!sameOrigin(request) || request.headers.get('x-jjc-admin') !== '1')) throw new HttpError(403, 'Requests must come from the admin page.');
  const s = await session(request);
  if (!s) throw new HttpError(401, 'Please sign in again.', { signIn: true });
  return s;
}
