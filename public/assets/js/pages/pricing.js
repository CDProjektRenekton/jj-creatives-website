// Pricing: tick services, and the starting total rolls on an odometer to the exact sum of the published rates.
import { boot, start, titleScene, typeFx, gsap, reduced } from '/assets/js/site.js';

const ctx = boot();
if (ctx) titleScene(ctx);

const form = document.querySelector('[data-planner]');
const boxes = [...form.querySelectorAll('input[name="svc"]')];
const out = form.querySelector('[data-sum]');
const cta = form.querySelector('[data-planner-cta]');
const max = boxes.reduce((s, b) => s + +b.dataset.from, 0);
const fmt = (n) => `₱${n.toLocaleString('en-PH')}`;

// the odometer's digit columns come from its widest value
const odo = typeFx(out, 'odometer', { text: fmt(max), zeros: false, colors: [getComputedStyle(out).color, '#e9c976'], reduced: false });
odo.value = 0;
const roll = { v: 0 };

function update() {
  const picked = boxes.filter((b) => b.checked);
  const sum = picked.reduce((s, b) => s + +b.dataset.from, 0);
  if (reduced || !gsap) odo.value = sum;
  else gsap.to(roll, { v: sum, duration: 0.7, ease: 'roll', overwrite: true, onUpdate: () => { odo.value = Math.round(roll.v); } });
  const url = new URL('/contact/', location.origin);
  if (picked.length) url.searchParams.set('services', picked.map((b) => b.value).join(','));
  if (sum) url.searchParams.set('estimate', String(sum));
  cta.href = url.pathname + url.search;
}
boxes.forEach((b) => b.addEventListener('change', update));
update();
start(ctx);
