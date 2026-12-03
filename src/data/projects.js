// The studio's own pieces: its identity, its pubmat and this website. They appear on Work under "Studio".
// Client work lives in portfolio.js.
// cover: a key from src/covers.js, or { img: '/assets/img/…' }.

export const categories = ['Branding', 'Print', 'Motion', 'Video', 'Aerial', 'Photo', 'Illustration', '3D', 'Digital'];

export const projects = [
  {
    slug: 'jc-monogram',
    title: 'The JC Monogram',
    client: 'JJ Creatives',
    categories: ['Branding'],
    summary: 'An interlaced J and C cut from one shared ring, finished in a champagne-to-bronze gold.',
    cover: 'monogram',
    caseStudy: 'jc-monogram',
    size: 'wide',
  },
  {
    slug: 'services-pubmat',
    title: 'Services Pubmat',
    client: 'JJ Creatives',
    categories: ['Print', 'Digital'],
    summary: 'Nine services on one publication material, framed by a broken gold rule.',
    cover: 'pubmat',
    caseStudy: 'services-pubmat',
    size: 'tall',
  },







  {
    slug: 'this-website',
    title: 'This Website',
    client: 'JJ Creatives',
    categories: ['Digital', 'Motion'],
    summary: 'A scroll-driven site where each service performs its own craft.',
    cover: 'website',
    size: 'wide',
  },
];
