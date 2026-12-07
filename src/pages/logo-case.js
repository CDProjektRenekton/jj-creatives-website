// A logo case study: the title over the finished mark, then a pinned scene that replays the logo being made,
// scrubbed by the scroll (public/assets/js/pages/logo-case.js): the pencil sketch over its guides, the vector
// outline inked with its anchors and handles, the flat colour, then the final artwork on its own ground.
// A logo with several versions (portfolio.js) replays its first and lists all of them, each opening in the player.
import { readFileSync } from 'node:fs';
import { page, esc } from '../layout.js';
import { ctaBand, workData } from './shared.js';
import { works } from '../data/portfolio.js';
import shapes from '../data/portfolio-media.json' with { type: 'json' };
import { wmPattern } from '../../public/assets/js/watermark.js';

const PHASES = ['Sketch', 'Illustration', 'Final'];
const r1 = (v) => Math.round(v * 10) / 10;

// a deterministic wobble, so the sketch looks hand-drawn and is the same on every build
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function wobble(d, amp, seed) {
  const rand = rng(seed);
  let k = 0, jx = 0, jy = 0;
  return d.replace(/-?\d+(?:\.\d+)?/g, (n) => {
    // x and y alternate; each point gets its own small push
    if (k % 2 === 0) { jx = (rand() - 0.5) * 2 * amp; jy = (rand() - 0.5) * 2 * amp; }
    return String(r1(+n + (k++ % 2 === 0 ? jx : jy)));
  });
}

export function traceOf(c) {
  return JSON.parse(readFileSync(new URL(`../data/logo-traces/${c.work}.json`, import.meta.url), 'utf8'));
}

