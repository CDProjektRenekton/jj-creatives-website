// Project inquiries from the contact form: checked, stored in the database, and announced by email (Resend).
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { HttpError, clip, isLocal } from './http.js';

export const STATUSES = ['new', 'contacted', 'quoted', 'booked', 'in-progress', 'delivered', 'lost'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const money = (n) => (Number.isFinite(+n) && +n >= 0 && +n < 1e9 ? Math.round(+n) : null);

/** A clean record from what the form sent (or throws 400). */
export function fromForm(b) {
  const inq = {
    id: `${Date.now().toString(36)}${randomBytes(3).toString('hex')}`,
    createdAt: Date.now(),
    status: 'new',
    name: clip(b.name, 120),
    email: clip(b.email, 200).toLowerCase(),
    phone: clip(b.phone, 60),
    service: clip(b.service, 60),
    serviceLabel: clip(b.serviceLabel, 120),
    budget: clip(b.budget, 60),
    deadline: /^\d{4}-\d{2}-\d{2}$/.test(b.deadline || '') ? b.deadline : '',
    message: clip(b.message, 5000),
    ref: clip(b.ref, 120),
    quote: null,
    notes: [],
    followUp: '',
    value: null,
    history: [],
  };
  if (!inq.name) throw new HttpError(400, 'Please add your name.');
  if (!EMAIL.test(inq.email)) throw new HttpError(400, 'Please add an email address that can be replied to.');
  if (inq.message.length < 10) throw new HttpError(400, 'A sentence or two about the project, please.');
  const q = b.quote;
  if (q && Array.isArray(q.lines) && q.lines.length) {
    inq.quote = {
      lines: q.lines.slice(0, 20).map((l) => ({ title: clip(l.title, 80), qty: Math.max(1, Math.min(99, Math.round(+l.qty) || 1)), amount: money(l.amount) ?? 0 })),
      rush: Boolean(q.rush), rushFee: money(q.rushFee) ?? 0, total: money(q.total) ?? 0, deposit: money(q.deposit) ?? 0,
    };
  }
  return inq;
}

/** Changes from the admin: status, a new note, follow-up date, agreed value. */
export function applyUpdate(inq, u) {
  const now = Date.now();
  if (u.status !== undefined) {
    if (!STATUSES.includes(u.status)) throw new HttpError(400, 'Unknown status.');
    if (u.status !== inq.status) inq.history.push({ at: now, from: inq.status, to: u.status });
    inq.status = u.status;
  }
  if (u.note) inq.notes.push({ at: now, text: clip(u.note, 4000) });
  if (u.deleteNote !== undefined) inq.notes = inq.notes.filter((n) => n.at !== u.deleteNote);
  if (u.followUp !== undefined) inq.followUp = /^\d{4}-\d{2}-\d{2}$/.test(u.followUp) ? u.followUp : '';
  if (u.value !== undefined) inq.value = u.value === '' || u.value === null ? null : money(u.value);
  inq.updatedAt = now;
  return inq;
}

const peso = (n) => `₱${Number(n || 0).toLocaleString('en-PH')}`;
export function asText(inq) {
  return [
    `Name: ${inq.name}`,
    `Email: ${inq.email}`,
    inq.phone && `Phone/Viber: ${inq.phone}`,
    `Service: ${inq.serviceLabel || inq.service || 'Not chosen'}`,
    inq.budget && `Budget: ${inq.budget}`,
    inq.deadline && `Deadline: ${inq.deadline}`,
    inq.ref && `Came from: the "${inq.ref.replace(/-/g, ' ')}" project`,
    inq.quote && `\nPlanner estimate: ${inq.quote.lines.map((l) => `${l.title} × ${l.qty} = ${peso(l.amount)}`).join('; ')}${inq.quote.rush ? `; rush +${peso(inq.quote.rushFee)}` : ''}. Total from ${peso(inq.quote.total)}.`,
    '',
    inq.message,
  ].filter((l) => l || l === '').join('\n');
}

function studioEmail() {
  try { return JSON.parse(readFileSync(new URL('../src/content/site.json', import.meta.url), 'utf8')).email; } catch { return ''; }
}

export const mailReady = () => Boolean(process.env.RESEND_API_KEY);

/** Email the studio about a new inquiry. Reply goes straight to the client. */
export async function notify(inq, adminUrl) {
  const to = process.env.NOTIFY_EMAIL || studioEmail();
  const subject = `New inquiry: ${inq.serviceLabel || 'a project'} from ${inq.name}`;
  const text = `${asText(inq)}\n\n—\nOpen it in the admin: ${adminUrl}\nReply to this email to answer ${inq.name} directly.`;
  if (!process.env.RESEND_API_KEY) {
    if (isLocal) console.log(`[local] would email ${to}: ${subject}`);
    return false;
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: process.env.NOTIFY_FROM || 'JJ Creatives website <onboarding@resend.dev>', to: [to], reply_to: inq.email, subject, text }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return true;
}
