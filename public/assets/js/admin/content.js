// Admin: the content editors — page texts, site and contact, services and pricing, reviews, case studies, journal.
// Each opens one or more files of src/content/, edits them in a form, and saves them together as one commit.
import { h, clear, api, toast, fail, loading, slugify, today, iconBtn } from './ui.js';
import { form } from './form.js';
import { save } from './publish.js';

/**
 * A document editor.
 * @param {HTMLElement} main
 * @param {{ title, intro, files: string[], refs?: string[], extra?: () => Promise<object>, tabs: (d) => {label, build}[], message }} spec
 * @returns the view's guard ({ dirty() })
 */
export function docView(main, spec) {
  let docs, shas, snap, tab = 0, extra = {};
  const bar = h('div', { class: 'savebar' }, h('p', {}, 'Unsaved changes'),
    h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => discard() }, 'Discard'),
    h('button', { type: 'button', class: 'btn btn-gold', onclick: () => doSave() }, 'Save and publish'));
  const body = h('div');
  const tabsBox = h('div', { class: 'tabs', role: 'tablist' });
  clear(main, h('div', { class: 'head' }, h('div', {}, h('h1', {}, spec.title), spec.intro && h('p', {}, spec.intro))), tabsBox, body, bar);
  body.append(loading());

  const changedFiles = () => spec.files.filter((f) => JSON.stringify(docs[f]) !== snap[f]);
  const changed = () => bar.classList.toggle('on', changedFiles().length > 0);

  async function load() {
    const names = [...spec.files, ...(spec.refs || [])];
    const res = await api('content', { params: { files: names.join(',') } });
    docs = Object.fromEntries(names.map((n) => [n, res.files[n].data]));
    shas = Object.fromEntries(names.map((n) => [n, res.files[n].sha]));
    snap = Object.fromEntries(spec.files.map((f) => [f, JSON.stringify(docs[f])]));
    extra = spec.extra ? await spec.extra() : {};
    draw();
  }
  function draw() {
    const tabs = spec.tabs(docs, extra);
    clear(tabsBox, tabs.length > 1 && tabs.map((t, i) => h('button', { type: 'button', class: 'chip', role: 'tab', 'aria-pressed': String(i === tab), 'aria-selected': String(i === tab), onclick: () => { tab = i; draw(); } }, t.label)));
    clear(body, tabs[tab].build(changed));
    changed();
  }
  async function discard() {
    for (const f of spec.files) docs[f] = JSON.parse(snap[f]);
    draw();
  }
  async function doSave() {
    const files = changedFiles();
    if (!files.length) return;
    const btn = bar.lastChild;
    btn.disabled = true; btn.textContent = 'Saving…';
    try {
      const res = await save({ files: files.map((f) => ({ name: f, data: docs[f], sha: shas[f] })), message: spec.message(files) });
      for (const f of files) { shas[f] = res.shas[f]; snap[f] = JSON.stringify(docs[f]); }
      draw();
    } catch (err) {
      fail(err);
    } finally {
      btn.disabled = false; btn.textContent = 'Save and publish';
    }
  }
  load().catch((err) => clear(body, h('div', { class: 'card' }, h('h2', {}, 'Could not open this'), h('p', {}, err.message))));
  return { dirty: () => Boolean(docs) && changedFiles().length > 0 };
}

/* ---------------------------------------------------------------- shared field sets */
const META = [
  { key: 'title', label: 'Browser tab title' },
  { key: 'description', label: 'Search description', type: 'textarea', rows: 2, help: 'Shown by Google under the page title. About 150 characters.' },
];
const HERO = [{ key: 'heading', label: 'Heading', type: 'heading' }, { key: 'lede', label: 'Intro', type: 'textarea' }];
const FILL = 'You can write {owner}, {country}, {email}, {phone} or {tz}: they are filled in from Site & contact.';
const sect = (label, fields) => ({ legend: label, fields });
const fieldsets = (obj, sets, changed) => sets.map((s) => h('fieldset', { class: 'grp' }, h('legend', {}, s.legend), form(s.fields, s.target || obj, changed)));

