// Markup for the nine service "crafts" on the Services reel. Each stage is static, complete artwork in HTML/SVG
// (its finished state reads without JavaScript); /assets/js/crafts.js performs it against the scroll playhead.
import { MONO, goldGradient } from './monogram.js';

const svcImg = (slug) => `/assets/img/services/${slug}.webp`;
const seeded = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const f1 = (n) => +n.toFixed(1);

// Shared frame for the monogram crafts, so Logo Creation → Logo Animations is a true match cut.
const MONO_VB = '-230 -190 1490 1380';

/* ---------- 1. Logo Creation: the mark constructed on its grid ---------- */
function logoCreation() {
  const [jx, jy] = MONO.jCentre, [cx, cy] = MONO.cCentre;
  const H = [0, 148, 550, 623.5, 697], V = [0, 147, 367, 587, 660.5, 734, 1027.5];
  const guides = [
    ...H.map((y) => `<path class="lc-g" pathLength="1" d="M-230 ${y}H1260"/>`),
    ...V.map((x) => `<path class="lc-g" pathLength="1" d="M${x} -190V1190"/>`),
  ].join('');
  const circles = [[jx, jy, MONO.R], [jx, jy, MONO.r], [cx, cy, MONO.R], [cx, cy, MONO.r]]
    .map(([x, y, r]) => `<circle class="lc-c" pathLength="1" cx="${x}" cy="${y}" r="${r}"/>`).join('');
  const note = (x1, y1, x2, y2, label, anchor = 'start') =>
    `<g class="lc-n"><path d="M${x1} ${y1}L${x2} ${y2}"/><circle cx="${x1}" cy="${y1}" r="7"/><text x="${x2 + (anchor === 'start' ? 14 : -14)}" y="${y2 + 10}" text-anchor="${anchor}">${label}</text></g>`;
  return `<svg class="craft-svg lc" viewBox="${MONO_VB}" aria-hidden="true" focusable="false">
<defs>${goldGradient('lcg')}</defs>
<g class="lc-guides">${guides}${circles}</g>
<g class="lc-outline" fill="none" stroke="url(#lcg)" stroke-width="5"><path class="lc-o" pathLength="1" d="${MONO.J}"/><path class="lc-o" pathLength="1" d="${MONO.C}"/></g>
<g class="lc-fill" fill="url(#lcg)"><path d="${MONO.J}"/><path d="${MONO.C}"/></g>
<g class="lc-notes">
${note(cx + MONO.R * 0.7071, cy - MONO.R * 0.7071, 1090, 210, 'R 367')}
${note(jx - MONO.r * 0.7071, jy + MONO.r * 0.7071, -60, 1010, 'r 220', 'start')}
${note(cx, cy, 520, 1120, 'C centre on the stem axis', 'end')}
${note(734, 74, 870, -110, 'stroke 147 = bar height')}
</g>
</svg>`;
}

/* ---------- 2. Logo Animations: the same mark, keyed ---------- */
function logoAnimations() {
  return `<svg class="craft-svg la" viewBox="${MONO_VB}" aria-hidden="true" focusable="false">
<defs>${goldGradient('lag')}
<linearGradient id="lashine" gradientUnits="userSpaceOnUse" x1="-160" y1="0" x2="160" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fffbe6" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="lamask"><path fill="#fff" d="${MONO.J}"/><path fill="#fff" d="${MONO.C}"/></mask></defs>
<g class="la-c"><path fill="url(#lag)" d="${MONO.C}"/></g>
<g class="la-j"><path fill="url(#lag)" d="${MONO.J}"/></g>
<g mask="url(#lamask)"><rect class="la-shine" x="-160" y="-200" width="320" height="1400" fill="url(#lashine)" transform="translate(-600 0) skewX(-18)"/></g>
<text class="la-word" x="514" y="1150" text-anchor="middle">JJ CREATIVES</text>
</svg>`;
}

export function logoKeys() {
  const track = (label, keys) => `<div class="key-track"><span>${label}</span><div class="key-lane">${keys.map((k) => `<i style="--at:${k}"></i>`).join('')}</div></div>`;
  return `<div class="keys" aria-hidden="true">
${track('J position', [0.05, 0.3, 0.4])}
${track('C rotation', [0.2, 0.55])}
${track('Shine', [0.55, 0.8])}
${track('Wordmark', [0.7, 0.95])}
<div class="key-ruler"><b class="key-head"></b></div>
<output class="key-time">00:00:00:00</output>
</div>`;
}

