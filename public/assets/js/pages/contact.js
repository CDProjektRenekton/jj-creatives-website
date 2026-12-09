// Contact: the inquiry form, plus Manila time. Inquiries go to /api/inquiry (saved for the admin and emailed to the
// studio); if that cannot take it, the form writes the inquiry into the visitor's email app instead.
// A quote from the pricing planner (?services=slug:qty,…&rush=1) shows above the form and goes with the inquiry.
import { boot, start, titleScene } from '/assets/js/site.js';
import { peso, rateData, readQuote, quoteQuery, priceQuote, quoteText } from '/assets/js/quote.js';

const ctx = boot();
if (ctx) titleScene(ctx);

const EMAIL = 'jaztin.juniocreatives@gmail.com';
const form = document.querySelector('[data-inquiry]');
const result = form.querySelector('[data-result]');
const resultText = form.querySelector('[data-result-text]');
const select = form.querySelector('#f-service');
const msg = form.querySelector('#f-msg');

// prefill from links like /contact/?service=video-editing, ?package=signature, ?services=logo-creation:2,…&rush=1, ?ref=project
const qs = new URLSearchParams(location.search);
const svc = qs.get('service') || (qs.get('package') ? `package-${qs.get('package')}` : '');
if (svc && [...select.options].some((o) => o.value === svc)) select.value = svc;

// the planner's quote: shown above the form, it picks the service and the budget range, and goes into the email
const data = rateData();
const picked = readQuote(qs, data.rates);
const quote = picked.items.length ? priceQuote(picked, data) : null;
if (quote) {
  const card = form.querySelector('[data-quote]');
  const ul = card.querySelector('[data-quote-lines]');
  const line = (texts, cls) => {
    const li = document.createElement('li');
    if (cls) li.className = cls;
    for (const t of texts) { const s = document.createElement('span'); s.textContent = t; li.append(s); }
    ul.append(li);
  };
  quote.lines.forEach((l) => line([l.title, `× ${l.qty}`, peso(l.amount)]));
  if (quote.rush) line(['Rush fee', `+${data.rushPct}%`, peso(quote.rushFee)], 'is-rush');
  card.querySelector('[data-quote-total]').textContent = peso(quote.total);
  card.querySelector('[data-quote-note]').textContent = `Starting rates. A ${data.depositPct}% deposit (${peso(quote.deposit)} on this estimate) books your dates once the exact quote is agreed.`;
  card.querySelector('[data-quote-edit]').href = `/pricing/?${quoteQuery(quote)}#rates`;
  card.hidden = false;
  select.value = quote.lines.length === 1 ? quote.lines[0].slug : 'other';
  const budget = form.querySelector('#f-budget');
  const range = [...budget.querySelectorAll('option[data-up-to]')].find((o) => o.dataset.upTo === 'any' || quote.total < +o.dataset.upTo);
  if (range) budget.value = range.value;
  msg.placeholder = 'What it is for, where it will be used, and anything you already have.';
}
if (qs.get('ref')) msg.value = `I would like something like your "${qs.get('ref').replace(/-/g, ' ')}" project.\n\n`;

// Manila clock
const clock = document.querySelector('[data-clock]');
const tick = () => { clock.textContent = new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', hour: 'numeric', minute: '2-digit', weekday: 'long' }).format(new Date()); };
tick(); setInterval(tick, 30000);

function setError(field, text) {
  const wrap = field.closest('.field');
  let err = wrap.querySelector('.err');
  if (text) {
    field.setAttribute('aria-invalid', 'true');
    if (!err) { err = document.createElement('p'); err.className = 'err'; err.id = `${field.id}-err`; wrap.append(err); }
    err.textContent = text;
    field.setAttribute('aria-describedby', err.id);
  } else {
    field.removeAttribute('aria-invalid');
    field.removeAttribute('aria-describedby');
    err?.remove();
  }
}

const opened = performance.now();
const hint = form.querySelector('[data-hint]');
const hintText = hint.textContent;
const sendBtn = form.querySelector('button[type="submit"]');
const sent = form.querySelector('[data-sent]');

/** Send the inquiry to the studio's inbox (/api/inquiry). true when it is saved; an error message when the visitor
 * has something to fix; false when the server cannot take it (then the email app opens instead). */
async function post(f, service) {
  try {
    const res = await fetch('/api/inquiry/', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: f.name, email: f.email, phone: f.phone, service: select.value, serviceLabel: service, budget: f.budget, deadline: f.deadline,
        message: f.message, ref: qs.get('ref') || '', website: f.website, elapsed: Math.round(performance.now() - opened),
        quote: quote && { lines: quote.lines.map((l) => ({ title: l.title, qty: l.qty, amount: l.amount })), rush: quote.rush, rushFee: quote.rushFee, total: quote.total, deposit: quote.deposit },
      }),
    });
    if (res.ok) return true;
    if (res.status === 400 || res.status === 429) return (await res.json().catch(() => ({}))).error || false;
  } catch { /* offline or no server: fall back */ }
  return false;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (sendBtn.disabled) return;
  const f = Object.fromEntries(new FormData(form));
  const checks = [
    [form.querySelector('#f-name'), !f.name.trim() && 'Please add your name.'],
    [form.querySelector('#f-email'), !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim()) && 'Please add an email address I can reply to.'],
    [msg, f.message.trim().length < 10 && 'A sentence or two about the project, please.'],
  ];
  checks.forEach(([el, err]) => setError(el, err || ''));
  const bad = checks.find(([, err]) => err);
  if (bad) { bad[0].focus(); return; }

  const service = select.value ? select.options[select.selectedIndex].textContent : 'Not chosen';
  const subject = `Project inquiry: ${service} — ${f.name.trim()}`;
  const body = [
    `Name: ${f.name.trim()}`,
    `Email: ${f.email.trim()}`,
    f.phone?.trim() ? `Phone/Viber: ${f.phone.trim()}` : '',
    `Service: ${service}`,
    f.budget ? `Budget: ${f.budget}` : '',
    f.deadline ? `Deadline: ${f.deadline}` : '',
    '',
    ...(quote ? [quoteText(quote, data), ''] : []),
    f.message.trim(),
  ].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n');

  sendBtn.disabled = true;
  sendBtn.textContent = 'Sending…';
  hint.classList.remove('is-error');
  hint.textContent = hintText;
  const done = await post(f, service);
  sendBtn.disabled = false;
  sendBtn.textContent = 'Send inquiry';
  if (done === true) {
    for (const el of form.querySelectorAll('.field, .form-foot, [data-quote]')) el.hidden = true;
    sent.hidden = false;
    ctx?.reel.measure();
    sent.focus();
    return;
  }
  if (typeof done === 'string') { hint.textContent = done; hint.classList.add('is-error'); return; }

  // the server could not take it: write the message into the visitor's email app, as before
  resultText.textContent = `To: ${EMAIL}\nSubject: ${subject}\n\n${body}`;
  result.hidden = false;
  ctx?.reel.measure();
  location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  setTimeout(() => result.focus(), 300);
});

form.querySelector('[data-copy]').addEventListener('click', async (e) => {
  try { await navigator.clipboard.writeText(resultText.textContent); e.target.textContent = 'Copied'; }
  catch { const r = document.createRange(); r.selectNodeContents(resultText); getSelection().removeAllRanges(); getSelection().addRange(r); e.target.textContent = 'Selected — press Ctrl+C'; }
});
start(ctx);
