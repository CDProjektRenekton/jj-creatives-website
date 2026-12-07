// ⚠️ STARTING RATES AND POLICIES BELOW ARE EDITABLE DEFAULTS — CONFIRM THEM BEFORE SHARING THE SITE.
// They were set as reasonable Philippine-market starting points, not taken from JJ Creatives' own rate card.

export const currency = '₱';

export const packages = [
  {
    name: 'Mark',
    for: 'For a new business that needs its logo done properly, once.',
    from: 6500,
    turnaround: 'About 7–10 working days',
    includes: [
      'Logo Creation: three concepts, two revision rounds',
      'Full-colour, one-colour and reversed versions',
      'Vector and web files',
      'Mini usage guide',
    ],
  },
  {
    name: 'Signature',
    featured: true,
    for: 'For a brand launching on social media and screens.',
    from: 14500,
    turnaround: 'About 2–3 weeks',
    includes: [
      'Everything in Mark',
      'Logo Animation, 5–8 seconds, in 16:9, 9:16 and 1:1',
      'Up to three vector icons or a simple mascot',
      'Two social post templates',
    ],
  },
  {
    name: 'Feature',
    for: 'For an event, resort or launch that needs to be filmed.',
    from: 28000,
    turnaround: 'About 2–4 weeks',
    includes: [
      'Drone Mastershots: one location, half a day',
      'Edited highlight film, 60–90 seconds',
      'Colour grade, titles and licensed music',
      'Animated logo ending',
    ],
  },
];

// À la carte starting rates, keyed by service slug.
export const rates = {
  'logo-creation': { from: 4500, unit: 'per logo' },
  'logo-animations': { from: 3000, unit: 'per animation' },
  'vector-creation': { from: 1500, unit: 'per illustration' },
  'vector-animation': { from: 4000, unit: 'per 15 seconds' },
  'photo-enhancement': { from: 300, unit: 'per photo' },
  'photo-montage': { from: 1500, unit: 'per montage' },
  'video-editing': { from: 3500, unit: 'per video up to 3 minutes' },
  'drone-mastershots': { from: 6000, unit: 'per session' },
  '3d-modelling': { from: 5000, unit: 'per model' },
};

// The planner's rush option and the deposit that books a slot, both in percent.
export const rushPct = 30;
export const depositPct = 50;

export const budgetNotes = [
  { title: 'A fixed quote first', text: 'Every project starts with a written scope and a quote. Work begins only when you approve it.' },
  { title: 'Deposit books the slot', text: `A ${depositPct}% down payment reserves your dates. The balance is settled before final files are released.` },
  { title: 'Two revision rounds included', text: 'Each package includes two rounds of changes. Anything beyond that is quoted before it is done.' },
  { title: 'Rush work', text: `Need it in under 72 hours? Rush jobs are possible when the schedule allows, with a ${rushPct}% rush fee.` },
  { title: 'Travel for shoots', text: 'Drone and on-site work outside the area includes travel and lodging at cost, agreed up front.' },
  { title: 'Not sure what you need?', text: 'Send your budget range and goal. You will get the best option that fits it, or an honest no.' },
];

export const fmt = (n) => `${currency}${n.toLocaleString('en-PH')}`;