/* ---------- 3 & 4. Vector Creation / Vector Animation: a cartoon film camera ---------- */
const K = 0.5523;
const circleAnchors = (x, y, r) => [
  [x, y - r, [x - r * K, y - r], [x + r * K, y - r]], [x + r, y, [x + r, y - r * K], [x + r, y + r * K]],
  [x, y + r, [x + r * K, y + r], [x - r * K, y + r]], [x - r, y, [x - r, y + r * K], [x - r, y - r * K]],
];
const CAM = {
  reelL: [345, 300, 128], reelR: [610, 262, 150],
  body: 'M262 420H658Q700 420 700 462V678Q700 720 658 720H262Q220 720 220 678V462Q220 420 262 420Z',
  lens: 'M700 520L790 492L790 648L700 620Z',
  hood: 'M790 470L880 430L880 710L790 670Z',
  finder: 'M250 380H340V420H250Z',
};
function camera(prefix, { pen = false } = {}) {
  const reel = ([x, y, r], cls) => {
    const holes = [0, 120, 240].map((a) => { const t = (a - 90) * Math.PI / 180; return `<circle cx="${f1(x + Math.cos(t) * r * 0.5)}" cy="${f1(y + Math.sin(t) * r * 0.5)}" r="${f1(r * 0.2)}"/>`; }).join('');
    return `<g class="${prefix}-reel ${cls}"><circle class="${prefix}-shape vc-reel-disc" pathLength="1" cx="${x}" cy="${y}" r="${r}"/><g class="vc-holes">${holes}</g><circle class="vc-hub" cx="${x}" cy="${y}" r="${f1(r * 0.12)}"/></g>`;
  };
  let pens = '';
  if (pen) {
    const anchors = [
      ...circleAnchors(...CAM.reelL), ...circleAnchors(...CAM.reelR),
      [262, 420, [240, 420], [284, 420]], [658, 420, [636, 420], [680, 420]], [700, 462, [700, 440], [700, 484]], [700, 678, [700, 656], [700, 700]],
      [658, 720, [680, 720], [636, 720]], [262, 720, [284, 720], [240, 720]], [220, 678, [220, 700], [220, 656]], [220, 462, [220, 484], [220, 440]],
      [700, 520], [790, 492], [790, 648], [700, 620], [790, 470], [880, 430], [880, 710], [790, 670], [250, 380], [340, 380],
    ];
    pens = `<g class="vc-pen">${anchors.map(([x, y, h1, h2], i) => `<g class="vc-anchor" style="--i:${i}">${h1 ? `<path class="vc-handle" d="M${h1[0]} ${h1[1]}L${x} ${y}L${h2[0]} ${h2[1]}"/><circle class="vc-handle-dot" cx="${h1[0]}" cy="${h1[1]}" r="6"/><circle class="vc-handle-dot" cx="${h2[0]}" cy="${h2[1]}" r="6"/>` : ''}<rect x="${x - 9}" y="${y - 9}" width="18" height="18"/></g>`).join('')}</g>`;
    pens += `<text class="vc-count" x="40" y="960">${anchors.length} anchor points · 7 paths</text>`;
  }
  return `
<defs>${goldGradient(`${prefix}g`, { x1: 220, x2: 880 })}</defs>
<ellipse class="${prefix}-shadow" cx="470" cy="900" rx="250" ry="26"/>
<g class="${prefix}-rig">
  <path class="${prefix}-strip" d="M345 172 C 420 90, 540 90, 610 112" pathLength="1"/>
  ${reel(CAM.reelL, 'reel-l')}
  ${reel(CAM.reelR, 'reel-r')}
  <path class="${prefix}-shape vc-finder" pathLength="1" d="${CAM.finder}"/>
  <path class="${prefix}-shape vc-body" pathLength="1" d="${CAM.body}" fill="url(#${prefix}g)"/>
  <path class="${prefix}-shape vc-lens" pathLength="1" d="${CAM.lens}"/>
  <path class="${prefix}-shape vc-hood" pathLength="1" d="${CAM.hood}"/>
  <circle class="vc-glass" cx="835" cy="570" r="58"/>
  <g class="vc-face"><ellipse class="vc-eye" cx="390" cy="545" rx="30" ry="40"/><ellipse class="vc-eye" cx="510" cy="545" rx="30" ry="40"/><circle class="vc-pupil" cx="398" cy="556" r="15"/><circle class="vc-pupil" cx="518" cy="556" r="15"/><path class="vc-smile" d="M400 630 Q450 676 500 630"/><circle class="vc-cheek" cx="330" cy="620" r="22"/><circle class="vc-cheek" cx="570" cy="620" r="22"/></g>
</g>
${pens}`;
}
function vectorCreation() {
  return `<svg class="craft-svg vc" viewBox="0 0 1000 1000" aria-hidden="true" focusable="false">${camera('vc', { pen: true })}</svg>`;
}
function vectorAnimation() {
  const ghosts = [1, 2].map((i) => `<path class="va-ghost" data-ghost="${i}" d="${CAM.body}"/>`).join('');
  return `<svg class="craft-svg va" viewBox="0 0 1000 1000" aria-hidden="true" focusable="false">${ghosts}${camera('va')}<text class="va-frame" x="40" y="960">Frame 96 / 96</text></svg>`;
}

