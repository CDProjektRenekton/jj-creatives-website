// JJ Creatives admin (/admin/): sign-in, the dashboard, and the routes to each part.
import { h, clear, icon, api, toast, fail, confirmBox, whenSignedOut, peso, fmtDate, ago, loading } from './ui.js';
import { inquiriesList, inquiryView, allInquiries, pill, isDue, OPEN } from './inquiries.js';
import { worksList, workEditor, worksDirty, resetWorks } from './works.js';
import { pageTexts, siteFacts, servicesPricing, reviews, caseStudies, journal } from './content.js';
import { publishPill } from './publish.js';

const app = document.getElementById('app');
const MARK = document.getElementById('mark')?.innerHTML || '';
let me = null;
let guard = null;        // the open editor: { dirty() }
let shell = null;

const NAV = [
  ['Studio', [['#/', 'Dashboard', 'home'], ['#/inquiries', 'Inquiries', 'inbox']]],
  ['Website', [['#/works', 'Works', 'works'], ['#/cases', 'Case studies', 'cases'], ['#/texts', 'Page texts', 'text'], ['#/services', 'Services & pricing', 'tag'], ['#/reviews', 'Testimonials', 'quote'], ['#/journal', 'Journal & resources', 'book'], ['#/site', 'Site & contact', 'site']]],
  ['', [['#/settings', 'Settings', 'gear']]],
];

/* ---------------------------------------------------------------- sign-in */
function loginScreen(setup) {
  const pw = h('input', { id: 'pw', type: 'password', autocomplete: 'current-password', required: true });
  const err = h('p', { class: 'err', role: 'alert', hidden: true });
  const btn = h('button', { class: 'btn btn-gold', type: 'submit' }, 'Sign in');
  const ready = setup.auth;
  clear(app, h('main', { class: 'login' }, h('div', { class: 'login-card' },
    h('div', { class: 'brand', html: `${MARK}<div><b>JJ Creatives</b><span>Admin</span></div>` }),
    ready
      ? h('form', { onsubmit: async (e) => {
        e.preventDefault();
        btn.disabled = true; err.hidden = true;
        try { await api('login', { body: { password: pw.value } }); await start(); } catch (x) { err.textContent = x.message; err.hidden = false; pw.select(); } finally { btn.disabled = false; }
      } },
      h('h1', {}, 'Sign in'), h('p', {}, setup.local ? 'Local preview: the password is in .env.example.' : 'For the studio only.'),
      err, h('div', { class: 'f' }, h('label', { for: 'pw' }, 'Password'), pw), btn)
      : h('div', {}, h('h1', {}, 'Almost there'), h('p', {}, 'The admin is installed but has no password yet. In Vercel → this project → Settings → Environment Variables, add:'),
        h('ol', { class: 'setup-steps' },
          h('li', {}, h('code', {}, 'ADMIN_PASSWORD_HASH'), ' and ', h('code', {}, 'ADMIN_SESSION_SECRET'), ': run ', h('code', {}, 'node scripts/admin-password.mjs'), ' on your computer and copy the two lines it prints.'),
          h('li', {}, 'Redeploy (Deployments → ⋯ → Redeploy), then reload this page.')),
        h('p', { style: { marginTop: '16px' } }, 'The README’s “Admin” section has every step.')))));
  pw.focus?.();
}

