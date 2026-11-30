// Inner pages: the gate's opening shot, plus a read-fill statement where a page has one.
import { boot, start, titleScene, readFill } from '/assets/js/site.js';

const ctx = boot();
if (ctx) {
  titleScene(ctx);
  document.querySelectorAll('[data-readfill]').forEach((el) => readFill(ctx, el.closest('[data-scene]').dataset.scene));
  start(ctx);
}
