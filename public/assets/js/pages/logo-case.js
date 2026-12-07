// A logo case study. The pinned "process" scene replays the logo being made, scrubbed by the scroll:
//   01 Sketch        guides rule the board, the pencil goes over the shapes twice, overshoots, shades the dark parts
//   02 Illustration  the outline is inked with the pen, its anchors and handles follow the pen, the colour floods in
//   03 Final         the paper becomes the logo's own ground, the finished artwork lands, a light passes over it
// The three steps are buttons too: they scroll to their stage (or, under reduced motion, show it).
// A logo with several versions lists them under the palette; each opens in the player.
import { boot, start, titleScene, gsap, reduced } from '/assets/js/site.js';
import { initPlayer } from '/assets/js/player.js';

const ctx = boot();
if (ctx) titleScene(ctx);
initPlayer(ctx); // a logo's versions open large (only when the page lists them)

const scene = document.querySelector('[data-scene="process"]');
const svg = scene?.querySelector('.lp-art');
const steps = [...scene.querySelectorAll('.lp-step')];
const texts = [...scene.querySelectorAll('.lp-text')];
const MARK = [0.3, 0.64, 1];           // where each stage is complete (on the 0 → 1 replay)

let proc = null;
if (gsap && svg) {
  const $ = (s) => [...svg.querySelectorAll(s)];
  const off = (v) => ({ attr: { 'stroke-dashoffset': v } });
  const vb = svg.viewBox.baseVal;
  proc = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  proc.set({}, {}, 1);
  // 01 sketch
  proc.fromTo($('.lp-guides > *'), off(1), { ...off(0), duration: 0.07, stagger: 0.012, ease: 'power1.inOut' }, 0)
    .fromTo($('.lp-sketch-a > path'), off(1), { ...off(0), duration: 0.09, stagger: { amount: 0.15 }, ease: 'power1.inOut' }, 0.04)
    .fromTo($('.lp-sketch-b > path'), off(1), { ...off(0), duration: 0.08, stagger: { amount: 0.1 }, ease: 'power1.inOut' }, 0.1)
    .fromTo($('.lp-sketch-c > path'), { opacity: 0 }, { opacity: 1, duration: 0.02, stagger: { amount: 0.15 } }, 0.12)   // the overshoots, as each line ends
    .fromTo($('.lp-hatch'), { opacity: 0 }, { opacity: 1, duration: 0.06, ease: 'power1.inOut' }, 0.21)                 // then the shading
  // 02 illustration: ink over the sketch, the pen's points follow, then flat colour
    .to('.lp-sketch', { opacity: 0.32, duration: 0.05 }, 0.31)
    .to('.lp-guides', { opacity: 0.35, duration: 0.05 }, 0.31)
    .fromTo($('.lp-ink > path'), off(1), { ...off(0), duration: 0.08, stagger: { amount: 0.13 }, ease: 'power1.inOut' }, 0.32)
    .fromTo(svg.querySelector('.lp-sweep'), { attr: { width: 0 } }, { attr: { width: vb.width }, duration: 0.2, ease: 'power1.inOut' }, 0.33)
    .fromTo($('.lp-fills > path'), { opacity: 0 }, { opacity: 1, duration: 0.05, stagger: { amount: 0.03 } }, 0.54)
    .fromTo('.lp-wm', { opacity: 0 }, { opacity: 1, duration: 0.05 }, 0.54)   // the watermark comes with the colour
    .to(['.lp-sketch', '.lp-guides'], { opacity: 0, duration: 0.05 }, 0.56)
    .to('.lp-pen', { opacity: 0, duration: 0.05 }, 0.6)
  // 03 final: the paper turns to the logo's ground, the artwork lands, the light crosses it
    .fromTo('.lp-ground', { opacity: 0 }, { opacity: 1, duration: 0.08 }, 0.66)
    .fromTo('.lp-final', { opacity: 0 }, { opacity: 1, duration: 0.08 }, 0.7)
    .to('.lp-ink', { opacity: 0, duration: 0.06 }, 0.7)
    .fromTo('.lp-sheen', { x: 0 }, { x: vb.width * 1.4, duration: 0.16, ease: 'power1.inOut' }, 0.8)
    .fromTo('.lp-board figcaption', { opacity: 1 }, { opacity: 0, duration: 0.05 }, 0.68);
  // the words and the step markers follow the stages
  texts.forEach((el, k) => {
    if (k > 0) proc.fromTo(el, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.04, immediateRender: false }, MARK[k - 1] + 0.01);
    if (k < texts.length - 1) proc.fromTo(el, { opacity: 1, y: 0 }, { opacity: 0, y: -14, duration: 0.02, immediateRender: false }, MARK[k] - 0.01);
  });
  steps.forEach((el, k) => proc.fromTo(el.querySelector('i'), { '--p': 0 }, { '--p': 1, duration: (MARK[k] - (MARK[k - 1] || 0)) * 0.94 }, MARK[k - 1] || 0));
  texts.forEach((el, k) => { if (k) gsap.set(el, { opacity: 0 }); });
}

let phase = -1;
const show = (p) => {
  proc?.progress(p);
  const k = p < MARK[0] - 0.01 ? 0 : p < MARK[1] - 0.01 ? 1 : 2;
  if (k !== phase) { phase = k; steps.forEach((el, j) => (j === k ? el.setAttribute('aria-current', 'step') : el.removeAttribute('aria-current'))); }
};

if (ctx && proc) {
  const { reel } = ctx;
  const drive = { p: 0 };
  reel.scene('process', ({ enter, main, q }) => {
    enter.fromTo(q('.lp-board'), { scale: 0.92, opacity: 0.4 }, { scale: 1, opacity: 1, duration: 0.7, ease: 'power2.out' }, 0.2);
    main.fromTo(drive, { p: 0 }, { p: 1 }, 0);
  });
  let last = -1;
  reel.onFrame(() => { if (drive.p !== last) { last = drive.p; show(last); } });
  // the step buttons go to their stage
  steps.forEach((el, k) => el.querySelector('button').addEventListener('click', () => {
    const target = MARK[k] - 0.012;   // the stage complete, its words still up
    if (reduced) { show(target); return; }
    const s = reel.scenes.find((x) => x.name === 'process');
    const y = reel.mToScroll(2 * s.index + 1 + target);
    if (ctx.lenis) ctx.lenis.scrollTo(y, { duration: 1.4 }); else scrollTo({ top: y, behavior: 'smooth' });
  }));
} else {
  show(1);
}
start(ctx);
