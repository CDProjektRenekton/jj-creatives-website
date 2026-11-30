import { covers } from '../covers.js';
import { esc } from '../layout.js';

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
