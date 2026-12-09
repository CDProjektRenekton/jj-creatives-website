// Admin: the works — add, edit, reorder, feature, hide and delete pieces, with their pictures and video links.
// Saves works.json and work-media.json together with any new pictures in one commit.
import { h, clear, api, toast, fail, loading, slugify, confirmBox, iconBtn, icon } from './ui.js';
import { form } from './form.js';
import { save } from './publish.js';
import { bitmap, large, small, drawTile, cornerColour, webp, base64 } from './images.js';

const KINDS = [['video', 'Video (plays from YouTube or Google Drive)'], ['image', 'Picture (hosted on this site)'], ['pdf', 'PDF (a picture of it here, the file on Google Drive)']];
const SHAPES = [[1.7778, 'Landscape 16:9'], [0.5625, 'Vertical 9:16'], [1, 'Square 1:1'], [0.8, 'Portrait 4:5']];
const tilePath = (s) => `public/assets/img/work/${s}.webp`;
const fullPath = (s, i) => `public/assets/img/work/full/${s}${i ? `-${i + 1}` : ''}.webp`;
const smallPath = (s, i) => `public/assets/img/work/v/${s}${i ? `-${i + 1}` : ''}.webp`;
const url = (p) => p.replace(/^public/, '');

/** "https://youtu.be/ID", "drive.google.com/file/d/ID/view", "y:ID" … → "y:ID" / "d:ID" (or null) */
export function parseSource(text) {
  const s = String(text || '').trim();
  if (!s) return '';
  if (/^[dy]:[\w-]{6,80}$/.test(s)) return s;
  let m = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{6,20})/.exec(s);
  if (m) return `y:${m[1]}`;
  m = /drive\.google\.com\/(?:file\/d\/|open\?(?:.*&)?id=|uc\?(?:.*&)?id=)([\w-]{10,80})/.exec(s) || /docs\.google\.com\/\w+\/d\/([\w-]{10,80})/.exec(s);
  if (m) return `d:${m[1]}`;
  return null;
}
const sourceLabel = (src) => (src?.startsWith('y:') ? `YouTube video ${src.slice(2)}` : src?.startsWith('d:') ? `Google Drive file ${src.slice(2)}` : '');

/* ---------------------------------------------------------------- state, kept while moving between list and editor */
let S = null;        // { works, media, cases, shas, snap, pending: Map(slug → {...}), removed: Set(paths), bust }

async function loadState() {
  const res = await api('content', { params: { files: 'works,work-media,logo-cases' } });
  const f = res.files;
  S = {
    doc: f.works.data, media: f['work-media'].data, cases: f['logo-cases'].data,
    shas: { works: f.works.sha, 'work-media': f['work-media'].sha },
    pending: new Map(), removed: new Set(), bust: Date.now(),
  };
  S.snap = snapshot();
}
const snapshot = () => JSON.stringify([S.doc, S.media]);
export const worksDirty = () => Boolean(S) && (snapshot() !== S.snap || S.pending.size > 0 || S.removed.size > 0);
export const resetWorks = () => { S = null; };

/**
 * A work's pictures while it is edited: imgs[i] = { from: index } (already on the site) or { bmp } (new),
 * shapes[i] = a video part's shape, cover = { bmp, fit, focus, bg } or { none: true } or null (unchanged).
 * kindWas / countWas describe what is on the site now, so a save knows which old pictures to move or remove.
 */
const freshPending = (w) => ({
  kindWas: w.kind,
  countWas: w.media.length,
  imgs: w.kind === 'video' ? w.media.map(() => null) : w.media.map((_, i) => ({ from: i })),
  shapes: w.media.map((_, i) => S.media[w.slug]?.a?.[i] ?? 1.7778),
  cover: null,
});

