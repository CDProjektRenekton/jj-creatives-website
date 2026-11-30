// Cover art for the portfolio, drawn as SVG so it is sharp at any size and weighs almost nothing.
// Every cover is composed on the studio's black-and-gold ground.
import { MONO, goldGradient } from './monogram.js';

let n = 0;
const uid = (p) => `${p}${++n}`;
const wrap = (vb, inner, label) => `<svg class="cover-svg" viewBox="${vb}" role="img" aria-label="${label}" preserveAspectRatio="xMidYMid slice">${inner}</svg>`;
const seeded = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export const covers = {
  // The JC monogram on its construction grid
  monogram() {
    const g = uid('cg');
    const [jx, jy] = MONO.jCentre, [cx, cy] = MONO.cCentre;
    return wrap('-260 -200 1550 1390', `<defs>${goldGradient(g)}</defs><rect x="-260" y="-200" width="1550" height="1390" fill="#0d0c0a"/>
<g fill="none" stroke="#c9a65a" stroke-opacity=".38" stroke-width="2.5">
<circle cx="${jx}" cy="${jy}" r="${MONO.R}"/><circle cx="${jx}" cy="${jy}" r="${MONO.r}"/><circle cx="${cx}" cy="${cy}" r="${MONO.R}"/><circle cx="${cx}" cy="${cy}" r="${MONO.r}"/>
<path d="M-260 550H1290M-260 697H1290M-260 0H1290M-260 148H1290M587 -200V1190M734 -200V1190M660.5 -200V1190M367 -200V1190" stroke-dasharray="10 12"/></g>
<g fill="url(#${g})"><path d="${MONO.J}"/><path d="${MONO.C}"/></g>`, 'The JC monogram drawn over its construction circles and grid');
  },

  // Kapehan Roastery — concept coffee bag
  kapehan() {
    const g = uid('kg');
    return wrap('0 0 800 1000', `<defs>${goldGradient(g, { x2: 800 })}<radialGradient id="${g}r" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="#2a2016"/><stop offset="1" stop-color="#0d0b09"/></radialGradient></defs>
<rect width="800" height="1000" fill="url(#${g}r)"/>
<path d="M250 230 L550 230 L585 300 L585 830 Q585 860 555 860 L245 860 Q215 860 215 830 L215 300 Z" fill="#1b1611" stroke="url(#${g})" stroke-width="3"/>
<path d="M250 230 L280 190 L520 190 L550 230" fill="none" stroke="url(#${g})" stroke-width="3"/>
<circle cx="400" cy="470" r="112" fill="none" stroke="url(#${g})" stroke-width="5"/><circle cx="400" cy="470" r="92" fill="none" stroke="url(#${g})" stroke-width="1.5"/>
<ellipse cx="400" cy="470" rx="34" ry="50" transform="rotate(28 400 470)" fill="url(#${g})"/><path d="M386 430 Q408 470 392 512" stroke="#1b1611" stroke-width="6" fill="none" transform="rotate(28 400 470)"/>
<text x="400" y="650" text-anchor="middle" fill="url(#${g})" font-family="Bebas Neue, Impact, sans-serif" font-size="78" letter-spacing="6">KAPEHAN</text>
<text x="400" y="692" text-anchor="middle" fill="#cdb98a" font-family="Archivo, sans-serif" font-size="20" letter-spacing="8">ROASTERY · BATANGAS BLEND</text>
<path d="M300 740H500" stroke="url(#${g})" stroke-width="2"/>`, 'Concept: Kapehan Roastery coffee bag with a gold bean seal');
  },

  // Tala Night Market — concept poster
  tala() {
    const g = uid('tg');
    const rays = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, r1 = i % 2 ? 120 : 90, r2 = i % 2 ? 380 : 470; return `M${400 + Math.cos(a) * r1} ${400 + Math.sin(a) * r1}L${400 + Math.cos(a) * r2} ${400 + Math.sin(a) * r2}`; }).join('');
    return wrap('0 0 800 1000', `<defs>${goldGradient(g, { x2: 800 })}</defs><rect width="800" height="1000" fill="#0c0b09"/>
<path d="${rays}" stroke="url(#${g})" stroke-width="3" opacity=".55"/>
<path d="M400 250 L430 370 L550 400 L430 430 L400 550 L370 430 L250 400 L370 370Z" fill="url(#${g})"/>
<text x="400" y="760" text-anchor="middle" fill="#f3eee2" font-family="Bebas Neue, Impact, sans-serif" font-size="150" letter-spacing="4">TALA</text>
<text x="400" y="826" text-anchor="middle" fill="url(#${g})" font-family="Bebas Neue, Impact, sans-serif" font-size="56" letter-spacing="14">NIGHT MARKET</text>
<text x="400" y="900" text-anchor="middle" fill="#a39b8c" font-family="Archivo, sans-serif" font-size="20" letter-spacing="6">FRIDAYS · 6 PM UNTIL LATE</text>`, 'Concept: Tala Night Market poster, a gold eight-point star over radiating rays');
  },

  // Isla — concept aerial teaser (contour lines from above)
  isla() {
    const g = uid('ig');
    const rnd = seeded(7);
    let contours = '';
    for (let k = 0; k < 11; k++) {
      const r = 60 + k * 34, pts = [];
      for (let i = 0; i <= 48; i++) { const a = (i / 48) * Math.PI * 2, w = r * (1 + 0.16 * Math.sin(a * 3 + k * 0.4) + 0.06 * Math.sin(a * 7 + k)) ; pts.push(`${(460 + Math.cos(a) * w * 1.15).toFixed(1)} ${(430 + Math.sin(a) * w * 0.82).toFixed(1)}`); }
      contours += `<path d="M${pts.join('L')}Z" fill="none" stroke="url(#${g})" stroke-width="${k < 3 ? 2.6 : 1.6}" opacity="${(1 - k * 0.07).toFixed(2)}"/>`;
    }
    const dots = Array.from({ length: 50 }, () => `<circle cx="${(rnd() * 1000).toFixed(0)}" cy="${(rnd() * 900).toFixed(0)}" r="1.4" fill="#c9a65a" opacity=".35"/>`).join('');
    return wrap('0 0 1000 900', `<defs>${goldGradient(g, { x2: 1000 })}</defs><rect width="1000" height="900" fill="#0a0b0c"/>${dots}${contours}
<path d="M40 40h70M40 40v70M960 40h-70M960 40v70M40 860h70M40 860v-70M960 860h-70M960 860v-70" stroke="#f3eee2" stroke-width="3" fill="none"/>
<path d="M500 410v40M480 430h40" stroke="#f3eee2" stroke-width="2"/>
<text x="60" y="830" fill="#f3eee2" font-family="Archivo, sans-serif" font-size="22" letter-spacing="3">ALT 120 M · GIMBAL −90°</text>
<text x="940" y="830" text-anchor="end" fill="url(#${g})" font-family="Bebas Neue, Impact, sans-serif" font-size="56" letter-spacing="4">ISLA</text>`, 'Concept: Isla aerial teaser, island contour lines seen from a drone camera');
  },

  // Bayani Audio — concept 3D product (wireframe to solid speaker)
  bayani() {
    const g = uid('bg');
    const rings = Array.from({ length: 9 }, (_, i) => `<ellipse cx="400" cy="${300 + i * 55}" rx="190" ry="46" fill="none" stroke="#c9a65a" stroke-opacity="${0.25 + (i === 0 ? 0.5 : 0)}" stroke-width="2"/>`).join('');
    const meridians = Array.from({ length: 7 }, (_, i) => { const x = 210 + i * (380 / 6); return `<path d="M${x} ${300 + Math.sqrt(Math.max(0, 1 - ((x - 400) / 190) ** 2)) * 46}V${740 + Math.sqrt(Math.max(0, 1 - ((x - 400) / 190) ** 2)) * 46}" stroke="#c9a65a" stroke-opacity=".3" stroke-width="2"/>`; }).join('');
    return wrap('0 0 800 1000', `<defs>${goldGradient(g, { x1: 210, x2: 590 })}<clipPath id="${g}c"><rect x="400" y="0" width="400" height="1000"/></clipPath></defs><rect width="800" height="1000" fill="#0c0b0a"/>
<path d="M60 880 L740 880 M120 920 L680 920 M200 960 L600 960" stroke="#c9a65a" stroke-opacity=".25" stroke-width="2"/>
${rings}${meridians}
<g clip-path="url(#${g}c)"><path d="M210 300 L210 740 A190 46 0 0 0 590 740 L590 300 Z" fill="url(#${g})"/><ellipse cx="400" cy="300" rx="190" ry="46" fill="#f9f1b3"/><circle cx="400" cy="520" r="96" fill="#2a2116"/><circle cx="400" cy="520" r="64" fill="#15110c"/><circle cx="400" cy="520" r="20" fill="#bb8c3e"/></g>
<path d="M400 230V820" stroke="#f3eee2" stroke-dasharray="6 8" stroke-width="2"/>
<text x="60" y="110" fill="#f3eee2" font-family="Bebas Neue, Impact, sans-serif" font-size="64" letter-spacing="4">BAYANI AUDIO</text>
<text x="60" y="148" fill="#a39b8c" font-family="Archivo, sans-serif" font-size="20" letter-spacing="4">WIREFRAME · SOLID</text>`, 'Concept: Bayani Audio speaker, left half wireframe and right half rendered in gold');
  },

  // Sili — concept vector mascot
  sili() {
    const g = uid('sg');
    return wrap('0 0 800 1000', `<defs>${goldGradient(g, { x2: 800 })}<linearGradient id="${g}r" x1="0" x2="1"><stop offset="0" stop-color="#b8321f"/><stop offset="1" stop-color="#7d1d12"/></linearGradient></defs><rect width="800" height="1000" fill="#0d0b0a"/>
<circle cx="400" cy="520" r="300" fill="none" stroke="url(#${g})" stroke-width="2" stroke-dasharray="4 10"/>
<path d="M330 300 C250 380 250 560 330 700 C380 790 470 820 520 780 C560 745 500 700 470 640 C420 540 440 400 470 330 C490 280 400 250 330 300Z" fill="url(#${g}r)" stroke="#1a0f0a" stroke-width="8" stroke-linejoin="round"/>
<path d="M400 290 C395 240 420 205 470 195" fill="none" stroke="#5f7d2e" stroke-width="22" stroke-linecap="round"/>
<path d="M340 300 C370 270 430 270 460 300 C430 320 370 322 340 300Z" fill="#6f8f34" stroke="#1a0f0a" stroke-width="6"/>
<ellipse cx="350" cy="470" rx="22" ry="30" fill="#fff8ec"/><ellipse cx="420" cy="460" rx="22" ry="30" fill="#fff8ec"/><circle cx="356" cy="478" r="11" fill="#140c08"/><circle cx="426" cy="468" r="11" fill="#140c08"/>
<path d="M350 548 Q388 590 432 540" fill="none" stroke="#140c08" stroke-width="9" stroke-linecap="round"/>
<path d="M315 380 C305 420 305 470 312 510" stroke="#fff" stroke-opacity=".35" stroke-width="12" stroke-linecap="round" fill="none"/>
<text x="400" y="930" text-anchor="middle" fill="url(#${g})" font-family="Bebas Neue, Impact, sans-serif" font-size="64" letter-spacing="8">SILI</text>`, 'Concept: Sili, a cartoon chili pepper mascot drawn in vector');
  },

  // Graduation montage — concept (uses the service photographs)
  montage() {
    const g = uid('mg');
    const imgs = ['photo-montage', 'video-editing', 'vector-animation', 'logo-animations', 'drone-mastershots', '3d-modelling'];
    const cells = [[40, 40, 340, 440, -3], [400, 80, 360, 300, 2], [420, 400, 330, 480, -1.5], [60, 500, 330, 380, 2.5]];
    return wrap('0 0 800 1000', `<defs>${goldGradient(g, { x2: 800 })}</defs><rect width="800" height="1000" fill="#0c0b0a"/>
${cells.map(([x, y, w, h, r], i) => `<g transform="rotate(${r} ${x + w / 2} ${y + h / 2})"><rect x="${x - 10}" y="${y - 10}" width="${w + 20}" height="${h + 20}" fill="#f3eee2"/><image href="/assets/img/services/${imgs[i]}.webp" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/></g>`).join('')}
<rect x="250" y="890" width="300" height="70" fill="#0c0b0a" stroke="url(#${g})" stroke-width="3"/>
<text x="400" y="940" text-anchor="middle" fill="url(#${g})" font-family="Bebas Neue, Impact, sans-serif" font-size="44" letter-spacing="8">CLASS OF ’26</text>`, 'Concept: a graduation photo montage, four framed photographs collaged at angles');
  },

  // Photo restoration — concept, split before/after
  restore() {
    const g = uid('rg');
    return wrap('0 0 800 1000', `<defs>${goldGradient(g, { x2: 800 })}<filter id="${g}f"><feColorMatrix type="matrix" values=".5 .45 .2 0 .06  .42 .42 .18 0 .04  .3 .3 .16 0 .02  0 0 0 1 0"/><feGaussianBlur stdDeviation="1.6"/></filter><clipPath id="${g}l"><rect width="400" height="1000"/></clipPath><clipPath id="${g}rr"><rect x="400" width="400" height="1000"/></clipPath></defs>
<rect width="800" height="1000" fill="#0c0b0a"/>
<image href="/assets/img/services/still-life.webp" width="800" height="1000" preserveAspectRatio="xMidYMid slice" filter="url(#${g}f)" clip-path="url(#${g}l)"/>
<image href="/assets/img/services/still-life.webp" width="800" height="1000" preserveAspectRatio="xMidYMid slice" clip-path="url(#${g}rr)"/>
<path d="M400 0V1000" stroke="url(#${g})" stroke-width="5"/><circle cx="400" cy="500" r="30" fill="#0c0b0a" stroke="url(#${g})" stroke-width="4"/><path d="M388 488l-12 12 12 12M412 488l12 12-12 12" stroke="#f3eee2" stroke-width="4" fill="none"/>
<text x="40" y="960" fill="#f3eee2" font-family="Archivo, sans-serif" font-size="22" letter-spacing="4">BEFORE</text><text x="760" y="960" text-anchor="end" fill="#f3eee2" font-family="Archivo, sans-serif" font-size="22" letter-spacing="4">AFTER</text>`, 'Concept: a photograph split down the middle, faded and soft on the left, corrected on the right');
  },

  // Services pubmat — a layout diagram of the publication (its photographs are not reproduced)
  pubmat() {
    const g = uid('pg');
    const names = ['LOGO ANIMATIONS', 'VECTOR ANIMATION', 'VIDEO EDITING', '3D MODELLING', 'DRONE MASTERSHOTS', 'PHOTO MONTAGE', 'PHOTO ENHANCEMENT', 'LOGO CREATION', 'VECTOR CREATION'];
    const cell = (x, y, i) => `<g transform="translate(${x} ${y})"><rect width="150" height="250" fill="#15120e" stroke="#3a2f1d" stroke-width="2"/><path d="M20 210L60 150L90 185L115 140L130 210Z" fill="#2a2216"/><circle cx="105" cy="70" r="18" fill="#3a2f1d"/><text x="75" y="282" text-anchor="middle" fill="#f3eee2" font-family="Bebas Neue, Impact, sans-serif" font-size="19" letter-spacing="1">${names[i]}</text><rect x="25" y="294" width="100" height="4" fill="#5a4a30"/></g>`;
    const row1 = [0, 1, 2, 3, 4].map((i) => cell(60 + i * 176, 250, i)).join('');
    const row2 = [5, 6, 7, 8].map((i) => cell(148 + (i - 5) * 176, 590, i)).join('');
    return wrap('0 0 1000 1000', `<defs>${goldGradient(g, { x2: 1000 })}</defs><rect width="1000" height="1000" fill="#1b1b1c"/>
<path d="M40 110H430M570 110H960V950H300M40 110V900" stroke="url(#${g})" stroke-width="4" fill="none"/>
<path d="M0 1000L120 840" stroke="url(#${g})" stroke-width="6"/>
<g transform="translate(452 50) scale(.094)" fill="url(#${g})"><path d="${MONO.J}"/><path d="${MONO.C}"/></g>
<text x="60" y="205" fill="#f3eee2" font-family="Bebas Neue, Impact, sans-serif" font-size="64">OUR SERVICES:</text>
<text x="940" y="170" text-anchor="end" fill="#e9c976" font-family="Bebas Neue, Impact, sans-serif" font-size="30">0939-649-1633 (VIBER READY)</text>
${row1}${row2}`, 'Layout diagram of the services pubmat: a broken gold frame, the monogram at the top, nine service panels in a row of five over a row of four');
  },

  // This website
  website() {
    const g = uid('wg');
    return wrap('0 0 1000 800', `<defs>${goldGradient(g, { x2: 1000 })}</defs><rect width="1000" height="800" fill="#0b0a08"/>
<path d="M60 70H420M580 70H940V730H230M60 70V640" stroke="url(#${g})" stroke-width="3" fill="none"/>
<path d="M0 800L170 560" stroke="url(#${g})" stroke-width="6" opacity=".7"/>
<g transform="translate(445 25) scale(.13)" fill="url(#${g})"><path d="${MONO.J}"/><path d="${MONO.C}"/></g>
<text x="100" y="470" fill="#f3eee2" font-family="Bebas Neue, Impact, sans-serif" font-size="150" letter-spacing="1">FROM LOGO SKETCH</text>
<text x="100" y="610" fill="#f3eee2" font-family="Bebas Neue, Impact, sans-serif" font-size="150" letter-spacing="1">TO DRONE SHOT</text>`, 'The JJ Creatives website hero: the broken gold frame, the monogram and the headline');
  },
};
