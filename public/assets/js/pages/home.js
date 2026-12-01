// Home, scene by scene, all scrubbed by the scroll (scroll back and every shot plays in reverse):
//   studio — a designer's studio at night (gl/office.js): the lamp switches the room on as the page loads;
//            scrolling moves the camera across the room, behind the designer, into the monitor where the JC is open.
//   hero   — the logo on screen flares; through the flare its sparks assemble the 3D gold mark at centre, which
//            settles into the gold gate under the headline; scrolling on brings it back to centre and the camera
//            flies through the C's opening into the services reel.
// Without WebGL the studio is a still and the SVG mark performs the hero's moves.
import { boot, start, gateIntro, slit, readFill, reduced, finePointer, gsap } from '/assets/js/site.js';
import { createHero3D } from '/assets/js/gl/hero.js';
import { createOffice, FILM } from '/assets/js/gl/office.js';
import { initPlayer } from '/assets/js/player.js';

// The splash (in the page's HTML) holds the screen while the studio is built; it reports real progress and lifts
// as the room's lights come on. It also leaves on a timer, and CSS removes it if this script never runs.
const splash = document.querySelector('.splash');
const splashBar = splash?.querySelector('.splash-bar'), splashNote = splash?.querySelector('.splash-note');
let splashP = 0.04;
const splashProgress = (p, note) => {
  if (!splash) return;
  splashP = Math.max(splashP, Math.min(1, p)); splashBar?.style.setProperty('--p', splashP.toFixed(3));
  if (note && splashNote && splashNote.textContent !== note) splashNote.textContent = note;
};
const splashOut = () => {
  if (!splash || splash.classList.contains('out')) return;
  splashProgress(1); splash.classList.add('out');
  setTimeout(() => splash.remove(), 1300);
};
setTimeout(splashOut, 15000);

