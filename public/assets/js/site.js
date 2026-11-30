// Shared wiring for every page: the reel (scroll playhead), smooth scroll, the masthead, the menu,
// the gate's opening shot and the signature type move (slit-scan) on display titles.
import { createReel } from '/assets/kit/reel.js';
import { registerEases } from '/assets/kit/ease.js';
import { typeFx } from '/assets/kit/type-fx.js';
import { createDust } from '/assets/js/gl/dust.js';

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
export const gsap = window.gsap;
if (gsap) registerEases(gsap);
typeFx.defaults({ font: 'inherit', weight: 'inherit' });
export { typeFx };

const root = document.documentElement;

/** Create the reel and page chrome. Returns { reel, lenis } or null when GSAP failed to load (the page stays complete and static). */
export function boot() {
  if (!gsap) { chrome(null, null); return null; }
  let lenis = null;
  if (!reduced && window.Lenis) {
    lenis = new window.Lenis({ autoRaf: false, lerp: 0.1, wheelMultiplier: 1 });
  }
  const reel = createReel({ lenis });
  chrome(reel, lenis);
  return { reel, lenis };
}

/** Start the reel, then honour a #hash that points into a pinned scene. */
export function start(ctx) {
  if (!ctx) return;
  flowTitles(ctx);
  ctx.reel.start();
  if (!reduced) { createDust({ reel: ctx.reel }); revealMedia(); }
  const hash = decodeURIComponent(location.hash.slice(1));
  if (hash) requestAnimationFrame(() => jumpTo(ctx, hash, true));
}

/** Scroll to an element; for a pinned scene, land where its main clip begins so the frame is fully on stage. */
export function jumpTo(ctx, id, immediate = false) {
  const el = document.getElementById(id);
  if (!el) return false;
  let y;
  const scenes = ctx?.reel?.scenes || [];
  const s = scenes.find((x) => x.name === el.dataset.scene);
  if (s && !s.flow && !ctx.reel.reduced) y = ctx.reel.mToScroll(2 * s.index + 1 + 0.02);
  else y = el.getBoundingClientRect().top + scrollY - (el.matches('[data-flow]') ? 0 : 0);
  if (ctx?.lenis) ctx.lenis.scrollTo(y, { immediate, duration: 1.4 });
  else scrollTo({ top: y, behavior: immediate || reduced ? 'auto' : 'smooth' });
  return true;
}

function chrome(reel, lenis) {
  const ctx = { reel, lenis };
  // masthead: solid after the first screen's top, hides while reading down, returns on the way up
  const mast = document.querySelector('[data-masthead]');
  let lastY = scrollY, acc = 0;
  const onScroll = (y) => {
    mast.classList.toggle('is-solid', y > 24);
    const d = y - lastY; lastY = y;
    if (document.documentElement.classList.contains('menu-open')) return;
    acc = Math.sign(d) === Math.sign(acc) ? acc + d : d;
    if (y < 120 || acc < -40) mast.classList.remove('is-hidden');
    else if (acc > 60) mast.classList.add('is-hidden');
  };
  if (reel) reel.onFrame(() => { if (scrollY !== lastY) onScroll(scrollY); });
  else addEventListener('scroll', () => onScroll(scrollY), { passive: true });
  mast.addEventListener('focusin', () => mast.classList.remove('is-hidden'));
  onScroll(scrollY);

  // menu
  const menu = document.getElementById('menu');
  const openBtn = document.querySelector('[data-menu-open]');
  openBtn?.addEventListener('click', () => {
    if (typeof menu.showModal !== 'function') { location.href = '/contact/'; return; }
    menu.showModal();
    root.classList.add('menu-open');
    lenis?.stop();
  });
  const closeMenu = () => menu.open && menu.close();
  menu?.querySelector('[data-menu-close]')?.addEventListener('click', closeMenu);
  menu?.addEventListener('close', () => { root.classList.remove('menu-open'); lenis?.start(); openBtn?.focus(); });
  menu?.addEventListener('click', (e) => { if (e.target === menu) closeMenu(); });

  // in-page anchors go through the reel so pinned scenes land on stage
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"], a[data-to-top]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    if (a.hasAttribute('data-to-top')) {
      e.preventDefault();
      if (lenis) lenis.scrollTo(0, { duration: 1.6 }); else scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      return;
    }
    const id = decodeURIComponent(a.getAttribute('href').slice(1));
    if (id && jumpTo(ctx, id)) { e.preventDefault(); history.replaceState(null, '', `#${id}`); }
  });

  // print buttons on resource pages
  document.querySelectorAll('[data-print]').forEach((b) => b.addEventListener('click', () => print()));
}

