// The content files the admin edits (src/content/*.json) and the checks that keep a save from breaking the build.
import { HttpError } from './http.js';

export const FILES = ['site', 'pages', 'works', 'work-media', 'logo-cases', 'case-studies', 'services', 'pricing', 'testimonials', 'process', 'posts', 'resources'];
export const pathOf = (name) => {
  if (!FILES.includes(name)) throw new HttpError(400, `Unknown content: ${name}`);
  return `src/content/${name}.json`;
};

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SRC = /^[dy]:[A-Za-z0-9_-]{6,80}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function check(ok, msg) { if (!ok) throw new HttpError(400, msg); }
const str = (v) => typeof v === 'string';
const strs = (v) => Array.isArray(v) && v.every(str);
const filled = (v) => str(v) && v.trim().length > 0;
function unique(list, key, what) {
  const seen = new Set();
  for (const x of list) { check(!seen.has(x[key]), `Two ${what} share the address "${x[key]}". Each needs its own.`); seen.add(x[key]); }
}
/** same keys and kinds of value as before (for the files whose shape is fixed: site, pages) */
function sameShape(next, prev, at = '') {
  if (Array.isArray(prev)) { check(Array.isArray(next), `${at} must be a list.`); return; }
  if (prev && typeof prev === 'object') {
    check(next && typeof next === 'object' && !Array.isArray(next), `${at || 'The file'} is not in the right form.`);
    for (const k of Object.keys(prev)) check(k in next, `${at}${at ? '.' : ''}${k} is missing.`);
    for (const k of Object.keys(prev)) sameShape(next[k], prev[k], `${at}${at ? '.' : ''}${k}`);
    return;
  }
  check(typeof next === typeof prev, `${at} must be ${typeof prev === 'number' ? 'a number' : typeof prev === 'boolean' ? 'yes or no' : 'text'}.`);
}

