// A logo case study: the title over the finished mark, then a pinned scene that replays the logo being made,
// scrubbed by the scroll (public/assets/js/pages/logo-case.js): the pencil sketch over its guides, the vector
// outline inked with its anchors and handles, the flat colour, then the final artwork on its own ground.
// The sketch keeps the logo's exact lines (from the tracer) and makes them pencil: a firm pass on the true line, a
// lighter pass slightly off it (moved as a whole, never bent), strokes that run past the corners of long edges,
// hatching over the dark shapes, and a graphite grain over all of it.
// A logo with several versions (portfolio.js) replays its first and lists all of them, each opening in the player.
import { readFileSync } from 'node:fs';
import { page, esc } from '../layout.js';
import { ctaBand, workData } from './shared.js';
import { works } from '../data/portfolio.js';
import shapes from '../data/portfolio-media.json' with { type: 'json' };
import { wmPattern } from '../../public/assets/js/watermark.js';

const PHASES = ['Sketch', 'Illustration', 'Final'];
const r1 = (v) => Math.round(v * 10) / 10;

// deterministic randomness, so the sketch is the same on every build
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const nums = (d) => d.match(/-?\d+(?:\.\d+)?/g).map(Number);
const unit = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
/** a tracer path ("M x y C … [Z]") as its cubic segments */
function segments(d) {
  const n = nums(d), segs = [];
  let cur = [n[0], n[1]];
  for (let i = 2; i + 5 < n.length; i += 6) { const q = [cur, [n[i], n[i + 1]], [n[i + 2], n[i + 3]], [n[i + 4], n[i + 5]]]; segs.push(q); cur = q[3]; }
  return { segs, closed: /Z\s*$/.test(d) };
}
/** the lighter second pass: the same line, moved and turned a touch as a whole (so its shape never changes) */
function offPass(d, u, rand) {
  const n = nums(d), xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2 === 1);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const R = Math.hypot(x1 - x0, y1 - y0) / 2 || 1, turn = Math.min(0.6, (1.1 * u / R) * 57.3);
  return `translate(${r1((rand() - 0.5) * 1.8 * u)} ${r1((rand() - 0.5) * 1.8 * u)}) rotate(${((rand() - 0.5) * 2 * turn).toFixed(2)} ${r1((x0 + x1) / 2)} ${r1((y0 + y1) / 2)})`;
}
/** strokes that run on past the corners (and loose ends) of long edges, the way a pencil overshoots */
function overshoots(d, u, rand) {
  const { segs, closed } = segments(d);
  const long = (q) => Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]) > 12 * u;
  const leaving = (q) => unit(q[3][0] - q[2][0] || q[3][0] - q[0][0], q[3][1] - q[2][1] || q[3][1] - q[0][1]);   // on past the end
  const before = (q) => unit(q[0][0] - q[1][0] || q[0][0] - q[3][0], q[0][1] - q[1][1] || q[0][1] - q[3][1]);    // back past the start
  let out = '';
  const tick = (p, [vx, vy]) => {
    const l = (2.4 + rand() * 3.4) * u, a = (rand() - 0.5) * 0.14, c = Math.cos(a), sn = Math.sin(a);
    out += `M${r1(p[0])} ${r1(p[1])}L${r1(p[0] + (vx * c - vy * sn) * l)} ${r1(p[1] + (vx * sn + vy * c) * l)}`;
  };
  segs.forEach((q, i) => {
    const next = segs[i + 1] || (closed ? segs[0] : null);
    if (!next) { if (long(q)) tick(q[3], leaving(q)); return; }
    const a = leaving(q), b = before(next);
    if (Math.acos(Math.max(-1, Math.min(1, -(a[0] * b[0] + a[1] * b[1])))) < 0.6) return;   // a smooth join, not a corner
    if (long(q)) tick(q[3], a);
    if (long(next)) tick(next[0], b);
  });
  if (!closed && segs.length && long(segs[0])) tick(segs[0][0], before(segs[0]));
  return out;
}
const lum = (hex) => { const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };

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
  const rand = rng(t.lines.length * 7919 + 11);
  const sketchA = t.lines.map((d) => `<path d="${d}" pathLength="1"/>`).join('');
  const sketchB = t.lines.map((d) => `<path d="${d}" transform="${offPass(d, u, rand)}" pathLength="1"/>`).join('');
  const sketchC = t.lines.map((d) => `<path d="${overshoots(d, u, rand)}"/>`).join('');
  // hatching over the dark shapes (on a light ground)
  const shade = lum(t.bg) > 0.5 ? t.fills.map((f, i) => [f, i]).filter(([f]) => lum(f.c) < 0.3).map(([, i]) => i) : [];
  const g = r1(96 * u), hs = 3.4 * u;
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
    <pattern id="lp-grain-p" patternUnits="userSpaceOnUse" width="${g}" height="${g}"><image href="/assets/img/pencil-grain.png" width="${g}" height="${g}"/></pattern>
    <mask id="lp-grain" maskUnits="userSpaceOnUse" x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}"><rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" fill="url(#lp-grain-p)"/></mask>${shade.length ? `
    <pattern id="lp-hatch-p" patternUnits="userSpaceOnUse" width="${r1(hs)}" height="${r1(hs)}" patternTransform="rotate(-40)"><path d="M-1 ${r1(hs / 2)}H${r1(hs + 1)}" stroke="#3b352d" stroke-width="${r1(0.5 * u)}"/></pattern>
    <clipPath id="lp-hatch-clip">${shade.map((i) => `<use href="#lp-f${i}"/>`).join('')}</clipPath>` : ''}
    <linearGradient id="lp-sheen-g" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  </defs>
  <rect class="lp-ground" x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" fill="${t.bg}"/>
  <g class="lp-guides" fill="none" stroke="#6f9cc4" stroke-opacity=".55" stroke-width="${r1(0.8 * u)}" stroke-dasharray="1 1" stroke-dashoffset="1">${guides}</g>
  <g class="lp-sketch" mask="url(#lp-grain)" fill="none" stroke="#3b352d" stroke-linecap="round" stroke-linejoin="round">${shade.length ? `
    <g class="lp-hatch" clip-path="url(#lp-hatch-clip)"><rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" fill="url(#lp-hatch-p)" stroke="none" opacity=".5"/></g>` : ''}
    <g class="lp-sketch-a" stroke-width="${r1(1.2 * u)}" stroke-opacity=".95" stroke-dasharray="1 1" stroke-dashoffset="1">${sketchA}</g>
    <g class="lp-sketch-b" stroke-width="${r1(0.7 * u)}" stroke-opacity=".42" stroke-dasharray="1 1" stroke-dashoffset="1">${sketchB}</g>
    <g class="lp-sketch-c" stroke-width="${r1(0.75 * u)}" stroke-opacity=".6">${sketchC}</g>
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
