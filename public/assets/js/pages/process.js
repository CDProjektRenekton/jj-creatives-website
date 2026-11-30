// Process: the six stages ride a film strip that the scroll pulls through the gate; the frame in the gate lights up.
import { boot, start, titleScene } from '/assets/js/site.js';

const ctx = boot();
if (ctx) {
  const { reel } = ctx;
  titleScene(ctx);
  const scene = document.querySelector('[data-scene="strip"]');
  const strip = scene.querySelector('.strip'), frames = [...strip.children], bar = scene.querySelector('.strip-progress');
  const pose = { p: 0 };
  reel.scene('strip', ({ main }) => { main.fromTo(pose, { p: 0 }, { p: 1 }, 0); });
  let last = -1, active = -1;
  reel.onFrame(() => {
    if (pose.p === last || reel.reduced) return;
    last = pose.p;
    const travel = strip.scrollWidth - innerWidth * 0.72;
    strip.style.transform = `translate3d(${(-travel * pose.p).toFixed(1)}px,0,0)`;
    bar.style.setProperty('--p', pose.p.toFixed(4));
    const k = Math.min(frames.length - 1, Math.round(pose.p * (frames.length - 1)));
    if (k !== active) { frames.forEach((f, i) => f.classList.toggle('on', i === k)); active = k; }
  });
  start(ctx);
  if (reel.reduced) frames.forEach((f) => f.classList.add('on'));
}
