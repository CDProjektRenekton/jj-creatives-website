// Home: the gold monogram assembles out of particles in the gate; the scroll brings it to the centre of the
// frame, then the camera flies through the C's opening into the services reel.
// With WebGL the mark is live 3D (gl/hero.js); without it, the SVG mark performs the same move.
import { boot, start, gateIntro, slit, readFill, reduced, finePointer, gsap } from '/assets/js/site.js';
import { createHero3D } from '/assets/js/gl/hero.js';
import { createOffice, FILM } from '/assets/js/gl/office.js';

const ctx = boot();
if (ctx) {
  const { reel } = ctx;
  const hero = document.querySelector('[data-scene="hero"]');
  const heroFrame = hero.querySelector('.frame');
  const mark = hero.querySelector('[data-hero-mark]');
  const canvas = hero.querySelector('.hero-gl');
  const titleFx = slit(hero.querySelector('[data-slit]'));

  let gl = null;
  try { gl = createHero3D({ canvas, anchor: mark, reduced, finePointer }); } catch (err) { console.warn('[hero] 3D unavailable:', err.message); }
  if (gl) hero.classList.add('gl-on'); else canvas.remove();

  const pose = { a: 0, p: 0, pull: 0 }; // 3D: assembly, scroll, and the pull back from the film's close-up
  const fb = { s: 1, k: 0 };            // SVG fallback: scale, and how far the C's opening has been pulled to centre

  /* The intro film: once per browser session, on the first visit to Home, never under reduced motion or a #link.
     The designer's studio plays, the camera pushes into the monitor, the logo flares; the overlay lifts on the
     gold sparks that assemble the 3D mark at centre, which then pulls back up into the gate. */
  const root = document.documentElement;
  const filmEl = document.querySelector('[data-film]');
  let seen = true; try { seen = !!sessionStorage.getItem('jj-film'); } catch {}
  let office = null;
  if (gl && filmEl && !reduced && !seen && !location.hash) {
    filmEl.hidden = false; root.classList.add('film-on');
    try { office = await createOffice({ canvas: filmEl.querySelector('canvas'), small: innerWidth < 860 }); } catch (err) { console.warn('[film] skipped:', err.message); }
    if (office) { try { sessionStorage.setItem('jj-film', '1'); } catch {} ctx.lenis?.stop(); }
  }
  if (!office) { filmEl?.remove(); root.classList.remove('film-on'); }
  const film = { t: 0 };
  const H = office ? FILM.length - 0.35 : 0; // where the hero's own opening begins
  let filmDone = !office;
  const endFilm = () => {
    if (filmDone) return; filmDone = true;
    office.dispose(); filmEl.remove(); root.classList.remove('film-on'); ctx.lenis?.start();
    removeEventListener('keydown', onKey); removeEventListener('wheel', onSkip); removeEventListener('touchmove', onSkip);
  };
  const skip = () => { const tl = reel.introTimeline; if (!filmDone && tl && tl.time() < FILM.flash) tl.time(FILM.flash); };
  const onSkip = () => skip();
  const onKey = (e) => { if (['Escape', 'Enter', ' ', 'ArrowDown', 'PageDown'].includes(e.key)) { e.preventDefault(); skip(); } };
  if (office) {
    filmEl.querySelector('[data-film-skip]').addEventListener('click', skip);
    addEventListener('keydown', onKey); addEventListener('wheel', onSkip, { passive: true }); addEventListener('touchmove', onSkip, { passive: true });
  }

  reel.intro((tl) => {
    if (office) {
      tl.fromTo(film, { t: 0 }, { t: FILM.length, duration: FILM.length, ease: 'none' }, 0)
        .fromTo(filmEl, { '--prog': 0 }, { '--prog': 1, duration: FILM.length, ease: 'none' }, 0)
        .fromTo(filmEl.querySelector('.film-credit'), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.9, ease: 'arrive' }, 1.7)
        .to(filmEl.querySelector('.film-credit'), { opacity: 0, duration: 0.6, ease: 'leave' }, 4.1)
        .fromTo(filmEl, { '--bars': innerWidth < innerHeight ? 0.055 : 0.11 }, { '--bars': 0, duration: 0.8, ease: 'intoCut' }, FILM.flash - 0.2)
        .to(filmEl, { opacity: 0, duration: 0.75, ease: 'power1.inOut', onComplete: endFilm }, FILM.length - 0.05)
        .fromTo(pose, { pull: 1 }, { pull: 0, duration: 1.5, ease: 'inShot' }, H + 1.25);
    }
    gateIntro(tl, hero.querySelector('.gate'), H + (office ? 1.3 : 0.05));
    if (gl) tl.fromTo(pose, { a: 0 }, { a: 1, duration: 1.35, ease: 'none' }, H);
    else {
      const j = mark.querySelector('.mono-j'), c = mark.querySelector('.mono-c');
      tl.fromTo(j, { y: -520, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'outOfCut' }, 0)
        .fromTo(c, { rotation: -200, scale: 0.5, opacity: 0, svgOrigin: '660.5 623.5' }, { rotation: 0, scale: 1, opacity: 1, duration: 0.95, ease: 'arrive', svgOrigin: '660.5 623.5' }, 0.12);
    }
    const T = office ? H + 1.6 : 0;
    titleFx.forEach((f, i) => tl.fromTo(f, { p: 0 }, { p: 1, duration: 0.95, ease: 'outOfCut' }, T + 0.3 + i * 0.12));
    tl.fromTo(hero.querySelectorAll('.hero-side, .hero-meta'), { opacity: 0 }, { opacity: 1, duration: 0.7, ease: 'arrive' }, T + 0.6);
  });

  // Scroll: copy and gate clear; the mark comes to the centre of the frame; then the dive through the C.
  reel.scene('hero', ({ main, exit, q }) => {
    main.fromTo(q('.hero-copy'), { opacity: 1, yPercent: 0 }, { opacity: 0, yPercent: 18, duration: 0.3, ease: 'power1.in' }, 0)
      .fromTo(q('.hero-meta'), { opacity: 1 }, { opacity: 0, duration: 0.2 }, 0)
      .fromTo(q('.gate'), { scale: 1, opacity: 1 }, { scale: 1.3, opacity: 0, duration: 0.45, ease: 'power1.in' }, 0.05);
    if (gl) {
      main.fromTo(pose, { p: 0 }, { p: 1 }, 0);
      exit.fromTo(pose, { p: 1 }, { p: 2 }, 0);
    } else {
      main.fromTo(fb, { s: 1, k: 0 }, { s: 3.2, k: 0, duration: 0.5, ease: 'power2.inOut' }, 0)
        .fromTo(fb, { s: 3.2, k: 0 }, { s: 20, k: 1, duration: 0.5, ease: 'power3.in' }, 0.5);
      exit.fromTo(fb, { s: 20, k: 1 }, { s: 140, k: 1, duration: 0.7, ease: 'power2.in' }, 0);
    }
  });

  if (gl) {
    reel.onFrame((f) => {
      if (!filmDone) office.frame(film.t, f.dt);
      const live = reel.phase('hero') !== 'after' && (filmDone || film.t > FILM.flash);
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
  start(ctx);
}