/* ---------- 5. Photo Enhancement: before / after you can drag ---------- */
function photoEnhancement() {
  const src = svcImg('photo-enhancement');
  return `<div class="pe" data-pe style="--split: 50%">
  <img class="pe-before" src="${src}" alt="" width="628" height="1070" loading="lazy">
  <div class="pe-after"><img src="${src}" alt="" width="628" height="1070" loading="lazy"></div>
  <div class="pe-grain" aria-hidden="true"></div>
  <div class="pe-line" aria-hidden="true"><span></span></div>
  <span class="pe-tag pe-tag-b" aria-hidden="true">Before</span><span class="pe-tag pe-tag-a" aria-hidden="true">After</span>
  <input class="pe-range" type="range" min="0" max="100" step="1" value="50" aria-label="Compare before and after: drag left to see more of the enhanced photo">
</div>
<ul class="pe-ops" aria-label="Enhancement steps">
  <li data-at="0.2">Colour corrected</li><li data-at="0.4">Retouched</li><li data-at="0.6">Upscaled 2×</li><li data-at="0.8">Sharpened</li>
</ul>`;
}

/* ---------- 6. Photo Montage: loose photos assembled into one sequence ---------- */
const MONTAGE = ['photo-montage', 'video-editing', 'drone-mastershots', 'vector-animation', 'logo-animations', '3d-modelling'];
function photoMontage() {
  return `<div class="pm" data-pm>${MONTAGE.map((slug, i) => `<figure class="pm-plate" data-i="${i}"><img src="${svcImg(slug)}" alt="" width="628" height="1074" loading="lazy"></figure>`).join('')}
<div class="pm-card" aria-hidden="true"><span>Montage</span><small>6 photos · 1 sequence</small></div></div>`;
}

/* ---------- 7. Video Editing: a timeline the scroll plays ---------- */
const CLIPS = [
  { slug: 'drone-mastershots', w: 0.2, label: 'Aerial open' },
  { slug: 'video-editing', w: 0.14, label: 'Studio' },
  { slug: 'photo-montage', w: 0.18, label: 'Interview' },
  { slug: 'vector-animation', w: 0.12, label: 'Graphics' },
  { slug: '3d-modelling', w: 0.16, label: 'Product' },
  { slug: 'logo-animations', w: 0.2, label: 'Logo sting' },
];
export const VE_SECONDS = 30;
function videoEditing() {
  let x = 0;
  const clips = CLIPS.map((c, i) => { const s = `<button class="ve-clip" type="button" data-i="${i}" data-x="${f1(x * 1000) / 1000}" style="--x:${x};--w:${c.w}" aria-label="Jump the edit to clip ${i + 1}: ${c.label}"><img src="${svcImg(c.slug)}" alt="" loading="lazy" width="80" height="136"><span>${c.label}</span></button>`; x += c.w; return s; }).join('');
  const rnd = seeded(11);
  const bars = Array.from({ length: 120 }, (_, i) => { const h = 6 + rnd() * 26 * (0.6 + 0.4 * Math.sin(i / 7)); return `<rect x="${i * 5}" y="${f1(20 - h / 2)}" width="3" height="${f1(h)}"/>`; }).join('');
  const shots = CLIPS.map((c, i) => `<img class="ve-shot" data-i="${i}" src="${svcImg(c.slug)}" alt="" loading="lazy" width="628" height="1074">`).join('');
  const ticks = Array.from({ length: VE_SECONDS / 5 + 1 }, (_, i) => `<span style="--x:${(i * 5) / VE_SECONDS}">${String(i * 5).padStart(2, '0')}s</span>`).join('');
  return `<div class="ve" data-ve>
  <div class="ve-monitor">${shots}<span class="ve-title-safe" aria-hidden="true"></span><p class="ve-lower" aria-hidden="true"><b>JJ Creatives</b><span>Video Editing</span></p><output class="ve-tc" aria-hidden="true">00:00:00:00</output></div>
  <div class="ve-timeline">
    <div class="ve-ruler" aria-hidden="true">${ticks}</div>
    <div class="ve-track" data-track="V2"><span class="ve-label" aria-hidden="true">V2</span><div class="ve-lane"><span class="ve-title-clip" style="--x:.34;--w:.24" aria-hidden="true">Lower third</span></div></div>
    <div class="ve-track" data-track="V1"><span class="ve-label" aria-hidden="true">V1</span><div class="ve-lane">${clips}</div></div>
    <div class="ve-track" data-track="A1" aria-hidden="true"><span class="ve-label">A1</span><div class="ve-lane"><svg class="ve-wave" viewBox="0 0 600 40" preserveAspectRatio="none">${bars}</svg></div></div>
    <div class="ve-head" aria-hidden="true"></div>
  </div>
</div>`;
}

