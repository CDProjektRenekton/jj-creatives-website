# JJ Creatives — website

A cinematic gold-and-black studio site for **JJ Creatives** (Jaztin Junio, Philippines): logo creation and animation,
vector creation and animation, photo enhancement and montage, video editing, drone mastershots and 3D modelling.

Built with the **Cinematic UI** kit (scroll playhead, designed cuts, kinetic type), GSAP and Lenis. Static HTML,
no framework and no npm dependencies — `node build.mjs` renders every page into `dist/`.

## Pages

| Page | Path | What it does |
|---|---|---|
| Home | `/` | Value proposition, the monogram lands in the pubmat's gold frame, the camera flies through the C into a rail of the nine services, featured work, process, journal, free checklist, CTAs |
| Services | `/services/` | The reel: nine pinned scenes, each performing its own craft as you scroll, then a full service sheet |
| Work | `/work/` | Filterable portfolio (Branding, Print, Motion, Video, Aerial, Photo, Illustration, 3D, Digital) |
| Case Studies | `/case-studies/` + 3 pages | Brief, research, process, deliverables, results |
| Process | `/process/` | Six stages on a scroll-driven film strip + FAQ |
| Pricing | `/pricing/` | Packages, starting rates with a live estimate planner, how budgets work |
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

### Intro film and page backdrops

- **The studio (Home, first scene):** the mysterious designer's black-and-gold studio (public/assets/js/gl/office.js), built in real-time 3D to the "Mysterious Graphic Designer" brief and its reference image. The opening shot matches the reference: the monitor in the left foreground, the hooded designer centred with a gold watch at the chin, the drawing tablet on the right, the four gold-spined books and the polished gold anatomical skull at the front left, the mug of gold pens, the gold-framed artworks, the "Good design, good mood" print and the mood board behind. The lamp switches the room on as the page loads; from then on the scroll is the camera: past the skull, round the monitor's edge, into the screen where the JC is open on the artboard. The logo flares, its sparks assemble the 3D mark, which settles into the gold gate under the headline. Scroll back up and it all plays in reverse, on every visit. "Skip the studio" jumps to the headline; under reduced motion the studio is a still.
  - The designer (gl/figure.js, gl/human.js), built to the "Realistic Mysterious Hooded Graphic Designer" character brief: a posed adult skeleton (pelvis, spine, shoulders, arms, legs, a full head) with the body sculpted around it as distance fields — rib cage, chest, shoulder blades, trapezius, deltoids, biceps, triceps, forearms, thighs, calves — seated with his weight on the chair, leaning in, the right fist under the chin, the left hand gripping the mouse, elbows resting on the desk. The clothes are built from that body: an oversized fleece hoodie (dropped shoulders, roomy sleeves, ribbed cuffs and waistband, a kangaroo-pocket seam), its folds coming from the pose (the bent elbows, sleeves bunched above the cuffs, the belly compressed by the lean, the hem dropping to the seat), and an oversized lined hood with a rolled, stitched edge and panel seams. The face stays in the hood's darkness. Hands have five jointed fingers, knuckles, tendons and nails; the gold watch sits on the bare right wrist. Everything is meshed in workers (gl/figure-worker.js, gl/sdf.js) as the page loads, finer on desktops than on phones.
  - How it's made: the skull and the hands are sculpted as signed distance fields and polygonised (gl/skull-sdf.js, gl/figure.js); the skull and the figure are built in workers. On desktops the room adds warm LED area lights under the shelves, ambient occlusion, a subtle depth of field and real reflections in the polished desk; phones get a lighter build. Everything that never moves is merged into a few dozen draw calls.
  - A 4K still of the opening shot can be rendered from the same scene with `createOffice({ canvas, hd: true })` at 3840 × 2160. The poster shown while the 3D loads is `public/assets/img/pages/about.webp`.
- **Page backdrops:** every inner page opens on its own 3D still (public/assets/img/pages/): gallery frames, a magnifier over the monogram's drawing, a film strip, coin stacks, quote marks, an open notebook, drafting tools, the studio, and a black envelope with a gold JC seal. They rack into focus on arrival and push in as you scroll.
- **Between pages:** a black curtain with a gold leading edge closes and lifts on the next page.

## Editing content

All words, prices and lists live in `src/data/`:

| File | Contents |
|---|---|
| `site.js` | Name, email, phone/Viber, country, time zone, **social links** |
| `services.js` | The nine services (text from the pubmat), who each is for, deliverables |
| `pricing.js` | Packages, starting rates, budget policies |
| `projects.js` | Portfolio items and their filter categories |
| `case-studies.js` | Case study pages |
| `testimonials.js` | Reviews |
| `posts.js` | Journal articles |
| `resources.js` | Free printable resources |
| `process.js` | Process stages and FAQ |

Then run `node build.mjs`. Pushing to GitHub redeploys on Vercel.

### ⚠️ Confirm before sharing widely

- **Prices and policies** in `src/data/pricing.js` are reasonable starting points, not the studio's own rate card.
- **Testimonials** in `src/data/testimonials.js` are **samples** and show a visible "Sample review" tag. Replace with real client words (with permission) and delete `sample: true`.
- **Portfolio**: items marked `concept: true` are studio concept pieces and are labelled "Concept". Add real client projects to `projects.js` (images go in `public/assets/img/work/`).
- **About → Toolkit** (`src/pages/pages.js`, `toolkit`) lists typical software; edit to match what is actually used.
- **Process durations** in `src/data/process.js` are typical, edit to suit.
- **Social links** are empty in `src/data/site.js`; add Facebook/Instagram/etc. and they appear in the footer and contact page.
- The contact form opens the visitor's email app. To receive submissions without that step, connect a form service (e.g. Formspree) and change the form handler in `public/assets/js/pages/contact.js`.

## Run locally

```bash
node build.mjs          # renders dist/
node scripts/serve.mjs  # http://localhost:4173
```

## Deploy

Vercel reads `vercel.json`: build `node build.mjs`, output `dist/`. Set the env var `SITE_URL` (e.g.
`https://jjcreatives.ph`) if you add a custom domain, so canonical links, the sitemap and social cards use it.

## Structure

```
build.mjs              static renderer (pages, sitemap, robots, favicon)
src/data/              content
src/pages/             page templates
src/crafts.js          markup for the nine service performances
src/covers.js          SVG portfolio covers
src/monogram.js        the JC monogram rebuilt as vector geometry from Logo.jpg
public/assets/css/     styles
public/assets/js/      site wiring, crafts.js (performances), pages/*.js
public/assets/kit/     Cinematic UI kit (reel, type-fx, ease, grade) — MIT
public/assets/img/     service photos from the pubmat, share image, icons
```

## Credits

Cinematic UI kit (MIT, akseolabs-seo/cinematic-ui) · GSAP · Lenis · Bebas Neue and Archivo via Google Fonts.
Service images are original 3D still lifes rendered with the Cinematic UI stage (Three.js); no pubmat photographs are used.
