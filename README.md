# JJ Creatives — website

A cinematic gold-and-black studio site for **JJ Creatives** (Jaztin Junio, Philippines): logo creation and animation,
vector creation and animation, photo enhancement and montage, video editing, drone mastershots and 3D modelling.

Built with the **Cinematic UI** kit (scroll playhead, designed cuts, kinetic type), GSAP and Lenis. Static HTML,
no framework and no npm dependencies — `node build.mjs` renders every page into `dist/`.

## Pages

| Page | Path | What it does |
|---|---|---|
| Home | `/` | Value proposition, the monogram lands in the pubmat's gold frame, the camera flies through the C into a rail of the nine services, selected work (plays in-page), process, journal, free checklist, CTAs |
| Services | `/services/` | The reel: nine pinned scenes, each performing its own craft as you scroll, then a full service sheet |
| Work | `/work/` | The studio's real work from the JJC Portfolio (66 pieces: documentaries, brand films, logo reveals, commissions, campus films, logos, drawings, 3D, graphic design), filterable, every piece playable in-page (each logo opens its case study); the studio's own identity pieces under Studio |
| Case Studies | `/case-studies/` + 22 pages | The 20 logos, each replayed from its first sketch to the finished mark; the studio's own monogram and pubmat |
| Process | `/process/` | Six stages on a scroll-driven film strip + FAQ |
| Pricing | `/pricing/` | Packages, the starting-rate planner (quantities, rush, an itemised estimate that goes with the inquiry), how budgets work |
| Testimonials | `/testimonials/` | Client reviews (currently samples — see below) |
| Journal | `/journal/` + 4 articles | Guides and design breakdowns |
| Resources | `/resources/` + 3 printable tools | Brand checklist, logo file guide, video brief template |
| About | `/about/` | Studio, philosophy, skills, toolkit |
| Contact | `/contact/` | Inquiry form (opens the visitor's email app, addressed to the studio), email, phone, Viber, Manila time |

### The nine service scenes

| Service | Performance | Cut in |
|---|---|---|
| Logo Creation | The monogram is constructed on its real grid: guides, rings, outline, gold, measurements | Wipe |
| Logo Animations | Same mark (match cut): the J hops, the C turns, light crosses, wordmark lands; keyframe timeline | Match cut |
| Vector Creation | A cartoon camera drawn with pen-tool anchors and handles, then flat-coloured | Diagonal wipe |
| Vector Animation | The same camera (match cut) hops with squash and stretch, reels spin, onion skins | Match cut |
| Photo Enhancement | Before/after you can drag or move with arrow keys | Iris from the camera's lens |
| Photo Montage | Loose photos fly in, pile up, lock into a composed sequence | Wipe |
| Video Editing | An NLE timeline the scroll plays; click a clip to jump the edit | Wipe |
| Drone Mastershots | The camera climbs from 18 m to 120 m over contour lines, with a live HUD | Dissolve |
| 3D Modelling | The monogram extruded in 3D: wireframe → solid → render; pointer leans it | Hard cut |

Every scene has a still version for `prefers-reduced-motion`, and every page is complete without JavaScript.

### The work and the player

- **Work** lists every piece from `src/content/works.json`. Featured pieces (`featured: true`) run the full width; every cover is 16:10, so rows stay even. Tall pieces (drawings, vertical videos) sit framed over a blurred copy of themselves, logos on their own colour. Where a film's first frame is black, the tile is a title card in the house style instead.
- **The player** (public/assets/js/player.js): pressing a piece opens it in-page. The room goes dark, a gold line draws across the screen and opens into the picture, and the title rises into place, the same cut as the rest of the site. Films stream from Google Drive or YouTube; drawings and design open large. Episodes and interviews switch with the chips under the picture; Esc or a click in the dark closes it; the arrow keys step through the pieces on the page. `/work/?play=<slug>&part=<n>` opens a piece directly (shareable). Without JavaScript a tile opens the piece where it lives.
- **Thumbnails** are in `public/assets/img/work/` (grid) and `public/assets/img/work/full/` (the large view of drawings, design, logos and renders). To add a piece, use Works → Add a work in the admin; it makes the pictures and the entry in `src/content/work-media.json` (`cover: "img"` or `"card"`, and each part's aspect ratio) for you.
- **Pictures hosted on the site** (the logos and 3D renders from the Wix portfolio) have no Drive or YouTube source in `portfolio.js`, just a label per version: `['Lens, blue'], ['Lens, spectrum']`. Their large views are `full/<slug>.webp`, then `full/<slug>-2.webp`, `-3`… in the same order; the viewer shows each version under a chip and has no "Full size on…" link. `unit: 'versions'` names them on the tile.

### Logo case studies

Each logo in the portfolio has a case study (`/case-studies/<slug>/`, written in `src/content/logo-cases.json`). Its pinned scene replays the logo being made, scrubbed by the scroll (public/assets/js/pages/logo-case.js):

1. **Sketch**: blue guides rule the board, then the pencil draws the shapes: one firm line, a lighter second pass, short overshoots where lines meet at corners, and light hatching on the dark areas.
2. **Illustration**: the outline is inked as pen-tool curves while their anchors and handles follow the pen, then the flat colours flood in.
3. **Final**: the paper turns to the logo's own ground, the finished artwork lands, and a light passes over it.

The three steps beside the board are buttons that jump to their stage. Under reduced motion they switch stages directly; without JavaScript the board shows the finished logo with all three texts.

The drawing comes from the logo's own artwork. `scripts/trace-logos.cjs` traces each image into its outlines (cubic Béziers, the same kind of curves a designer draws), its colours and its palette, saved in `src/data/logo-traces/`. Its lines follow the real edges of the artwork, so the sketch stays accurate to the logo; the pencil look comes from how they are drawn, not from bending them: the second pass is the same line shifted by about a pixel, the overshoots and hatching sit on top, and a graphite grain (`public/assets/img/pencil-grain.png`) masks the whole layer. The randomness is seeded, so every visit draws the same sketch. That is why the board says "Replayed from the finished artwork": it shows how the mark is built, not the original scans.

A logo with several versions in `portfolio.js` (Ideal Worx, the JL family, RO TUBIG…) replays its first version, and its page lists all of them under the palette (small copies in `public/assets/img/work/v/`); each opens large and watermarked in the player. `client: false` hides the "For" line where the brand is unnamed, and `delivered` replaces "Logo mark and wordmark".

To add a logo case study:
1. Add the logo to `portfolio.js` with its image.
2. Add it to the tracer's list and run the tracer (`node scripts/trace-logos.cjs <slug>` traces just that one).
3. Add its words to `logo-cases.js`.

### The pricing planner

On Pricing, a visitor ticks services, sets how many of each and can switch on rush. The total rolls up on the odometer, the estimate is itemised beside it with the deposit, and on phones the total stays docked at the bottom while the list is in view. "Get an exact quote" opens Contact with the estimate above the form, the service and budget range filled in, and the itemised estimate written into the email. "Change it" goes back with the same picks.

The picks travel in the URL (`/contact/?services=logo-creation:2,video-editing:1&rush=1`), and both pages work the amounts out again from `src/content/pricing.json` (public/assets/js/quote.js). Changing a rate, the rush fee (`rushPct`) or the deposit (`depositPct`) there updates the planner, the contact form, the email and the "How budgets work" notes together. A service's "From ₱…" link on the Services page opens the planner with that service ticked.

### Protecting the work

The site makes the work hard to take (public/assets/js/protect.js, public/assets/js/watermark.js, the "asset protection" styles in main.css, vercel.json):

- **No image menu.** Right-click and long-press on the work show no "Save image" or "Copy image". A normal click still opens a piece.
- **No dragging.** Images can't be dragged out of the page.
- **Copying drops pictures.** A copied selection keeps only its text.
- **No saving the page.** Ctrl/Cmd+S does nothing.
- **Print Screen is wiped.** After the Print Screen key, the screenshot is cleared from the clipboard.
- **No pictures in print.** Text pages such as the resources still print.
- **No direct access to image files.** An image link opens the in-page viewer, never the bare file. A file opened on its own (pasted into the address bar, "open in new tab") goes to Work instead.
- **No embedding elsewhere.** Other websites can't display the images (`Cross-Origin-Resource-Policy`).
- **Not in image search.** The full-size views are marked `noindex`.
- **Web resolution only.** Every image is published at 1,600 px or less.
- **A watermark.** A faint "JJ CREATIVES" pattern runs across every picture in the full-size viewer, and across the logo on each case-study board from the colour stage on. Films are left clean. To change its wording, size or strength, edit public/assets/js/watermark.js.

These are deterrents, not locks:
- **Screenshots can't be blocked.** No website can stop a screenshot tool, screen recorder or phone camera. A screenshot of a full-size view carries the watermark.
- **Files reach the device.** Anything shown has been sent to the visitor's device and can be pulled from the browser's developer tools.
- **The repository holds the files.** Every image is in this repository. Keep the GitHub repository private, or anyone can download the originals from it.
- **Films and PDFs** play from Google Drive. In each file's sharing settings, turn off "Viewers and commenters can see the option to download, print, and copy".

### Intro film and page backdrops

- **The studio (Home, first scene):** a designer's black-and-gold studio at night (public/assets/js/gl/office.js), built in real-time 3D to the "Mysterious Graphic Designer" brief and its reference image. The opening shot matches the reference: the monitor in the left foreground, the empty executive chair centred, the drawing tablet on the right, the four gold-spined books and the polished gold anatomical skull at the front left, the mug of gold pens, the gold-framed artworks, the "Good design, good mood" print and the mood board behind. The lamp switches the room on as the page loads; from then on the scroll is the camera: past the skull, round the monitor's edge, into the screen where the JC is open on the artboard, the camera coming to rest with the JC centred and framed exactly as the 3D mark that follows (so the cut lands on the same spot, at the same size, on any screen shape). The studio is full-screen under the menu bar. The logo flares, its sparks assemble the 3D mark, which settles into the gold gate under the headline. Scroll back up and it all plays in reverse, on every visit. "Skip the studio" jumps to the headline; under reduced motion the studio is a still.
  - How it's made: the skull is sculpted as a signed distance field and polygonised with marching cubes (gl/skull-sdf.js), in a worker (gl/skull-worker.js). Everything that never moves is merged into a few dozen draw calls.
  - The splash: Home opens on a JJ Creatives splash (the gold mark with a sheen, the name, a gold progress line) while the room is built. The line follows the real build, the note says what is being set up, and the splash lifts as the room's lights come on. Its motion runs on the compositor, so it keeps moving while the page is busy; it leaves after 15 s regardless, and without JavaScript it never appears.
  - Performance: the LED wash under the shelves is painted rather than computed, the shadows are drawn once, and the room redraws only as fast as it needs to (every frame while the camera moves, a third of the frames while only the dust drifts). Integrated and mobile GPUs (gl/gpu.js) get 1× resolution and no multisampling; discrete GPUs add the desk reflections and a little more resolution, and drop them again if frames run slow. The room is built and uploaded to the GPU in short slices after the page has painted, so scrolling stays smooth while it loads.
  - A 4K still of the opening shot can be rendered from the same scene with `createOffice({ canvas, hd: true })` at 3840 × 2160. The poster shown while the 3D loads is `public/assets/img/pages/about.webp`.
- **Page backdrops:** every inner page opens on its own 3D still (public/assets/img/pages/): gallery frames, a magnifier over the monogram's drawing, a film strip, coin stacks, quote marks, an open notebook, drafting tools, the studio, and a black envelope with a gold JC seal. They rack into focus on arrival and push in as you scroll.
- **Between pages:** a black curtain with a gold leading edge closes and lifts on the next page.

## Editing content

The easy way is the admin at `/admin/` (see [Admin](#admin)). Everything it edits is plain JSON in `src/content/`,
which can also be edited by hand:

| File | Contents | In the admin |
|---|---|---|
| `site.json` | Name, email, phone/Viber, country, time zone, **social links** | Site & contact |
| `pages.json` | The headings and texts of every page (`{owner}`, `{email}`, `{phone}`… are filled in from `site.json`) | Page texts |
| `services.json` | The nine services (text from the pubmat), who each is for, deliverables | Services & pricing |
| `pricing.json` | Packages, starting rates, rush fee and deposit (percent), budget notes | Services & pricing |
| `works.json` | The real work: groups, and each piece's title, client, group, note and parts (Google Drive, YouTube or the site) | Works |
| `work-media.json` | Each piece's cover kind and the shape of each part | Works (kept up to date for you) |
| `logo-cases.json` | The logo case studies: the idea and the three stages, per logo | Case studies |
| `case-studies.json` | Case study pages for the studio's own pieces | Case studies |
| `testimonials.json` | Reviews | Testimonials |
| `posts.json` | Journal articles | Journal & resources |
| `resources.json` | Free printable resources | Journal & resources |
| `process.json` | Process stages and FAQ | Page texts → Process |

`src/data/*.js` read these files and add the helpers the templates use. Two things there are code, not content:
`projects.js` (the studio's own pieces, shown under Studio on Work) and `logo-traces/` (generated by
`scripts/trace-logos.cjs`; don't edit by hand). After editing by hand, run `node build.mjs`; pushing to GitHub
redeploys on Vercel.

## Admin

`/admin/` is the studio's back office, behind one password.

- **Inquiries:** every message from the contact form is saved here and emailed to the studio (Reply goes straight to
  the client). Move each one along — new, contacted, quoted, booked, in progress, delivered, or lost — keep notes, set
  a follow-up date and the agreed price, see the estimate the client made in the pricing planner, and export
  everything as CSV. The dashboard shows what is new, what to follow up today and the value of open projects.
- **Works:** add, edit, reorder, feature, hide and delete pieces. Upload pictures (resized and saved as WebP in the
  browser, in Chrome, Edge or Firefox) or paste YouTube / Google Drive links; make the grid cover from a picture, the
  video's thumbnail or a title card.
- **Case studies, Page texts, Services & pricing, Testimonials, Journal & resources, Site & contact:** the words, prices
  and lists of every page.
- **Save and publish** commits the change to this repository ("Admin: …"); Vercel rebuilds, and the admin shows
  "Publishing…" until the change is live, usually within a minute or two. Every change is in the Git history, so any of
  them can be undone.

How it works: `api/inquiry.js` receives the contact form (with a spam trap, a minimum fill time and a per-visitor
limit); `api/admin.js` serves the admin. Inquiries are kept in Upstash Redis; content is the JSON in `src/content/`,
checked before it is saved. If the inquiry store is not set up or cannot be reached, the contact form falls back to
writing the message into the visitor's email app, as before.

### Setting it up (once)

Each setting goes in Vercel → this project → Settings → Environment Variables; `.env.example` lists them all. Redeploy
after adding them.

1. **Password:** on your computer, in this folder, run `node scripts/admin-password.mjs`, choose a password (12+
   characters), and add the two lines it prints: `ADMIN_PASSWORD_HASH` and `ADMIN_SESSION_SECRET`. The password itself
   is not stored anywhere; run the script again to change it.
2. **Inquiries database:** Vercel → Storage → Create Database → Upstash for Redis (the free plan is plenty) → connect
   it to this project. That adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` for you.
3. **Publishing:** on GitHub, Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate:
   Repository access "Only select repositories" → this repository; Permissions → Contents: Read and write. Add it as
   `GITHUB_TOKEN`. Tokens expire: when publishing stops working, make a new one.
4. **Emails:** create a free account at resend.com and an API key; add it as `RESEND_API_KEY`. Until you verify a
   domain there, Resend only delivers to the email address you signed up with, so sign up with the studio's address
   (or set `NOTIFY_EMAIL` to the address you used).
5. **Redeploy** (Deployments → ⋯ → Redeploy), open `/admin/` and sign in. Settings in the admin shows a tick for each
   connection that works.

**On your computer:** `npm run dev`, then http://localhost:4173/admin/ with the password `ADMIN_DEV_PASSWORD` from
`.env.example`. Locally, inquiries are kept in `.data/store.json`, saving writes the files and rebuilds instead of
committing, and emails are only logged.

**Security:** the password is kept only as a scrypt hash; signing in sets a signed, HttpOnly cookie for 7 days; wrong
passwords are slowed down per visitor and overall; every change needs the cookie and a same-site request; the admin is
noindex, not cached and cannot be framed. Settings → "Sign out everywhere" ends every session. The admin writes only
`src/content/*.json` and the pictures in `public/assets/img/work/`.

### ⚠️ Confirm before sharing widely

- **Prices and policies** (Services & pricing) are reasonable starting points, not the studio's own rate card.
- **Testimonials** are **samples** and show a visible "Sample review" tag. Replace them with real client words (with permission) and untick "Sample".
- **Portfolio**: the notes on the works are short factual lines written from the titles; edit them to say more about each piece. The films play from Google Drive and YouTube, so each Drive file must stay shared as "Anyone with the link".
- **Logo case studies**: the words were written from the finished logos (what each mark does and why). Correct anything that differs from how each logo was actually made, and add the client's brief where you have it.
- **About → Toolkit** (Page texts → About) lists typical software; edit to match what is actually used.
- **Process durations** (Page texts → Process) are typical, edit to suit.
- **Social links** are empty (Site & contact); add Facebook/Instagram/etc. and they appear in the footer and contact page.

## Run locally

```bash
node build.mjs          # renders dist/
node scripts/serve.mjs  # http://localhost:4173, with the admin's API (see Admin)
```

## Deploy

Vercel reads `vercel.json`: build `node build.mjs`, output `dist/`. Set the env var `SITE_URL` (e.g.
`https://jjcreatives.ph`) if you add a custom domain, so canonical links, the sitemap and social cards use it.

## Structure

```
build.mjs              static renderer (pages, sitemap, robots, favicon, the admin page, build.json)
src/content/           content (JSON; edited by the admin)
src/data/              reads the content and adds helpers; projects.js, logo-traces/
src/pages/             page templates (admin.js: the admin's page)
api/                   Vercel functions: inquiry.js (contact form), admin.js (the admin's API)
lib/                   their shared code: sign-in, inquiry store, GitHub publishing, content checks, email
src/crafts.js          markup for the nine service performances
src/covers.js          SVG covers for the studio's own pieces
src/monogram.js        the JC monogram rebuilt as vector geometry from Logo.jpg
public/assets/css/     styles
public/assets/js/      site wiring, crafts.js (performances), player.js (the in-page player), quote.js (the planner's sums),
                       protect.js and watermark.js (asset protection), pages/*.js, admin/*.js (the admin)
public/assets/kit/     Cinematic UI kit (reel, type-fx, ease, grade) — MIT
public/assets/img/     service photos from the pubmat, the work's thumbnails, share image, icons
scripts/               serve.mjs (local server), admin-password.mjs (the admin's sign-in settings),
                       trace-logos.cjs (logo artwork → case-study drawing; needs sharp)
```

## Credits

Cinematic UI kit (MIT, akseolabs-seo/cinematic-ui) · GSAP · Lenis · Bebas Neue and Archivo via Google Fonts.
Service images are original 3D still lifes rendered with the Cinematic UI stage (Three.js); no pubmat photographs are used.
