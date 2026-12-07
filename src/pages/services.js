import { page, titleCard, esc, lines } from '../layout.js';
import { site } from '../data/site.js';
import { services } from '../data/services.js';
import { rates, fmt } from '../data/pricing.js';
import { crafts, logoKeys } from '../crafts.js';
import { ctaBand } from './shared.js';

// How each service cuts in from the one before it. The two "match" cuts carry the same subject across:
// the constructed logo becomes the animated logo; the drawn camera becomes the moving camera.
const CUTS = {
  'logo-creation': { cut: 'wipe-up', len: 50 },
  'logo-animations': { cut: 'match', len: 1 },
  'vector-creation': { cut: 'diagonal', len: 55 },
  'vector-animation': { cut: 'match', len: 1 },
  'photo-enhancement': { cut: 'iris', len: 60 },
  'photo-montage': { cut: 'wipe-left', len: 50 },
  'video-editing': { cut: 'wipe-left', len: 50 },
  'drone-mastershots': { cut: 'dissolve', len: 60 },
  '3d-modelling': { cut: 'hard', len: 1 },
};

function serviceScene(s, i) {
  const { cut, len } = CUTS[s.slug];
  const rate = rates[s.slug];
  const keys = s.slug === 'logo-animations' ? logoKeys() : '';
  return `
<section class="svc svc-${s.slug}" id="${s.slug}" data-scene="${s.slug}" data-cut data-cut-type="${cut}" data-still="1" style="--cut: ${len}">
  <div class="frame">
    <div class="svc-ambient" aria-hidden="true" style="--img: url('/assets/img/services/ambient/${s.slug}.webp')"></div>
    <div class="svc-copy">
      <p class="svc-num"><span>${String(i + 1).padStart(2, '0')} / ${String(services.length).padStart(2, '0')}</span><span>${s.group}</span></p>
      <h2 class="svc-title" data-slit>${lines(s.title.replace(' ', '|'))}</h2>
      <p class="svc-line">${esc(s.line)}</p>
      <p class="svc-who"><b>For</b> ${esc(s.who)}</p>
      <div class="actions">
        <a class="btn btn-gold btn-sm" href="/contact/?service=${s.slug}">Book ${esc(s.title.toLowerCase())}</a>
        <a class="link-arrow" href="/pricing/?services=${s.slug}#rates">From ${fmt(rate.from)}</a>
      </div>
      ${keys}
    </div>
    <div class="svc-stage" data-craft="${s.slug}">${crafts[s.slug]()}</div>
  </div>
</section>`;
}

export function servicesPage() {
  const jump = `<nav class="jump" aria-label="Jump to a service"><ol>${services.map((s) => `<li><a href="#${s.slug}">${s.title}</a></li>`).join('')}</ol></nav>`;
  const body = `
${titleCard({
  crumb: 'Services',
  title: 'Watch the work|being made',
  lede: 'Scroll, and each of the nine services performs its own craft: the logo is constructed and then animated, the cartoon is drawn and then moves, the photo is enhanced, the edit is cut, the drone climbs and the model turns.',
  extra: jump,
  cls: 'services-title',
  length: 215,
})}
${services.map(serviceScene).join('')}

<section class="sheet" id="service-sheet" data-scene="sheet" data-flow>
  <div class="frame wrap">
    <h2 class="display-2">The service sheet</h2>
    <p class="sheet-intro">Everything on the reel, in one list: who each service is for, what you receive and where prices start. Every quote is fixed before work begins.</p>
    <div class="sheet-list">
      ${services.map((s) => `<article class="sheet-item" id="sheet-${s.slug}">
        <img src="/assets/img/services/${s.slug}.webp" alt="" width="1200" height="1200" loading="lazy">
        <div class="sheet-body">
          <h3>${s.title}</h3>
          <p class="sheet-line">${s.line}</p>
          <p><b>For</b> ${s.who}</p>
          <ul>${s.deliverables.map((d) => `<li>${d}</li>`).join('')}</ul>
        </div>
        <div class="sheet-price"><span>From</span><b>${fmt(rates[s.slug].from)}</b><span>${rates[s.slug].unit}</span><a class="link-arrow" href="/contact/?service=${s.slug}">Book</a></div>
      </article>`).join('')}
    </div>
  </div>
</section>
${ctaBand('Not sure which service you need?', `Describe the result you want. Many projects combine two or three crafts — a logo and its animation, a shoot and its edit — and are quoted as one.`)}`;

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'JJ Creatives services',
    itemListElement: services.map((s, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'Service',
        name: s.title,
        description: s.line,
        provider: { '@type': 'ProfessionalService', name: site.name },
        offers: { '@type': 'Offer', priceCurrency: 'PHP', price: rates[s.slug].from, description: `From ${fmt(rates[s.slug].from)} ${rates[s.slug].unit}` },
      },
    })),
  };

  return page({
    path: '/services/',
    title: 'Services',
    description: 'Logo creation, logo animations, vector creation and animation, photo enhancement, photo montage, video editing, drone mastershots and 3D modelling — each shown in motion.',
    body,
    script: 'services',
    bodyClass: 'page-services',
    jsonLd: [ld],
  });
}
