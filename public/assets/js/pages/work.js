// Work: filter the gallery; every piece plays in-page (player.js). Tiles that stay glide to their new places (FLIP, a settle curve); tiles that arrive fade up from the ground.
import { boot, start, titleScene, gsap, reduced } from '/assets/js/site.js';
import { initPlayer } from '/assets/js/player.js';

const ctx = boot();
if (ctx) titleScene(ctx);

const chips = [...document.querySelectorAll('[data-filter]')];
const tiles = [...document.querySelectorAll('[data-gallery] .tile')];
const status = document.querySelector('.filter-status');

function apply(filter, animate = true) {
  const before = new Map(tiles.filter((t) => !t.hidden).map((t) => [t, t.getBoundingClientRect()]));
  chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.filter === filter)));
  let shown = 0;
  tiles.forEach((t) => { const on = filter === 'all' || t.dataset.cats.split('|').includes(filter); t.hidden = !on; if (on) shown++; });
  status.textContent = filter === 'all' ? `Showing all ${shown} pieces` : `Showing ${shown} of ${tiles.length} pieces: ${filter}`;
  ctx?.reel.measure();
  if (!animate || reduced || !gsap) return;
  tiles.filter((t) => !t.hidden).forEach((t, i) => {
    const a = before.get(t), b = t.getBoundingClientRect();
    if (a) gsap.fromTo(t, { x: a.left - b.left, y: a.top - b.top }, { x: 0, y: 0, duration: 0.55, ease: 'settle', overwrite: true, clearProps: 'transform' });
    else gsap.fromTo(t, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.5, delay: i * 0.03, ease: 'arrive', overwrite: true, clearProps: 'transform,opacity' });
  });
}

chips.forEach((c) => c.addEventListener('click', () => {
  const f = c.dataset.filter;
  apply(f);
  const url = new URL(location.href);
  if (f === 'all') url.searchParams.delete('filter'); else url.searchParams.set('filter', f);
  history.replaceState(null, '', url);
}));

const initial = new URL(location.href).searchParams.get('filter');
if (initial && chips.some((c) => c.dataset.filter === initial)) apply(initial, false);
start(ctx);
initPlayer(ctx);
