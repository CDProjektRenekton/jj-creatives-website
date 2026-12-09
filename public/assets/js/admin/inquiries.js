// Admin: the people who want to start a project — a list with filters, and each inquiry with its status, notes,
// follow-up date and agreed value.
import { h, clear, api, toast, fail, loading, confirmBox, peso, fmtDate, fmtTime, ago, today, iconBtn } from './ui.js';

export const STATUS = [
  ['new', 'New'], ['contacted', 'Contacted'], ['quoted', 'Quoted'], ['booked', 'Booked'],
  ['in-progress', 'In progress'], ['delivered', 'Delivered'], ['lost', 'Lost'],
];
export const statusName = Object.fromEntries(STATUS);
export const OPEN = ['new', 'contacted', 'quoted', 'booked', 'in-progress'];
export const pill = (s) => h('span', { class: `pill st-${s}` }, statusName[s] || s);
export const isDue = (i) => i.followUp && i.followUp <= today() && OPEN.includes(i.status);

let cache = null;
export async function allInquiries(fresh = false) {
  if (!cache || fresh) cache = (await api('inquiries')).inquiries;
  return cache;
}
const put = (inq) => { if (cache) { const k = cache.findIndex((x) => x.id === inq.id); if (k >= 0) cache[k] = inq; } };

function setupNeeded(main, err) {
  clear(main, h('div', { class: 'head' }, h('div', {}, h('h1', {}, 'Inquiries'))),
    h('div', { class: 'card' }, h('h2', {}, 'Not connected yet'), h('p', {}, err.message), h('a', { class: 'btn', href: '#/settings' }, 'See what to set up')));
}

/* ---------------------------------------------------------------- list */
export async function inquiriesList(main) {
  clear(main, loading());
  let list;
  try { list = await allInquiries(true); } catch (err) { if (err.setup) { setupNeeded(main, err); return; } throw err; }
  let filter = sessionStorage.getItem('jjc-inq-filter') || 'open', q = '';
  const rows = h('div', { class: 'rows' });
  const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Filter by status' });
  const groups = [['open', 'Open'], ['due', 'Follow up'], ...STATUS, ['all', 'All']];
  const match = (i, f) => (f === 'all' ? true : f === 'open' ? OPEN.includes(i.status) : f === 'due' ? isDue(i) : i.status === f);

  const draw = () => {
    clear(chips, groups.map(([f, label]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(f === filter), onclick: () => { filter = f; sessionStorage.setItem('jjc-inq-filter', f); draw(); } }, label, h('span', {}, list.filter((i) => match(i, f)).length))));
    const shown = list.filter((i) => match(i, filter) && (!q || [i.name, i.email, i.phone, i.serviceLabel, i.message, ...i.notes.map((n) => n.text)].join(' ').toLowerCase().includes(q)));
    clear(rows, shown.length ? shown.map((i) => h('a', { class: 'row', href: `#/inquiries/${i.id}` },
      h('span', {}, pill(i.status)),
      h('span', {}, h('b', {}, i.name), h('small', {}, i.email)),
      h('span', {}, h('b', {}, i.serviceLabel || 'Not chosen'), h('small', {}, i.budget || (i.quote ? `Estimate ${peso(i.quote.total)}` : '—'))),
      h('span', {}, i.value != null ? h('b', {}, peso(i.value)) : h('small', {}, i.deadline ? `Due ${fmtDate(i.deadline)}` : ''), isDue(i) && h('small', { class: 'due' }, `Follow up ${i.followUp === today() ? 'today' : fmtDate(i.followUp)}`)),
      h('span', {}, h('small', { title: fmtTime(i.createdAt) }, ago(i.createdAt)))))
      : h('p', { class: 'empty' }, list.length ? 'No inquiries match.' : 'No inquiries yet. When someone sends the contact form, it lands here (and in your email).'));
  };

  clear(main,
    h('div', { class: 'head' },
      h('div', {}, h('h1', {}, 'Inquiries'), h('p', {}, 'Everyone who sent the contact form. Move each one along as the project goes: contacted, quoted, booked, delivered.')),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => inquiriesList(main) }, 'Refresh'),
        h('a', { class: 'btn', href: '/api/admin/?op=export', download: '' }, 'Export CSV'))),
    h('div', { class: 'toolbar' }, h('div', { class: 'grow' }, h('input', { class: 'search', type: 'search', placeholder: 'Search names, emails, messages, notes', 'aria-label': 'Search inquiries', oninput: (e) => { q = e.target.value.toLowerCase(); draw(); } }))),
    h('div', { class: 'toolbar' }, chips),
    rows);
  draw();
}

