// Cover art for the portfolio, drawn as SVG so it is sharp at any size and weighs almost nothing.
// Every cover is composed on the studio's black-and-gold ground.
import { MONO, goldGradient } from './monogram.js';

let n = 0;
const uid = (p) => `${p}${++n}`;
const wrap = (vb, inner, label) => `<svg class="cover-svg" viewBox="${vb}" role="img" aria-label="${label}" preserveAspectRatio="xMidYMid slice">${inner}</svg>`;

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
