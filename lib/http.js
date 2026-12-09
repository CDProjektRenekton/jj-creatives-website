// Small helpers shared by the serverless functions in /api (Web-standard Request → Response handlers).
import { createHash } from 'node:crypto';

/** Local preview (scripts/serve.mjs): files and a JSON store stand in for GitHub and the database. Never on Vercel. */
export const isLocal = process.env.JJC_LOCAL === '1' && !process.env.VERCEL;

export class HttpError extends Error {
  constructor(status, message, extra = {}) { super(message); this.status = status; this.extra = extra; }
}

export const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers },
});

/** Wraps a handler: HttpErrors become JSON answers, anything else a logged 500. */
export const handle = (fn) => async (request) => {
  try {
    return await fn(request);
  } catch (err) {
    if (err instanceof HttpError) return json({ error: err.message, ...err.extra }, err.status);
    console.error(err);
    return json({ error: 'Something went wrong on the server. Try again in a moment.' }, 500);
  }
};

export async function readJson(request, limit = 1_000_000) {
  const text = await request.text();
  if (text.length > limit) throw new HttpError(413, 'That is too large to send in one go.');
  try { return text ? JSON.parse(text) : {}; } catch { throw new HttpError(400, 'The request was not valid JSON.'); }
}

export const clientIp = (request) => (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || request.headers.get('x-real-ip') || 'local';
/** an IP, hashed: rate limits never store the address itself */
export const ipKey = (ip) => createHash('sha256').update(`${ip}|${process.env.ADMIN_SESSION_SECRET || 'jjc'}`).digest('hex').slice(0, 24);

/** true when a browser request comes from this site (the Origin header, when sent, must match the host) */
export function sameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try { return new URL(origin).host === new URL(request.url).host; } catch { return false; }
}

export const clip = (v, n) => String(v ?? '').trim().slice(0, n);
