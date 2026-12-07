// Asset protection, on every page: the work can be looked at, not taken. These are deterrents: a browser cannot stop
// a screenshot or a phone camera, and whatever a page shows has been sent to the visitor's device. What this does:
//   - no "Save image as" / "Copy image" menu on the work (right-click, or long-press on phones)
//   - images cannot be dragged out of the page
//   - copying a selection that includes images copies only its text
//   - Ctrl/Cmd+S (save the page, which would save every image with it) does nothing
//   - after the Print Screen key, the screenshot is wiped from the clipboard
// The styles (main.css, "asset protection") and vercel.json do the rest: no selection, callout or pointer on images,
// images hidden when printing, image files that cannot be opened on their own or shown on other sites.

const MEDIA = 'img, picture, video, canvas, svg, .cover, .lp-board, .player-frame, .card-art, [data-protect]';
// the target is part of a picture, or is a link that holds one (images let clicks through to their link)
const holdsMedia = (el) => el instanceof Element && !!(el.closest(MEDIA) || el.closest('a')?.querySelector('img, picture, video, canvas'));

// no image menu on the work (links that hold a cover lose their menu too; a normal click still opens them)
document.addEventListener('contextmenu', (e) => { if (holdsMedia(e.target)) e.preventDefault(); }, true);

// nothing is dragged out of the page
document.addEventListener('dragstart', (e) => { if (holdsMedia(e.target)) e.preventDefault(); }, true);

// a copied selection keeps its words but drops its pictures
document.addEventListener('copy', (e) => {
  const sel = getSelection();
  if (!sel || sel.isCollapsed || !e.clipboardData) return;
  for (let i = 0; i < sel.rangeCount; i++) {
    if (sel.getRangeAt(i).cloneContents().querySelector('img, picture, video, canvas, svg')) {
      e.preventDefault();
      e.clipboardData.setData('text/plain', sel.toString());
      return;
    }
  }
});

// saving the page would save every image with it
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 's') e.preventDefault();
}, true);

// Print Screen puts the screen on the clipboard; take it off again (other capture tools are out of reach)
addEventListener('keyup', (e) => {
  if (e.key === 'PrintScreen') navigator.clipboard?.writeText('').catch(() => {});
});
