// Home: the monogram lands in the gate, then the camera flies through the C's opening into the services reel.
import { boot, start, gateIntro, slit, readFill, reduced, finePointer, gsap } from '/assets/js/site.js';

const ctx = boot();
if (ctx) {
  const { reel } = ctx;
  const hero = document.querySelector('[data-scene="hero"]');
  const heroFrame = hero.querySelector('.frame');
  const mark = hero.querySelector('[data-hero-mark]');
  const j = mark.querySelector('.mono-j'), c = mark.querySelector('.mono-c');
  const titleFx = slit(hero.querySelector('[data-slit]'));
  // the offset that brings the C's opening (the transform origin, 77.2% 62.3% of the mark) to the frame's centre
  const toCentre = () => {
    const r = mark.getBoundingClientRect(), f = heroFrame.getBoundingClientRect();
    return { x: f.left + f.width / 2 - (r.left + r.width * 0.772), y: f.top + f.height / 2 - (r.top + r.height * 0.623) };
  };

  // Opening shot (≤ 1.2 s): the gate draws, the J drops in, the C turns into place, the title rolls through the slits.
  reel.intro((tl) => {
    gateIntro(tl, hero.querySelector('.gate'), 0.05);
    tl.fromTo(j, { y: -520, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'outOfCut' }, 0)
      .fromTo(c, { rotation: -200, scale: 0.5, opacity: 0, svgOrigin: '660.5 623.5' }, { rotation: 0, scale: 1, opacity: 1, duration: 0.95, ease: 'arrive', svgOrigin: '660.5 623.5' }, 0.12);
    titleFx.forEach((f, i) => tl.fromTo(f, { p: 0 }, { p: 1, duration: 0.95, ease: 'outOfCut' }, 0.22 + i * 0.12));
    tl.fromTo(hero.querySelectorAll('.hero-side, .hero-meta'), { opacity: 0 }, { opacity: 1, duration: 0.7, ease: 'arrive' }, 0.55);
  });

  // Scroll: the copy and gate clear, the mark scales around the C's opening until its dark channel fills the frame.
  reel.scene('hero', ({ main, exit, q }) => {
    main.fromTo(q('.hero-copy'), { opacity: 1, yPercent: 0 }, { opacity: 0, yPercent: 18, duration: 0.32, ease: 'power1.in' }, 0)
      .fromTo(q('.hero-meta'), { opacity: 1 }, { opacity: 0, duration: 0.2 }, 0)
      .fromTo(q('.gate'), { scale: 1, opacity: 1 }, { scale: 1.3, opacity: 0, duration: 0.45, ease: 'power1.in' }, 0.05)
      // push in: the C's opening travels to the centre of the frame, then the camera dives through it
      .fromTo(mark, { x: 0, y: 0, scale: 1 }, { x: () => toCentre().x, y: () => toCentre().y, scale: 3.4, duration: 0.5, ease: 'power2.inOut' }, 0)
      .to(mark, { scale: 18, duration: 0.5, ease: 'power3.in' }, 0.5);
    exit.to(mark, { scale: 120, duration: 0.7, ease: 'power2.in' }, 0);
  });

  // The rail: arrives out of the dark, then trucks right-to-left; the giant ground word drifts at a slower depth.
  reel.scene('rail', ({ enter, main, frame, q }) => {
    enter.fromTo(frame, { opacity: 0 }, { opacity: 1, duration: 0.6 }, 0.4)
      .fromTo(q('.rail-track, .rail-head'), { scale: 1.12 }, { scale: 1, duration: 0.8, ease: 'power2.out', transformOrigin: '50% 50%' }, 0.2);
    const track = q('.rail-track')[0];
    main.fromTo(track, { x: () => innerWidth * 0.32 }, { x: () => -(track.scrollWidth - innerWidth * 0.72) }, 0)
      .fromTo(q('.rail-ground'), { xPercent: 0 }, { xPercent: -28 }, 0);
  });

  readFill(ctx, 'statement');

  reel.scene('price', ({ enter, q }) => {
    const fx = slit(q('[data-slit], .display')[0]);
    fx.forEach((f, i) => enter.fromTo(f, { p: 0 }, { p: 1, duration: 0.4 }, 0.5 + i * 0.1));
  });

  // Ambient layer: the gate's spotlight leans toward a fine pointer (a damped follow), resting when it leaves.
  if (finePointer && !reduced) {
    const light = { x: 50, y: 6 };
    const toX = gsap.quickTo(light, 'x', { duration: 1.2, ease: 'power3.out', onUpdate: () => heroFrame.style.setProperty('--lx', `${light.x.toFixed(2)}%`) });
    const toY = gsap.quickTo(light, 'y', { duration: 1.2, ease: 'power3.out', onUpdate: () => heroFrame.style.setProperty('--ly', `${light.y.toFixed(2)}%`) });
    heroFrame.addEventListener('pointermove', (e) => { toX(30 + (e.clientX / innerWidth) * 40); toY(2 + (e.clientY / innerHeight) * 22); });
    heroFrame.addEventListener('pointerleave', () => { toX(50); toY(6); });
  }
  start(ctx);
}
