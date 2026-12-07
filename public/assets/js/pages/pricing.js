// Pricing: tick services and set how many; the starting total rolls on an odometer to the exact sum of the published
// rates (plus the rush fee when it is on), the quote is itemised beside it, and "Get an exact quote" carries it into
// the contact form (public/assets/js/quote.js). A link back here with ?services=… ticks the same picks again.
import { boot, start, titleScene, typeFx, gsap, reduced } from '/assets/js/site.js';
import { MAX_QTY, peso, clampQty, rateData, readQuote, quoteQuery, priceQuote } from '/assets/js/quote.js';

const ctx = boot();
if (ctx) titleScene(ctx);

const data = rateData();
const form = document.querySelector('[data-planner]');
const rows = [...form.querySelectorAll('.rate-row')];
const box = (r) => r.querySelector('input[name="svc"]');
const qty = (r) => r.querySelector('.qty input');
const rush = form.querySelector('input[name="rush"]');
const out = form.querySelector('[data-sum]');
const list = form.querySelector('[data-lines]');
const empty = list.querySelector('.planner-empty');
const deposit = form.querySelector('[data-deposit]');
const said = form.querySelector('[data-said]');
const cta = form.querySelector('[data-planner-cta]');
const dock = form.querySelector('[data-dock]');          // phones: the total, docked while the list is in view
const dockSum = dock.querySelector('[data-dock-sum]');
let dockWant = false, listIn = false, totalIn = false;
const dockShow = () => {
  const on = dockWant && listIn && !totalIn;
  dock.classList.toggle('is-on', on);
  dock.setAttribute('aria-hidden', String(!on));
  dock.tabIndex = on ? 0 : -1;
};
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([e]) => { listIn = e.isIntersecting; dockShow(); }).observe(form.querySelector('fieldset'));
  new IntersectionObserver(([e]) => { totalIn = e.isIntersecting; dockShow(); }, { threshold: 0.25 }).observe(form.querySelector('.planner-total'));
}

// the odometer's digit columns come from its widest value; unused leading columns are dropped
const odo = typeFx(out, 'odometer', { text: peso(MAX_QTY * Object.values(data.rates).reduce((s, r) => s + r.from, 0) * (1 + data.rushPct / 100)), zeros: false, colors: [getComputedStyle(out).color, '#e9c976'], reduced: false });
odo.value = 0;
const roll = { v: 0 };

// the itemised lines, keyed by service, so a line that stays keeps its place and only its numbers change
const lineEls = new Map();
function lineEl(key) {
  let li = lineEls.get(key);
  if (!li) {
    li = document.createElement('li');
    li.innerHTML = '<span class="pl-name"></span><span class="pl-qty"></span><span class="pl-amt"></span>';
    lineEls.set(key, li);
    li.classList.add('is-new');
    requestAnimationFrame(() => requestAnimationFrame(() => li.classList.remove('is-new')));
  }
  return li;
}

const pick = () => ({ items: rows.filter((r) => box(r).checked).map((r) => ({ slug: box(r).value, qty: clampQty(qty(r).value) })), rush: rush.checked });

function update() {
  const q = priceQuote(pick(), data);
  // rows: the line total beside each stepper, the stepper's limits
  for (const r of rows) {
    const l = q.lines.find((x) => x.slug === box(r).value);
    r.querySelector('[data-line]').textContent = l ? peso(l.amount) : '';
    const n = clampQty(qty(r).value);
    r.querySelector('[data-step="-"]').disabled = n <= 1;
    r.querySelector('[data-step="+"]').disabled = n >= MAX_QTY;
  }
  // the total
  if (reduced || !gsap) odo.value = q.total;
  else gsap.to(roll, { v: q.total, duration: 0.7, ease: 'roll', overwrite: true, onUpdate: () => { odo.value = Math.round(roll.v); } });
  // the itemised quote
  const keep = new Set();
  for (const l of q.lines) {
    const li = lineEl(l.slug); keep.add(l.slug);
    li.children[0].textContent = l.title;
    li.children[1].textContent = `× ${l.qty}`;
    li.children[2].textContent = peso(l.amount);
  }
  if (q.rush && q.lines.length) {
    const li = lineEl('rush'); keep.add('rush'); li.classList.add('pl-rush');
    li.children[0].textContent = 'Rush fee';
    li.children[1].textContent = `+${data.rushPct}%`;
    li.children[2].textContent = peso(q.rushFee);
  }
  for (const [k, li] of lineEls) if (!keep.has(k)) { li.remove(); lineEls.delete(k); }
  const order = [...q.lines.map((l) => l.slug), 'rush'].filter((k) => keep.has(k)).map((k) => lineEls.get(k));
  order.forEach((li, i) => { if (list.children[i + 1] !== li) list.insertBefore(li, list.children[i + 1] || null); });
  empty.hidden = q.lines.length > 0;
  deposit.textContent = q.total ? `${data.depositPct}% deposit to book: ${peso(q.deposit)}` : `A ${data.depositPct}% deposit books your dates.`;
  said.textContent = q.lines.length ? `Estimated starting total ${peso(q.total)}${q.rush ? ', rush included' : ''}.` : 'Nothing picked yet.';
  dockSum.textContent = peso(q.total);
  dockWant = q.lines.length > 0; dockShow();
  const query = quoteQuery(q);
  cta.href = `/contact/${query ? `?${query}` : ''}`;
}

// the rows open a stepper when ticked; the page's scenes re-measure once the row has opened or closed
let remeasure = 0;
const settle = () => { clearTimeout(remeasure); remeasure = setTimeout(() => ctx?.reel.measure(), 420); };
for (const r of rows) {
  box(r).addEventListener('change', () => { update(); settle(); });
  const input = qty(r);
  r.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => {
    input.value = clampQty(+input.value + (b.dataset.step === '+' ? 1 : -1));
    update();
    if (b.disabled) input.focus();   // the button just ran out: keep the focus on the stepper
  }));
  input.addEventListener('input', () => { if (input.value !== '') update(); });
  input.addEventListener('change', () => { input.value = clampQty(input.value); update(); });
}
rush.addEventListener('change', update);
// Enter in a quantity box only settles the number (the planner is never sent anywhere itself)
form.addEventListener('submit', (e) => { e.preventDefault(); const el = document.activeElement; if (el?.matches('.qty input')) { el.value = clampQty(el.value); update(); } });

// picks carried in the URL (from Contact's "Change it", or a service's "From ₱…" link)
const carried = readQuote(new URLSearchParams(location.search), data.rates);
for (const { slug, qty: n } of carried.items) { const r = form.querySelector(`[data-row="${slug}"]`); box(r).checked = true; qty(r).value = n; }
rush.checked = carried.rush;
update();
start(ctx);
