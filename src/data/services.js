// The nine services from the JJ Creatives pubmat. `line` is the pubmat's own description.
// Order = the order of the Services reel: each creation is followed by its animation, then image, film and depth.

export const services = [
  {
    slug: 'logo-creation',
    title: 'Logo Creation',
    group: 'Identity',
    line: 'Designing unique and memorable brand symbols.',
    who: 'New businesses, rebrands, events and personal brands that need a mark people remember.',
    deliverables: [
      'Two to three initial concepts',
      'Refined final mark built on a construction grid',
      'Full-colour, one-colour and reversed versions',
      'Vector files (AI, SVG, PDF) and PNGs for web',
      'Mini usage guide: clear space, minimum size, colours',
    ],
  },
  {
    slug: 'logo-animations',
    title: 'Logo Animations',
    group: 'Motion',
    line: 'Bringing your logos to life with dynamic motion.',
    who: 'YouTube intros, event screens, ads and social posts where a still logo gets scrolled past.',
    deliverables: [
      'Storyboard of the reveal',
      'A 5–10 second animation in 16:9, 9:16 and 1:1',
      'MP4 for social, transparent video for editors',
      'Optional sound sync',
    ],
  },
  {
    slug: 'vector-creation',
    title: 'Vector Creation',
    group: 'Identity',
    line: 'Creating scalable, high-quality vector cartoons of anything.',
    who: 'Mascots, menus, merch, stickers and packaging art that must stay sharp at any size.',
    deliverables: [
      'Sketch for approval',
      'Clean vector artwork (AI, SVG, PDF)',
      'Flat-colour and outline versions',
      'Print-ready and web exports',
    ],
  },
  {
    slug: 'vector-animation',
    title: 'Vector Animation',
    group: 'Motion',
    line: 'Animating vector graphics for smooth, scalable visuals.',
    who: 'Explainers, animated mascots, social loops and lower-thirds.',
    deliverables: [
      'Motion test before full production',
      'Final animation at the aspect ratios you need',
      'Looping MP4 or GIF for social',
    ],
  },
  {
    slug: 'photo-enhancement',
    title: 'Photo Enhancement',
    group: 'Image',
    line: 'Retouching, upscaling, enhancing, and perfecting digital images.',
    who: 'Product listings, portraits, real-estate photos and old family pictures that deserve a second life.',
    deliverables: [
      'Colour and exposure correction',
      'Skin and blemish retouching',
      'Background clean-up or replacement',
      'Upscaling for print',
      'High-resolution JPEG, PNG or TIFF',
    ],
  },
  {
    slug: 'photo-montage',
    title: 'Photo Montage',
    group: 'Image',
    line: 'Combining photos into a visually engaging sequence.',
    who: 'Birthdays, weddings, graduations, company milestones and tributes.',
    deliverables: [
      'Photo selection and sequencing',
      'Composited montage stills or a slideshow video',
      'Music and title cards',
      'Exports for social, screens or print',
    ],
  },
  {
    slug: 'video-editing',
    title: 'Video Editing',
    group: 'Film',
    line: 'Modifying and enhancing video footage to create a desired final product.',
    who: 'Vlogs, events, ads, reels and company videos that need pacing, colour and clean sound.',
    deliverables: [
      'Rough cut, then final cut',
      'Colour correction and grading',
      'Titles, captions and lower-thirds',
      'Audio clean-up and music bed',
      'Exports for YouTube, Reels, TikTok and event screens',
    ],
  },
  {
    slug: 'drone-mastershots',
    title: 'Drone Mastershots',
    group: 'Film',
    line: 'Capturing aerial perspectives with unmanned aircraft.',
    who: 'Resorts, real estate, construction progress, events and travel films.',
    deliverables: [
      'Shot list and flight plan',
      'Aerial video clips and stills',
      'Edited highlight cut',
      'Flights planned around weather, airspace and local rules',
    ],
  },
  {
    slug: '3d-modelling',
    title: '3D Modelling',
    group: 'Dimension',
    line: 'Creating digital representations of objects in three dimensions.',
    who: 'Product mock-ups, packaging previews, architectural pieces and logos that need depth.',
    deliverables: [
      'Model built from sketches, photos or measurements',
      'Materials and lighting',
      'Rendered stills from agreed angles',
      'Turntable animation',
    ],
  },
];

export const serviceBySlug = Object.fromEntries(services.map((s) => [s.slug, s]));