/* ---------------------------------------------------------------- page texts */
export const pageTexts = (main) => docView(main, {
  title: 'Page texts',
  intro: `The headings and words on each page. ${FILL}`,
  files: ['pages', 'process'],
  refs: ['works'],
  message: () => 'update page texts',
  tabs: (d) => {
    const P = d.pages;
    const works = d.works.works.filter((w) => !w.hidden).map((w) => [w.slug, `${w.title} (${w.group})`]);
    const page = (label, key, sets) => ({ label, build: (ch) => h('div', {}, fieldsets(P[key], sets, ch)) });
    return [
      page('Home', 'home', [
        sect('Search and tab', META),
        sect('Opening', [{ key: 'studioLine', label: 'Line under the studio name' }, ...HERO]),
        sect('Services reel', [{ key: 'railTitle', label: 'Heading' }, { key: 'railText', label: 'Text', type: 'textarea' }]),
        sect('Selected work', [{ key: 'featuredTitle', label: 'Heading' }, { key: 'featured', label: 'The five works shown', type: 'picker', max: 5, options: () => works, help: 'The first one is shown large.' }]),
        sect('Statement', [{ key: 'statement', label: 'Statement', type: 'textarea' }, { key: 'signature', label: 'Signed' }]),
        sect('Lower sections', [{ key: 'processTitle', label: 'Process heading' }, { key: 'journalTitle', label: 'Journal heading' }, { key: 'magnetTitle', label: 'Free checklist heading' }, { key: 'magnetText', label: 'Free checklist text', type: 'textarea' }, { key: 'closing', label: 'Closing heading', type: 'heading' }]),
      ]),
      page('Services', 'services', [sect('Search and tab', META), sect('Opening', HERO), sect('Further down', [{ key: 'sheetTitle', label: 'Service sheet heading' }, { key: 'ctaTitle', label: 'Closing heading' }, { key: 'ctaText', label: 'Closing text', type: 'textarea' }])]),
      page('Work', 'work', [sect('Search and tab', META), sect('Opening', HERO), sect('Closing', [{ key: 'ctaTitle', label: 'Closing heading' }])]),
      { label: 'Case studies', build: (ch) => h('div', {}, fieldsets(P.caseStudies, [sect('Search and tab', META), sect('Opening', HERO), sect('Closing', [{ key: 'ctaTitle', label: 'Closing heading' }])], ch), fieldsets(P.logoCase, [sect('Closing of each logo case study', [{ key: 'ctaTitle', label: 'Heading' }, { key: 'ctaText', label: 'Text', type: 'textarea' }])], ch)) },
      { label: 'Process', build: (ch) => h('div', {},
        fieldsets(P.process, [sect('Search and tab', META), sect('Opening', HERO)], ch),
        h('fieldset', { class: 'grp' }, h('legend', {}, 'The stages'), form([{ key: 'steps', type: 'list', one: 'stage', itemTitle: (s, i) => `${i + 1}. ${s.title}`, newItem: () => ({ title: 'New stage', when: '', text: '', youGet: '' }), item: [{ key: 'title', label: 'Stage' }, { key: 'when', label: 'When', placeholder: 'Day 1, Days 2–4…' }, { key: 'text', label: 'What happens', type: 'textarea' }, { key: 'youGet', label: 'You get' }] }], d.process, ch)),
        fieldsets(P.process, [sect('Questions', [{ key: 'faqTitle', label: 'Heading' }])], ch),
        h('fieldset', { class: 'grp' }, h('legend', {}, 'Questions and answers'), form([{ key: 'faqs', type: 'list', one: 'question', itemTitle: (f) => f.q, newItem: () => ({ q: 'New question?', a: '' }), item: [{ key: 'q', label: 'Question' }, { key: 'a', label: 'Answer', type: 'textarea' }] }], d.process, ch)),
        fieldsets(P.process, [sect('Closing', [{ key: 'ctaTitle', label: 'Heading' }, { key: 'ctaText', label: 'Text', type: 'textarea' }])], ch)) },
      page('Pricing', 'pricing', [sect('Search and tab', META), sect('Opening', HERO), sect('Sections', [{ key: 'ratesTitle', label: 'Starting rates heading' }, { key: 'ratesText', label: 'Starting rates text', type: 'textarea' }, { key: 'budgetTitle', label: 'Budgets heading' }, { key: 'ctaTitle', label: 'Closing heading' }, { key: 'ctaText', label: 'Closing text', type: 'textarea' }])]),
      page('Testimonials', 'testimonials', [sect('Search and tab', META), sect('Opening', HERO), sect('Asking for reviews', [{ key: 'askTitle', label: 'Heading' }, { key: 'askText', label: 'Text', type: 'textarea' }])]),
      page('About', 'about', [
        sect('Search and tab', META), sect('Opening', HERO),
        sect('Introduction', [{ key: 'introTitle', label: 'Heading' }, { key: 'intro', label: 'Paragraphs', type: 'strings', long: true, one: 'paragraph' }]),
        sect('Statement', [{ key: 'statement', label: 'Statement', type: 'textarea' }]),
        sect('Skills and toolkit', [{ key: 'skillsTitle', label: 'Skills heading' }, { key: 'toolkitTitle', label: 'Toolkit heading' }, { key: 'toolkit', label: 'Toolkit', type: 'list', one: 'tool group', itemTitle: (t) => t.area, newItem: () => ({ area: '', tools: '' }), item: [{ key: 'area', label: 'Area' }, { key: 'tools', label: 'Tools' }] }, { key: 'checkTitle', label: '“What you can check” heading' }]),
      ]),
      page('Contact', 'contact', [sect('Search and tab', META), sect('Opening', HERO), sect('Form', [{ key: 'formHint', label: 'Note under the Send button', type: 'textarea', rows: 2 }, { key: 'sentTitle', label: 'After sending: heading' }, { key: 'sentText', label: 'After sending: text', type: 'textarea' }]), sect('Side', [{ key: 'remote', label: 'Where and when: text', type: 'textarea' }])]),
      page('Journal', 'journal', [sect('Search and tab', META), sect('Opening', HERO)]),
      page('Resources', 'resources', [sect('Search and tab', META), sect('Opening', HERO), sect('Templates note', [{ key: 'asideTitle', label: 'Heading' }, { key: 'asideText', label: 'Text', type: 'textarea' }])]),
      { label: 'Shared', build: (ch) => h('div', {}, fieldsets(P.cta, [sect('Closing band (used where a page has none of its own)', [{ key: 'title', label: 'Heading' }, { key: 'text', label: 'Text', type: 'textarea' }])], ch), fieldsets(P.notFound, [sect('Page not found (404)', [{ key: 'heading', label: 'Heading', type: 'heading' }, { key: 'lede', label: 'Text', type: 'textarea' }])], ch)) },
    ];
  },
});

