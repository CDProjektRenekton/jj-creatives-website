import { page, titleCard, esc } from '../layout.js';
import { projects } from '../data/projects.js';
import { works } from '../data/portfolio.js';
import { logoCases } from '../data/logo-cases.js';
import { caseStudies } from '../data/case-studies.js';
import { MONO, goldGradient } from '../monogram.js';
import { coverHtml, ctaBand, workCover, workData, workHref, workParts, workCredit } from './shared.js';
import { covers } from '../covers.js';

// The gallery: the client work (featured pieces as full-width rows), then the studio's own pieces. A tile opens the
// player in-page (public/assets/js/player.js), or its case study when it has one (the logos); without JavaScript a
// tile opens where the work lives.
const ORDER = ['Documentary & news', 'Brand films', 'Logo reveals', 'Commissions', 'Campus', 'Logos', 'Drawings', '3D', 'Graphic design'];

const caseOf = (w) => logoCases.find((c) => c.work === w.slug);

/** Every case study, logos first, as the index and the "next" links need them. */
export const allCases = () => [
  ...logoCases.map((c) => ({ slug: c.slug, title: c.name, lede: c.lede, client: c.name, services: ['Logo Creation'], cover: { img: `/assets/img/work/${c.work}.webp`, alt: `The ${c.name} logo` } })),
  ...caseStudies,
];

function workTile(w) {
  const parts = workParts(w), feature = w.featured, cs = caseOf(w);
  return `<li class="tile${feature ? ' tile-feature' : ''}" data-cats="${esc(w.group)}${feature ? '|Featured' : ''}">
        <a href="${cs ? `/case-studies/${cs.slug}/` : esc(workHref(w))}"${cs ? '' : ` data-play="${w.slug}"`}>
          ${workCover(w, { caseStudy: !!cs })}
          <span class="tile-meta">
            ${feature ? `<span class="tile-kicker">${esc(w.group)}</span>` : ''}
            <span class="tile-title">${esc(w.title)}</span>
            <span class="tile-sub">${esc(feature ? workCredit(w) || w.group : [workCredit(w), w.group].filter(Boolean).join(' · '))}</span>
            <span class="tile-sum">${esc(w.note)}</span>
            <span class="tile-tags">${feature ? '<span class="tag tag-gold">Featured</span>' : ''}${cs ? '<span class="tag tag-gold">Case study</span>' : ''}${parts ? `<span class="tag">${parts}</span>` : ''}</span>
          </span>
        </a>
      </li>`;
}

function studioTile(p) {
  return `<li class="tile" data-cats="Studio">
        <a href="${p.caseStudy ? `/case-studies/${p.caseStudy}/` : `/contact/?ref=${p.slug}`}" ${p.caseStudy ? '' : `aria-label="${esc(p.title)}: ask about a project like this"`}>
          ${coverHtml(p)}
          <span class="tile-meta">
            <span class="tile-title">${p.title}</span>
            <span class="tile-sub">${p.client} · ${p.categories.join(', ')}</span>
            <span class="tile-sum">${p.summary}</span>
            <span class="tile-tags">${p.caseStudy ? '<span class="tag tag-gold">Case study</span>' : '<span class="tag">The studio’s own</span>'}</span>
          </span>
        </a>
      </li>`;
}

export function workPage() {
  const list = ORDER.flatMap((g) => works.filter((w) => w.group === g).sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0)));
  const chip = (f, label, n) => `<button type="button" class="chip" data-filter="${esc(f)}" aria-pressed="${f === 'all'}">${esc(label)} <span>${n}</span></button>`;
  const body = `
${titleCard({ backdrop: 'work', crumb: 'Work', title: 'Selected|work', lede: 'Documentaries, brand films, logo reveals, event films, logos, drawings, 3D and design, for The GUIDON, Rappler, Ateneo, Ondoggo and couples on their wedding day. Press any piece to play it here.' })}
<section class="work" data-scene="work" data-flow>
  <div class="frame wrap">
    <div class="filters" role="group" aria-label="Filter the work">
      ${chip('all', 'All', list.length + projects.length)}
      ${chip('Featured', 'Featured', list.filter((w) => w.featured).length)}
      ${ORDER.map((g) => chip(g, g, list.filter((w) => w.group === g).length)).join('')}
      ${chip('Studio', 'Studio', projects.length)}
    </div>
    <p class="filter-status" role="status" aria-live="polite"></p>
    <ul class="gallery" data-gallery>
      ${list.map(workTile).join('')}
      ${projects.map(studioTile).join('')}
    </ul>
  </div>
</section>
${workData(list.filter((w) => !caseOf(w) || w.media.length > 1))}
${ctaBand('Want your project on this wall?')}`;
  return page({
    path: '/work/',
    title: 'Work',
    description: 'The work of JJ Creatives: documentaries, brand films, logo reveals, wedding and event films, logos, drawings, 3D renders and graphic design. Play any piece on the page.',
    body,
    script: 'work',
    bodyClass: 'page-work',
  });
}