/** The artboard: one SVG holding every stage of the logo, which the page's script reveals in turn. */
function artboard(c, t) {
  const [bx, by, bw, bh] = t.box;
  // frame the mark with room around it, on a 4:3 board
  const m = Math.max(bw, bh) * 0.17;
  let w = bw + 2 * m, h = bh + 2 * m;
  if (w / h > 4 / 3) h = w * 3 / 4; else w = h * 4 / 3;
  const x = bx + bw / 2 - w / 2, y = by + bh / 2 - h / 2;
  const u = w / 760; // one stroke unit, so lines look the same on every board
  const cx = bx + bw / 2, cy = by + bh / 2;
  const guides = [
    `<rect x="${r1(bx)}" y="${r1(by)}" width="${r1(bw)}" height="${r1(bh)}" pathLength="1"/>`,
    `<path d="M${r1(x)} ${r1(cy)}H${r1(x + w)}" pathLength="1"/>`,
    `<path d="M${r1(cx)} ${r1(y)}V${r1(y + h)}" pathLength="1"/>`,
    `<path d="M${r1(x)} ${r1(by)}H${r1(x + w)}M${r1(x)} ${r1(by + bh)}H${r1(x + w)}" pathLength="1"/>`,
    bw / bh < 1.7 ? `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(Math.min(bw, bh) / 2)}" pathLength="1"/>` : `<path d="M${r1(bx)} ${r1(by)}L${r1(bx + bw)} ${r1(by + bh)}M${r1(bx + bw)} ${r1(by)}L${r1(bx)} ${r1(by + bh)}" pathLength="1"/>`,
  ].join('');
  const sketchA = t.lines.map((d, i) => `<path d="${wobble(d, 1.5 * u, 11 + i)}" pathLength="1"/>`).join('');
  const sketchB = t.lines.map((d, i) => `<path d="${wobble(d, 2.4 * u, 97 + i)}" pathLength="1"/>`).join('');
  const ink = t.lines.map((d) => `<path d="${d}" pathLength="1"/>`).join('');
  const s = 3.4 * u, hr = 1.5 * u;
  let squares = '', handles = '', knobs = '';
  for (const [ax, ay, ix, iy, ox, oy] of t.anchors) {
    squares += `M${r1(ax - s / 2)} ${r1(ay - s / 2)}h${r1(s)}v${r1(s)}h${r1(-s)}Z`;
    for (const [hx, hy] of [[ix, iy], [ox, oy]]) {
      if (Math.hypot(hx - ax, hy - ay) < 4 * u) continue;
      handles += `M${ax} ${ay}L${hx} ${hy}`;
      knobs += `M${r1(hx - hr)} ${hy}a${r1(hr)} ${r1(hr)} 0 1 0 ${r1(2 * hr)} 0a${r1(hr)} ${r1(hr)} 0 1 0 ${r1(-2 * hr)} 0`;
    }
  }
  const fills = t.fills.map((f, i) => `<path id="lp-f${i}" d="${f.d}" fill="${f.c}" fill-rule="evenodd" clip-rule="evenodd" stroke="${f.c}" stroke-width="${r1(0.7 * u)}"/>`).join('');
  return `<svg class="lp-art" viewBox="${r1(x)} ${r1(y)} ${r1(w)} ${r1(h)}" role="img" aria-label="${esc(c.name)}: the logo drawn from sketch to vector outline to finished colour" style="--u: ${r1(u)}">
  <defs>
    <clipPath id="lp-sweep"><rect class="lp-sweep" x="${r1(x)}" y="${r1(y)}" width="0" height="${r1(h)}"/></clipPath>
    <clipPath id="lp-shape">${t.fills.map((_, i) => `<use href="#lp-f${i}"/>`).join('')}</clipPath>
    ${wmPattern('lp-wm', u)}
    <linearGradient id="lp-sheen-g" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  </defs>
  <rect class="lp-ground" x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" fill="${t.bg}"/>
  <g class="lp-guides" fill="none" stroke="#6f9cc4" stroke-opacity=".55" stroke-width="${r1(0.8 * u)}" stroke-dasharray="1 1" stroke-dashoffset="1">${guides}</g>
  <g class="lp-sketch" fill="none" stroke="#3b352d" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 1">
    <g class="lp-sketch-a" stroke-width="${r1(1.35 * u)}" stroke-opacity=".85" stroke-dashoffset="1">${sketchA}</g>
    <g class="lp-sketch-b" stroke-width="${r1(0.8 * u)}" stroke-opacity=".5" stroke-dashoffset="1">${sketchB}</g>
  </g>
  <g class="lp-fills">${fills}</g>
  <g class="lp-ink" fill="none" stroke="#15120e" stroke-width="${r1(1.25 * u)}" stroke-linejoin="round" stroke-dasharray="1 1" stroke-dashoffset="1">${ink}</g>
  <g class="lp-pen" clip-path="url(#lp-sweep)">
    <path class="lp-handles" d="${handles}" fill="none" stroke="#2f6fd6" stroke-width="${r1(0.7 * u)}"/>
    <path class="lp-knobs" d="${knobs}" fill="#2f6fd6"/>
    <path class="lp-anchors" d="${squares}" fill="#fff" stroke="#2f6fd6" stroke-width="${r1(0.75 * u)}"/>
  </g>
  <image class="lp-final" href="/assets/img/work/full/${c.work}.webp" x="0" y="0" width="${t.w}" height="${t.h}" preserveAspectRatio="none"/>
  <g clip-path="url(#lp-shape)"><rect class="lp-sheen" x="${r1(x - w * 0.4)}" y="${r1(y)}" width="${r1(w * 0.4)}" height="${r1(h)}" fill="url(#lp-sheen-g)"/></g>
  <rect class="lp-wm" x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" fill="url(#lp-wm)"/>
</svg>`;
}

/** Every version of the logo, small; each opens large (watermarked) in the player. */
function versions(w) {
  if (!w || w.media.length < 2) return '';
  const a = shapes[w.slug]?.a || [];
  return `
    <section class="cs-sec" id="versions"><h2>The ${w.media.length} ${w.unit || 'versions'}</h2>
      <ul class="lc-versions">
        ${w.media.map(([label], i) => `<li><a href="/work/?play=${w.slug}&amp;part=${i + 1}" data-play="${w.slug}" data-part="${i}" aria-label="${esc(label)}: view large">
          <span class="cover" style="aspect-ratio: ${a[i] || 1}"><img src="/assets/img/work/v/${w.slug}${i ? `-${i + 1}` : ''}.webp" alt="${esc(`${w.title}: ${label}`)}" loading="lazy" decoding="async"></span>
          <span class="lc-v-label">${esc(label)}</span></a></li>`).join('')}
      </ul>
    </section>${workData([w])}`;
}

