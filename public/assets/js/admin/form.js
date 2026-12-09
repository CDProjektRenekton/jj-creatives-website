// Admin: forms built from a short description of the fields. Edits change the object in place and call `changed`.
//
// A field: { key, label, type, help, rows, placeholder, optional, options, when, … }
//   text · textarea · number · bool · select · date · heading (| = new line) · html (rich text)
//   strings (a list of texts) · list (a list of objects: item, itemTitle, newItem, fixed)
//   rows (a list of fixed-length text rows: cols) · group (fields of a nested object)
//   map (one nested object per key: keys = [[key, label]], fields) · picker (ordered choice: options, max)
//   custom (render(obj, changed) returns an element)
import { h, clear, iconBtn } from './ui.js';

export function form(fields, obj, changed) {
  return h('div', { class: 'form' }, fields.map((f) => field(f, obj, changed)));
}

const lbl = (f, id) => h('label', { for: id }, f.label);
const help = (f) => f.help && h('p', { class: 'help' }, f.help);
let n = 0;
const uid = () => `f${++n}`;
const opts = (f, obj) => (typeof f.options === 'function' ? f.options(obj) : f.options).map((o) => (Array.isArray(o) ? o : [o, o]));

function field(f, obj, changed) {
  if (f.when) {
    const box = h('div');
    const draw = () => clear(box, f.when(obj) ? field({ ...f, when: null }, obj, changed) : null);
    draw();
    f.redraw?.(draw);
    return box;
  }
  const id = uid();
  const set = (v) => {
    if (f.optional && (v === '' || v === false || v == null)) delete obj[f.key];
    else obj[f.key] = v;
    changed();
    f.onset?.(v, obj);
  };
  const v = obj[f.key];
  switch (f.type || 'text') {
    case 'text': case 'heading': case 'date': case 'url': case 'email':
      return h('div', { class: 'f' }, lbl(f, id),
        h('input', { id, type: f.type === 'heading' || f.type === 'text' ? 'text' : f.type, value: v ?? '', placeholder: f.placeholder, readonly: f.readonly, oninput: (e) => set(e.target.value) }),
        help(f) || (f.type === 'heading' && h('p', { class: 'help' }, 'A | starts a new line in the heading.')));
    case 'textarea':
      return h('div', { class: 'f' }, lbl(f, id), h('textarea', { id, rows: f.rows || 3, placeholder: f.placeholder, oninput: (e) => set(e.target.value) }, v ?? ''), help(f));
    case 'number':
      return h('div', { class: 'f' }, lbl(f, id),
        h('input', { id, type: 'number', inputmode: 'decimal', min: f.min, max: f.max, step: f.step || 'any', value: v ?? '', oninput: (e) => { const x = e.target.valueAsNumber; if (Number.isFinite(x)) set(x); } }), help(f));
    case 'bool':
      return h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: Boolean(v), onchange: (e) => set(e.target.checked) }), h('span', {}, f.label, f.help && h('small', {}, ` — ${f.help}`)));
    case 'select':
      return h('div', { class: 'f' }, lbl(f, id),
        h('select', { id, onchange: (e) => set(e.target.value) }, opts(f, obj).map(([val, text]) => h('option', { value: val, selected: String(v ?? '') === String(val) }, text))), help(f));
    case 'html': return richField(f, obj, set, id);
    case 'strings': return stringsField(f, obj, changed);
    case 'rows': return rowsField(f, obj, changed);
    case 'list': return listField(f, obj, changed);
    case 'picker': return pickerField(f, obj, changed);
    case 'group':
      obj[f.key] ??= {};
      return h('fieldset', { class: 'grp' }, h('legend', {}, f.label), help(f), form(f.fields, obj[f.key], changed));
    case 'map':
      obj[f.key] ??= {};
      return h('div', {}, f.keys.map(([k, label]) => { obj[f.key][k] ??= {}; return h('fieldset', { class: 'grp' }, h('legend', {}, label), form(f.fields, obj[f.key][k], changed)); }));
    case 'custom': return f.render(obj, changed);
    default: throw new Error(`Unknown field type ${f.type}`);
  }
}

