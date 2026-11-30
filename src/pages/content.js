import { page, titleCard, esc } from '../layout.js';
import { site } from '../data/site.js';
import { posts } from '../data/posts.js';
import { resources } from '../data/resources.js';
import { ctaBand, fmtDate } from './shared.js';

/* ------------------------------------------------------------------ Journal */
export function journalPage() {
  const body = `
${titleCard({ backdrop: 'journal', crumb: 'Journal', title: 'Notes from|the edit', lede: 'Design breakdowns, guides and behind-the-scenes notes on logos, motion, photos, video and drones.' })}
<section class="journal" data-scene="journal" data-flow>
  <div class="frame wrap">
    <ol class="journal-list">
      ${posts.map((p) => `<li class="journal-item">
        <a href="/journal/${p.slug}/">
          <time datetime="${p.date}">${fmtDate(p.date)}</time>
          <span class="journal-title">${p.title}</span>
          <span class="journal-ex">${p.excerpt}</span>
          <span class="journal-tags">${p.tags.map((t) => `<span class="tag">${t}</span>`).join('')}</span>
        </a>
      </li>`).join('')}
    </ol>
  </div>
</section>
${ctaBand()}`;
  return page({
    path: '/journal/',
    title: 'Journal',
    description: 'The JJ Creatives journal: practical guides and design breakdowns on logo files, logo animation, drone shots and photo enhancement.',
    body,
    script: 'basic',
    bodyClass: 'page-journal',
  });
}

export function postPage(p) {
  const i = posts.indexOf(p);
  const prev = posts[i - 1], next = posts[i + 1];
  const body = `
<section class="title-card post-title" data-scene="title" data-still="0.15" style="--length: 120">
  <div class="frame">
    <div class="title-copy">
      <nav class="crumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="/journal/">Journal</a></nav>
      <h1 class="display display-post">${esc(p.title)}</h1>
      <p class="post-meta"><time datetime="${p.date}">${fmtDate(p.date)}</time>${p.tags.map((t) => `<span class="tag">${t}</span>`).join('')}</p>
    </div>
  </div>
</section>
<article class="post" data-scene="post" data-flow>
  <div class="frame wrap narrow prose">
    <p class="post-ex">${p.excerpt}</p>
    ${p.body}
    <nav class="post-nav" aria-label="More articles">
      ${prev ? `<a href="/journal/${prev.slug}/"><span>Newer</span><b>${prev.title}</b></a>` : '<span></span>'}
      ${next ? `<a href="/journal/${next.slug}/"><span>Older</span><b>${next.title}</b></a>` : ''}
    </nav>
  </div>
</article>
${ctaBand()}`;
  return page({
    path: `/journal/${p.slug}/`,
    title: p.title,
    description: p.excerpt,
    body,
    script: 'basic',
    bodyClass: 'page-post',
    ogType: 'article',
    jsonLd: [{ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, datePublished: p.date, author: { '@type': 'Person', name: site.owner }, publisher: { '@type': 'Organization', name: site.name }, description: p.excerpt, mainEntityOfPage: `${site.url}/journal/${p.slug}/` }],
  });
}

/* ------------------------------------------------------------------ Resources */
export function resourcesPage() {
  const body = `
${titleCard({ backdrop: 'resources', crumb: 'Resources', title: 'Free tools for|your brand', lede: 'Checklists, cheat sheets and templates to print or save as PDF. No sign-up needed.' })}
<section class="resources" data-scene="resources" data-flow>
  <div class="frame wrap">
    <ul class="res-list">
      ${resources.map((r, i) => `<li class="res ${i === 0 ? 'res-lead' : ''}">
        <a href="/resources/${r.slug}/">
          <span class="tag">${r.kind} · Free</span>
          <span class="res-title">${r.title}</span>
          <span class="res-sum">${r.summary}</span>
          <span class="link-arrow">Open and print</span>
        </a>
      </li>`).join('')}
    </ul>
    <div class="shop-note">
      <h2>Templates and prints</h2>
      <p>Need ready-made social post templates, price-list layouts, menus or a printed poster of your logo? They are made to order for your brand. Ask for a quote.</p>
      <a class="btn btn-ghost" href="/contact/?service=other">Ask about templates</a>
    </div>
  </div>
</section>`;
  return page({
    path: '/resources/',
    title: 'Resources',
    description: 'Free printable resources from JJ Creatives: a brand starter checklist, a logo file guide and a video brief template.',
    body,
    script: 'basic',
    bodyClass: 'page-resources',
  });
}

export function resourcePage(r) {
  let content = '';
  if (r.sections) {
    content = r.sections.map((s) => `<section class="check-sec"><h2>${s.title}</h2><ul class="checklist">${s.items.map((it) => `<li><label><input type="checkbox"><span>${it}</span></label></li>`).join('')}</ul></section>`).join('');
  } else if (r.table) {
    content = `<div class="table-wrap"><table class="file-table"><thead><tr><th scope="col">Where it is used</th><th scope="col">File to use</th><th scope="col">Note</th></tr></thead><tbody>${r.table.map(([a, b, c]) => `<tr><th scope="row">${a}</th><td>${b}</td><td>${c}</td></tr>`).join('')}</tbody></table></div>`;
  } else if (r.fields) {
    content = `<form class="brief-form" onsubmit="return false">${r.fields.map(([label, hint], i) => `<div class="field field-wide"><label for="b${i}">${label}</label><textarea id="b${i}" rows="2" placeholder="${esc(hint)}"></textarea></div>`).join('')}</form>`;
  }
  const body = `
<section class="title-card res-title-card" data-scene="title" data-still="0.15" style="--length: 115">
  <div class="frame">
    <div class="title-copy">
      <nav class="crumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="/resources/">Resources</a></nav>
      <h1 class="display display-post">${r.title}</h1>
      <p class="lede">${r.summary}</p>
      <div class="actions no-print"><button class="btn btn-gold" type="button" data-print>Print or save as PDF</button></div>
    </div>
  </div>
</section>
<article class="resource" data-scene="resource" data-flow>
  <div class="frame wrap narrow">
    <p class="print-head">${site.name} · ${r.kind} · ${site.email}</p>
    ${content}
    <p class="res-foot">Made by ${site.name}. Need help with any of this? <a href="/contact/">Start a project</a>.</p>
  </div>
</article>`;
  return page({
    path: `/resources/${r.slug}/`,
    title: r.title,
    description: r.summary,
    body,
    script: 'basic',
    bodyClass: 'page-resource',
  });
}