/* ---------------------------------------------------------------- list */
export async function worksList(main, go) {
  clear(main, loading());
  if (!S) await loadState();
  const { doc, media } = S;
  let q = '', group = '';
  const bar = savebar(() => worksList(main, go));
  const list = h('div', { class: 'works' });
  const changed = () => { bar.classList.toggle('on', worksDirty()); };

  const thumb = (w) => {
    const m = media[w.slug];
    const p = S.pending.get(w.slug);
    if (p?.cover?.bmp) { const c = drawTile(p.cover.bmp, { ...p.cover, big: false }); return h('span', { class: 'thumb' }, c); }
    if (m?.cover === 'img' && !p?.cover?.none) return h('span', { class: 'thumb' }, h('img', { src: `${url(tilePath(w.slug))}?t=${S.bust}`, alt: '', loading: 'lazy' }));
    return h('span', { class: 'thumb card-thumb' }, w.title);
  };
  const draw = () => {
    const shown = doc.works.filter((w) => (!group || w.group === group) && (!q || `${w.title} ${w.client} ${w.note}`.toLowerCase().includes(q)));
    clear(list, shown.length ? shown.map((w) => {
      const i = doc.works.indexOf(w);
      const move = (d) => { const j = i + d; [doc.works[i], doc.works[j]] = [doc.works[j], doc.works[i]]; changed(); draw(); };
      const flag = (k) => () => { if (w[k]) delete w[k]; else w[k] = true; changed(); draw(); };
      return h('div', { class: `work ${w.hidden ? 'is-hidden' : ''}` },
        thumb(w),
        h('div', {}, h('b', {}, w.title), h('small', {}, [w.group, KINDS.find(([k]) => k === w.kind)?.[1].split(' (')[0], w.media.length > 1 && `${w.media.length} ${w.unit || 'parts'}`, w.client].filter(Boolean).join(' · ')),
          h('div', {}, w.featured && h('span', { class: 'tag' }, 'Featured'), ' ', w.hidden && h('span', { class: 'tag tag-muted' }, 'Hidden'), ' ', S.pending.has(w.slug) && h('span', { class: 'tag' }, 'Edited'))),
        h('div', { class: 'tools' },
          iconBtn('up', 'Move up', () => move(-1), i === 0),
          iconBtn('down', 'Move down', () => move(1), i === doc.works.length - 1),
          iconBtn('star', w.featured ? 'Stop featuring' : 'Feature at the top of Work', flag('featured')),
          iconBtn('eye', w.hidden ? 'Show on the site' : 'Hide from the site', flag('hidden')),
          h('a', { class: 'btn btn-sm', href: `#/works/${w.slug}` }, 'Edit')));
    }) : h('p', { class: 'empty' }, 'No works match.'));
  };

  const groupsBox = h('div', { class: 'card', hidden: true },
    h('h2', {}, 'Groups'),
    h('p', { class: 'muted' }, 'The filters on the Work page. Renaming a group moves its works with it; a group with works in it cannot be removed.'),
    groupsEditor(doc, () => { changed(); draw(); }));

  clear(main,
    h('div', { class: 'head' },
      h('div', {}, h('h1', {}, 'Works'), h('p', {}, `${doc.works.length} pieces in the order they appear on the Work page. Featured pieces lead the gallery; which five show on Home is chosen in Page texts → Home.`)),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => { groupsBox.hidden = !groupsBox.hidden; } }, 'Groups'),
        h('a', { class: 'btn btn-gold', href: '#/works/new' }, icon('plus'), 'Add a work'))),
    groupsBox,
    h('div', { class: 'toolbar' },
      h('div', { class: 'grow' }, h('input', { class: 'search', type: 'search', placeholder: 'Search the works', 'aria-label': 'Search the works', oninput: (e) => { q = e.target.value.toLowerCase(); draw(); } })),
      h('select', { class: 'inp', style: { width: 'auto' }, 'aria-label': 'Group', onchange: (e) => { group = e.target.value; draw(); } }, h('option', { value: '' }, 'All groups'), doc.groups.map((g) => h('option', { value: g }, g)))),
    list, bar);
  draw(); changed();
}

