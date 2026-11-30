// Services: the reel. Title card, then nine pinned scenes, each cutting in its own way and performing its craft.
import { boot, start, titleScene, slit, reduced, finePointer, gsap } from '/assets/js/site.js';
import { CRAFTS, AMBIENT } from '/assets/js/crafts.js';

const ctx = boot();
const scenes = [...document.querySelectorAll('.svc[data-scene]')];
const MAIN_FROM = 0.04, MAIN_SPAN = 0.92; // where in each scene's main clip the craft plays

const performers = scenes.map((el) => {
  const name = el.dataset.scene;
  const make = CRAFTS[name];
  const pose = { p: 0 }; // plain actors keep their creation value until first keyed
  const seek = (p) => {
    if (!ctx || ctx.reel.reduced) { pose.p = p; perf.render(p, 0); return; }
    const s = ctx.reel.scenes.find((x) => x.name === name);
    const y = ctx.reel.mToScroll(2 * s.index + 1 + MAIN_FROM + MAIN_SPAN * p);
    if (ctx.lenis) ctx.lenis.scrollTo(y, { duration: 0.9 }); else scrollTo({ top: y, behavior: 'smooth' });
  };
  const perf = make(el, { seek, finePointer, gsap, reduced });
  return { el, name, pose, perf, last: -1 };
});

if (ctx) {
  const { reel } = ctx;
  titleScene(ctx);

  // how each scene takes over the frame from the one before
  const cutIn = (enter, frame, type, prev) => {
    switch (type) {
      case 'wipe-up': enter.fromTo(frame, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.inOut' }, 0); break;
      case 'wipe-left': enter.fromTo(frame, { clipPath: 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.inOut' }, 0); break;
      case 'diagonal': enter.fromTo(frame, { clipPath: 'polygon(135% 0%, 160% 0%, 160% 100%, 105% 100%)' }, { clipPath: 'polygon(-35% 0%, 160% 0%, 160% 100%, -65% 100%)', ease: 'power2.inOut' }, 0); break;
      case 'iris': {
        const at = () => {
          const g = prev?.querySelector('.vc-glass, .va-rig') || prev, f = prev.getBoundingClientRect(), r = g.getBoundingClientRect();
          return `${Math.round(r.left + r.width * (g.matches('.va-rig') ? 0.88 : 0.5) - f.left)}px ${Math.round(r.top + r.height / 2 - f.top)}px`;
        };
        enter.fromTo(frame, { clipPath: () => `circle(0% at ${at()})` }, { clipPath: () => `circle(150% at ${at()})`, ease: 'power2.in' }, 0);
        break;
      }
      case 'dissolve': enter.fromTo(frame, { opacity: 0 }, { opacity: 1 }, 0); break;
      default: break; // 'hard' and 'match': the opaque frame replaces the last one on a single tick
    }
  };

  performers.forEach(({ el, name, pose }, i) => {
    const prevFrame = i ? scenes[i - 1].querySelector('.frame') : null;
    const fx = slit(el.querySelector('[data-slit]'));
    reel.scene(name, ({ enter, main, frame, q }) => {
      cutIn(enter, frame, el.dataset.cutType, prevFrame);
      const hard = ['hard', 'match'].includes(el.dataset.cutType);
      // a wipe reveals the copy late in the cut; a hard or match cut is one tick long, so its titles land early in the hold
      const clip = hard ? main : enter;
      if (hard && !reel.reduced) fx.forEach((f) => { f.p = 0; });
      fx.forEach((f) => clip.fromTo(f, { p: 0 }, { p: 1, duration: hard ? 0.16 : 0.42 }, hard ? 0 : 0.52));
      clip.fromTo(q('.svc-num, .svc-line, .svc-who, .actions, .keys'), { opacity: 0 }, { opacity: 1, duration: hard ? 0.1 : 0.3, stagger: hard ? 0.01 : 0.03 }, hard ? 0.04 : 0.62);
      main.fromTo(pose, { p: 0 }, { p: 1, duration: MAIN_SPAN }, MAIN_FROM);
    });
  });

  // the match cuts: on the cut tick, the incoming craft starts from the outgoing one's finished pose
  reel.onFrame((f) => {
    for (const x of performers) {
      const live = reel.onScreen(x.name);
      if (!live) continue;
      const ambient = AMBIENT.has(x.name) && !f.reduced;
      if (x.pose.p !== x.last || ambient) { x.perf.render(x.pose.p, f.reduced ? 0 : f.time); x.last = x.pose.p; }
    }
  });
  start(ctx);
  if (reel.reduced) performers.forEach((x) => x.perf.render(1, 0));
} else {
  performers.forEach((x) => x.perf.render(1, 0));
}