export function logoCasePage(c, all) {
  const t = traceOf(c);
  const w = works.find((x) => x.slug === c.work);
  const i = all.findIndex((x) => x.slug === c.slug), next = all[(i + 1) % all.length];
  const body = `
<section class="cs-hero lc-hero" data-scene="title" data-still="0.2" style="--length: 150">
  <div class="frame">
    <div class="lc-plate"><span class="cover"><img src="/assets/img/work/${c.work}.webp" alt="The ${esc(c.name)} logo" width="800" height="500" loading="eager"></span></div>
    <div class="title-copy">
      <nav class="crumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="/case-studies/">Case Studies</a><span aria-hidden="true">/</span><span aria-current="page">${esc(c.name)}</span></nav>
      <h1 class="display" data-slit><span class="line"><span>${esc(c.name)}</span></span></h1>
      <p class="lede">${esc(c.lede)}</p>
    </div>
  </div>
</section>
<section class="lp" id="process" data-scene="process" data-still="1" style="--length: 460">
  <div class="frame">
    <div class="lp-grid">
      <figure class="lp-board">
        ${artboard(c, t)}
        <figcaption>Replayed from the finished artwork</figcaption>
      </figure>
      <div class="lp-copy">
        <p class="lp-kicker">From sketch to mark</p>
        <ol class="lp-steps">
          ${PHASES.map((p, k) => `<li class="lp-step"${k === 0 ? ' aria-current="step"' : ''}><button type="button" data-phase="${k}"><b>${String(k + 1).padStart(2, '0')}</b><span>${p}</span><i aria-hidden="true"></i></button></li>`).join('')}
        </ol>
        <div class="lp-texts">
          ${c.phases.map((p, k) => `<div class="lp-text" data-text="${k}"><h2>${PHASES[k]}</h2><p>${esc(p)}</p></div>`).join('')}
        </div>
      </div>
    </div>
  </div>
</section>
<article class="cs-body" data-scene="body" data-flow>
  <div class="frame wrap">
    <dl class="cs-facts">
      ${c.client === false ? '' : `<div><dt>For</dt><dd>${esc(c.client || c.name)}</dd></div>`}
      <div><dt>Service</dt><dd>Logo Creation</dd></div>
      <div><dt>Delivered</dt><dd>${esc(c.delivered || 'Logo mark and wordmark')}</dd></div>
    </dl>
    <section class="cs-sec"><h2>The idea</h2><p class="cs-big">${esc(c.idea)}</p></section>
    <section class="cs-sec"><h2>Palette</h2>
      <ul class="lc-palette">
        <li style="--c: ${t.bg}; --w: 1"><span class="lc-chip"></span><b>${t.bg.toUpperCase()}</b><span>Ground</span></li>
        ${t.palette.map((p) => `<li style="--c: ${p.hex}"><span class="lc-chip"></span><b>${p.hex.toUpperCase()}</b><span>${Math.max(1, Math.round(p.share * 100))}% of the mark</span></li>`).join('')}
      </ul>
    </section>${versions(w)}
    <a class="cs-next" href="/case-studies/${next.slug}/"><span>Next case study</span><b>${esc(next.title)}</b></a>
  </div>
</article>
${ctaBand('Need a mark like this?', 'Send the name and a few lines about the business. You will get questions back, then sketches.')}`;
  return page({
    path: `/case-studies/${c.slug}/`,
    title: `${c.name} Logo — Case Study`,
    description: `${c.lede} How the ${c.name} logo was made, from the first sketch to the finished mark.`,
    body,
    script: 'logo-case',
    bodyClass: 'page-case page-logo-case',
    ogType: 'article',
    jsonLd: [{ '@context': 'https://schema.org', '@type': 'CreativeWork', name: `${c.name} logo`, about: 'Logo design', creator: { '@type': 'Organization', name: 'JJ Creatives' }, description: c.lede }],
  });
}
