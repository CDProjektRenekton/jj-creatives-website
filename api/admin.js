// /api/admin?op=… — everything the admin page does: sign-in, the inquiries tracker, and editing the site's content
// (each save is one commit to GitHub, which Vercel publishes).
import { createHash } from 'node:crypto';
import { handle, json, readJson, HttpError, sameOrigin, clip, isLocal } from '../lib/http.js';
import { authReady, login, logoutCookie, logoutEverywhere, requireAdmin, session } from '../lib/auth.js';
import { cmd, pipe, storeReady } from '../lib/store.js';
import { repoReady, repoInfo, readFile, listDir, upload, commit, writable } from '../lib/repo.js';
import { FILES, pathOf, validate, serialize } from '../lib/content.js';
import { applyUpdate, asText, mailReady, STATUSES } from '../lib/inquiries.js';

const blobSha = (text) => { const b = Buffer.from(text); return createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex'); };
const needStore = () => { if (!storeReady()) throw new HttpError(503, 'The inquiries database is not connected yet. See Settings.', { setup: true }); };
const ID = /^[a-z0-9]{8,20}$/;

async function inquiries() {
  needStore();
  const ids = await cmd('ZREVRANGE', 'inq:index', 0, 999);
  if (!ids.length) return [];
  const rows = await cmd('MGET', ...ids.map((id) => `inq:${id}`));
  return rows.filter(Boolean).map((r) => JSON.parse(r));
}
async function oneInquiry(id) {
  needStore();
  if (!ID.test(id || '')) throw new HttpError(400, 'Unknown inquiry.');
  const raw = await cmd('GET', `inq:${id}`);
  if (!raw) throw new HttpError(404, 'That inquiry was deleted or does not exist.');
  return JSON.parse(raw);
}

const csvCell = (v) => { const s = String(v ?? ''); return /[",\n\r]/.test(s) || /^[=+\-@]/.test(s) ? `"${(/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""')}"` : s; };

/* ---------------------------------------------------------------- GET */
export const GET = handle(async (request) => {
  const url = new URL(request.url);
  const op = url.searchParams.get('op');

  if (op === 'me') {
    const s = await session(request);
    return json({
      signedIn: Boolean(s),
      setup: { auth: authReady(), store: storeReady(), repo: repoReady(), mail: mailReady(), local: isLocal },
      ...(s && { repo: repoInfo(), statuses: STATUSES }),
    });
  }

  await requireAdmin(request);
  switch (op) {
    case 'inquiries': return json({ inquiries: await inquiries() });
    case 'inquiry': return json({ inquiry: await oneInquiry(url.searchParams.get('id')) });
    case 'export': {
      const list = await inquiries();
      const cols = ['Received', 'Status', 'Name', 'Email', 'Phone', 'Service', 'Budget', 'Deadline', 'Estimate', 'Agreed value', 'Follow up', 'Message', 'Notes'];
      const rows = list.map((i) => [new Date(i.createdAt).toISOString(), i.status, i.name, i.email, i.phone, i.serviceLabel || i.service, i.budget, i.deadline, i.quote?.total ?? '', i.value ?? '', i.followUp, i.message, i.notes.map((n) => n.text).join(' | ')]);
      const csv = [cols, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
      return new Response(`﻿${csv}`, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="jj-creatives-inquiries-${new Date().toISOString().slice(0, 10)}.csv"`, 'cache-control': 'no-store' } });
    }
    case 'content': {
      const names = (url.searchParams.get('files') || '').split(',').filter(Boolean);
      if (!names.length || names.some((n) => !FILES.includes(n))) throw new HttpError(400, 'Unknown content.');
      const out = {};
      await Promise.all(names.map(async (n) => { const f = await readFile(pathOf(n)); out[n] = { data: JSON.parse(f.text), sha: f.sha }; }));
      return json({ files: out });
    }
    case 'traces': return json({ traced: (await listDir('src/data/logo-traces')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) });
    case 'thumb': {
      // a cover straight from YouTube or Google Drive (fetched here, since those sites do not allow it from the page)
      const src = url.searchParams.get('src') || '';
      const m = /^([dy]):([A-Za-z0-9_-]{6,80})$/.exec(src);
      if (!m) throw new HttpError(400, 'Not a YouTube or Google Drive link.');
      const tries = m[1] === 'y' ? [`https://i.ytimg.com/vi/${m[2]}/maxresdefault.jpg`, `https://i.ytimg.com/vi/${m[2]}/hqdefault.jpg`] : [`https://drive.google.com/thumbnail?id=${m[2]}&sz=w1600`];
      for (const t of tries) {
        const res = await fetch(t, { redirect: 'follow' });
        const type = res.headers.get('content-type') || '';
        if (res.ok && type.startsWith('image/')) return new Response(await res.arrayBuffer(), { headers: { 'content-type': type, 'cache-control': 'no-store' } });
      }
      throw new HttpError(404, m[1] === 'y' ? 'YouTube has no picture for that video.' : 'Google Drive did not share a picture. Check that the file is shared with “Anyone with the link”, or upload a cover instead.');
    }
    default: throw new HttpError(400, 'Unknown request.');
  }
});

/* ---------------------------------------------------------------- POST */
export const POST = handle(async (request) => {
  const op = new URL(request.url).searchParams.get('op');

  if (op === 'login') {
    if (!sameOrigin(request) || request.headers.get('x-jjc-admin') !== '1') throw new HttpError(403, 'Sign in from the admin page.');
    const { password } = await readJson(request, 2000);
    const set = await login(request, String(password || ''));
    return json({ ok: true }, 200, { 'set-cookie': set });
  }
  if (op === 'logout') return json({ ok: true }, 200, { 'set-cookie': logoutCookie(request) });

  await requireAdmin(request);
  switch (op) {
    case 'logout-all':
      await logoutEverywhere();
      return json({ ok: true }, 200, { 'set-cookie': logoutCookie(request) });

    case 'inquiry': {
      const body = await readJson(request, 20_000);
      const inq = applyUpdate(await oneInquiry(body.id), body);
      await cmd('SET', `inq:${inq.id}`, JSON.stringify(inq));
      return json({ inquiry: inq });
    }
    case 'inquiry-delete': {
      const { id } = await readJson(request, 2000);
      await oneInquiry(id);
      await pipe([['DEL', `inq:${id}`], ['ZREM', 'inq:index', id]]);
      return json({ ok: true });
    }
    case 'inquiry-text': {
      const { id } = await readJson(request, 2000);
      return json({ text: asText(await oneInquiry(id)) });
    }

    case 'upload': {
      const { path, data } = await readJson(request, 4_300_000);
      return json({ blob: await upload(String(path), String(data)) });
    }

    case 'save': {
      const body = await readJson(request, 2_000_000);
      const files = Array.isArray(body.files) ? body.files : [];
      const images = Array.isArray(body.images) ? body.images : [];
      const remove = Array.isArray(body.remove) ? body.remove : [];
      if (!files.length && !images.length && !remove.length) throw new HttpError(400, 'Nothing to save.');
      const names = files.map((f) => f.name);
      if (new Set(names).size !== names.length) throw new HttpError(400, 'A file was sent twice.');

      // what the checks need: each file's current version, and the files they depend on
      const deps = { pricing: ['services'], 'logo-cases': ['works'] };
      const need = new Set([...names, ...names.flatMap((n) => deps[n] || [])]);
      const current = {};
      await Promise.all([...need].map(async (n) => { const f = await readFile(pathOf(n)); current[n] = JSON.parse(f.text); }));
      const next = Object.fromEntries(files.map((f) => [f.name, f.data]));
      const view = { ...current, ...next };

      const changes = [], expect = {}, shas = {};
      for (const f of files) {
        const data = validate(f.name, f.data, current[f.name], view);
        const text = serialize(data);
        changes.push({ path: pathOf(f.name), text });
        expect[pathOf(f.name)] = f.sha;
        shas[f.name] = blobSha(text);
      }
      for (const i of images) {
        if (!writable(i.path) || !/^[0-9a-f]{40}$/.test(i.blob || '')) throw new HttpError(400, 'An image could not be saved.');
        changes.push({ path: i.path, blob: i.blob });
      }
      for (const p of remove) {
        if (!writable(p) || !p.startsWith('public/')) throw new HttpError(400, `${p} cannot be removed here.`);
        changes.push({ path: p, remove: true });
      }
      const message = `Admin: ${clip(body.message, 100) || `update ${names.join(', ')}`}`;
      const done = await commit(changes, message, expect);
      return json({ ...done, shas, local: isLocal });
    }
    default: throw new HttpError(400, 'Unknown request.');
  }
});