/* ---------------------------------------------------------------- shell */
function buildShell() {
  const nav = h('nav', { class: 'nav', 'aria-label': 'Admin' });
  for (const [label, links] of NAV) {
    if (label) nav.append(h('p', { class: 'nav-label' }, label));
    for (const [href, text, ic] of links) nav.append(h('a', { href, 'data-route': href }, icon(ic), h('span', {}, text), href === '#/inquiries' && h('span', { class: 'count', hidden: true, 'data-new': '' })));
  }
  const main = h('main', { class: 'main', id: 'main', tabindex: '-1' });
  const root = h('div', { class: 'shell' },
    h('aside', { class: 'side' },
      h('a', { class: 'brand', href: '#/', html: `${MARK}<div><b>JJ Creatives</b><span>Admin</span></div>` }),
      nav,
      h('div', { class: 'side-foot' }, publishPill(),
        h('a', { href: '/', target: '_blank', rel: 'noopener' }, 'View the site ↗'),
        h('a', { href: '#', onclick: async (e) => { e.preventDefault(); await api('logout', { body: {} }).catch(() => {}); location.hash = '#/'; location.reload(); } }, 'Sign out'))),
    h('div', {},
      h('div', { class: 'topbar' }, h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Menu', onclick: () => root.classList.toggle('menu-open') }, icon('menu')), h('b', {}, 'JJ Creatives admin')),
      main));
  root.addEventListener('click', (e) => { if (e.target.closest('.nav a')) root.classList.remove('menu-open'); });
  clear(app, root);
  return { root, main, nav };
}

async function countNew() {
  const badge = shell?.nav.querySelector('[data-new]');
  if (!badge || !me.setup.store) return;
  try {
    const n = (await allInquiries(true)).filter((i) => i.status === 'new').length;
    badge.textContent = n; badge.hidden = n === 0;
  } catch { /* shown where it matters */ }
}

/* ---------------------------------------------------------------- routes */
const go = (hash) => { guard = null; location.hash = hash; };
let lastHash = location.hash || '#/';
async function route() {
  const hash = location.hash || '#/';
  const leavingWorks = lastHash.startsWith('#/works') && !hash.startsWith('#/works');
  const dirty = guard?.dirty() || (leavingWorks && worksDirty());
  if (dirty && hash !== lastHash) {
    if (!await confirmBox('Leave without saving?', 'Your changes on this page have not been published yet.', { ok: 'Leave', danger: true, cancel: 'Stay' })) { history.replaceState(null, '', lastHash); return; }
    if (leavingWorks) resetWorks();
  }
  lastHash = hash;
  guard = null;
  const [, section, id] = hash.split('/');
  for (const a of shell.nav.querySelectorAll('a')) a.removeAttribute('aria-current');
  shell.nav.querySelector(`a[data-route="#/${section || ''}"]`)?.setAttribute('aria-current', 'page');
  const main = shell.main;
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  try {
    switch (section || '') {
      case '': await dashboard(main); break;
      case 'inquiries': id ? await inquiryView(main, id, go) : await inquiriesList(main); countNew(); break;
      case 'works': guard = id ? await workEditor(main, id, go) : (await worksList(main, go), null); break;
      case 'cases': guard = caseStudies(main); break;
      case 'texts': guard = pageTexts(main); break;
      case 'services': guard = servicesPricing(main); break;
      case 'reviews': guard = reviews(main); break;
      case 'journal': guard = journal(main); break;
      case 'site': guard = siteFacts(main); break;
      case 'settings': settings(main); break;
      default: clear(main, h('div', { class: 'card' }, h('h2', {}, 'Not found'), h('a', { href: '#/' }, 'Back to the dashboard')));
    }
  } catch (err) {
    clear(main, h('div', { class: 'card' }, h('h2', {}, 'Something went wrong'), h('p', {}, err.message)));
  }
}
window.addEventListener('beforeunload', (e) => { if (guard?.dirty() || worksDirty()) { e.preventDefault(); e.returnValue = ''; } });

/* ---------------------------------------------------------------- dashboard */
async function dashboard(main) {
  clear(main, h('div', { class: 'head' }, h('div', {}, h('h1', {}, 'Dashboard'), h('p', {}, 'Your inquiries and the website, at a glance.'))), loading());
  const setup = me.setup;
  let list = null, listErr = null;
  if (setup.store) { try { list = await allInquiries(true); } catch (err) { listErr = err; } }
  const month = new Date().toISOString().slice(0, 7);
  const stat = (n, text, href) => h('a', { class: 'stat', href }, h('b', {}, n), h('span', {}, text));
  const open = list?.filter((i) => OPEN.includes(i.status)) || [];
  const missing = [!setup.store && 'store', !setup.repo && 'repo', !setup.mail && 'mail'].filter(Boolean);

  clear(main,
    h('div', { class: 'head' }, h('div', {}, h('h1', {}, 'Dashboard'), h('p', {}, 'Your inquiries and the website, at a glance.')),
      h('div', { class: 'actions' }, h('a', { class: 'btn btn-gold', href: '#/works/new' }, icon('plus'), 'Add a work'), h('a', { class: 'btn', href: '#/journal' }, 'Write an article'))),
    list && h('div', { class: 'stats' },
      stat(list.filter((i) => i.status === 'new').length, 'new inquiries', '#/inquiries'),
      stat(list.filter(isDue).length, 'to follow up today', '#/inquiries'),
      stat(open.length, 'open projects', '#/inquiries'),
      stat(peso(open.reduce((s, i) => s + (i.value ?? i.quote?.total ?? 0), 0)), 'in open projects (agreed or estimated)', '#/inquiries'),
      stat(list.filter((i) => new Date(i.createdAt).toISOString().startsWith(month)).length, 'inquiries this month', '#/inquiries')),
    h('div', { class: 'grid-2' },
      h('div', { class: 'card' }, h('h2', {}, 'Latest inquiries'),
        !setup.store ? h('p', { class: 'muted' }, 'Inquiries are not connected yet: until they are, the contact form opens the visitor’s email app as before. See Settings.')
        : listErr ? h('p', { class: 'err' }, listErr.message)
        : list.length ? h('div', { class: 'rows' }, list.slice(0, 6).map((i) => h('a', { class: 'row', href: `#/inquiries/${i.id}`, style: { gridTemplateColumns: '110px 1fr auto' } }, h('span', {}, pill(i.status)), h('span', {}, h('b', {}, i.name), h('small', {}, i.serviceLabel || i.email)), h('small', {}, ago(i.createdAt)))))
        : h('p', { class: 'muted' }, 'None yet. New ones from the contact form appear here.')),
      h('div', {},
        missing.length > 0 && h('div', { class: 'card' }, h('h2', {}, 'Finish setting up'), h('p', { class: 'muted' }, `${missing.length} thing${missing.length > 1 ? 's' : ''} left to connect.`), h('a', { class: 'btn btn-sm', href: '#/settings' }, 'See Settings')),
        h('div', { class: 'card' }, h('h2', {}, 'Edit the website'),
          h('ul', { class: 'checklist' },
            [['#/works', 'Works: add pieces, upload pictures, link videos'], ['#/texts', 'Page texts: headings and words on each page'], ['#/services', 'Services & pricing: rates and packages'], ['#/reviews', 'Testimonials: replace the sample reviews'], ['#/site', 'Site & contact: email, phone, social links']]
              .map(([href, text]) => h('li', {}, h('span', { class: 'ok' }, '→'), h('a', { href }, text))))))));
}

/* ---------------------------------------------------------------- settings */
function settings(main) {
  const s = me.setup;
  const row = (ok, title, text) => h('li', {}, h('span', { class: ok ? 'ok' : 'no' }, ok ? '✓' : '!'), h('div', {}, h('b', {}, title), h('div', { class: 'muted' }, text)));
  clear(main,
    h('div', { class: 'head' }, h('div', {}, h('h1', {}, 'Settings'), h('p', {}, 'What the admin is connected to. Everything is set in Vercel → this project → Settings → Environment Variables; redeploy after a change. The README’s “Admin” section walks through each one.'))),
    h('div', { class: 'grid-2' },
      h('div', { class: 'card' }, h('h2', {}, 'Connections'),
        h('ul', { class: 'checklist' },
          row(s.auth, 'Sign-in', s.local ? 'Local preview password.' : 'ADMIN_PASSWORD_HASH and ADMIN_SESSION_SECRET are set.'),
          row(s.store, 'Inquiries database', s.store ? (s.local ? 'Local preview: saved in .data/store.json.' : 'Upstash Redis is connected.') : 'Not connected: in Vercel → Storage, create an Upstash for Redis database and connect it to this project. It adds KV_REST_API_URL and KV_REST_API_TOKEN. Until then the contact form opens the visitor’s email app.'),
          row(s.repo, 'Publishing', s.repo ? (s.local ? 'Local preview: saves write the files here and rebuild.' : `Saves are committed to ${me.repo?.repo} (${me.repo?.branch}); Vercel publishes each one.`) : 'Not connected: add GITHUB_TOKEN, a fine-grained GitHub token for this repository with Contents: Read and write.'),
          row(s.mail, 'Email for new inquiries', s.mail ? 'Resend is connected: each inquiry is emailed to you.' : 'Not connected: add RESEND_API_KEY (a free resend.com account). Optional: NOTIFY_EMAIL to send to another address.'))),
      h('div', {},
        h('div', { class: 'card' }, h('h2', {}, 'Password'),
          h('p', { class: 'muted' }, 'To change it: run node scripts/admin-password.mjs, put the two new lines in Vercel in place of the old ones, and redeploy. Every device is then signed out.')),
        h('div', { class: 'card' }, h('h2', {}, 'Sessions'),
          h('p', { class: 'muted' }, 'A sign-in lasts 7 days on each device. Lost a phone or signed in somewhere public?'),
          h('button', { type: 'button', class: 'btn btn-danger', disabled: !s.store, onclick: async () => {
            if (!await confirmBox('Sign out everywhere?', 'Every device, this one included, has to sign in again.', { ok: 'Sign out everywhere', danger: true })) return;
            try { await api('logout-all', { body: {} }); location.reload(); } catch (err) { fail(err); }
          } }, 'Sign out everywhere'),
          !s.store && h('p', { class: 'help' }, 'Needs the inquiries database.')))));
}

/* ---------------------------------------------------------------- start */
async function start() {
  me = await api('me');
  if (!me.signedIn) { loginScreen(me.setup); return; }
  shell = buildShell();
  whenSignedOut(() => { toast('Your session ended. Please sign in again.', 'bad'); loginScreen(me.setup); });
  window.onhashchange = route;
  await route();
  countNew();
}
start().catch((err) => clear(app, h('div', { class: 'login' }, h('div', { class: 'login-card' }, h('h1', {}, 'Cannot reach the admin'), h('p', {}, err.message)))));
