// Inner pages: the gate's opening shot over the page's 3D backdrop, plus a read-fill statement where a page has one.
import { boot, start, titleScene, readFill, typeFx } from '/assets/js/site.js';

const ctx = boot();
if (ctx) {
  titleScene(ctx);
  document.querySelectorAll('[data-readfill]').forEach((el) => readFill(ctx, el.closest('[data-scene]').dataset.scene));
  // Testimonials: the lead quote is read aloud by the scroll as its section rises into the frame
  const lead = document.querySelector('.quote-lead blockquote p');
  if (lead) {
    const fx = typeFx(lead, 'read-fill', { dim: 0.2, soft: 4 });
    if (!ctx.reel.reduced) fx.p = 0;
    ctx.reel.scene(lead.closest('[data-scene]').dataset.scene, ({ enter }) => { enter.fromTo(fx, { p: 0 }, { p: 1, duration: 0.9 }, 0.1); });
  }
  start(ctx);
}