/* ---------------------------------------------------------------- site and contact */
export const siteFacts = (main) => docView(main, {
  title: 'Site & contact',
  intro: 'The studio’s name and contact details, used on every page, in the footer and in search results.',
  files: ['site'],
  message: () => 'update contact details',
  tabs: (d) => [{ label: 'Site', build: (ch) => h('div', {}, fieldsets(d.site, [
    sect('Studio', [{ key: 'name', label: 'Studio name' }, { key: 'owner', label: 'Owner' }, { key: 'description', label: 'Description for search engines', type: 'textarea' }]),
    sect('Contact', [{ key: 'email', label: 'Email', type: 'email', help: 'Shown on the site. New inquiries are emailed here unless NOTIFY_EMAIL is set in Vercel.' }, { key: 'phone', label: 'Phone, as shown', placeholder: '0939-649-1633' }, { key: 'phoneIntl', label: 'Phone, international', placeholder: '+639…', help: 'Used for the call and Viber links.' }, { key: 'viber', label: 'On Viber', type: 'bool' }]),
    sect('Place', [{ key: 'country', label: 'Country' }, { key: 'tzLabel', label: 'Time zone, as shown' }]),
    sect('Social links', [{ key: 'socials', type: 'list', one: 'link', itemTitle: (s) => s.label || 'New link', newItem: () => ({ label: '', url: 'https://' }), item: [{ key: 'label', label: 'Name', placeholder: 'Facebook' }, { key: 'url', label: 'Address', type: 'url', placeholder: 'https://…' }] }]),
  ], ch)) }],
});