/** strip what has no place in a journal article */
export const cleanHtml = (html) => String(html)
  .replace(/<\s*(script|style|iframe|object|embed|form|link|meta)\b[\s\S]*?(<\s*\/\s*\1\s*>|$)/gi, '')
  .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
  .replace(/(href|src)\s*=\s*(["']?)\s*javascript:[^"'\s>]*\2/gi, '$1="#"');

/**
 * Check (and lightly tidy) a file before it is committed. `prev` is the current version, `others` gives the other
 * files a check depends on (services ↔ pricing, works ↔ cases).
 */
export function validate(name, data, prev, others = {}) {
  switch (name) {
    case 'site':
    case 'pages':
      sameShape(data, prev);
      if (name === 'site') {
        check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email), 'The email address does not look right.');
        check(Array.isArray(data.socials) && data.socials.every((s) => str(s.label) && str(s.url) && (!s.url || /^https:\/\//.test(s.url))), 'Each social link needs a label and an https:// address.');
      }
      if (name === 'pages') check(strs(data.home.featured) && data.home.featured.length <= 5, 'Choose up to five works for Home.');
      break;
    case 'works': {
      check(strs(data.groups) && data.groups.length, 'The groups list is missing.');
      check(Array.isArray(data.works), 'The works list is missing.');
      unique(data.works, 'slug', 'works');
      for (const w of data.works) {
        const t = w.title || w.slug;
        check(SLUG.test(w.slug || ''), `"${t}" needs an address made of lower-case letters, numbers and dashes.`);
        check(filled(w.title), `A work (${w.slug}) has no title.`);
        check(str(w.client) && str(w.note), `"${t}": client and description must be text.`);
        check(data.groups.includes(w.group), `"${t}": choose one of the groups.`);
        check(['video', 'image', 'pdf'].includes(w.kind), `"${t}": the kind must be video, image or PDF.`);
        check(Array.isArray(w.media) && w.media.length > 0, `"${t}" needs at least one part.`);
        for (const m of w.media) {
          check(Array.isArray(m) && filled(m[0]), `"${t}": every part needs a label.`);
          if (m[1] !== undefined) check(SRC.test(m[1]), `"${t}": "${m[1]}" is not a Google Drive or YouTube link.`);
          if (w.kind !== 'image') check(m[1] !== undefined, `"${t}": every part of a ${w.kind === 'pdf' ? 'PDF' : 'video'} needs its Google Drive or YouTube link.`);
        }
        for (const k of ['featured', 'hidden', 'logo']) if (k in w) check(typeof w[k] === 'boolean', `"${t}": ${k} must be yes or no.`);
      }
      break;
    }
    case 'work-media':
      check(data && typeof data === 'object' && !Array.isArray(data), 'The work pictures list is not in the right form.');
      for (const [slug, m] of Object.entries(data)) {
        check(SLUG.test(slug) && ['img', 'card'].includes(m.cover), `The picture entry for ${slug} is not in the right form.`);
        if (m.a) check(Array.isArray(m.a) && m.a.every((x) => typeof x === 'number' && x > 0.1 && x < 10), `The shapes for ${slug} are not numbers.`);
      }
      break;
    case 'logo-cases': {
      check(Array.isArray(data), 'The case studies list is missing.');
      unique(data, 'slug', 'case studies');
      const works = new Set((others.works?.works || []).map((w) => w.slug));
      for (const c of data) {
        check(SLUG.test(c.slug || ''), `"${c.name}" needs an address made of lower-case letters, numbers and dashes.`);
        check(filled(c.name) && filled(c.lede) && filled(c.idea), `"${c.name || c.slug}": name, summary and idea are needed.`);
        check(strs(c.phases) && c.phases.length === 3 && c.phases.every(filled), `"${c.name}": write all three stages (sketch, illustration, final).`);
        if (others.works) check(works.has(c.work), `"${c.name}": its work "${c.work}" is not in the works list.`);
        if ('client' in c) check(c.client === false || str(c.client), `"${c.name}": "For" must be text.`);
        if ('delivered' in c) check(str(c.delivered), `"${c.name}": "Delivered" must be text.`);
      }
      break;
    }
    case 'case-studies':
      check(Array.isArray(data) && data.length === prev.length, 'The studio case studies cannot be added or removed here.');
      data.forEach((c, i) => {
        check(c.slug === prev[i].slug && c.cover === prev[i].cover, 'The studio case studies keep their addresses and covers.');
        check(['title', 'client', 'lede', 'brief', 'research', 'results'].every((k) => filled(c[k])), `"${c.title}": every text is needed.`);
        check(strs(c.services) && strs(c.deliverables) && Array.isArray(c.process) && c.process.every((p) => filled(p.title) && filled(p.text)), `"${c.title}": the lists are not in the right form.`);
      });
      break;
    case 'services':
      check(Array.isArray(data) && data.length === prev.length && data.every((s, i) => s.slug === prev[i].slug), 'The nine services keep their order and addresses: each has its own scene in the Services reel.');
      for (const s of data) check(['title', 'group', 'line', 'who'].every((k) => filled(s[k])) && strs(s.deliverables), `"${s.title || s.slug}": every text is needed.`);
      break;
    case 'pricing': {
      check(filled(data.currency) && Number.isFinite(data.rushPct) && Number.isFinite(data.depositPct), 'Currency, rush and deposit are needed.');
      check(Array.isArray(data.packages) && data.packages.every((p) => filled(p.name) && str(p.for) && Number.isFinite(p.from) && str(p.turnaround) && strs(p.includes)), 'Each package needs a name, a price and its list.');
      unique(data.packages.map((p) => ({ k: p.name.toLowerCase() })), 'k', 'packages');
      const slugs = (others.services || []).map((s) => s.slug);
      for (const s of slugs) check(data.rates?.[s] && Number.isFinite(data.rates[s].from) && str(data.rates[s].unit), `The starting rate for ${s} is missing.`);
      check(Array.isArray(data.budgetNotes) && data.budgetNotes.every((n) => filled(n.title) && filled(n.text)), 'Each budget note needs a title and text.');
      break;
    }
    case 'testimonials':
      check(Array.isArray(data) && data.every((t) => filled(t.quote) && filled(t.name) && str(t.role) && str(t.service)), 'Each review needs the words and a name.');
      break;
    case 'process':
      check(Array.isArray(data.steps) && data.steps.length > 0 && data.steps.every((s) => ['title', 'when', 'text', 'youGet'].every((k) => filled(s[k]))), 'Each stage needs all four texts.');
      check(Array.isArray(data.faqs) && data.faqs.every((f) => filled(f.q) && filled(f.a)), 'Each question needs its answer.');
      break;
    case 'posts':
      check(Array.isArray(data), 'The journal list is missing.');
      unique(data, 'slug', 'articles');
      for (const p of data) {
        check(SLUG.test(p.slug || ''), `"${p.title}" needs an address made of lower-case letters, numbers and dashes.`);
        check(filled(p.title) && filled(p.excerpt) && filled(p.body), `"${p.title || p.slug}": title, summary and text are needed.`);
        check(DATE.test(p.date || ''), `"${p.title}": the date must be a date.`);
        check(strs(p.tags), `"${p.title}": tags must be a list.`);
        p.body = cleanHtml(p.body);
      }
      break;
    case 'resources':
      check(Array.isArray(data), 'The resources list is missing.');
      unique(data, 'slug', 'resources');
      for (const r of data) {
        check(SLUG.test(r.slug || '') && filled(r.title) && filled(r.kind) && filled(r.summary), `"${r.title || r.slug}": address, title, kind and summary are needed.`);
        const kinds = ['sections', 'table', 'fields'].filter((k) => k in r);
        check(kinds.length === 1, `"${r.title}" must be a checklist, a table or a template.`);
        if (r.sections) check(r.sections.every((s) => filled(s.title) && strs(s.items)), `"${r.title}": each section needs a title and items.`);
        if (r.table) check(r.table.every((row) => strs(row) && row.length === 3), `"${r.title}": each row needs three cells.`);
        if (r.fields) check(r.fields.every((f) => strs(f) && f.length === 2), `"${r.title}": each field needs a label and a hint.`);
      }
      break;
    default:
      throw new HttpError(400, `Unknown content: ${name}`);
  }
  return data;
}

export const serialize = (data) => `${JSON.stringify(data, null, 2)}\n`;
