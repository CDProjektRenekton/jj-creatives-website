// The JC monogram, rebuilt as vector geometry from the supplied Logo.jpg.
// Measured from the file: both letters share one ring (outer radius 367, inner 220, so the stroke is 147 —
// the same as the J's top bar), the C's centre sits on the J's stem axis, and the C's opening is one stroke
// wide and centred. Coordinates are in the logo's own units, origin at the top-left of the mark.

export const MONO = {
  viewBox: '-24 -24 1076 1039',
  w: 1028, h: 991,
  J: 'M367 0H734V550A367 367 0 0 1 0 550H147A220 220 0 0 0 587 550V148H367Z',
  C: 'M1020.06 550A367 367 0 1 0 1020.06 697H867.86A220 220 0 1 1 867.86 550Z',
  // centres and radii, for construction drawings and animation
  jCentre: [367, 550],
  cCentre: [660.5, 623.5],
  R: 367,
  r: 220,
};

// Sampled left → right across Logo.jpg
export const GOLD_STOPS = [
  [0, '#e3bd66'], [0.1, '#e9c976'], [0.24, '#eed78b'], [0.37, '#f6e5a0'], [0.49, '#f9f1b3'],
  [0.63, '#ebd997'], [0.73, '#dfc47d'], [0.82, '#d3b265'], [1, '#bb8c3e'],
];

export const goldGradient = (id, { x1 = 0, x2 = MONO.w, y1 = 0, y2 = 0 } = {}) =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${GOLD_STOPS.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;

let count = 0;
/** Inline SVG of the monogram. `label` makes it an image with a name; otherwise it is decorative. */
export function monogram({ cls = '', label = '', id } = {}) {
  const gid = id || `jcg${++count}`;
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg class="mono ${cls}" viewBox="${MONO.viewBox}" ${a11y} focusable="false"><defs>${goldGradient(gid)}</defs><g fill="url(#${gid})"><path class="mono-j" d="${MONO.J}"/><path class="mono-c" d="${MONO.C}"/></g></svg>`;
}

/** Standalone SVG file (favicon, OG). */
export function monogramFile({ bg = null, pad = 24 } = {}) {
  const [x, y, w, h] = MONO.viewBox.split(' ').map(Number);
  const vb = `${x - pad} ${y - pad} ${w + pad * 2} ${h + pad * 2}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"><defs>${goldGradient('g')}</defs>${bg ? `<rect x="${x - pad}" y="${y - pad}" width="${w + pad * 2}" height="${h + pad * 2}" rx="${(w + pad * 2) * 0.18}" fill="${bg}"/>` : ''}<g fill="url(#g)"><path d="${MONO.J}"/><path d="${MONO.C}"/></g></svg>`;
}
