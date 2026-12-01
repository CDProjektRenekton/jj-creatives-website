import { page, gate, lines, esc } from '../layout.js';
import { monogram, monogramFile } from '../monogram.js';
import { site } from '../data/site.js';
import { services } from '../data/services.js';
import { posts } from '../data/posts.js';
import { packages, fmt } from '../data/pricing.js';
import { steps } from '../data/process.js';
import { workCover, workData, workHref, workCredit } from './shared.js';
import { works } from '../data/portfolio.js';

export function home() {
  const featured = ['wps-documentary', 'foreword-2025', 'ondoggo-commercial', 'film-room-reveal', 'medieval-dragon'].map((s) => works.find((w) => w.slug === s));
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
      <p class="studio-line">A design studio in the Philippines: logos, motion, film, photo and 3D.</p>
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
      <h1 class="display hero-title" data-slit>${lines('From logo sketch|to drone shot.')}</h1>
      <div class="hero-side">
        <p class="lede">JJ Creatives designs, animates, edits and films. Logos, vector art, photo work, video, 3D and aerial footage, made in one studio in the Philippines.</p>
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
      <h2 class="display-2">The services reel</h2>
      <p>Nine services, from a logo’s first sketch to the view from a drone. Each one plays out in full on the Services page.</p>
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
      <h2 class="display-2">Selected work</h2>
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
    <p class="statement-text" data-readfill>A logo has to read at the size of a thumbnail. A cut has to land on the beat. A retouched photo has to look the way the day felt. Every job is held to that before it leaves the studio.</p>
    <p class="statement-sign">${monogram({ id: 'signg' })}<span>Jaztin Junio, JJ Creatives</span></p>
  </div>
</section>

<section class="process-teaser" data-scene="process" data-flow>
  <div class="frame wrap">
    <div class="section-head">
      <h2 class="display-2">How a project moves</h2>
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
      <h2 class="display-2">From the journal</h2>
      <ul class="post-list">
        ${posts.slice(0, 3).map((p) => `<li><a href="/journal/${p.slug}/"><b>${p.title}</b><span>${p.excerpt}</span></a></li>`).join('')}
      </ul>
      <a class="link-arrow" href="/journal/">Read the journal</a>
    </div>
    <aside class="split-b lead-magnet">
      <h2>Free brand starter checklist</h2>
      <p>Twenty-one things to have ready before you launch a page, a signboard or a product. Print it or save it as a PDF.</p>
      <a class="btn btn-ghost" href="/resources/brand-starter-checklist/">Open the checklist</a>
    </aside>
  </div>
</section>

<section class="price-card" data-scene="price" data-hold style="--length: 130">
  <div class="frame wrap">
    <p class="price-from">Packages from <b>${fmt(packages[0].from)}</b></p>
    <h2 class="display">${lines('Bring the idea.|Leave with the files.')}</h2>
    <div class="actions"><a class="btn btn-gold" href="/contact/">Start a project</a><a class="link-arrow" href="/pricing/">See pricing</a></div>
  </div>
</section>`;

  return page({
    path: '/',
    title: 'Home',
    description: 'JJ Creatives designs, animates, edits and films: logo creation and animation, vector art, photo enhancement and montage, video editing, drone mastershots and 3D modelling in the Philippines.',
    body,
    before: splash,
    script: 'home',
    bodyClass: 'page-home',
  });
}