/* ---------------------------------------------------------------- services and pricing */
export const servicesPricing = (main) => docView(main, {
  title: 'Services & pricing',
  intro: 'The nine services, their starting rates, the packages and how budgets work. Prices are in whole pesos.',
  files: ['services', 'pricing'],
  message: (f) => (f.includes('pricing') ? 'update services and pricing' : 'update services'),
  tabs: (d) => [
    { label: 'Services', build: (ch) => form([{ key: 'list', type: 'list', fixed: true, help: 'Each service has its own scene in the Services reel, so the nine stay in this order.', itemTitle: (s) => s.title, item: [{ key: 'title', label: 'Name' }, { key: 'group', label: 'Group', help: 'Services with the same group are listed together on About.' }, { key: 'line', label: 'One-line description', type: 'textarea', rows: 2 }, { key: 'who', label: 'Who it is for', type: 'textarea', rows: 2 }, { key: 'deliverables', label: 'What you get', type: 'strings', one: 'item' }] }], { list: d.services }, ch) },
    { label: 'Starting rates', build: (ch) => h('div', {},
      fieldsets(d.pricing, [sect('Rules', [{ key: 'rushPct', label: 'Rush fee (%)', type: 'number', min: 0, max: 300 }, { key: 'depositPct', label: 'Deposit that books a slot (%)', type: 'number', min: 0, max: 100 }, { key: 'currency', label: 'Currency sign' }])], ch),
      form([{ key: 'rates', type: 'map', keys: d.services.map((s) => [s.slug, s.title]), fields: [{ key: 'from', label: 'From (₱)', type: 'number', min: 0, step: 50 }, { key: 'unit', label: 'Per', placeholder: 'per logo' }] }], d.pricing, ch)) },
    { label: 'Packages', build: (ch) => form([{ key: 'packages', type: 'list', one: 'package', itemTitle: (p) => `${p.name}${p.featured ? ' ★' : ''}`, newItem: () => ({ name: 'New', for: '', from: 0, turnaround: '', includes: [] }), help: 'Each package gets a “Choose” button that opens the contact form with it picked.', item: [{ key: 'name', label: 'Name' }, { key: 'featured', label: 'Highlight this package', type: 'bool', optional: true }, { key: 'for', label: 'Who it is for', type: 'textarea', rows: 2 }, { key: 'from', label: 'From (₱)', type: 'number', min: 0, step: 50 }, { key: 'turnaround', label: 'Turnaround' }, { key: 'includes', label: 'Includes', type: 'strings', one: 'item' }] }], d.pricing, ch) },
    { label: 'Budget notes', build: (ch) => form([{ key: 'budgetNotes', type: 'list', one: 'note', help: 'Write {deposit} or {rush} for the two percentages.', itemTitle: (n) => n.title, newItem: () => ({ title: '', text: '' }), item: [{ key: 'title', label: 'Title' }, { key: 'text', label: 'Text', type: 'textarea' }] }], d.pricing, ch) },
  ],
});

/* ---------------------------------------------------------------- reviews */
export const reviews = (main) => docView(main, {
  title: 'Testimonials',
  intro: 'Client reviews. Ask permission before you publish someone’s words. Reviews marked “Sample” show a visible Sample tag; untick it once a review is real.',
  files: ['testimonials'],
  refs: ['services'],
  message: () => 'update testimonials',
  tabs: (d) => [{ label: 'Reviews', build: (ch) => form([{ key: 'list', type: 'list', one: 'review', help: 'The first review is shown large.', itemTitle: (t) => `${t.sample ? '[Sample] ' : ''}${t.name || 'New review'}`, newItem: () => ({ quote: '', name: '', role: d.services[0].title, service: d.services[0].title }),
    item: [{ key: 'quote', label: 'Their words', type: 'textarea', rows: 4 }, { key: 'name', label: 'Name', help: 'A name, or a description like “Café owner”.' }, { key: 'role', label: 'Under the name', placeholder: 'Logo Creation' }, { key: 'service', label: 'Service', type: 'select', options: d.services.map((s) => s.title) }, { key: 'sample', label: 'Sample (a placeholder, not a real client)', type: 'bool', optional: true }] }], { list: d.testimonials }, ch) }],
});

