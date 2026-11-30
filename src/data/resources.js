// Free resources. Each is a real, printable page (Save as PDF from the print dialog).

export const resources = [
  {
    slug: 'brand-starter-checklist',
    title: 'Brand Starter Checklist',
    kind: 'Checklist',
    summary: 'Twenty-one things to have ready before you launch a business page, a signboard or a product.',
    sections: [
      { title: 'Identity', items: ['Final logo in full colour, one colour and reversed', 'Icon or monogram version for profile pictures', 'Brand colours with HEX and CMYK values', 'One or two fonts, with where each is used', 'Clear-space and minimum-size rule for the logo'] },
      { title: 'Words', items: ['Business name spelled the same everywhere', 'One sentence that says what you do and for whom', 'Short bio (under 160 characters) for social profiles', 'Contact details: phone, email, Viber or WhatsApp, address or service area', 'Opening hours or response times'] },
      { title: 'Images', items: ['Profile picture (square, logo or icon)', 'Cover image sized for each platform', 'Three to five product or service photos, edited consistently', 'A photo of you or your team, if people buy from people'] },
      { title: 'Motion', items: ['A 3–6 second logo sign-off for videos', 'Lower-third style for names and captions', 'Vertical and horizontal versions of anything you post'] },
      { title: 'Files', items: ['One shared folder with everything above', 'Files named by brand, item and version', 'A backup copy somewhere other than your phone', 'Source files (AI, PSD, project files) stored with your designer’s handoff'] },
    ],
  },
  {
    slug: 'logo-file-guide',
    title: 'Logo File Guide',
    kind: 'Cheat sheet',
    summary: 'Which logo file to use where: print, web, social, video, signage and embroidery.',
    table: [
      ['Business cards, flyers, brochures', 'PDF or AI (vector)', 'Send the vector file to the printer; ask for CMYK colours.'],
      ['Tarpaulins and signboards', 'PDF, AI or EPS (vector)', 'Never send a PNG from social media for large print.'],
      ['Website and email signature', 'SVG, or PNG at 2× size', 'SVG stays sharp on every screen.'],
      ['Facebook, Instagram, TikTok profile', 'PNG or JPG, square icon version', 'Use the monogram; the full name is too small to read.'],
      ['Video and reels', 'PNG with transparency, or the logo animation file', 'Keep a version that works on dark footage.'],
      ['Embroidery, engraving, stamps', 'One-colour vector', 'Fine details under 1 mm will be lost — use the simplified mark.'],
      ['Documents and slides', 'PNG with transparency', 'Use the reversed version on dark slides.'],
    ],
  },
  {
    slug: 'video-brief-template',
    title: 'Video Brief Template',
    kind: 'Template',
    summary: 'Fill in these blanks before any video edit, drone shoot or montage. It halves the back-and-forth.',
    fields: [
      ['Project name', ''],
      ['What is this video for?', 'Launch, event recap, ad, reel, tribute…'],
      ['Who should watch it?', ''],
      ['Where will it play?', 'YouTube, Reels, TikTok, Facebook, event screen…'],
      ['Shape and length', '16:9 / 9:16 / 1:1 — seconds or minutes'],
      ['What footage or photos exist?', 'Links, number of clips, who shot them'],
      ['Needs new footage?', 'Drone, on-site, product shots'],
      ['Three videos you like and why', ''],
      ['Music and sound', 'Mood, licensed track, voice-over, captions'],
      ['Must-have shots or words', ''],
      ['Logo, colours and fonts', 'Attach the files'],
      ['Deadline and budget range', ''],
    ],
  },
];
