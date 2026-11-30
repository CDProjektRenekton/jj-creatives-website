// Contact: a plain form that writes the inquiry into an email (no third-party form service), plus Manila time.
import { boot, start, titleScene } from '/assets/js/site.js';

const ctx = boot();
if (ctx) titleScene(ctx);

const EMAIL = 'jaztin.juniocreatives@gmail.com';
const form = document.querySelector('[data-inquiry]');
const result = form.querySelector('[data-result]');
const resultText = form.querySelector('[data-result-text]');
const select = form.querySelector('#f-service');
const msg = form.querySelector('#f-msg');

// prefill from links like /contact/?service=video-editing, ?package=signature, ?services=a,b&estimate=9000, ?ref=project
const qs = new URLSearchParams(location.search);
const svc = qs.get('service') || (qs.get('package') ? `package-${qs.get('package')}` : '');
if (svc && [...select.options].some((o) => o.value === svc)) select.value = svc;
if (qs.get('services')) {
  select.value = 'other';
  const names = qs.get('services').split(',').map((s) => [...select.options].find((o) => o.value === s)?.textContent).filter(Boolean);
  msg.value = `Services I am interested in: ${names.join(', ')}.${qs.get('estimate') ? ` Planner estimate: from ₱${Number(qs.get('estimate')).toLocaleString('en-PH')}.` : ''}\n\n`;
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

form.addEventListener('submit', (e) => {
  e.preventDefault();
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
    f.message.trim(),
  ].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n');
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
