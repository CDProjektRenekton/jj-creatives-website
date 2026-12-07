// The watermark: "JJ CREATIVES" tiled on a slant across the work, so no crop of a screenshot escapes it. Each line is
// drawn twice, a light one over a dark one a hair below, so it reads faintly on light and dark work alike.
// It sits over the full-size viewer (player.js) and the finished logo on the case-study boards (src/pages/logo-case.js,
// which imports this at build time). wmPattern returns an SVG <pattern> for a rect to fill; s scales it (1 = 15px
// text where one unit is one CSS pixel). Its look (font) comes from .wm-p in main.css.
const TEXT = 'JJ CREATIVES';

export function wmPattern(id, s = 1) {
  const r = (n) => Math.round(n * s * 100) / 100;
  const line = (x, y) =>
    `<text x="${r(x + 0.9)}" y="${r(y + 0.9)}" fill="#000" fill-opacity=".16">${TEXT}</text>` +
    `<text x="${r(x)}" y="${r(y)}" fill="#fff" fill-opacity=".22">${TEXT}</text>`;
  return `<pattern id="${id}" class="wm-p" width="${r(300)}" height="${r(120)}" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)" font-size="${r(15)}" letter-spacing="${r(4)}">${line(14, 44)}${line(164, 104)}</pattern>`;
}
