// Studio facts. Contact details are taken from the JJ Creatives services pubmat.
// Edit this file to change contact info site-wide.

const productionUrl = process.env.SITE_URL
  || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://jj-creatives-website.vercel.app');

export const site = {
  name: 'JJ Creatives',
  owner: 'Jaztin Junio',
  url: productionUrl.replace(/\/$/, ''),
  email: 'jaztin.juniocreatives@gmail.com',
  phone: '0939-649-1633',
  phoneIntl: '+639396491633',
  viber: true,
  country: 'Philippines',
  timezone: 'Asia/Manila',
  tzLabel: 'PHT · UTC+8',
  description:
    'JJ Creatives is a Philippine creative studio for logo creation, logo animation, vector art and animation, photo enhancement and montage, video editing, drone mastershots and 3D modelling.',
  // Add social links here; empty entries are not shown. Example: { label: 'Facebook', url: 'https://facebook.com/…' }
  socials: [],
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