/** move, remove and add for a list held in arr; redraw after each */
function tools(arr, i, redraw, changed, fixed) {
  if (fixed) return [];
  const move = (d) => { [arr[i], arr[i + d]] = [arr[i + d], arr[i]]; changed(); redraw(i + d); };
  return [
    iconBtn('up', 'Move up', (e) => { e.preventDefault(); move(-1); }, i === 0),
    iconBtn('down', 'Move down', (e) => { e.preventDefault(); move(1); }, i === arr.length - 1),
    iconBtn('x', 'Remove', (e) => { e.preventDefault(); arr.splice(i, 1); changed(); redraw(); }),
  ];
}

function stringsField(f, obj, changed) {
  obj[f.key] ??= [];
  const arr = obj[f.key];
  const box = h('div', { class: 'strings' });
  const draw = (focus) => {
    clear(box, arr.map((s, i) => h('div', { class: 'str-row' },
      f.long ? h('textarea', { class: 'inp', rows: 2, 'aria-label': `${f.label} ${i + 1}`, oninput: (e) => { arr[i] = e.target.value; changed(); } }, s)
        : h('input', { class: 'inp', value: s, 'aria-label': `${f.label} ${i + 1}`, placeholder: f.placeholder, oninput: (e) => { arr[i] = e.target.value; changed(); } }),
      tools(arr, i, draw, changed))));
    if (focus != null) box.querySelectorAll('.inp')[focus]?.focus();
  };
  draw();
  return h('div', { class: 'f' }, h('span', { class: 'lbl' }, f.label), help(f), box,
    h('div', { class: 'add-row' }, h('button', { type: 'button', class: 'btn btn-sm btn-ghost', onclick: () => { arr.push(''); changed(); draw(arr.length - 1); } }, `+ Add ${f.one || 'line'}`)));
}

function rowsField(f, obj, changed) {
  obj[f.key] ??= [];
  const arr = obj[f.key];
  const box = h('div', { class: 'strings' });
  const draw = () => clear(box, arr.map((row, i) => h('div', { class: `str-row cols-${f.cols.length}` },
    f.cols.map((c, k) => h('input', { class: 'inp', value: row[k] ?? '', placeholder: c, 'aria-label': `${c}, row ${i + 1}`, oninput: (e) => { row[k] = e.target.value; changed(); } })),
    tools(arr, i, draw, changed))));
  draw();
  return h('div', { class: 'f' }, h('span', { class: 'lbl' }, f.label), help(f), box,
    h('div', { class: 'add-row' }, h('button', { type: 'button', class: 'btn btn-sm btn-ghost', onclick: () => { arr.push(f.cols.map(() => '')); changed(); draw(); } }, `+ Add ${f.one || 'row'}`)));
}

function listField(f, obj, changed) {
  obj[f.key] ??= [];
  const arr = obj[f.key];
  const box = h('div', { class: 'items' });
  const open = new Set();
  const draw = (openIndex) => {
    if (openIndex != null) open.add(arr[openIndex]);
    clear(box, arr.map((item, i) => {
      const title = h('span', { class: 't' }, f.itemTitle?.(item, i) || `${f.one || 'Item'} ${i + 1}`);
      const d = h('details', { class: 'item', open: open.has(item) },
        h('summary', {}, title, h('span', { class: 'tools' }, tools(arr, i, draw, changed, f.fixed))),
        h('div', { class: 'item-body' }, form(typeof f.item === 'function' ? f.item(item) : f.item, item, () => { title.textContent = f.itemTitle?.(item, i) || title.textContent; changed(); })));
      d.addEventListener('toggle', () => (d.open ? open.add(item) : open.delete(item)));
      return d;
    }));
  };
  draw();
  return h('div', { class: 'f' }, f.label && h('span', { class: 'lbl' }, f.label), help(f), box,
    !f.fixed && h('div', { class: 'add-row' }, h('button', { type: 'button', class: 'btn btn-sm', onclick: () => { arr.push(f.newItem()); changed(); draw(arr.length - 1); box.lastChild?.querySelector('input, textarea')?.focus(); } }, `+ Add ${f.one || 'item'}`)));
}

function pickerField(f, obj, changed) {
  obj[f.key] ??= [];
  const arr = obj[f.key];
  const box = h('div', { class: 'strings' });
  const names = () => Object.fromEntries(opts(f, obj));
  const draw = () => {
    const all = opts(f, obj), nm = names();
    clear(box,
      arr.map((s, i) => h('div', { class: 'str-row' }, h('span', { class: 'inp' }, nm[s] || `${s} (not found)`), tools(arr, i, draw, changed))),
      arr.length < (f.max || Infinity) && h('select', { class: 'inp', 'aria-label': `Add to ${f.label}`, onchange: (e) => { if (e.target.value) { arr.push(e.target.value); changed(); draw(); } } },
        h('option', { value: '' }, '+ Add…'), all.filter(([v]) => !arr.includes(v)).map(([v, t]) => h('option', { value: v }, t))));
  };
  draw();
  return h('div', { class: 'f' }, h('span', { class: 'lbl' }, f.label), help(f), box);
}

