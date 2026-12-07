import { covers } from '../covers.js';
import { esc } from '../layout.js';
import { mediaUrl, embedUrl } from '../data/portfolio.js';
import shapes from '../data/portfolio-media.json' with { type: 'json' };

/** The cover of a project or case study: an SVG drawing from covers.js, or an image. */
export function coverHtml(item, { eager = false } = {}) {
  const c = item.cover;
  if (typeof c === 'string') return `<span class="cover">${covers[c]()}</span>`;
  return `<span class="cover"><img src="${c.img}" alt="${esc(c.alt || item.title)}" loading="${eager ? 'eager' : 'lazy'}"></span>`;
}

export const ctaBand = (title = 'Have a project in mind?', text = 'Send a few lines about it. You will get a reply with questions, a plan and a fixed quote.') => `
<section class="cta-band" data-scene="cta" data-flow>
  <div class="frame wrap">
    <h2 class="display-2">${title}</h2>
    <p>${text}</p>
    <div class="actions"><a class="btn btn-gold" href="/contact/">Start a project</a><a class="link-arrow" href="/pricing/">See pricing</a></div>
  </div>
</section>`;

export const fmtDate = (iso) => new Date(iso + 'T00:00:00+08:00').toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Manila' });

/* ---------- the real work (src/data/portfolio.js): tiles, covers, and the player's data ---------- */
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.8v12.4L18.6 12z"/></svg>';
const CASE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6.5l5.5 5.5-5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>';
const VIEW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 9.5v-5h5M19.5 9.5v-5h-5M4.5 14.5v5h5M19.5 14.5v5h-5" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
const partWord = (w) => w.unit || (w.media.every(([l]) => /^Interview/.test(l)) ? 'interviews' : w.media.every(([l]) => /^Episode/.test(l)) ? 'episodes' : 'parts');
/** "3 episodes", "8 versions", or '' for a single piece */
export const workParts = (w) => (w.media.length > 1 ? `${w.media.length} ${partWord(w)}` : '');
/** Without JavaScript a work opens where it lives (Drive, YouTube) or as a large image. */
// an image opens in the in-page viewer (never as a bare file); a film or PDF opens where it lives
export const workHref = (w) => (w.kind === 'image' ? `/work/?play=${w.slug}` : mediaUrl(w.media[0][1]));
/** who it was for, unless the group already says it (a drawing in Drawings) */
export const workCredit = (w) => (w.group.toLowerCase().startsWith(w.client.toLowerCase()) ? '' : w.client);
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** A work's cover: its still, or (when the first frame is black) a title card in the house style; with a play badge. */
export function workCover(w, { eager = false, caseStudy = false } = {}) {
  const m = shapes[w.slug] || { cover: 'card' };
  const parts = workParts(w);
  const badge = caseStudy
    ? `<span class="play-badge" aria-hidden="true"><i>${CASE}</i><b>How it was made</b></span>`
    : `<span class="play-badge" aria-hidden="true"><i>${w.kind === 'video' ? PLAY : VIEW}</i><b>${w.kind === 'video' ? 'Watch' : 'View'}${parts ? ` · ${parts}` : ''}</b></span>`;
  if (m.cover === 'img') {
    const big = w.featured;
    return `<span class="cover"><img src="/assets/img/work/${w.slug}.webp" alt="" width="${big ? 1280 : 800}" height="${big ? 800 : 500}" loading="${eager ? 'eager' : 'lazy'}" decoding="async">${badge}</span>`;
  }
  const h = hash(w.slug);
  return `<span class="cover cover-card" style="--gx: ${18 + (h % 64)}%; --gy: ${12 + ((h >> 6) % 50)}%">
          <span class="card-art" aria-hidden="true"><span class="card-k">${esc(workCredit(w) || w.group)}</span><span class="card-t">${esc(w.title)}</span><span class="card-g">${esc(w.group)}</span></span>${badge}</span>`;
}

/** What the player needs to know about each work (embedded once per page as JSON). */
export function workData(list) {
  const data = list.map((w) => {
    const m = shapes[w.slug] || {};
    return {
      slug: w.slug, title: w.title, client: workCredit(w), group: w.group, kind: w.kind, note: w.note,
      thumb: m.cover === 'img' ? `/assets/img/work/${w.slug}.webp` : null,
      // each part: its large picture (pictures and PDFs), and where it plays or opens (none for a picture hosted here)
      parts: w.media.map(([label, src], i) => ({
        label, a: m.a?.[i] || 1.7778,
        ...(w.kind !== 'video' && { img: `/assets/img/work/full/${w.slug}${i ? `-${i + 1}` : ''}.webp` }),
        ...(src && { embed: embedUrl(src), open: mediaUrl(src), host: src.startsWith('y:') ? 'YouTube' : 'Google Drive' }),
      })),
    };
  });
  return `<script type="application/json" id="work-data">${JSON.stringify(data).replace(/</g, '\u003c')}</script>`;
}