function groupsEditor(doc, changed) {
  const box = h('div', { class: 'strings' });
  const draw = () => clear(box,
    doc.groups.map((g, i) => {
      const used = doc.works.filter((w) => w.group === g).length;
      const inp = h('input', { class: 'inp', value: g, 'aria-label': `Group ${i + 1}`, onchange: (e) => {
        const name = e.target.value.trim();
        if (!name || doc.groups.includes(name)) { e.target.value = g; return; }
        doc.works.forEach((w) => { if (w.group === g) w.group = name; });
        doc.groups[i] = name; changed(); draw();
      } });
      return h('div', { class: 'str-row' }, inp,
        iconBtn('up', 'Move up', () => { [doc.groups[i - 1], doc.groups[i]] = [doc.groups[i], doc.groups[i - 1]]; changed(); draw(); }, i === 0),
        iconBtn('down', 'Move down', () => { [doc.groups[i + 1], doc.groups[i]] = [doc.groups[i], doc.groups[i + 1]]; changed(); draw(); }, i === doc.groups.length - 1),
        iconBtn('x', used ? `${used} works use this group` : 'Remove', () => { doc.groups.splice(i, 1); changed(); draw(); }, used > 0));
    }),
    h('div', {}, h('button', { type: 'button', class: 'btn btn-sm btn-ghost', onclick: () => { let n = 'New group', k = 2; while (doc.groups.includes(n)) n = `New group ${k++}`; doc.groups.push(n); changed(); draw(); } }, '+ Add a group')));
  draw();
  return box;
}

/* ---------------------------------------------------------------- save */
function savebar(after) {
  const status = h('p', {}, 'Unsaved changes to the works');
  const btn = h('button', { type: 'button', class: 'btn btn-gold' }, 'Save and publish');
  const bar = h('div', { class: 'savebar' }, status,
    h('button', { type: 'button', class: 'btn btn-ghost', onclick: async () => { if (await confirmBox('Discard the changes?', 'Everything since the last save is undone, including new pictures.', { ok: 'Discard', danger: true })) { S = null; after(); } } }, 'Discard'),
    btn);
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    try {
      await saveAll((t) => { status.textContent = t; });
      after();
    } catch (err) {
      fail(err);
      status.textContent = 'Unsaved changes to the works';
    } finally { btn.disabled = false; }
  });
  return bar;
}

async function uploadBlob(path, blob) {
  return { path, blob: (await api('upload', { body: { path, data: await base64(blob) } })).blob };
}

async function saveAll(say) {
  const { doc, media } = S;
  const images = [], remove = new Set(S.removed);
  const jobs = [...S.pending.entries()].filter(([slug]) => doc.works.some((w) => w.slug === slug));
  let n = 0;
  for (const [slug, p] of jobs) {
    const w = doc.works.find((x) => x.slug === slug);
    say(`Preparing pictures for “${w.title}” (${++n} of ${jobs.length})…`);
    const m = media[slug] ? { ...media[slug] } : { cover: 'card' };
    const oldA = media[slug]?.a || [];
    const a = [];
    if (w.kind === 'video') {
      w.media.forEach((_, i) => { a.push(p.shapes?.[i] ?? oldA[i] ?? 1.7778); });
      if (p.kindWas !== 'video') for (let i = 0; i < p.countWas; i++) { remove.add(fullPath(slug, i)); remove.add(smallPath(slug, i)); }
    } else {
      for (let i = 0; i < w.media.length; i++) {
        const img = p.imgs[i];
        if (!img) throw new Error(`“${w.title}”: part ${i + 1} (${w.media[i][0]}) needs a picture.`);
        if (img.bmp) {
          const big = await large(img.bmp);
          images.push(await uploadBlob(fullPath(slug, i), big.blob));
          if (w.media.length > 1) images.push(await uploadBlob(smallPath(slug, i), await small(img.bmp)));
          a.push(big.a);
        } else if (img.from !== i || p.kindWas === 'video') {
          const bmp = await bitmap(`${url(fullPath(slug, img.from))}?t=${Date.now()}`);
          const big = await large(bmp);
          images.push(await uploadBlob(fullPath(slug, i), big.blob));
          if (w.media.length > 1) images.push(await uploadBlob(smallPath(slug, i), await small(bmp)));
          a.push(big.a);
        } else {
          a.push(oldA[i] ?? 1.7778);
          // a picture that gains siblings also needs its small copy (for a logo's list of versions)
          if (w.media.length > 1 && p.countWas <= 1) images.push(await uploadBlob(smallPath(slug, i), await small(await bitmap(`${url(fullPath(slug, i))}?t=${Date.now()}`))));
        }
      }
      if (p.kindWas !== 'video') for (let i = w.media.length; i < p.countWas; i++) { remove.add(fullPath(slug, i)); remove.add(smallPath(slug, i)); }
    }
    m.a = a;
    if (p.cover?.none) {
      if (media[slug]?.cover === 'img') remove.add(tilePath(slug));
      m.cover = 'card';
    } else if (p.cover?.bmp) {
      images.push(await uploadBlob(tilePath(slug), await webp(drawTile(p.cover.bmp, { ...p.cover, big: Boolean(w.featured) }), 0.8)));
      m.cover = 'img';
    }
    media[slug] = m;
  }
  for (const i of images) remove.delete(i.path);   // (the server skips removals of files that do not exist)
  say('Publishing…');
  const res = await save({
    files: [{ name: 'works', data: doc, sha: S.shas.works }, { name: 'work-media', data: media, sha: S.shas['work-media'] }],
    images, remove: [...remove], message: jobs.length === 1 ? `update work “${doc.works.find((x) => x.slug === jobs[0][0]).title}”` : 'update works',
  });
  S.shas = { works: res.shas.works, 'work-media': res.shas['work-media'] };
  S.pending.clear(); S.removed.clear(); S.bust = Date.now(); S.snap = snapshot();
}

