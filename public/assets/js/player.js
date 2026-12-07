// The player: a work opens in-page, cut like the rest of the site. The room goes dark, a gold line draws across
// the middle of the screen and opens into the picture (the letterbox), and the title rises into place. Films stream
// from where they live (Google Drive or YouTube); drawings, design and renders open large. Multi-part works (episodes,
// interviews, a logo's versions) switch with the chips under the picture. Esc, the close button or a click in the dark closes it;
// the arrow keys step through the works on the page. ?play=<slug>&part=<n> opens a work directly, and so does a
// link with data-play (plus data-part for one of its parts).
// The works come from the page's <script id="work-data"> (src/pages/shared.js, workData). Tiles are a[data-play].
import { gsap, reduced } from '/assets/js/site.js';
import { wmPattern } from '/assets/js/watermark.js';

const ICON = {
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg>',
  next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5L16 12l-6.5 6.5"/></svg>',
};

export function initPlayer(ctx) {
  const dataEl = document.getElementById('work-data');
  if (!dataEl || typeof HTMLDialogElement !== 'function') return null;
  const works = JSON.parse(dataEl.textContent);
  const bySlug = new Map(works.map((w) => [w.slug, w]));
  const root = document.documentElement;
  const motion = !!gsap && !reduced;

  const dlg = document.createElement('dialog');
  dlg.className = 'player';
  dlg.setAttribute('aria-labelledby', 'player-title');
  dlg.innerHTML = `
  <div class="player-veil"></div>
  <div class="player-shell">
    <header class="player-head">
      <div class="player-heading">
        <p class="player-kicker"><span class="player-count"></span><span class="player-where"></span></p>
        <h2 class="player-title" id="player-title"><span></span></h2>
      </div>
      <div class="player-ctrl">
        <button type="button" class="player-btn" data-step="-1" aria-label="Previous work">${ICON.prev}</button>
        <button type="button" class="player-btn" data-step="1" aria-label="Next work">${ICON.next}</button>
        <button type="button" class="player-btn player-close" aria-label="Close">${ICON.close}</button>
      </div>
    </header>
    <div class="player-stage">
      <span class="player-line" aria-hidden="true"></span>
      <div class="player-frame"></div>
    </div>
    <footer class="player-foot">
      <div class="player-parts" role="group" aria-label="Parts"></div>
      <p class="player-note"></p>
      <a class="player-open link-arrow" target="_blank" rel="noopener"></a>
    </footer>
  </div>`;
  document.body.append(dlg);
  const $ = (s) => dlg.querySelector(s);
  const veil = $('.player-veil'), stage = $('.player-stage'), frame = $('.player-frame'), line = $('.player-line');
  const titleIn = $('.player-title > span'), count = $('.player-count'), where = $('.player-where');
  const parts = $('.player-parts'), note = $('.player-note'), openLink = $('.player-open');
  const steps = dlg.querySelectorAll('[data-step]');
  const fades = () => [$('.player-kicker'), $('.player-ctrl'), parts, note, openLink];
  // the watermark over pictures (not films, which play in their own player)
  const tpl = document.createElement('template');
  tpl.innerHTML = `<svg class="player-mark" aria-hidden="true" focusable="false"><defs>${wmPattern('player-wm')}</defs><rect width="100%" height="100%" fill="url(#player-wm)"/></svg>`;
  const mark = tpl.content.firstElementChild;

  let cur = null, part = 0, opener = null, busy = false;

  // the works on the page, in order, skipping filtered-out tiles
  const list = () => {
    const seen = new Set();
    return [...document.querySelectorAll('a[data-play]')]
      .filter((a) => !a.closest('[hidden]') && bySlug.has(a.dataset.play))
      .map((a) => a.dataset.play).filter((s) => !seen.has(s) && seen.add(s));
  };

  function setURL() {
    const u = new URL(location.href);
    if (cur) { u.searchParams.set('play', cur.slug); if (part) u.searchParams.set('part', part + 1); else u.searchParams.delete('part'); }
    else { u.searchParams.delete('play'); u.searchParams.delete('part'); }
    history.replaceState(history.state, '', u);
  }

  // put one part of a work into the frame
  function mount(w, i) {
    part = Math.max(0, Math.min(i, w.parts.length - 1));
    const p = w.parts[part];
    stage.style.setProperty('--a', p.a);
    frame.replaceChildren();
    frame.style.backgroundImage = w.thumb ? `url("${w.thumb}")` : '';
    frame.classList.add('is-loading');
    let el;
    if (w.kind === 'video') {
      el = document.createElement('iframe');
      el.title = w.parts.length > 1 ? `${w.title}: ${p.label}` : w.title;
      el.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture';
      el.allowFullscreen = true;
      el.referrerPolicy = 'strict-origin-when-cross-origin';
      el.src = p.embed;
    } else {
      el = document.createElement('img');
      el.alt = w.title; el.decoding = 'async'; el.src = p.img;
    }
    el.addEventListener('load', () => frame.classList.remove('is-loading'), { once: true });
    frame.append(el);
    if (w.kind !== 'video') frame.append(mark);
    parts.hidden = w.parts.length < 2;
    parts.querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-pressed', String(k === part)));
    // a link to where the piece lives, when it lives somewhere else
    openLink.hidden = !p.open;
    if (p.open) openLink.href = p.open; else openLink.removeAttribute('href');
    openLink.textContent = w.kind === 'pdf' ? 'Open the PDF' : w.kind === 'image' ? `Full size on ${p.host}` : `Watch on ${p.host}`;
  }

  function fill(w) {
    cur = w;
    titleIn.textContent = w.title;
    where.textContent = w.client ? `${w.group} · ${w.client}` : w.group;
    note.textContent = w.note;
    const L = list(), k = L.indexOf(w.slug);
    count.textContent = k >= 0 && L.length > 1 ? `${String(k + 1).padStart(2, '0')} / ${String(L.length).padStart(2, '0')}` : '';
    steps.forEach((b) => { b.hidden = L.length < 2; });
    parts.replaceChildren(...w.parts.map((q, n) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.textContent = q.label;
      b.addEventListener('click', () => switchPart(n));
      return b;
    }));
  }

  // the cut in: the line draws, opens into the picture, the title rises, the rest arrives
  function cutIn(first) {
    if (!motion) return;
    const t = gsap.timeline();
    if (first) t.fromTo(veil, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: 'power1.out' }, 0);
    t.fromTo(line, { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: 0.5, ease: 'outOfCut' }, first ? 0.12 : 0)
      .fromTo(frame, { clipPath: 'inset(50% 0% 50% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.85, ease: 'inShot', clearProps: 'clipPath' }, '>-0.12')
      .to(line, { opacity: 0, duration: 0.35 }, '<0.3')
      .fromTo(titleIn, { yPercent: 112 }, { yPercent: 0, duration: 0.85, ease: 'arrive' }, first ? 0.3 : 0.15)
      .fromTo(fades(), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.05, ease: 'arrive', clearProps: 'transform' }, '<0.12');
  }
  // the cut out: the picture closes to the line
  function cutOut(last) {
    if (!motion) return Promise.resolve();
    const t = gsap.timeline();
    t.to(frame, { clipPath: 'inset(50% 0% 50% 0%)', duration: 0.42, ease: 'power2.in' }, 0)
      .to(titleIn, { yPercent: -112, duration: 0.36, ease: 'power2.in' }, 0)
      .to(fades(), { opacity: 0, duration: 0.25 }, 0);
    if (last) t.to(veil, { opacity: 0, duration: 0.4, ease: 'power1.in' }, 0.22);
    return t.then();
  }

  async function show(slug, i = 0) {
    const w = bySlug.get(slug);
    if (!w || busy) return;
    busy = true;
    try {
    const first = !dlg.open;
    if (first) {
      opener = document.activeElement;
      dlg.showModal();
      root.classList.add('player-on');
      ctx?.lenis?.stop();
    } else {
      await cutOut(false);
      frame.replaceChildren();
    }
    fill(w); mount(w, i); setURL();
    cutIn(first);
    if (first) $('.player-close').focus({ preventScroll: true });
    } finally { busy = false; }
  }

  async function hide() {
    if (!dlg.open || busy) return;
    busy = true;
    try {
    await cutOut(true);
    frame.replaceChildren();          // stops playback
    dlg.close();
    root.classList.remove('player-on');
    ctx?.lenis?.start();
    cur = null; part = 0; setURL();
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    } finally { busy = false; }
  }

  function step(d) {
    if (!cur) return;
    const L = list(); if (L.length < 2) return;
    const k = L.indexOf(cur.slug);
    show(L[(k + d + L.length) % L.length]);
  }

  function switchPart(n) {
    if (!cur || n === part) return;
    const swap = () => { mount(cur, n); setURL(); };
    if (!motion) { swap(); return; }
    gsap.to(frame, { opacity: 0, duration: 0.2, ease: 'power1.in', onComplete: () => { swap(); gsap.to(frame, { opacity: 1, duration: 0.4, ease: 'power1.out' }); } });
  }

  // wiring
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[data-play]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (!bySlug.has(a.dataset.play)) return;
    e.preventDefault();
    show(a.dataset.play, +a.dataset.part || 0);
  }, true);
  $('.player-close').addEventListener('click', hide);
  steps.forEach((b) => b.addEventListener('click', () => step(+b.dataset.step)));
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); hide(); });
  dlg.addEventListener('click', (e) => { if (e.target === veil || e.target === stage || e.target === dlg || e.target.classList.contains('player-shell')) hide(); });
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  });

  const q = new URL(location.href).searchParams;
  if (bySlug.has(q.get('play'))) show(q.get('play'), (parseInt(q.get('part'), 10) || 1) - 1);
  return { show, hide };
}
