// Static build: renders every page from src/ into dist/, copies public/, writes sitemap and robots.
// No dependencies — `node build.mjs`.
import { rm, mkdir, cp, writeFile, readdir, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { site } from './src/data/site.js';
import { caseStudies } from './src/data/case-studies.js';
import { posts } from './src/data/posts.js';
import { resources } from './src/data/resources.js';
import { monogramFile } from './src/monogram.js';
import { home } from './src/pages/home.js';
import { servicesPage } from './src/pages/services.js';
import { workPage, caseStudiesPage, caseStudyPage, allCases } from './src/pages/work.js';
import { logoCases } from './src/data/logo-cases.js';
import { logoCasePage } from './src/pages/logo-case.js';
import { processPage, pricingPage, testimonialsPage, aboutPage, contactPage, notFoundPage } from './src/pages/pages.js';
import { journalPage, postPage, resourcesPage, resourcePage } from './src/pages/content.js';
import { adminPage } from './src/pages/admin.js';

const OUT = 'dist';
const started = Date.now();

const routes = [
  ['/', home],
  ['/work/', workPage],
  ['/case-studies/', caseStudiesPage],
  ...logoCases.map((c) => [`/case-studies/${c.slug}/`, () => logoCasePage(c, allCases())]),
  ...caseStudies.map((c) => [`/case-studies/${c.slug}/`, () => caseStudyPage(c)]),
  ['/services/', servicesPage],
  ['/process/', processPage],
  ['/pricing/', pricingPage],
  ['/testimonials/', testimonialsPage],
  ['/journal/', journalPage],
  ...posts.map((p) => [`/journal/${p.slug}/`, () => postPage(p)]),
  ['/resources/', resourcesPage],
  ...resources.map((r) => [`/resources/${r.slug}/`, () => resourcePage(r)]),
  ['/about/', aboutPage],
  ['/contact/', contactPage],
];

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
await cp('public', OUT, { recursive: true });

async function emit(file, content) {
  const path = join(OUT, file);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, content);
}

for (const [path, render] of routes) {
  await emit(path === '/' ? 'index.html' : join(path, 'index.html'), render());
}
await emit('404.html', notFoundPage());
await emit('admin/index.html', adminPage());   // not a route: kept out of the sitemap
// which commit this build is, so the admin can tell when a save is live
await emit('build.json', JSON.stringify({ commit: process.env.VERCEL_GIT_COMMIT_SHA || null, builtAt: new Date().toISOString() }));
await emit('favicon.svg', monogramFile({ bg: '#0b0a08', pad: 120 }));

const today = new Date().toISOString().slice(0, 10);
await emit('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.map(([p]) => `  <url><loc>${site.url}${p}</loc><lastmod>${today}</lastmod><priority>${p === '/' ? '1.0' : p.split('/').length > 3 ? '0.6' : '0.8'}</priority></url>`).join('\n')}
</urlset>
`);
await emit('robots.txt', `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${site.url}/sitemap.xml\n`);

// Version every asset URL with a hash of this build's assets. Assets are cached for a week (vercel.json), so without
// this a returning visitor would keep the old scripts and images; with it, any change gives every link a new URL.
async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) { const p = join(dir, e.name); if (e.isDirectory()) out.push(...await walk(p)); else out.push(p); }
  return out;
}
const files = (await walk(OUT)).sort();
const hash = createHash('sha1');
for (const f of files) if (/[\\/]assets[\\/]/.test(f)) hash.update(f).update(await readFile(f));
const version = hash.digest('hex').slice(0, 10);
const absolute = /(["'(`])(\/assets\/[^"'()`?#\s]+\.(?:js|css|webp|png|jpe?g|svg|woff2?|mp4|webm|json))(?=["')`])/g;
const relative = /((?:\bfrom|\bimport\s*\(|new URL\()\s*["'])(\.{1,2}\/[^"'?#]+\.js)(?=["'])/g;
for (const f of files) {
  if (!/\.(html|css|js)$/.test(f)) continue;
  const s = await readFile(f, 'utf8');
  let t = s.replace(absolute, `$1$2?v=${version}`);
  if (f.endsWith('.js')) t = t.replace(relative, `$1$2?v=${version}`);
  if (t !== s) await writeFile(f, t);
}

console.log(`Built ${routes.length + 1} pages into ${OUT}/ for ${site.url} (assets v=${version}) in ${Date.now() - started} ms`);
