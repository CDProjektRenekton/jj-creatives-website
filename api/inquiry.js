// POST /api/inquiry — the contact form. Saves the inquiry for the admin and emails the studio.
// When the database is not connected yet, answers 503 and the form falls back to opening the visitor's email app.
import { handle, json, readJson, HttpError, sameOrigin, clientIp, ipKey } from '../lib/http.js';
import { pipe, hit, storeReady } from '../lib/store.js';
import { fromForm, notify } from '../lib/inquiries.js';

export const POST = handle(async (request) => {
  if (!sameOrigin(request)) throw new HttpError(403, 'Please use the form on the website.');
  if (!storeReady()) throw new HttpError(503, 'Inquiries are not connected yet.', { fallback: true });
  const body = await readJson(request, 64_000);

  // bots: the hidden field is filled in, or the form was sent faster than a person can type
  if (body.website || !(Number(body.elapsed) >= 2500)) return json({ ok: true });
  if (await hit(`rl:inq:${ipKey(clientIp(request))}`, 600) > 5) throw new HttpError(429, 'Several inquiries were just sent from this connection. Wait a few minutes, or email the studio directly.');

  const inq = fromForm(body);
  await pipe([['SET', `inq:${inq.id}`, JSON.stringify(inq)], ['ZADD', 'inq:index', inq.createdAt, inq.id]]);
  try {
    inq.notified = await notify(inq, `${new URL(request.url).origin}/admin/#/inquiries/${inq.id}`);
  } catch (err) {
    console.error('notify failed', err.message);
    inq.notified = false;
  }
  if (inq.notified) await pipe([['SET', `inq:${inq.id}`, JSON.stringify(inq)]]);
  return json({ ok: true });
});