/* ---------- the gate: lines draw outwards from their corners ---------- */
export function gateIntro(tl, gate, at = 0) {
  if (!gate) return;
  const q = (s) => gate.querySelectorAll(s);
  tl.fromTo(q('.g-tl, .g-tr, .g-b'), { scaleX: 0 }, { scaleX: 1, duration: 1.05, ease: 'inShot', stagger: 0.06 }, at)
    .fromTo(q('.g-r, .g-l'), { scaleY: 0 }, { scaleY: 1, duration: 1.05, ease: 'inShot' }, at + 0.08)
    .fromTo(q('.g-streak'), { scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: 'outOfCut' }, at + 0.45);
}

/** Cast slit-scan on each line of a [data-slit] title. Returns the effects (their rest pose is the plain title). */
export function slit(container) {
  if (!container) return [];
  const targets = container.querySelectorAll('.line > span');
  const list = targets.length ? [...targets] : [container];
  return list.map((el) => typeFx(el, 'slit-scan', { bands: 7, gap: 0.5 }));
}

/** The standard opening shot of an inner page. */
export function titleScene(ctx, name = 'title') {
  if (!ctx) return;
  const { reel } = ctx;
  const el = document.querySelector(`[data-scene="${name}"]`);
  if (!el) return;
  const fx = slit(el.querySelector('[data-slit]'));
  const extras = el.querySelectorAll('.crumb, .lede, .jump, .title-copy > .actions, .post-meta');
  reel.intro((tl) => {
    gateIntro(tl, el.querySelector('.gate'));
    fx.forEach((f, i) => tl.fromTo(f, { p: 0 }, { p: 1, duration: 0.95, ease: 'outOfCut' }, 0.12 + i * 0.12));
    if (extras.length) tl.fromTo(extras, { opacity: 0 }, { opacity: 1, duration: 0.7, stagger: 0.07, ease: 'arrive' }, 0.4);
  });
  reel.scene(name, ({ main, q }) => {
    // a slow optical push on the title while the gate opens past the frame
    main.fromTo(q('.title-copy'), { scale: 1 }, { scale: 1.05, transformOrigin: '0% 100%' }, 0);
    const gate = q('.gate');
    if (gate.length) main.fromTo(gate, { scale: 1, opacity: 1 }, { scale: 1.06, opacity: 0.35 }, 0);
  });
}

/** A statement paragraph lit word by word as the scroll reads it. */
export function readFill(ctx, name) {
  const el = document.querySelector(`[data-scene="${name}"] [data-readfill]`);
  if (!el || !ctx) return;
  const fx = typeFx(el, 'read-fill', { dim: 0.18, soft: 4 });
  if (!ctx.reel.reduced) fx.p = 0; // dim until the scroll reads it
  ctx.reel.scene(name, ({ main }) => { main.fromTo(fx, { p: 0 }, { p: 1, duration: 0.82 }, 0.05); });
}

/** Section titles in reading scenes come into focus as their section rises into the frame (blur-resolve). */
function flowTitles(ctx) {
  document.querySelectorAll('[data-scene][data-flow]').forEach((scene) => {
    const h = scene.querySelector('.display-2:not([data-slit])');
    if (!h || h.closest('.tfx')) return;
    const fx = typeFx(h, 'blur-resolve', { blur: 9, track: 0.1 });
    if (!ctx.reel.reduced) fx.p = 0;
    ctx.reel.scene(scene.dataset.scene, ({ enter }) => { enter.fromTo(fx, { p: 0 }, { p: 1, duration: 0.45 }, 0.4); });
  });
}

/** Pictures below the fold open like a shutter as they enter, the image settling from a slight push-in. */
function revealMedia() {
  if (!gsap || !('IntersectionObserver' in window)) return;
  const els = [...document.querySelectorAll('.cover, .sheet-item > img')].filter((el) => el.getBoundingClientRect().top > innerHeight * 0.9);
  if (!els.length) return;
  els.forEach((el) => el.classList.add('reveal-ready'));
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target; io.unobserve(el);
    gsap.fromTo(el, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.05, ease: 'inShot', onComplete: () => { el.classList.remove('reveal-ready'); el.style.clipPath = ''; } });
    const inner = el.matches('img') ? null : el.querySelector(':scope > svg, :scope > img');
    if (inner) gsap.fromTo(inner, { scale: 1.16 }, { scale: 1, duration: 1.5, ease: 'inShot', clearProps: 'transform' });
  }), { rootMargin: '0px 0px -10% 0px' });
  els.forEach((el) => io.observe(el));
}