export function caseStudiesPage() {
  const body = `
${titleCard({ backdrop: 'cases', crumb: 'Case Studies', title: 'How the work|was made', lede: 'How the work was made: each logo replayed from its first sketch to the finished mark, and the studio’s own identity, piece by piece.' })}
<section class="cs-index" data-scene="cases" data-flow>
  <div class="frame wrap">
    <ol class="cs-list">
      ${allCases().map((c, i) => `<li class="cs-row">
        <a href="/case-studies/${c.slug}/">
          ${coverHtml(c)}
          <span class="cs-row-body">
            <span class="cs-row-n">${String(i + 1).padStart(2, '0')}</span>
            <span class="cs-row-title">${c.title}</span>
            <span class="cs-row-lede">${c.lede}</span>
            <span class="cs-row-meta">${c.client} · ${c.services.join(', ')}</span>
          </span>
        </a>
      </li>`).join('')}
    </ol>
  </div>
</section>
${ctaBand('Your project could be the next one')}`;
  return page({
    path: '/case-studies/',
    title: 'Case Studies',
    description: 'Deep dives into JJ Creatives projects: the client brief, research, design process, deliverables and results.',
    body,
    script: 'basic',
    bodyClass: 'page-cases',
  });
}

function figure(kind) {
  const [jx, jy] = MONO.jCentre, [cx, cy] = MONO.cCentre;
  if (kind === 'rings') {
    return `<figure class="cs-figure"><svg viewBox="-240 -60 1520 1120" role="img" aria-label="The J bowl and the C drawn as two identical rings with outer radius 367 and inner radius 220">
<defs>${goldGradient('csr')}</defs>
<g fill="none" stroke="#c9a65a" stroke-width="3" stroke-dasharray="10 10"><circle cx="${jx}" cy="${jy}" r="${MONO.R}"/><circle cx="${jx}" cy="${jy}" r="${MONO.r}"/><circle cx="${cx}" cy="${cy}" r="${MONO.R}"/><circle cx="${cx}" cy="${cy}" r="${MONO.r}"/></g>
<g fill="url(#csr)" opacity=".9"><path d="${MONO.J}"/><path d="${MONO.C}"/></g>
<g fill="#f3eee2" font-family="Archivo, sans-serif" font-size="34"><text x="-220" y="1040">Outer radius 367 · inner radius 220 · stroke 147</text></g>
</svg><figcaption>Both letters are cut from the same ring.</figcaption></figure>`;
  }
  if (kind === 'axis') {
    return `<figure class="cs-figure"><svg viewBox="-240 -60 1520 1120" role="img" aria-label="A vertical line through the J stem passes through the centre of the C; the C's opening is centred on a horizontal line through the same point">
<defs>${goldGradient('csa')}</defs>
<g fill="url(#csa)"><path d="${MONO.J}"/><path d="${MONO.C}"/></g>
<g stroke="#f3eee2" stroke-width="3"><path d="M660.5 -60V1060"/><path d="M-240 623.5H1280" stroke-dasharray="12 10"/></g>
<circle cx="${cx}" cy="${cy}" r="14" fill="#f3eee2"/>
<g fill="#f3eee2" font-family="Archivo, sans-serif" font-size="34"><text x="690" y="-20">stem axis</text><text x="1070" y="600">C opening</text></g>
</svg><figcaption>The C’s centre sits on the J’s stem axis.</figcaption></figure>`;
  }
  if (kind === 'pubmat') {
    return `<figure class="cs-figure">${covers.pubmat()}<figcaption>The pubmat’s layout: the broken frame, the monogram in its gap, five services over four.</figcaption></figure>`;
  }
  return '';
}

export function caseStudyPage(c) {
  const all = allCases(), i = all.findIndex((x) => x.slug === c.slug);
  const next = all[(i + 1) % all.length];
  const body = `
<section class="cs-hero" data-scene="title" data-still="0.2" style="--length: 150">
  <div class="frame">
    <div class="cs-hero-cover">${coverHtml(c, { eager: true })}</div>
    <div class="title-copy">
      <nav class="crumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="/case-studies/">Case Studies</a><span aria-hidden="true">/</span><span aria-current="page">${c.title}</span></nav>
      <h1 class="display" data-slit><span class="line"><span>${c.title}</span></span></h1>
      <p class="lede">${c.lede}</p>
    </div>
  </div>
</section>
<article class="cs-body" data-scene="body" data-flow>
  <div class="frame wrap">
    <dl class="cs-facts">
      <div><dt>Client</dt><dd>${c.client}</dd></div>
      <div><dt>Services</dt><dd>${c.services.join(', ')}</dd></div>
      <div><dt>Deliverables</dt><dd>${c.deliverables.join(', ')}</dd></div>
    </dl>
    <section class="cs-sec"><h2>The brief</h2><p class="cs-big">${c.brief}</p></section>
    <section class="cs-sec"><h2>Research</h2><p>${c.research}</p></section>
    <section class="cs-sec cs-process"><h2>Design process</h2>
      <ol>${c.process.map((s) => `<li><h3>${s.title}</h3><p>${s.text}</p>${s.figure ? figure(s.figure) : ''}</li>`).join('')}</ol>
    </section>
    <section class="cs-sec"><h2>Deliverables</h2><ul class="cs-deliv">${c.deliverables.map((d) => `<li>${d}</li>`).join('')}</ul></section>
    <section class="cs-sec"><h2>Results</h2><p class="cs-big">${c.results}</p></section>
    <a class="cs-next" href="/case-studies/${next.slug}/"><span>Next case study</span><b>${next.title}</b></a>
  </div>
</article>
${ctaBand()}`;
  return page({
    path: `/case-studies/${c.slug}/`,
    title: `${c.title} — Case Study`,
    description: `${c.lede} Brief, research, process, deliverables and results.`,
    body,
    script: 'basic',
    bodyClass: 'page-case',
    ogType: 'article',
    jsonLd: [{ '@context': 'https://schema.org', '@type': 'CreativeWork', name: c.title, about: c.services.join(', '), creator: { '@type': 'Organization', name: 'JJ Creatives' }, description: c.lede }],
  });
}
