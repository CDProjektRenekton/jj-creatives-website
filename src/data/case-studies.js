// Deep-dive pages for the studio's own material (the logo file and the pubmat). The logo case studies for
// client work are in logo-cases.js.

export const caseStudies = [
  {
    slug: 'jc-monogram',
    title: 'The JC Monogram',
    client: 'JJ Creatives',
    services: ['Logo Creation'],
    cover: 'monogram',
    lede: 'One ring, two letters, a single weight of gold: the studio mark that heads the pubmat and this website.',
    brief:
      'The mark had to stay legible as a small watermark in the corner of a video, hold the top of a publication material, and still work in one colour on a sticker or a receipt.',
    research:
      'Interlaced monograms are an old device for joining initials, from jewellery to hotel silver. Their weakness is detail: hairlines and serifs vanish at small sizes. So the direction was a monogram of thick, equal strokes and plain geometry, with no part thinner than the stroke itself.',
    process: [
      { title: 'One ring for both letters', text: 'The J’s bowl and the C are cut from the same ring: outer radius 367 units, inner radius 220. The resulting stroke, 147 units, is also the height of the J’s top bar, so every part of the mark carries the same weight.', figure: 'rings' },
      { title: 'Locked to one axis', text: 'The C’s centre sits exactly on the J’s stem axis, and the C’s opening is one stroke tall, centred on that axis. That alignment is why the pair reads as one object rather than two letters placed side by side.', figure: 'axis' },
      { title: 'Over, then under', text: 'The stem passes over the C at the top; the bowl passes under it at the bottom. The letters interlace like two links in a chain instead of sitting on top of each other.' },
      { title: 'Gold as light, not paint', text: 'The fill runs from warm gold on the left, through a pale champagne highlight just left of centre, to bronze on the right — the way light falls across a polished plate. On a one-colour job it collapses to a single gold, or to black on white.' },
    ],
    deliverables: ['Gold mark on charcoal', 'One-colour and reversed versions', 'Construction drawing', 'Favicon and social avatar from the same vector'],
    results:
      'The mark heads the services pubmat and this website, and its geometry drives the animated logo on the Services page. Because it is built only from circles and rectangles, it redraws exactly at any size: the favicon and the hero are the same file.',
  },
  {
    slug: 'services-pubmat',
    title: 'Services Pubmat',
    client: 'JJ Creatives',
    services: ['Logo Creation', 'Photo Montage'],
    cover: 'pubmat',
    lede: 'Nine services, one image, readable on a phone: the publication material this website is built from.',
    brief:
      'Show all nine services in one image that works as a social post and as a printout, with the contact details readable at phone size.',
    research:
      'A grid of nine equal items easily turns into a catalogue page. Two choices push against that: a thin frame borrowed from premium packaging, and photographs of hands at work rather than finished products — the service is the craft, so the craft is what is shown.',
    process: [
      { title: 'The broken frame', text: 'A thin gold rule encloses the grid. It breaks at the top, where the monogram sits, and at the bottom-left, where a gold streak cuts across the corner. This website re-uses that broken frame as the gate of every opening shot.', figure: 'pubmat' },
      { title: 'Five over four', text: 'The services sit in a row of five over a row of four. The cards stay tall and portrait — the shape of the phone screen the post will be seen on.' },
      { title: 'Contact where the eye lands', text: 'Name, Viber number and email sit top-right in gold, opposite the heading, so the post answers “how do I reach you?” without a second look.' },
      { title: 'Condensed caps, light captions', text: 'Each service name is set in tall condensed capitals with a one-line description beneath in a light face. The same pairing sets the type on this website.' },
    ],
    deliverables: ['Social post, 2048 × 1757 px', 'Nine service panels', 'Contact block'],
    results:
      'The pubmat is the source of this website: its nine services, their descriptions, its gold frame and its contact details are used here as they were written.',
  },

];
