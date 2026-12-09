// Admin: pictures are resized in the browser and saved as WebP, the way the site's own images were made:
// a 16:10 tile for the grid (1280×800 when featured, else 800×500), a large view up to 1600 px for each picture,
// and a 480 px copy for the versions listed on a logo's case study.

export async function bitmap(source) {
  const blob = source instanceof Blob ? source : await (await fetch(source, { cache: 'reload' })).blob();
  if (!blob.type.startsWith('image/')) throw new Error('That file is not a picture.');
  return createImageBitmap(blob);
}

function canvas(w, h, bg) {
  const c = document.createElement('canvas');
  c.width = Math.round(w); c.height = Math.round(h);
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); }
  return [c, g];
}

export async function webp(c, quality) {
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/webp', quality));
  if (!blob || blob.type !== 'image/webp') throw new Error('This browser cannot save WebP pictures. Use Chrome, Edge or Firefox to upload.');
  return blob;
}

/** a large view: fit inside 1600 px, on white where the picture is transparent */
export async function large(bmp, bg = '#ffffff') {
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const [c, g] = canvas(bmp.width * k, bmp.height * k, bg);
  g.drawImage(bmp, 0, 0, c.width, c.height);
  return { blob: await webp(c, 0.84), a: +(c.width / c.height).toFixed(4) };
}

/** the small copy for a logo's versions */
export async function small(bmp, bg = '#ffffff') {
  const k = Math.min(1, 480 / Math.max(bmp.width, bmp.height));
  const [c, g] = canvas(bmp.width * k, bmp.height * k, bg);
  g.drawImage(bmp, 0, 0, c.width, c.height);
  return webp(c, 0.8);
}

/** the colour of a picture's top-left corner (its background), or white when transparent */
export function cornerColour(bmp) {
  const [c, g] = canvas(1, 1);
  g.drawImage(bmp, 2, 2, 1, 1, 0, 0, 1, 1);
  const [r, gg, b, a] = g.getImageData(0, 0, 1, 1).data;
  if (a < 128) return '#ffffff';
  return `#${[r, gg, b].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
}

/** the box around what differs from the background (to centre a logo) */
function trimBox(bmp, bg) {
  const k = Math.min(1, 600 / Math.max(bmp.width, bmp.height));
  const [c, g] = canvas(bmp.width * k, bmp.height * k, bg);
  g.drawImage(bmp, 0, 0, c.width, c.height);
  const { data, width, height } = g.getImageData(0, 0, c.width, c.height);
  const [br, bgc, bb] = [1, 3, 5].map((i) => parseInt(bg.slice(i, i + 2), 16));
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4;
    if (Math.abs(data[i] - br) + Math.abs(data[i + 1] - bgc) + Math.abs(data[i + 2] - bb) > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) return { x: 0, y: 0, w: bmp.width, h: bmp.height };
  return { x: x0 / k, y: y0 / k, w: (x1 - x0 + 1) / k, h: (y1 - y0 + 1) / k };
}

/**
 * The tile for the grid.
 * fit: 'cover' fills the tile (cropped at `focus`), 'contain' shows the whole picture on its background,
 * 'logo' trims the mark and centres it on its background colour.
 */
export function drawTile(bmp, { fit = 'cover', focus = 'center', bg, big = false } = {}) {
  const W = big ? 1280 : 800, H = big ? 800 : 500;
  const ground = bg || cornerColour(bmp);
  const [c, g] = canvas(W, H, fit === 'cover' ? '#000000' : ground);
  if (fit === 'cover') {
    const k = Math.max(W / bmp.width, H / bmp.height), w = bmp.width * k, h = bmp.height * k;
    const fx = { left: 0, right: 1 }[focus] ?? 0.5, fy = { top: 0, bottom: 1 }[focus] ?? 0.5;
    g.drawImage(bmp, (W - w) * fx, (H - h) * fy, w, h);
  } else if (fit === 'contain') {
    const k = Math.min(W / bmp.width, H / bmp.height), w = bmp.width * k, h = bmp.height * k;
    g.drawImage(bmp, (W - w) / 2, (H - h) / 2, w, h);
  } else {
    const t = trimBox(bmp, ground);
    const k = Math.min((W * 0.42) / t.w, (H * 0.5) / t.h), w = t.w * k, h = t.h * k;
    g.drawImage(bmp, t.x, t.y, t.w, t.h, (W - w) / 2, (H - h) / 2, w, h);
  }
  return c;
}

export const base64 = (blob) => new Promise((ok, no) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result).split(',')[1]);
  r.onerror = () => no(r.error);
  r.readAsDataURL(blob);
});