/* ---------------------------------------------------------------- one inquiry */
export async function inquiryView(main, id, go) {
  clear(main, loading());
  let inq;
  try { inq = (await api('inquiry', { params: { id } })).inquiry; } catch (err) {
    if (err.setup) { setupNeeded(main, err); return; }
    clear(main, h('a', { class: 'crumb', href: '#/inquiries' }, '← All inquiries'), h('div', { class: 'card' }, h('h2', {}, 'Not found'), h('p', {}, err.message)));
    return;
  }
  const update = async (body, said) => {
    try {
      inq = (await api('inquiry', { body: { id, ...body } })).inquiry;
      put(inq);
      if (said) toast(said, 'good');
      draw();
    } catch (err) { fail(err); }
  };
  const box = h('div');
  const replySubject = `Re: your project inquiry${inq.serviceLabel ? ` (${inq.serviceLabel})` : ''}`;

  const draw = () => {
    const phoneDigits = (inq.phone || '').replace(/[^\d+]/g, '');
    const intl = phoneDigits.startsWith('0') ? `+63${phoneDigits.slice(1)}` : phoneDigits;
    const noteBox = h('textarea', { class: 'inp', rows: 3, placeholder: 'Add a note: a call, what was agreed, what to send next…', 'aria-label': 'New note' });
    const value = h('input', { class: 'inp', type: 'number', min: 0, step: 50, value: inq.value ?? '', placeholder: inq.quote ? String(inq.quote.total) : '0', 'aria-label': 'Agreed value in pesos' });
    const follow = h('input', { class: 'inp', type: 'date', value: inq.followUp || '', 'aria-label': 'Follow-up date' });
    clear(box,
      h('a', { class: 'crumb', href: '#/inquiries' }, '← All inquiries'),
      h('div', { class: 'head' },
        h('div', {}, h('h1', {}, inq.name), h('p', {}, `${inq.serviceLabel || 'No service chosen'} · received ${fmtTime(inq.createdAt)}${inq.notified === false ? ' · the email notice was not sent' : ''}`)),
        h('div', { class: 'actions' },
          h('a', { class: 'btn btn-gold', href: `mailto:${inq.email}?subject=${encodeURIComponent(replySubject)}`, onclick: () => { if (inq.status === 'new') update({ status: 'contacted' }, 'Marked as contacted.'); } }, 'Reply by email'),
          intl && h('a', { class: 'btn', href: `viber://chat?number=${encodeURIComponent(intl)}` }, 'Viber'))),
      h('div', { class: 'card', style: { marginBottom: '16px' } },
        h('h3', {}, 'Status'),
        h('div', { class: 'steps', role: 'group', 'aria-label': 'Status' }, STATUS.map(([s, label]) => h('button', { type: 'button', class: `st-${s}`, 'aria-pressed': String(inq.status === s), onclick: () => s !== inq.status && update({ status: s }, `Moved to ${label}.`) }, label)))),
      h('div', { class: 'detail' },
        h('div', {},
          h('div', { class: 'card' }, h('h2', {}, 'The project'),
            h('dl', { class: 'facts' },
              h('dt', {}, 'Service'), h('dd', {}, inq.serviceLabel || '—'),
              h('dt', {}, 'Budget'), h('dd', {}, inq.budget || '—'),
              h('dt', {}, 'Deadline'), h('dd', {}, inq.deadline ? fmtDate(inq.deadline) : '—'),
              inq.ref && [h('dt', {}, 'Came from'), h('dd', {}, h('a', { href: `/work/?play=${encodeURIComponent(inq.ref)}`, target: '_blank', rel: 'noopener' }, `the “${inq.ref.replace(/-/g, ' ')}” project`))]),
            h('h3', { style: { marginTop: '18px' } }, 'Message'),
            h('div', { class: 'message' }, inq.message)),
          inq.quote && h('div', { class: 'card' }, h('h2', {}, 'Their planner estimate'),
            h('table', { class: 'quote-tbl' },
              h('tbody', {}, inq.quote.lines.map((l) => h('tr', {}, h('td', {}, `${l.title} × ${l.qty}`), h('td', {}, peso(l.amount)))), inq.quote.rush && h('tr', {}, h('td', {}, 'Rush fee'), h('td', {}, peso(inq.quote.rushFee)))),
              h('tfoot', {}, h('tr', {}, h('td', {}, 'Starting total'), h('td', {}, peso(inq.quote.total))))),
            h('p', { class: 'muted', style: { marginBottom: 0 } }, `Deposit at the posted rate: ${peso(inq.quote.deposit)}. Worked out in their browser from the starting rates.`)),
          h('div', { class: 'card' }, h('h2', {}, 'Notes'),
            noteBox,
            h('div', { class: 'btns', style: { marginTop: '8px' } }, h('button', { type: 'button', class: 'btn btn-sm', onclick: () => { const t = noteBox.value.trim(); if (t) update({ note: t }, 'Note added.'); } }, 'Add note')),
            h('ul', { class: 'timeline' },
              [...inq.notes].reverse().map((n) => h('li', {}, h('time', {}, fmtTime(n.at)), h('div', { class: 'note-text' }, n.text),
                h('div', { style: { marginTop: '6px' } }, h('button', { type: 'button', class: 'btn btn-sm btn-ghost', onclick: async () => { if (await confirmBox('Delete this note?', null, { ok: 'Delete', danger: true })) update({ deleteNote: n.at }); } }, 'Delete')))),
              [...inq.history].reverse().map((e) => h('li', {}, h('time', {}, fmtTime(e.at)), `Moved from ${statusName[e.from] || e.from} to ${statusName[e.to] || e.to}`)),
              h('li', {}, h('time', {}, fmtTime(inq.createdAt)), 'Inquiry received')))),
        h('div', {},
          h('div', { class: 'card' }, h('h2', {}, 'Contact'),
            h('dl', { class: 'facts' },
              h('dt', {}, 'Email'), h('dd', {}, h('a', { href: `mailto:${inq.email}?subject=${encodeURIComponent(replySubject)}` }, inq.email)),
              h('dt', {}, 'Phone'), h('dd', {}, inq.phone ? h('a', { href: `tel:${intl}` }, inq.phone) : '—')),
            h('div', { class: 'btns', style: { marginTop: '14px' } },
              h('button', { type: 'button', class: 'btn btn-sm btn-ghost', onclick: async () => { try { await navigator.clipboard.writeText(inq.email); toast('Email copied.'); } catch { toast('Could not copy.', 'bad'); } } }, 'Copy email'),
              h('button', { type: 'button', class: 'btn btn-sm btn-ghost', onclick: async () => { try { const { text } = await api('inquiry-text', { body: { id } }); await navigator.clipboard.writeText(text); toast('The whole inquiry is copied.'); } catch (err) { fail(err); } } }, 'Copy all details'))),
          h('div', { class: 'card' }, h('h2', {}, 'Tracking'),
            h('div', { class: 'f' }, h('label', {}, 'Agreed value (₱)'), value, h('p', { class: 'help' }, 'The price agreed with the client, for your totals.')),
            h('div', { class: 'f' }, h('label', {}, 'Follow up on'), follow, h('p', { class: 'help' }, 'It shows under “Follow up” from that day.')),
            h('div', { class: 'btns' },
              h('button', { type: 'button', class: 'btn btn-sm btn-gold', onclick: () => update({ value: value.value === '' ? null : Number(value.value), followUp: follow.value }, 'Saved.') }, 'Save'),
              h('button', { type: 'button', class: 'btn btn-sm btn-ghost', onclick: () => { const d = new Date(); d.setDate(d.getDate() + 3); follow.value = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(d); } }, 'In 3 days'))),
          h('div', { class: 'card' }, h('h2', {}, 'Remove'),
            h('p', { class: 'muted' }, 'Delete spam, or a client’s details when they ask you to. This cannot be undone.'),
            h('button', { type: 'button', class: 'btn btn-danger', onclick: async () => {
              if (!await confirmBox(`Delete the inquiry from ${inq.name}?`, 'It is removed for good, with its notes.', { ok: 'Delete', danger: true })) return;
              try { await api('inquiry-delete', { body: { id } }); if (cache) cache = cache.filter((x) => x.id !== id); toast('Deleted.'); go('#/inquiries'); } catch (err) { fail(err); }
            } }, 'Delete this inquiry')))));
  };
  clear(main, box);
  draw();
}

export { iconBtn };
