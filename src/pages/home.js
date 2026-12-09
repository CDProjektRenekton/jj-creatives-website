import { page, gate, lines, esc } from '../layout.js';
import { monogram, monogramFile } from '../monogram.js';
import { site } from '../data/site.js';
import { services } from '../data/services.js';
import { posts } from '../data/posts.js';
import { packages, fmt } from '../data/pricing.js';
import { steps } from '../data/process.js';
import { workCover, workData, workHref, workCredit } from './shared.js';
import { works } from '../data/portfolio.js';
import { pages } from '../data/pages.js';

export function home() {
  const T = pages.home;
  // the five pieces chosen in the admin (Page texts → Home), else the works marked featured
  const chosen = (T.featured || []).map((s) => works.find((w) => w.slug === s)).filter(Boolean);
  const featured = (chosen.length ? chosen : works.filter((w) => w.featured)).slice(0, 5);
  const [lead, ...rest] = featured;

  // the mark as a mask, for the sheen that sweeps across it
  const markMask = `url("data:image/svg+xml,${encodeURIComponent(monogramFile({ pad: 0 }))}")`;
  const splash = `
<div class="splash" role="status" aria-label="Loading the studio" style="--mark: ${esc(markMask)}">
  <div class="splash-mark" aria-hidden="true">
    <span class="splash-glow"></span>
    ${monogram({ id: 'splashg', cls: 'splash-logo' })}
    <span class="splash-sheen"></span>
  </div>
  <p class="splash-name" aria-hidden="true">JJ Creatives</p>
  <div class="splash-bar" aria-hidden="true"><i></i></div>
  <p class="splash-note" aria-hidden="true">Setting the lights</p>
</div>
`;
  const body = `
<section class="studio" data-scene="studio" data-still="0.2" aria-label="Inside the studio">
  <div class="frame">
    <div class="studio-poster" aria-hidden="true"><img src="/assets/img/pages/about.webp" alt="" width="1920" height="1080" fetchpriority="high"></div>
    <canvas class="studio-gl" aria-hidden="true"></canvas>
    <div class="studio-card">
      <p class="studio-brand" data-slit><span class="line"><span>JJ Creatives</span></span></p>
      <p class="studio-line">${T.studioLine}</p>
      <p class="studio-cue"><span class="cue-line" aria-hidden="true"></span><span>Scroll to step inside</span><a href="#hero">Skip the studio</a></p>
    </div>
  </div>
</section>
<section class="hero" id="hero" data-scene="hero" data-cut data-still="0.42" data-jump="0.4" style="--cut: 60; --length: 340">
  <div class="frame">
    <canvas class="hero-gl" aria-hidden="true"></canvas>
    ${gate('hero-gate')}
    <div class="hero-mark" data-hero-mark>${monogram({ id: 'herog' })}</div>
    <div class="hero-copy">
      <h1 class="display hero-title" data-slit>${lines(T.heading)}</h1>
      <div class="hero-side">
        <p class="lede">${T.lede}</p>
        <div class="actions"><a class="btn btn-gold" href="/contact/">Start a project</a><a class="link-arrow" href="/services/">Watch the services reel</a></div>
      </div>
    </div>
    <p class="hero-meta" aria-label="Studio details"><span>Nine services</span><span>${site.tzLabel}</span><a href="viber://chat?number=${encodeURIComponent(site.phoneIntl)}">Viber ${site.phone}</a></p>
  </div>
</section>

<section class="reel-rail" data-scene="rail" data-cut data-still="0.42" style="--cut: 40">
  <div class="frame">
    <div class="rail-ground" aria-hidden="true" data-marquee>LOGO · VECTOR · PHOTO · VIDEO · AERIAL · 3D · </div>
    <div class="rail-head">
      <h2 class="display-2">${T.railTitle}</h2>
      <p>${T.railText}</p>
    </div>
    <ol class="rail-track">
      ${services.map((s, i) => `<li class="rail-card">
        <a href="/services/#${s.slug}">
          <span class="plate"><img src="/assets/img/services/${s.slug}.webp" alt="${esc(s.title)}: ${esc(s.line)}" width="1200" height="1200" loading="${i < 3 ? 'eager' : 'lazy'}"></span>
          <span class="rail-num">${String(i + 1).padStart(2, '0')}</span>
          <span class="rail-title">${s.title}</span>
          <span class="rail-line">${s.line}</span>
        </a>
      </li>`).join('')}
    </ol>
  </div>
</section>

<section class="featured" data-scene="featured" data-flow>
  <div class="frame wrap">
    <div class="section-head">
      <h2 class="display-2">${T.featuredTitle}</h2>
      <a class="link-arrow" href="/work/">All work</a>
    </div>
    <div class="feature-grid">
      <a class="feature feature-lead" href="${esc(workHref(lead))}" data-play="${lead.slug}">
        ${workCover(lead)}
        <span class="feature-meta"><span class="tile-kicker">${esc(lead.group)}</span><span class="feature-title">${esc(lead.title)}</span><span class="tile-sub">${esc(workCredit(lead) || lead.group)}</span><span>${esc(lead.note)}</span><span class="tag tag-gold">Featured</span></span>
      </a>
      ${rest.map((w) => `<a class="feature" href="${esc(workHref(w))}" data-play="${w.slug}">
        ${workCover(w)}
        <span class="feature-meta"><span class="feature-title">${esc(w.title)}</span><span class="tile-sub">${esc(workCredit(w) || w.group)}</span></span>
      </a>`).join('')}
    </div>
    ${workData(featured)}
  </div>
</section>

<section class="statement" data-scene="statement" data-still="1" style="--length: 210">
  <div class="frame wrap">
    <p class="statement-text" data-readfill>${T.statement}</p>
    <p class="statement-sign">${monogram({ id: 'signg' })}<span>${T.signature}</span></p>
  </div>
</section>

<section class="process-teaser" data-scene="process" data-flow>
  <div class="frame wrap">
    <div class="section-head">
      <h2 class="display-2">${T.processTitle}</h2>
      <a class="link-arrow" href="/process/">The full process</a>
    </div>
    <ol class="steps-line">
      ${steps.map((s, i) => `<li><span class="step-n">${i + 1}</span><b>${s.title}</b><span>${s.when}</span></li>`).join('')}
    </ol>
  </div>
</section>

<section class="home-split" data-scene="journal" data-flow>
  <div class="frame wrap">
    <div class="split-a">
      <h2 class="display-2">${T.journalTitle}</h2>
      <ul class="post-list">
        ${posts.slice(0, 3).map((p) => `<li><a href="/journal/${p.slug}/"><b>${p.title}</b><span>${p.excerpt}</span></a></li>`).join('')}
      </ul>
      <a class="link-arrow" href="/journal/">Read the journal</a>
    </div>
    <aside class="split-b lead-magnet">
      <h2>${T.magnetTitle}</h2>
      <p>${T.magnetText}</p>
      <a class="btn btn-ghost" href="/resources/brand-starter-checklist/">Open the checklist</a>
    </aside>
  </div>
</section>

<section class="price-card" data-scene="price" data-hold style="--length: 130">
  <div class="frame wrap">
    <p class="price-from">Packages from <b>${fmt(packages[0].from)}</b></p>
    <h2 class="display">${lines(T.closing)}</h2>
    <div class="actions"><a class="btn btn-gold" href="/contact/">Start a project</a><a class="link-arrow" href="/pricing/">See pricing</a></div>
  </div>
</section>`;

  return page({
    path: '/',
    title: T.title,
    description: T.description,
    body,
    before: splash,
    script: 'home',
    bodyClass: 'page-home',
  });
}
