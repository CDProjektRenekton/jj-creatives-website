// Static build: renders every page from src/ into dist/, copies public/, writes sitemap and robots.
// No dependencies — `node build.mjs`.
import { rm, mkdir, cp, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { site } from './src/data/site.js';
import { caseStudies } from './src/data/case-studies.js';
import { posts } from './src/data/posts.js';
import { resources } from './src/data/resources.js';
import { monogramFile } from './src/monogram.js';
import { home } from './src/pages/home.js';
import { servicesPage } from './src/pages/services.js';
import { workPage, caseStudiesPage, caseStudyPage } from './src/pages/work.js';
import { processPage, pricingPage, testimonialsPage, aboutPage, contactPage, notFoundPage } from './src/pages/pages.js';
import { journalPage, postPage, resourcesPage, resourcePage } from './src/pages/content.js';

const OUT = 'dist';
const started = Date.now();

const routes = [
  ['/', home],
  ['/work/', workPage],
  ['/case-studies/', caseStudiesPage],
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
await emit('favicon.svg', monogramFile({ bg: '#0b0a08', pad: 120 }));

const today = new Date().toISOString().slice(0, 10);
await emit('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.map(([p]) => `  <url><loc>${site.url}${p}</loc><lastmod>${today}</lastmod><priority>${p === '/' ? '1.0' : p.split('/').length > 3 ? '0.6' : '0.8'}</priority></url>`).join('\n')}
</urlset>
`);
await emit('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);

console.log(`Built ${routes.length + 1} pages into ${OUT}/ for ${site.url} in ${Date.now() - started} ms`);
