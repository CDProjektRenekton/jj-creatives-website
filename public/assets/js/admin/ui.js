// Admin: small DOM helpers, the API client, toasts and dialogs.

/** h('div', { class: 'x', onclick }, child, 'text', [more]) */
export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = Boolean(v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  add(el, kids);
  return el;
}
function add(el, kids) {
  for (const k of kids.flat(Infinity)) {
    if (k == null || k === false) continue;
    el.append(k instanceof Node ? k : document.createTextNode(String(k)));
  }
}
export const clear = (el, ...kids) => { el.replaceChildren(); add(el, kids); return el; };

const ICONS = {
  home: 'M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10',
  inbox: 'M3 13h5l1.5 3h5L16 13h5M5 5h14l2 8v6H3v-6z',
  works: 'M3.5 5h17v14h-17zM3.5 15l5-4.5 4 3.5 3-2.5 5 4',
  text: 'M4 6h16M4 12h16M4 18h10',
  cases: 'M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z',
  tag: 'M3 12V4h8l10 10-8 8zM7.5 8.5h.01',
  quote: 'M5 17c2-1 3-3 3-6H5V6h6v5c0 4-2 7-6 8M14 17c2-1 3-3 3-6h-3V6h6v5c0 4-2 7-6 8',
  book: 'M4 5.5C6 4 9 4 12 6c3-2 6-2 8-.5V19c-2-1.5-5-1.5-8 .5-3-2-6-2-8-.5zM12 6v13.5',
  gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19.4 13a7.6 7.6 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.4 7.4 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7.4 7.4 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a7.6 7.6 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7.4 7.4 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7.4 7.4 0 0 0 1.7-1l2.4 1 2-3.4z',
  site: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z',
  up: 'M6 14l6-6 6 6', down: 'M6 10l6 6 6-6', x: 'M6 6l12 12M18 6 6 18', plus: 'M12 5v14M5 12h14',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4', menu: 'M4 7h16M4 12h16M4 17h16', out: 'M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10',
  star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8 6.8 19.6l1-5.8-4.3-4.1 5.9-.8z',
  ext: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
};
export const icon = (name) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = `<path d="${ICONS[name]}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
  return s;
};
export const iconBtn = (name, label, onclick, disabled) => h('button', { type: 'button', class: 'icon-btn', 'aria-label': label, title: label, onclick, disabled }, icon(name));

/* ---------- API ---------- */
export class ApiError extends Error {}
let onSignedOut = () => {};
export const whenSignedOut = (fn) => { onSignedOut = fn; };

export async function api(op, { body, params = {}, raw = false } = {}) {
  const qs = new URLSearchParams({ op, ...params });
  let res;
  try {
    res = await fetch(`/api/admin/?${qs}`, {
      method: body ? 'POST' : 'GET',
      headers: { 'x-jjc-admin': '1', ...(body && { 'content-type': 'application/json' }) },
      body: body ? JSON.stringify(body) : undefined,
      credentials: 'same-origin',
      cache: 'no-store',
    });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.');
  }
  if (raw && res.ok) return res;
  const type = res.headers.get('content-type') || '';
  const data = type.includes('json') ? await res.json() : { error: res.status === 404 ? 'The admin server was not found. Is the site deployed with its /api folder?' : `The server answered ${res.status}.` };
  if (!res.ok) {
    if (data.signIn) onSignedOut();
    throw Object.assign(new ApiError(data.error || `Error ${res.status}`), data, { status: res.status });
  }
  return data;
}

/* ---------- feedback ---------- */
let toasts;
export function toast(text, kind = '') {
  toasts ??= document.body.appendChild(h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' }));
  const t = h('div', { class: `toast ${kind}` }, text);
  toasts.append(t);
  setTimeout(() => t.remove(), kind === 'bad' ? 9000 : 4500);
}
export const fail = (err) => toast(err?.message || String(err), 'bad');

export function confirmBox(title, text, { ok = 'OK', danger = false, cancel = 'Cancel' } = {}) {
  return new Promise((resolve) => {
    const d = h('dialog', {},
      h('h2', {}, title), text && h('p', {}, text),
      h('div', { class: 'btns' },
        h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => d.close('no') }, cancel),
        h('button', { type: 'button', class: `btn ${danger ? 'btn-danger' : 'btn-gold'}`, onclick: () => d.close('yes') }, ok)));
    d.addEventListener('close', () => { resolve(d.returnValue === 'yes'); d.remove(); });
    document.body.append(d);
    d.showModal();
  });
}

/* ---------- formats ---------- */
export const peso = (n) => `₱${Number(n || 0).toLocaleString('en-PH')}`;
export const fmtDate = (t) => new Date(t).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'Asia/Manila' });
export const fmtTime = (t) => new Date(t).toLocaleString('en-PH', { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila' });
export function ago(t) {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`;
  return fmtDate(t);
}
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date());
export const slugify = (s) => String(s).normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
export const loading = (text = 'Loading…') => h('div', { class: 'loading' }, h('span', { class: 'spinner' }), text);
