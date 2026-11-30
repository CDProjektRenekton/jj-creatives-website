import { page, titleCard, esc } from '../layout.js';
import { projects, categories } from '../data/projects.js';
import { caseStudies } from '../data/case-studies.js';
import { MONO, goldGradient } from '../monogram.js';
import { coverHtml, ctaBand } from './shared.js';
import { covers } from '../covers.js';

export function workPage() {
  const used = categories.filter((c) => projects.some((p) => p.categories.includes(c)));
  const body = `
${titleCard({ backdrop: 'work', crumb: 'Work', title: 'Selected|work', lede: 'Identity, print, motion, film, photo and 3D. Pieces marked <em>Concept</em> are studio work made to show a service; the rest were made for JJ Creatives itself.' })}
<section class="work" data-scene="work" data-flow>
  <div class="frame wrap">
    <div class="filters" role="group" aria-label="Filter work by discipline">
      <button type="button" class="chip" data-filter="all" aria-pressed="true">All <span>${projects.length}</span></button>
      ${used.map((c) => `<button type="button" class="chip" data-filter="${c}" aria-pressed="false">${c} <span>${projects.filter((p) => p.categories.includes(c)).length}</span></button>`).join('')}
    </div>
    <p class="filter-status" role="status" aria-live="polite"></p>
    <ul class="gallery" data-gallery>
      ${projects.map((p) => `<li class="tile ${p.size ? `tile-${p.size}` : ''}" data-cats="${p.categories.join('|')}">
        <a href="${p.caseStudy ? `/case-studies/${p.caseStudy}/` : `/contact/?ref=${p.slug}`}" ${p.caseStudy ? '' : `aria-label="${esc(p.title)}: ask about a project like this"`}>
          ${coverHtml(p)}
          <span class="tile-meta">
            <span class="tile-title">${p.title}</span>
            <span class="tile-sub">${p.client} · ${p.categories.join(', ')}</span>
            <span class="tile-sum">${p.summary}</span>
            <span class="tile-tags">${p.concept ? '<span class="tag">Concept</span>' : ''}${p.caseStudy ? '<span class="tag tag-gold">Case study</span>' : '<span class="tag">Ask about this</span>'}</span>
          </span>
        </a>
      </li>`).join('')}
    </ul>
  </div>
</section>
${ctaBand('Want your project on this wall?')}`;
  return page({
    path: '/work/',
    title: 'Work',
    description: 'Portfolio of JJ Creatives: branding, print, motion, video, aerial, photo, illustration and 3D work, filterable by discipline.',
    body,
    script: 'work',
    bodyClass: 'page-work',
  });
}

export function caseStudiesPage() {
  const body = `
${titleCard({ backdrop: 'cases', crumb: 'Case Studies', title: 'How the work|was made', lede: 'The brief, the research, the decisions and what was delivered, one project at a time.' })}
<section class="cs-index" data-scene="cases" data-flow>
  <div class="frame wrap">
    <ol class="cs-list">
      ${caseStudies.map((c, i) => `<li class="cs-row">
        <a href="/case-studies/${c.slug}/">
          ${coverHtml(c)}
          <span class="cs-row-body">
            <span class="cs-row-n">${String(i + 1).padStart(2, '0')}</span>
            <span class="cs-row-title">${c.title}</span>
            <span class="cs-row-lede">${c.lede}</span>
            <span class="cs-row-meta">${c.client} · ${c.services.join(', ')}${c.concept ? ' · <span class="tag">Concept</span>' : ''}</span>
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
  const i = caseStudies.indexOf(c);
  const next = caseStudies[(i + 1) % caseStudies.length];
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
      <div><dt>Client</dt><dd>${c.client}${c.concept ? ' <span class="tag">Concept</span>' : ''}</dd></div>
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