/* ---------- 8. Drone Mastershots: an aerial climb over contour lines ---------- */
function droneMastershots() {
  const rnd = seeded(23);
  let contours = '';
  for (let k = 0; k < 14; k++) {
    const r = 40 + k * 46, pts = [];
    const ph = rnd() * 6;
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const w = r * (1 + 0.18 * Math.sin(a * 3 + ph) + 0.07 * Math.sin(a * 7 + k) + 0.04 * Math.sin(a * 13));
      pts.push(`${f1(560 + Math.cos(a) * w * 1.18)} ${f1(520 + Math.sin(a) * w * 0.86)}`);
    }
    contours += `<path class="dr-c" pathLength="1" style="--k:${k}" d="M${pts.join('L')}Z"/>`;
  }
  const river = `<path class="dr-river" pathLength="1" d="M-60 880 C 160 820, 260 700, 380 690 S 640 760, 760 640 S 980 420, 1180 380"/>`;
  const road = `<path class="dr-road" pathLength="1" d="M120 -40 C 200 200, 180 360, 300 480 S 520 640, 600 1100"/>`;
  const dots = Array.from({ length: 70 }, () => `<circle cx="${f1(rnd() * 1120)}" cy="${f1(rnd() * 1040)}" r="2"/>`).join('');
  const heading = Array.from({ length: 37 }, (_, i) => { const d = i * 10; const lab = { 0: 'N', 90: 'E', 180: 'S', 270: 'W', 360: 'N' }[d]; return `<span style="--d:${d}">${lab || (d % 30 === 0 ? d : '')}</span>`; }).join('');
  return `<div class="dr" data-dr>
  <div class="dr-world"><svg class="dr-map" viewBox="0 0 1120 1040" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><g class="dr-dots">${dots}</g>${river}${road}${contours}</svg></div>
  <div class="dr-hud" aria-hidden="true">
    <i class="dr-corner tl"></i><i class="dr-corner tr"></i><i class="dr-corner bl"></i><i class="dr-corner br"></i>
    <i class="dr-cross"></i>
    <div class="dr-heading"><div class="dr-tape">${heading}</div><b></b></div>
    <p class="dr-rec"><i></i>REC</p>
    <dl class="dr-read"><div><dt>ALT</dt><dd><span class="dr-alt">120</span> m</dd></div><div><dt>GIMBAL</dt><dd>−90°</dd></div><div><dt>HDG</dt><dd><span class="dr-hdg">000</span>°</dd></div></dl>
  </div>
</div>`;
}

/* ---------- 9. 3D Modelling: the monogram extruded, wireframe to render ---------- */
export const M3D_LAYERS = 18;
function modelling() {
  const layer = (i) => `<svg class="m3d-layer" style="--i:${i}" viewBox="${MONO.viewBox}" aria-hidden="true" focusable="false"><path d="${MONO.J}"/><path d="${MONO.C}"/></svg>`;
  const front = `<svg class="m3d-layer m3d-front" style="--i:${M3D_LAYERS - 1}" viewBox="${MONO.viewBox}" aria-hidden="true" focusable="false"><defs>${goldGradient('m3dg')}</defs><path fill="url(#m3dg)" d="${MONO.J}"/><path fill="url(#m3dg)" d="${MONO.C}"/></svg>`;
  return `<div class="m3d" data-m3d>
  <div class="m3d-floor" aria-hidden="true"></div>
  <div class="m3d-scene"><div class="m3d-obj">${Array.from({ length: M3D_LAYERS - 1 }, (_, i) => layer(i)).join('')}${front}</div></div>
  <ol class="m3d-modes" aria-label="Modelling stages"><li data-mode="0">Wireframe</li><li data-mode="1">Solid</li><li data-mode="2">Render</li></ol>
</div>`;
}

export const crafts = {
  'logo-creation': logoCreation,
  'logo-animations': logoAnimations,
  'vector-creation': vectorCreation,
  'vector-animation': vectorAnimation,
  'photo-enhancement': photoEnhancement,
  'photo-montage': photoMontage,
  'video-editing': videoEditing,
  'drone-mastershots': droneMastershots,
  '3d-modelling': modelling,
};
