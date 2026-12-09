// Case studies for the logo work in portfolio.js (`work` is its slug there), kept in src/content/logo-cases.json and
// edited in the admin (/admin/ → Case studies). Each page replays the logo being made, from sketch to vector to
// final, drawn from the traced artwork in logo-traces/<work>.json (made by scripts/trace-logos.cjs).
// ⚠️ The words were written from the finished logos (what each mark does and why it works). Correct anything
// that differs from how the logo was actually made, and add the client's own brief where you have it.
// Optional: `client` (the "For" line; false hides it, the default is the name) and `delivered` (default "Logo mark
// and wordmark"). A logo with several versions in portfolio.js replays its first and lists them all on its page.
// A case whose work is hidden, or that has no trace yet, is left off the site.
import { existsSync } from 'node:fs';
import cases from '../content/logo-cases.json' with { type: 'json' };
import { works } from './portfolio.js';

const shown = new Set(works.map((w) => w.slug));
export const logoCases = cases.filter((c) => !c.hidden && shown.has(c.work) && existsSync(new URL(`./logo-traces/${c.work}.json`, import.meta.url)));