/* ---------------------------------------------------------------- editor */
export async function workEditor(main, slug, go) {
  clear(main, loading());
  if (!S) await loadState();
  const { doc, media } = S;
  const isNew = slug === 'new';
  let w = isNew ? null : doc.works.find((x) => x.slug === slug);
  if (!isNew && !w) { clear(main, h('div', { class: 'card' }, h('h2', {}, 'Not found'), h('p', {}, 'That work was deleted or renamed. '), h('a', { href: '#/works' }, 'Back to the works'))); return; }
  if (isNew) w = { slug: '', title: '', client: '', group: doc.groups[0], kind: 'video', note: '', media: [['Full video', undefined]] };
  const draft = structuredClone(w);
  draft.media = draft.media.map((m) => (m[1] === undefined ? [m[0]] : [...m]));
  const base = isNew ? { kindWas: 'video', countWas: 0, imgs: [null], shapes: [1.7778], cover: null } : (S.pending.get(w.slug) || freshPending(w));
  const pend = { ...base, imgs: [...base.imgs], shapes: [...base.shapes] };
  let edited = false;
  const touch = () => { edited = true; applyBtn.disabled = false; };

  /* basics */
  const basics = form([
    { key: 'title', label: 'Title', onset: (v) => { if (isNew && !slugTouched) { draft.slug = slugify(v); slugInp.value = draft.slug; } } },
    { key: 'client', label: 'For', help: 'The client, or what it is (Logo, Drawing, Poster…).' },
    { key: 'group', label: 'Group', type: 'select', options: doc.groups },
    { key: 'note', label: 'Description', type: 'textarea', rows: 2 },
    { key: 'unit', label: 'What the parts are called', optional: true, placeholder: 'parts', help: 'Shown on the tile when there are several: “8 versions”, “3 renders”.' },
    { key: 'featured', label: 'Featured', type: 'bool', optional: true, help: 'leads the gallery on the Work page' },
    { key: 'hidden', label: 'Hidden', type: 'bool', optional: true, help: 'kept here but not shown on the site' },
  ], draft, touch);
  let slugTouched = false;
  const slugInp = h('input', { value: draft.slug, readonly: !isNew, placeholder: 'made-from-the-title', oninput: (e) => { slugTouched = true; draft.slug = slugify(e.target.value); touch(); } });
  const slugBox = h('div', { class: 'f' }, h('label', {}, 'Address'), slugInp, h('p', { class: 'help' }, isNew ? 'Used in links and picture names. Lower-case letters, numbers and dashes.' : 'Fixed once a work is saved, because its pictures are named after it.'));

  /* kind */
  const kindSel = h('select', { onchange: (e) => { draft.kind = e.target.value; touch(); drawParts(); drawCover(); } }, KINDS.map(([v, t]) => h('option', { value: v, selected: v === draft.kind }, t)));

  /* parts */
  const partsBox = h('div', { class: 'parts' });
  const partPreview = (i) => {
    const img = pend.imgs[i];
    if (img?.bmp) { const c = document.createElement('canvas'); c.width = img.bmp.width; c.height = img.bmp.height; c.getContext('2d').drawImage(img.bmp, 0, 0); return h('span', { class: 'thumb' }, c); }
    if (img && 'from' in img && pend.kindWas !== 'video') return h('span', { class: 'thumb' }, h('img', { src: `${url(fullPath(w.slug, img.from))}?t=${S.bust}`, alt: '' }));
    return h('span', { class: 'thumb card-thumb' }, 'No picture');
  };
  const drawParts = () => {
    const pic = draft.kind !== 'video';
    clear(partsBox, draft.media.map((m, i) => {
      const src = h('input', { value: m[1] || '', placeholder: pic ? 'Optional: a Google Drive link to open it from' : 'Paste a YouTube or Google Drive link', oninput: (e) => {
        const parsed = parseSource(e.target.value);
        note.textContent = parsed === null ? 'Not a YouTube or Google Drive link.' : sourceLabel(parsed);
        note.style.color = parsed === null ? 'var(--bad)' : '';
        if (parsed) m[1] = parsed; else m.length = 1;
        touch();
      } });
      const note = h('p', { class: 'help' }, sourceLabel(m[1]) || (pic ? 'Leave empty when the picture is all there is.' : ''));
      const move = (d) => { const j = i + d; [draft.media[i], draft.media[j]] = [draft.media[j], draft.media[i]]; [pend.imgs[i], pend.imgs[j]] = [pend.imgs[j], pend.imgs[i]]; [pend.shapes[i], pend.shapes[j]] = [pend.shapes[j], pend.shapes[i]]; touch(); drawParts(); };
      return h('div', { class: 'part' },
        pic ? h('div', {}, partPreview(i), picker((bmp) => { pend.imgs[i] = { bmp }; touch(); drawParts(); if (i === 0 && !pend.cover && !media[draft.slug]) useFirst(); }, 'Choose picture')) : h('span', { class: 'thumb card-thumb' }, `Part ${i + 1}`),
        h('div', {},
          h('div', { class: 'f' }, h('label', {}, 'Label'), h('input', { value: m[0], oninput: (e) => { m[0] = e.target.value; touch(); } })),
          h('div', { class: 'f' }, h('label', {}, pic ? 'Link (optional)' : 'Link'), src, note),
          !pic && h('div', { class: 'f' }, h('label', {}, 'Shape'), h('select', { onchange: (e) => { pend.shapes[i] = +e.target.value; touch(); } }, SHAPES.map(([v, t]) => h('option', { value: v, selected: Math.abs((pend.shapes[i] ?? 1.7778) - v) < 0.01 }, t))))),
        h('div', { class: 'part-tools' },
          iconBtn('up', 'Move up', () => move(-1), i === 0),
          iconBtn('down', 'Move down', () => move(1), i === draft.media.length - 1),
          iconBtn('x', 'Remove this part', () => { draft.media.splice(i, 1); pend.imgs.splice(i, 1); pend.shapes.splice(i, 1); touch(); drawParts(); }, draft.media.length === 1)));
    }), h('div', {}, h('button', { type: 'button', class: 'btn btn-sm', onclick: () => { draft.media.push([`Part ${draft.media.length + 1}`]); pend.imgs.push(null); pend.shapes.push(1.7778); touch(); drawParts(); } }, '+ Add a part')));
  };

  /* cover */
  const coverBox = h('div');
  const cv = pend.cover?.bmp ? pend.cover : { fit: 'cover', focus: 'center', bg: '' };
  const useBmp = (bmp, fit) => { pend.cover = { bmp, fit: fit || cv.fit, focus: cv.focus, bg: cornerColour(bmp) }; Object.assign(cv, pend.cover); touch(); drawCover(); };
  const useFirst = async () => {
    const img = pend.imgs[0];
    try {
      if (img?.bmp) useBmp(img.bmp);
      else if (img && 'from' in img && pend.kindWas !== 'video') useBmp(await bitmap(`${url(fullPath(w.slug, img.from))}?t=${Date.now()}`));
      else toast('Choose the first picture first.', 'bad');
    } catch (err) { fail(err); }
  };
  const fetchSource = async () => {
    const src = draft.media[0]?.[1];
    if (!src) { toast('Add a YouTube or Google Drive link to the first part first.', 'bad'); return; }
    try { useBmp(await bitmap(await (await api('thumb', { params: { src }, raw: true })).blob()), 'cover'); } catch (err) { fail(err); }
  };
  const drawCover = () => {
    let preview;
    if (pend.cover?.bmp) preview = h('span', { class: 'thumb' }, drawTile(pend.cover.bmp, { ...pend.cover, big: Boolean(draft.featured) }));
    else if (!pend.cover?.none && media[draft.slug]?.cover === 'img') preview = h('span', { class: 'thumb' }, h('img', { src: `${url(tilePath(draft.slug))}?t=${S.bust}`, alt: '' }));
    else preview = h('span', { class: 'thumb card-thumb' }, h('span', {}, draft.title || 'Title card'));
    const pic = draft.kind !== 'video';
    const fitSel = h('select', { onchange: (e) => { cv.fit = e.target.value; if (pend.cover) pend.cover.fit = cv.fit; touch(); drawCover(); } },
      [['cover', 'Fill the tile (crop the edges)'], ['contain', 'Whole picture on its background'], ['logo', 'Logo, centred on its background']].map(([v, t]) => h('option', { value: v, selected: v === cv.fit }, t)));
    const focusSel = h('select', { onchange: (e) => { cv.focus = e.target.value; if (pend.cover) pend.cover.focus = cv.focus; touch(); drawCover(); } },
      [['center', 'Keep the centre'], ['top', 'Keep the top'], ['bottom', 'Keep the bottom'], ['left', 'Keep the left'], ['right', 'Keep the right']].map(([v, t]) => h('option', { value: v, selected: v === cv.focus }, t)));
    const bgInp = h('input', { type: 'color', value: cv.bg || '#ffffff', oninput: (e) => { cv.bg = e.target.value; if (pend.cover) pend.cover.bg = cv.bg; touch(); drawCover(); } });
    clear(coverBox, h('div', { class: 'cover-edit' }, preview, h('div', {},
      h('div', { class: 'btns' },
        picker((bmp) => useBmp(bmp), 'Upload a cover'),
        pic && h('button', { type: 'button', class: 'btn btn-sm', onclick: useFirst }, 'Use the first picture'),
        h('button', { type: 'button', class: 'btn btn-sm', onclick: fetchSource }, 'Take it from YouTube or Drive'),
        h('button', { type: 'button', class: 'btn btn-sm btn-ghost', onclick: () => { pend.cover = { none: true }; touch(); drawCover(); } }, 'Title card instead')),
      pend.cover?.bmp && h('div', { style: { marginTop: '14px' } },
        h('div', { class: 'f' }, h('label', {}, 'Fit'), fitSel),
        cv.fit === 'cover' ? h('div', { class: 'f' }, h('label', {}, 'Crop'), focusSel) : h('div', { class: 'f' }, h('label', {}, 'Background'), bgInp, h('p', { class: 'help' }, 'Taken from the picture’s corner; change it if it looks off.'))),
      h('p', { class: 'help', style: { marginTop: '12px' } }, `The tile is ${draft.featured ? '1280 × 800 (featured)' : '800 × 500'}. Pictures are saved as WebP; the large views up to 1600 px.`))));
  };

  /* apply, delete */
  const applyBtn = h('button', { type: 'button', class: 'btn btn-gold', disabled: !isNew, onclick: async () => {
    if (!draft.title.trim()) { toast('Give the work a title.', 'bad'); return; }
    if (isNew) {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(draft.slug)) { toast('The address needs lower-case letters, numbers and dashes.', 'bad'); return; }
      if (doc.works.some((x) => x.slug === draft.slug) || media[draft.slug]) { toast('Another work already uses that address.', 'bad'); return; }
    }
    const bad = draft.media.find((m) => draft.kind !== 'image' && !m[1]);
    if (bad) { toast(`“${bad[0]}” needs its YouTube or Google Drive link.`, 'bad'); return; }
    if (draft.kind !== 'video' && pend.imgs.some((x) => !x)) { toast('Every part needs a picture.', 'bad'); return; }
    if (isNew && !pend.cover) {
      if (draft.kind !== 'video' && pend.imgs[0]?.bmp) pend.cover = { bmp: pend.imgs[0].bmp, fit: 'cover', focus: 'center', bg: cornerColour(pend.imgs[0].bmp) };
      else pend.cover = { none: true };
    }
    // put the draft in place
    const clean = { ...draft, media: draft.media.map((m) => (m[1] ? [m[0], m[1]] : [m[0]])) };
    if (isNew) { doc.works.unshift(clean); }
    else Object.keys(w).forEach((k) => delete w[k]), Object.assign(w, clean);
    const target = isNew ? clean : w;
    S.pending.set(target.slug, pend);
    go(`#/works`);
    toast(isNew ? 'Added. Save and publish to put it on the site.' : 'Changes kept. Save and publish to put them on the site.');
  } }, isNew ? 'Add to the works' : 'Keep these changes');

  const del = !isNew && h('button', { type: 'button', class: 'btn btn-danger', onclick: async () => {
    const usedBy = S.cases.find((c) => c.work === w.slug);
    if (!await confirmBox(`Delete “${w.title}”?`, `It is removed from the site with its pictures when you save.${usedBy ? ` Its case study (${usedBy.name}) will be hidden too.` : ''} To keep it but not show it, hide it instead.`, { ok: 'Delete', danger: true })) return;
    doc.works.splice(doc.works.indexOf(w), 1);
    const p = S.pending.get(w.slug);
    const had = media[w.slug];
    if (had?.cover === 'img') S.removed.add(tilePath(w.slug));
    const was = p || freshPending(w);
    if (was.kindWas !== 'video') for (let i = 0; i < was.countWas; i++) { S.removed.add(fullPath(w.slug, i)); S.removed.add(smallPath(w.slug, i)); }
    delete media[w.slug];
    S.pending.delete(w.slug);
    go('#/works');
    toast('Deleted. Save and publish to take it off the site.');
  } }, 'Delete this work');

  clear(main,
    h('a', { class: 'crumb', href: '#/works' }, '← All works'),
    h('div', { class: 'head' }, h('div', {}, h('h1', {}, isNew ? 'Add a work' : w.title), h('p', {}, 'Changes here are kept with the works; publish them from the works list (or keep editing other works first).'))),
    h('div', { class: 'grid-2' },
      h('div', {},
        h('fieldset', { class: 'grp' }, h('legend', {}, 'About it'), slugBox, basics, h('div', { class: 'f' }, h('label', {}, 'Kind'), kindSel)),
        h('fieldset', { class: 'grp' }, h('legend', {}, 'Parts'), h('p', { class: 'help' }, 'The first part is the main piece. Pictures can be JPG, PNG or WebP; they are resized here before upload.'), partsBox),
        h('fieldset', { class: 'grp' }, h('legend', {}, 'Cover on the grid'), coverBox)),
      h('div', { class: 'card', style: { position: 'sticky', top: '20px' } },
        h('h2', {}, isNew ? 'Add it' : 'Done editing?'),
        h('p', { class: 'muted' }, 'Then save and publish from the works list. Nothing is on the live site until you do.'),
        h('div', { class: 'btns' }, applyBtn, h('a', { class: 'btn btn-ghost', href: '#/works' }, 'Cancel')),
        del && h('div', { style: { marginTop: '22px', paddingTop: '16px', borderTop: '1px solid var(--line)' } }, del))));
  drawParts(); drawCover();
  return { dirty: () => edited };
}

/** a button that opens the file chooser and accepts a dropped picture */
function picker(onBitmap, label) {
  const input = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/gif,image/avif', onchange: async (e) => { const f = e.target.files[0]; if (f) await take(f); e.target.value = ''; } });
  const take = async (file) => { try { onBitmap(await bitmap(file)); } catch (err) { fail(err); } };
  const zone = h('label', { class: 'drop', style: { padding: '8px 12px', marginTop: '6px' } }, input, label);
  zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('over'));
  zone.addEventListener('drop', (e) => { e.preventDefault(); zone.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) take(f); });
  return zone;
}
