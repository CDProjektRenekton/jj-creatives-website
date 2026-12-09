// The headings and texts of each page, kept in src/content/pages.json (admin → Page texts). A | in a heading starts
// a new line. {owner}, {country}, {email}, {phone} and {tz} stand for the studio facts in site.json.
import raw from '../content/pages.json' with { type: 'json' };
import { site } from './site.js';

const facts = { owner: site.owner, country: site.country, email: site.email, phone: site.phone, tz: site.tzLabel, name: site.name };
const fill = (v) => (typeof v === 'string' ? v.replace(/\{(owner|country|email|phone|tz|name)\}/g, (_, k) => facts[k])
  : Array.isArray(v) ? v.map(fill)
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x)])) : v);

export const pages = fill(raw);