/* ---------------------------------------------------------------- case studies */
function phasesField(c, changed) {
  c.phases ??= ['', '', ''];
  return h('div', {}, ['Sketch', 'Illustration', 'Final'].map((name, i) => h('div', { class: 'f' }, h('label', {}, `${i + 1}. ${name}`), h('textarea', { rows: 3, oninput: (e) => { c.phases[i] = e.target.value; changed(); } }, c.phases[i] || ''))));
}
function forField(c, changed) {
  const mode = c.client === false ? 'hide' : typeof c.client === 'string' ? 'text' : 'name';
  const text = h('input', { value: typeof c.client === 'string' ? c.client : '', hidden: mode !== 'text', 'aria-label': 'For', oninput: (e) => { c.client = e.target.value; changed(); } });
  const sel = h('select', { onchange: (e) => {
    const m = e.target.value;
    if (m === 'name') delete c.client; else if (m === 'hide') c.client = false; else c.client = text.value || c.name;
    text.value = typeof c.client === 'string' ? c.client : ''; text.hidden = m !== 'text'; changed();
  } }, [['name', 'The logo’s name'], ['text', 'Something else…'], ['hide', 'Hide the “For” line']].map(([v, t]) => h('option', { value: v, selected: v === mode }, t)));
  return h('div', { class: 'f' }, h('span', { class: 'lbl' }, '“For” line'), sel, text);
}
export const caseStudies = (main) => docView(main, {
  title: 'Case studies',
  intro: 'The logo case studies replay each logo from sketch to finished mark, drawn from a trace of its artwork. Here you edit their words; a new logo needs tracing first (see the README).',
  files: ['logo-cases', 'case-studies'],
  refs: ['works'],
  extra: async () => api('traces').catch(() => ({ traced: [] })),
  message: () => 'update case studies',
  tabs: (d, x) => {
    const traced = new Set(x.traced || []);
    const logoWorks = d.works.works.filter((w) => w.kind === 'image' && traced.has(w.slug));
    const free = () => logoWorks.filter((w) => !d['logo-cases'].some((c) => c.work === w.slug));
    return [
      { label: 'Logo case studies', build: (ch) => h('div', {},
        form([{ key: 'list', type: 'list', one: 'case study', itemTitle: (c) => `${c.hidden ? '[Hidden] ' : ''}${c.name}`,
          help: free().length ? `${free().length} traced logo${free().length > 1 ? 's have' : ' has'} no case study yet.` : 'Every traced logo has its case study.',
          newItem: () => { const w = free()[0]; if (!w) { toast('Every traced logo already has a case study. A new logo needs tracing first (see the README).', 'bad'); throw new Error('none'); } return { slug: slugify(w.title), work: w.slug, name: w.title, lede: w.note, idea: '', phases: ['', '', ''] }; },
          item: [
            { key: 'name', label: 'Name' },
            { key: 'slug', label: 'Address', help: 'The page is /case-studies/<address>/. Changing it breaks links to the old address.' },
            { key: 'work', label: 'Logo', type: 'select', options: (c) => logoWorks.filter((w) => w.slug === c.work || !d['logo-cases'].some((o) => o.work === w.slug)).map((w) => [w.slug, w.title]) },
            { key: 'lede', label: 'Summary', type: 'textarea', rows: 2 },
            { key: 'idea', label: 'The idea', type: 'textarea', rows: 4 },
            { key: 'phases', type: 'custom', render: phasesField },
            { key: 'client', type: 'custom', render: forField },
            { key: 'delivered', label: 'Delivered', optional: true, placeholder: 'Logo mark and wordmark' },
            { key: 'hidden', label: 'Hide this case study', type: 'bool', optional: true },
          ] }], { list: d['logo-cases'] }, ch)) },
      { label: 'Studio pieces', build: (ch) => form([{ key: 'list', type: 'list', fixed: true, itemTitle: (c) => c.title, item: [
        { key: 'title', label: 'Title' }, { key: 'client', label: 'For' }, { key: 'lede', label: 'Summary', type: 'textarea', rows: 2 },
        { key: 'brief', label: 'The brief', type: 'textarea', rows: 3 }, { key: 'research', label: 'Research', type: 'textarea', rows: 4 },
        { key: 'process', label: 'Design process', type: 'list', fixed: true, itemTitle: (s) => s.title, item: [{ key: 'title', label: 'Step' }, { key: 'text', label: 'Text', type: 'textarea', rows: 4 }] },
        { key: 'deliverables', label: 'Deliverables', type: 'strings', one: 'item' }, { key: 'results', label: 'Results', type: 'textarea', rows: 3 },
        { key: 'services', label: 'Services', type: 'strings', one: 'service' },
      ] }], { list: d['case-studies'] }, ch) },
    ];
  },
});