/* ---------- rich text: a few blocks and inline styles, nothing else ---------- */
const BLOCKS = ['P', 'H2', 'H3', 'UL', 'OL', 'LI', 'BLOCKQUOTE'];
const INLINE = { STRONG: 'strong', B: 'strong', EM: 'em', I: 'em', A: 'a', BR: 'br' };
export function cleanRich(html) {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const walk = (node) => {
    let out = '';
    for (const c of node.childNodes) {
      if (c.nodeType === 3) { out += c.textContent.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/ /g, ' '); continue; }
      if (c.nodeType !== 1) continue;
      const tag = c.tagName;
      const inner = walk(c);
      if (BLOCKS.includes(tag)) { if (inner.trim() || tag === 'UL' || tag === 'OL') out += `<${tag.toLowerCase()}>${inner.trim()}</${tag.toLowerCase()}>`; }
      else if (tag === 'DIV') out += inner.trim() ? `<p>${inner.trim()}</p>` : '';
      else if (INLINE[tag] === 'br') out += '<br>';
      else if (INLINE[tag] === 'a') {
        const href = c.getAttribute('href') || '';
        out += /^(https?:|mailto:|tel:|\/|#)/i.test(href) ? `<a href="${href.replace(/"/g, '&quot;')}">${inner}</a>` : inner;
      } else if (INLINE[tag]) out += inner ? `<${INLINE[tag]}>${inner}</${INLINE[tag]}>` : '';
      else out += inner;
    }
    return out;
  };
  return `\n${walk(doc.body.firstChild)}`
    .replace(/<(p|h2|h3|ul|ol|blockquote)>/g, '\n<$1>').replace(/<li>/g, '\n<li>').replace(/<\/(ul|ol)>/g, '\n</$1>')
    .replace(/^\n+/, '\n');
}

function richField(f, obj, set, id) {
  const area = h('div', { class: 'rich-area', contenteditable: 'true', id, role: 'textbox', 'aria-multiline': 'true', 'aria-label': f.label, html: obj[f.key] || '<p></p>' });
  const src = h('textarea', { class: 'rich-src', hidden: true, 'aria-label': `${f.label} (HTML)` });
  const sync = () => set(cleanRich(area.innerHTML));
  area.addEventListener('input', sync);
  src.addEventListener('input', () => set(cleanRich(src.value)));
  const run = (cmd, arg) => (e) => { e.preventDefault(); area.focus(); document.execCommand(cmd, false, arg); sync(); };
  const b = (text, title, fn) => h('button', { type: 'button', title, 'aria-label': title, onmousedown: fn }, text);
  const bar = h('div', { class: 'rich-bar', role: 'toolbar', 'aria-label': 'Formatting' },
    b('H2', 'Heading', run('formatBlock', '<h2>')), b('H3', 'Small heading', run('formatBlock', '<h3>')), b('¶', 'Paragraph', run('formatBlock', '<p>')),
    b('B', 'Bold', run('bold')), b('I', 'Italic', run('italic')),
    b('• List', 'Bulleted list', run('insertUnorderedList')), b('1. List', 'Numbered list', run('insertOrderedList')),
    b('“ ”', 'Quote', run('formatBlock', '<blockquote>')),
    b('Link', 'Add a link', (e) => { e.preventDefault(); const url = prompt('Link to (https://…, /page/ or mailto:…)'); if (url) { area.focus(); document.execCommand('createLink', false, url); sync(); } }),
    b('Unlink', 'Remove link', run('unlink')),
    b('HTML', 'Edit the HTML', (e) => {
      e.preventDefault();
      const toSrc = src.hidden;
      if (toSrc) src.value = cleanRich(area.innerHTML).trim(); else area.innerHTML = cleanRich(src.value);
      src.hidden = !toSrc; area.hidden = toSrc;
    }));
  return h('div', { class: 'f' }, h('span', { class: 'lbl' }, f.label), help(f), h('div', { class: 'rich' }, bar, area, src));
}
