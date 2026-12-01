import { site, nav, index } from './data/site.js';
import { monogram } from './monogram.js';

export const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const year = new Date().getFullYear();
const GSAP = 'https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js';
const LENIS = 'https://cdn.jsdelivr.net/npm/lenis@1.3.26/dist/lenis.min.js';

const telHref = `tel:${site.phoneIntl}`;
const viberHref = `viber://chat?number=${encodeURIComponent(site.phoneIntl)}`;
export const contact = { telHref, viberHref, mailHref: `mailto:${site.email}` };

/** The gold gate: the broken frame from the pubmat, re-used as the camera gate of every opening shot. */
export const gate = (cls = '') => `<div class="gate ${cls}" aria-hidden="true"><i class="g-tl"></i><i class="g-tr"></i><i class="g-r"></i><i class="g-b"></i><i class="g-l"></i><i class="g-streak"></i></div>`;

/** Split display text into masked lines: "FROM LOGO|SKETCH" → two lines. */
export const lines = (text, cls = 'line') => text.split('|').map((t) => `<span class="${cls}"><span>${esc(t)}</span></span>`).join('');

function header(path) {
  const link = (n) => {
    const current = n.href === '/' ? path === '/' : path.startsWith(n.href);
    return `<li><a href="${n.href}"${current ? ' aria-current="page"' : ''}>${n.label}</a></li>`;
  };
  return `
<a class="skip" href="#content">Skip to content</a>
<header class="masthead" data-masthead>
  <a class="brand" href="/" aria-label="${site.name}, home">${monogram({ cls: 'brand-mark' })}<span class="brand-word">JJ Creatives</span></a>
  <nav class="primary" aria-label="Primary"><ul>${nav.filter((n) => n.href !== '/contact/').map(link).join('')}</ul></nav>
  <a class="btn btn-gold btn-sm masthead-cta" href="/contact/">Start a project</a>
  <button class="menu-btn" type="button" aria-haspopup="dialog" aria-controls="menu" data-menu-open><span>Menu</span><i aria-hidden="true"></i></button>
</header>
<dialog id="menu" class="menu" aria-label="Site menu">
  <div class="menu-inner">
    <button class="menu-close" type="button" data-menu-close>Close</button>
    <nav aria-label="Site index"><ol class="menu-list">${index.map((n, i) => `<li style="--i:${i}"><a href="${n.href}"${(n.href === '/' ? path === '/' : path.startsWith(n.href)) ? ' aria-current="page"' : ''}>${n.label}</a></li>`).join('')}</ol></nav>
    <div class="menu-contact">
      <a href="${contact.mailHref}">${site.email}</a>
      <a href="${viberHref}">Viber ${site.phone}</a>
      <span>${site.country} · ${site.tzLabel}</span>
    </div>
  </div>
</dialog>`;
}

function footer() {
  const socials = site.socials.filter((s) => s.url);
  return `
<footer class="footer" data-footer>
  <div class="footer-cta">
    <p class="footer-ask">Have something that needs to look this good?</p>
    <a class="footer-big" href="/contact/"><span>Start a project</span></a>
  </div>
  <div class="footer-grid">
    <div class="footer-contact">
      <a href="${contact.mailHref}">${site.email}</a>
      <a href="${telHref}">${site.phone}</a>
      <a href="${viberHref}">Message on Viber</a>
      <p>${site.country} · ${site.tzLabel}</p>
      ${socials.length ? `<p class="footer-social">${socials.map((s) => `<a href="${esc(s.url)}" rel="me noopener">${esc(s.label)}</a>`).join('')}</p>` : ''}
    </div>
    <nav class="footer-nav" aria-label="Footer">
      <ul>${index.slice(1, 6).map((n) => `<li><a href="${n.href}">${n.label}</a></li>`).join('')}</ul>
      <ul>${index.slice(6).map((n) => `<li><a href="${n.href}">${n.label}</a></li>`).join('')}</ul>
    </nav>
    <a class="footer-mark" href="/" aria-label="${site.name}, home">${monogram()}</a>
  </div>
  <div class="footer-base">
    <span>© ${year} ${site.name}</span>
    <span>Logo, motion, film, image and 3D</span>
    <a href="#content" data-to-top>Back to top</a>
  </div>
</footer>`;
}

function orgJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: site.name,
    url: site.url + '/',
    logo: site.url + '/assets/img/jj-monogram.png',
    image: site.url + '/assets/img/og.jpg',
    email: site.email,
    telephone: site.phoneIntl,
    founder: { '@type': 'Person', name: site.owner },
    address: { '@type': 'PostalAddress', addressCountry: 'PH' },
    areaServed: 'PH',
    description: site.description,
  };
}

/**
 * A full HTML document.
 * @param {object} o
 * @param {string} o.path       canonical path, e.g. '/services/'
 * @param {string} o.title      <title> (site name is appended)
 * @param {string} o.description meta description
 * @param {string} o.body       page markup inside <main>
 * @param {string} o.script     page module under /assets/js/pages/
 * @param {string} [o.bodyClass]
 * @param {string} [o.before]   markup placed before the masthead, outside <main> (a splash, for instance)
 * @param {object[]} [o.jsonLd] extra structured data
 * @param {string} [o.ogImage]
 * @param {string} [o.ogType]
 */
export function page(o) {
  const title = o.path === '/' ? `${site.name} — Logo, motion, film and 3D studio` : `${o.title} — ${site.name}`;
  const canonical = site.url + o.path;
  const og = site.url + (o.ogImage || '/assets/img/og.jpg');
  const ld = [orgJsonLd(), ...(o.jsonLd || [])];
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(o.description)}">
<link rel="canonical" href="${canonical}">
<meta name="theme-color" content="#0b0a08">
<meta name="color-scheme" content="dark">
<meta property="og:type" content="${o.ogType || 'website'}">
<meta property="og:site_name" content="${site.name}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(o.description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:ital,wdth,wght@0,62..125,300..800;1,100,400&family=Bebas+Neue&display=swap">
<link rel="stylesheet" href="/assets/kit/reel.css">
<link rel="stylesheet" href="/assets/css/main.css">
<script>(function(d){d.classList.add('js');try{if(sessionStorage.getItem('jj-cut')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){d.classList.add('arriving');sessionStorage.removeItem('jj-cut');setTimeout(function(){d.classList.remove('arriving')},2600)}}catch(e){}})(document.documentElement)</script>
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.min.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.186.1/examples/jsm/"}}</script>
<script type="application/ld+json">${JSON.stringify(ld.length === 1 ? ld[0] : ld)}</script>
</head>
<body class="${o.bodyClass || ''}">
<div class="curtain" aria-hidden="true"></div>
${o.before || ''}${header(o.path)}
<main id="content" tabindex="-1">
${o.body}
</main>
${footer()}
<script src="${GSAP}"></script>
<script src="${LENIS}"></script>
<script type="module" src="/assets/js/pages/${o.script || 'basic'}.js"></script>
</body>
</html>
`;
}

/** Standard opening shot for inner pages: the gate, a breadcrumb, a slit-scan display title, a lede. */
export function titleCard({ crumb, title, lede, extra = '', cls = '', length = 135, backdrop = '' }) {
  return `
<section class="title-card ${cls}" data-scene="title" data-still="0.15" style="--length: ${length}">
  <div class="frame">
    ${backdrop ? `<div class="title-backdrop" aria-hidden="true"><img src="/assets/img/pages/${backdrop}.webp" alt="" width="1920" height="1080" fetchpriority="high"></div>` : ''}
    ${gate()}
    <div class="title-copy">
      ${crumb ? `<nav class="crumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">${esc(crumb)}</span></nav>` : ''}
      <h1 class="display" data-slit>${lines(title)}</h1>
      ${lede ? `<p class="lede">${lede}</p>` : ''}
      ${extra}
    </div>
  </div>
</section>`;
}