const ctx = boot();
if (!ctx) splashOut();
initPlayer(ctx); // the selected work plays in-page
if (ctx) {
  const { reel } = ctx;
  const studio = document.querySelector('[data-scene="studio"]');
  const studioFrame = studio.querySelector('.frame');
  const hero = document.querySelector('[data-scene="hero"]');
  const heroFrame = hero.querySelector('.frame');
  const mark = hero.querySelector('[data-hero-mark]');
  const canvas = hero.querySelector('.hero-gl');
  const titleFx = slit(hero.querySelector('[data-slit]'));
  const brandFx = slit(studio.querySelector('[data-slit]'));

  // Paint first: the poster and the title card are on screen before any of the 3D is built.
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  let gl = null;
  try { gl = createHero3D({ canvas, anchor: mark, reduced, finePointer }); } catch (err) { console.warn('[hero] 3D unavailable:', err.message); }
  if (gl) hero.classList.add('gl-on'); else canvas.remove();
  splashProgress(0.1);

  let office = null;
  if (gl) { try { office = await createOffice({ canvas: studio.querySelector('.studio-gl'), small: innerWidth < 860, progress: (p, note) => splashProgress(0.1 + p * 0.9, note) }); } catch (err) { console.warn('[studio] 3D unavailable:', err.message); } }
  if (office) studio.classList.add('gl-on'); else studio.querySelector('.studio-gl').remove();

  const shot = { t: 0, lights: reduced ? 1 : 0 }; // the studio: film time (scroll) and the room's lights (load)
  const pose = { a: 0, p: 0, pull: 1 };            // the hero: assembly, scroll, pull back from centre to the gate
  const fb = { s: 1, k: 0 };                       // SVG fallback: scale, and how far the C's opening is pulled to centre
  if (!reduced) [...titleFx, ...brandFx].forEach((f) => { f.p = 0; });

  // On load: the lamp flickers the studio on, the title card rolls in through the slits.
  reel.intro((tl) => {
    tl.fromTo(shot, { lights: 0 }, { lights: 1, duration: 1.3, ease: 'none' }, 0.2);
    brandFx.forEach((f) => tl.fromTo(f, { p: 0 }, { p: 1, duration: 1, ease: 'outOfCut' }, 0.7));
    tl.fromTo(studio.querySelectorAll('.studio-line, .studio-cue'), { opacity: 0 }, { opacity: 1, duration: 0.8, stagger: 0.12, ease: 'arrive' }, 1.1);
  });

  // The studio: the camera's whole path is the scroll. The title card clears on the first move; the camera comes to
  // rest on the JC on the monitor exactly where the hero's 3D mark will form, and the logo flares into the cut.
  reel.scene('studio', ({ main, exit, q }) => {
    main.fromTo(shot, { t: 0 }, { t: FILM.flash }, 0)
      .fromTo(q('.studio-card'), { opacity: 1, yPercent: 0 }, { opacity: 0, yPercent: 30, duration: 0.08, ease: 'power1.in' }, 0.01);
    exit.fromTo(shot, { t: FILM.flash }, { t: FILM.length }, 0);
  });

  // The hero: arrives through the flare as sparks; the mark settles into the gate; title and copy land;
  // a hold to read; then the copy clears and the camera returns to the mark and dives through the C.
  reel.scene('hero', ({ enter, main, exit, frame, q }) => {
    enter.fromTo(frame, { opacity: 0 }, { opacity: 1, duration: 0.7 }, 0);
    if (gl) enter.fromTo(pose, { a: 0 }, { a: 1, duration: 0.85 }, 0.15);
    const lines = q('.gate .g-tl, .gate .g-tr, .gate .g-b'), posts = q('.gate .g-r, .gate .g-l');
    main.fromTo(lines, { scaleX: 0 }, { scaleX: 1, duration: 0.26, ease: 'power2.out' }, 0.04)
      .fromTo(posts, { scaleY: 0 }, { scaleY: 1, duration: 0.26, ease: 'power2.out' }, 0.06)
      .fromTo(q('.gate .g-streak'), { scaleX: 0 }, { scaleX: 1, duration: 0.14 }, 0.22);
    titleFx.forEach((f, i) => main.fromTo(f, { p: 0 }, { p: 1, duration: 0.2 }, 0.1 + i * 0.05));
    main.fromTo(q('.hero-side'), { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.24)
      .fromTo(q('.hero-meta'), { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.26)
      // hold 0.36 → 0.56, then clear for the dive
      .fromTo(q('.hero-copy'), { opacity: 1, yPercent: 0 }, { opacity: 0, yPercent: 18, duration: 0.14, ease: 'power1.in', immediateRender: false }, 0.56)
      .fromTo(q('.hero-meta'), { opacity: 1 }, { opacity: 0, duration: 0.08, immediateRender: false }, 0.56)
      .fromTo(q('.gate'), { scale: 1, opacity: 1 }, { scale: 1.3, opacity: 0, duration: 0.22, ease: 'power1.in' }, 0.58);
    if (gl) {
      main.fromTo(pose, { pull: 1 }, { pull: 0, duration: 0.28, ease: 'power1.inOut' }, 0)
        .fromTo(pose, { p: 0 }, { p: 1, duration: 0.44 }, 0.56);
      exit.fromTo(pose, { p: 1 }, { p: 2 }, 0);
    } else {
      main.fromTo(fb, { s: 1, k: 0 }, { s: 3.2, k: 0, duration: 0.22, ease: 'power2.inOut' }, 0.56)
        .fromTo(fb, { s: 3.2, k: 0 }, { s: 20, k: 1, duration: 0.22, ease: 'power3.in' }, 0.78);
      exit.fromTo(fb, { s: 20, k: 1 }, { s: 140, k: 1, duration: 0.7, ease: 'power2.in' }, 0);
    }
  });

  if (office) {
    reel.onFrame((f) => {
      const live = reel.onScreen('studio');
      office.enabled = live;
      if (live) office.frame(shot.t, { lights: shot.lights, clock: f.reduced ? 0 : f.time, dt: f.dt });
    });
  }
  if (gl) {
    reel.onFrame((f) => {
      const live = reel.onScreen('hero');
      gl.enabled = live;
      if (live) gl.frame(f.time, pose.a, pose.p, f.dt, pose.pull);
    });
  } else {
    // keep the mark's centre on the frame's centre while it grows; the last stretch pulls the C's opening to centre
    let base = null;
    const measure = () => {
      const t = mark.style.transform; mark.style.transform = '';
      const r = mark.getBoundingClientRect(), f = heroFrame.getBoundingClientRect();
      base = { dx: f.left + f.width / 2 - (r.left + r.width / 2), dy: f.top + f.height / 2 - (r.top + r.height / 2), ox: r.width * 0.272, oy: r.height * 0.123 };
      mark.style.transform = t;
    };
    addEventListener('resize', () => { base = null; });
    reel.onFrame(() => {
      if (!base) measure();
      const c = Math.min(1, (fb.s - 1) / 2.2);
      mark.style.transform = `translate(${(base.dx * c - fb.s * fb.k * base.ox).toFixed(1)}px, ${(base.dy * c - fb.s * fb.k * base.oy).toFixed(1)}px) scale(${fb.s.toFixed(3)})`;
    });
  }

  // The rail: arrives out of the dark, then trucks right-to-left. Each photo plate slides inside its frame at a
  // different depth, and the cards lean with the speed of the scroll (a whip, settling when you stop).
  reel.scene('rail', ({ enter, main, frame, q }) => {
    enter.fromTo(frame, { opacity: 0 }, { opacity: 1, duration: 0.6 }, 0.4)
      .fromTo(q('.rail-track, .rail-head'), { scale: 1.12 }, { scale: 1, duration: 0.8, ease: 'power2.out', transformOrigin: '50% 50%' }, 0.2);
    const track = q('.rail-track')[0];
    main.fromTo(track, { x: () => innerWidth * 0.32 }, { x: () => -(track.scrollWidth - innerWidth * 0.72) }, 0)
      .fromTo(q('.rail-ground'), { xPercent: 0 }, { xPercent: -28 }, 0)
      .fromTo(q('.plate img'), { xPercent: 7 }, { xPercent: -7 }, 0);
  });
  const railTrack = document.querySelector('.rail-track');
  let skew = 0;
  if (!reduced) reel.onFrame((f) => {
    if (!reel.onScreen('rail')) return;
    const target = Math.max(-6, Math.min(6, -f.velocity * 4));
    skew += (target - skew) * Math.min(1, f.dt * 6);
    railTrack.style.setProperty('--skew', skew.toFixed(2));
  });

  readFill(ctx, 'statement');

  reel.scene('price', ({ enter, q }) => {
    const fx = slit(q('[data-slit], .display')[0]);
    fx.forEach((f, i) => enter.fromTo(f, { p: 0 }, { p: 1, duration: 0.4 }, 0.5 + i * 0.1));
  });

  // SVG fallback only: the gate's spotlight leans toward a fine pointer
  if (!gl && finePointer && !reduced) {
    const light = { x: 50, y: 6 };
    const toX = gsap.quickTo(light, 'x', { duration: 1.2, ease: 'power3.out', onUpdate: () => heroFrame.style.setProperty('--lx', `${light.x.toFixed(2)}%`) });
    const toY = gsap.quickTo(light, 'y', { duration: 1.2, ease: 'power3.out', onUpdate: () => heroFrame.style.setProperty('--ly', `${light.y.toFixed(2)}%`) });
    heroFrame.addEventListener('pointermove', (e) => { toX(30 + (e.clientX / innerWidth) * 40); toY(2 + (e.clientY / innerHeight) * 22); });
    heroFrame.addEventListener('pointerleave', () => { toX(50); toY(6); });
  }
  splashOut();
  start(ctx);
}