/* ---------------------------------------------------------------- journal and resources */
function slugField(label, prefix) {
  return { key: 'slug', type: 'custom', render: (o, changed) => {
    const inp = h('input', { value: o.slug || '', placeholder: 'made-from-the-title', oninput: (e) => { o.slug = slugify(e.target.value); changed(); } });
    return h('div', { class: 'f' }, h('label', {}, label),
      h('div', { class: 'str-row' }, inp, h('button', { type: 'button', class: 'btn btn-sm btn-ghost', onclick: () => { o.slug = slugify(o.title || ''); inp.value = o.slug; changed(); } }, 'From title')),
      h('p', { class: 'help' }, `The page is ${prefix}<address>/. Changing it breaks links to the old address.`));
  } };
}
const KINDS = [['sections', 'Checklist (sections of tick boxes)'], ['table', 'Cheat sheet (a three-column table)'], ['fields', 'Template (fields to fill in)']];
function resourceContent(r, changed) {
  const box = h('div');
  const kind = KINDS.find(([k]) => k in r)?.[0] || 'sections';
  const draw = (k) => clear(box,
    k === 'sections' ? form([{ key: 'sections', type: 'list', one: 'section', itemTitle: (s) => s.title, newItem: () => ({ title: 'New section', items: [] }), item: [{ key: 'title', label: 'Section' }, { key: 'items', label: 'Tick boxes', type: 'strings', one: 'item' }] }], r, changed)
    : k === 'table' ? form([{ key: 'table', type: 'rows', cols: ['Where', 'Which file', 'Note'], label: 'Rows' }], r, changed)
    : form([{ key: 'fields', type: 'rows', cols: ['Field', 'Hint'], label: 'Fields' }], r, changed));
  const sel = h('select', { onchange: async (e) => {
    const k = e.target.value;
    for (const [x] of KINDS) if (x !== k) delete r[x];
    r[k] ??= [];
    changed(); draw(k);
  } }, KINDS.map(([v, t]) => h('option', { value: v, selected: v === kind }, t)));
  draw(kind);
  return h('div', {}, h('div', { class: 'f' }, h('span', { class: 'lbl' }, 'Type'), sel, h('p', { class: 'help' }, 'Changing the type clears the content below.')), box);
}
export const journal = (main) => docView(main, {
  title: 'Journal & resources',
  intro: 'Articles for the journal and the free printable resources. An article marked as a draft is saved but not shown on the site.',
  files: ['posts', 'resources'],
  message: (f) => (f.length > 1 ? 'update journal and resources' : f[0] === 'posts' ? 'update journal' : 'update resources'),
  tabs: (d) => [
    { label: 'Articles', build: (ch) => form([{ key: 'list', type: 'list', one: 'article', help: 'Newest first: the first three are shown on Home.', itemTitle: (p) => `${p.draft ? '[Draft] ' : ''}${p.title}`, newItem: () => ({ slug: '', title: 'New article', date: today(), tags: [], excerpt: '', body: '\n<p></p>', draft: true }),
      item: [{ key: 'title', label: 'Title' }, slugField('Address', '/journal/'), { key: 'date', label: 'Date', type: 'date' }, { key: 'excerpt', label: 'Summary', type: 'textarea', rows: 2, help: 'Shown in lists and search results.' }, { key: 'tags', label: 'Tags', type: 'strings', one: 'tag', placeholder: 'Logo Creation' }, { key: 'body', label: 'Article', type: 'html' }, { key: 'draft', label: 'Draft — not shown on the site', type: 'bool', optional: true }] }], { list: d.posts }, ch) },
    { label: 'Resources', build: (ch) => form([{ key: 'list', type: 'list', one: 'resource', itemTitle: (r) => r.title, newItem: () => ({ slug: '', title: 'New resource', kind: 'Checklist', summary: '', sections: [] }),
      item: [{ key: 'title', label: 'Title' }, slugField('Address', '/resources/'), { key: 'kind', label: 'Label', placeholder: 'Checklist, Cheat sheet, Template' }, { key: 'summary', label: 'Summary', type: 'textarea', rows: 2 }, { key: 'content', type: 'custom', render: resourceContent }] }], { list: d.resources }, ch) },
  ],
});

export { iconBtn };
