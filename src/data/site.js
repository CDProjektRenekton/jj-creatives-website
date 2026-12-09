// Studio facts. The editable values (name, contact details, socials…) live in src/content/site.json, which the
// admin (/admin/ → Site & contact) edits; this file adds the production URL and the menus.
import facts from '../content/site.json' with { type: 'json' };

const productionUrl = process.env.SITE_URL
  || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://jj-creatives-website.vercel.app');

export const site = {
  ...facts,
  url: productionUrl.replace(/\/$/, ''),
  // social links with no URL are not shown
  socials: facts.socials || [],
};
export const nav = [
  { href: '/work/', label: 'Work' },
  { href: '/services/', label: 'Services' },
  { href: '/process/', label: 'Process' },
  { href: '/pricing/', label: 'Pricing' },
  { href: '/about/', label: 'About' },
  { href: '/contact/', label: 'Contact' },
];

// The full index shown in the menu overlay and footer.
export const index = [
  { href: '/', label: 'Home' },
  { href: '/work/', label: 'Work' },
  { href: '/case-studies/', label: 'Case Studies' },
  { href: '/services/', label: 'Services' },
  { href: '/process/', label: 'Process' },
  { href: '/pricing/', label: 'Pricing' },
  { href: '/testimonials/', label: 'Testimonials' },
  { href: '/journal/', label: 'Journal' },
  { href: '/resources/', label: 'Resources' },
  { href: '/about/', label: 'About' },
  { href: '/contact/', label: 'Contact' },
];
