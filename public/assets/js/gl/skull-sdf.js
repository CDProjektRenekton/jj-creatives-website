// The gold skull's shape as a signed distance field: no dependencies, so it runs in a worker as well as on the page.
// Proportions follow a real adult skull (1 unit ≈ 118 mm): cranium 185 × 140 mm, orbits 40 × 35, nasal aperture
// 25 × 33, cheekbones and zygomatic arches standing off the temporal fossae, individual upper and lower teeth on
// their dental arches, a mandible with its body, chin, angle, ramus, condyle and coronoid process.
// Front of the face toward +z, up +y.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
// ellipsoid distance: Inigo Quilez's bound outside; inside, a depth that keeps growing toward the centre
// (the bound alone falls back to zero at the centre, which leaves a ball inside every carved hollow)
function ell(px, py, pz, cx, cy, cz, rx, ry, rz) {
  const x = (px - cx) / rx, y = (py - cy) / ry, z = (pz - cz) / rz;
  const k0 = Math.sqrt(x * x + y * y + z * z);
  if (k0 < 1) return (k0 - 1) * Math.min(rx, ry, rz);
  const k1 = Math.sqrt((x / rx) ** 2 + (y / ry) ** 2 + (z / rz) ** 2);
  return (k0 * (k0 - 1)) / k1;
}
function cap(px, py, pz, ax, ay, az, bx, by, bz, r) {
  const pax = px - ax, pay = py - ay, paz = pz - az, bax = bx - ax, bay = by - ay, baz = bz - az;
  const h = clamp((pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz), 0, 1);
  return Math.hypot(pax - bax * h, pay - bay * h, paz - baz * h) - r;
}
function rbox(x, y, z, hx, hy, hz, r) {
  const qx = Math.abs(x) - hx + r, qy = Math.abs(y) - hy + r, qz = Math.abs(z) - hz + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
}

// the dental arches: teeth along half-ellipses, each a rounded block turned to follow the arch,
// widest at the biting edge (edge = -1 for the upper row, whose edge is at the bottom; +1 for the lower)
function arch(a, b, z0, y, edge, teeth) {
  const out = [];
  for (const [phi, hx, hy, hz, dy] of teeth) for (const s of [-1, 1]) {
    const f = phi * s;
    out.push({ x: a * Math.sin(f), y: y + dy, z: z0 + b * Math.cos(f), c: Math.cos(f), s: Math.sin(f), hx, hy, hz, edge });
  }
  return out;
}
//                                                angle  half-w  half-h  half-d  drop
const UPPER = arch(0.255, 0.3, 0.37, -0.556, -1, [[0.12, 0.036, 0.055, 0.026, 0], [0.38, 0.03, 0.05, 0.024, 0.006], [0.63, 0.032, 0.06, 0.028, -0.006], [0.87, 0.03, 0.045, 0.032, 0.008], [1.08, 0.03, 0.043, 0.034, 0.01], [1.3, 0.04, 0.04, 0.04, 0.012]]);
const LOWER = arch(0.232, 0.275, 0.365, -0.655, 1, [[0.1, 0.026, 0.046, 0.022, 0], [0.31, 0.027, 0.046, 0.022, 0], [0.54, 0.03, 0.054, 0.026, 0.006], [0.78, 0.029, 0.042, 0.03, -0.004], [1.0, 0.03, 0.04, 0.032, -0.006], [1.24, 0.04, 0.038, 0.04, -0.008]]);
function teeth(list, px, py, pz) {
  let d = 1e9;
  for (const t of list) {
    const dx = px - t.x, dz = pz - t.z, dy = py - t.y;
    const u = dx * t.c - dz * t.s, w = dx * t.s + dz * t.c;           // u along the arch, w outward
    const taper = 1 - 0.22 * clamp(-t.edge * dy / t.hy * 0.5 + 0.5, 0, 1); // narrower toward the gum
    d = Math.min(d, rbox(u, dy, w - 0.004 * (dy / t.hy) * t.edge, t.hx * taper, t.hy, t.hz, 0.016));
  }
  return d;
}
// the mandible's V: distance to a parabola in plan (chin at the front, the angles at the back), as a band of bone
// whose lower border rises from the chin to the angle
function jawBand(x, y, z) {
  const zf = 0.6, k = 3.4, X = Math.abs(x);
  const plan = Math.abs(z - zf + k * X * X) / Math.sqrt(1 + (2 * k * X) ** 2);
  const front = clamp((z + 0.02) / (zf + 0.02), 0, 1);
  const low = -0.835 - 0.11 * front ** 1.6, top = -0.69 - 0.02 * front;
  const thick = 0.034 + 0.022 * clamp((top - y) / (top - low), 0, 1);     // thin at the teeth, thick at the border
  const d = smax(plan - thick, smax(low - y, y - top, 0.02), 0.025);
  return smax(d, -0.02 - z, 0.03);                                          // stops at the angle
}

/** Signed distance to the skull at (x, y, z); negative inside. */
export function skullSDF(x, y, z) {
  const X = Math.abs(x); // the skull is symmetric: model one side, mirror with |x|
  // the braincase: vault, forehead, and the lower walls and occiput down to the arches
  let d = ell(x, y, z, 0, 0.34, -0.1, 0.56, 0.52, 0.78);
  d = smin(d, ell(x, y, z, 0, 0.3, 0.2, 0.5, 0.5, 0.46), 0.2);
  d = smin(d, ell(x, y, z, 0, -0.06, -0.18, 0.53, 0.34, 0.6), 0.22);
  d = smin(d, ell(X, y, z, 0.42, -0.27, -0.21, 0.06, 0.09, 0.07), 0.1);                  // mastoid
  // the facial skeleton under the brow
  d = smin(d, ell(x, y, z, 0, -0.2, 0.42, 0.37, 0.3, 0.3), 0.14);
  // the temples narrow behind the brow; the temporal fossa lets the arch stand off the side of the skull
  d = smax(d, -ell(X, y, z, 0.76, 0.12, 0.34, 0.26, 0.3, 0.34), 0.16);
  d = smax(d, -ell(X, y, z, 0.6, -0.07, 0.2, 0.1, 0.17, 0.2), 0.1);
  // brow ridge, lateral orbital rims, cheekbones and zygomatic arches
  d = smin(d, cap(X, y, z, 0.0, 0.085, 0.655, 0.2, 0.08, 0.64, 0.04), 0.1);
  d = smin(d, cap(X, y, z, 0.2, 0.08, 0.64, 0.35, 0.05, 0.55, 0.036), 0.1);
  d = smin(d, cap(X, y, z, 0.36, 0.05, 0.54, 0.38, -0.16, 0.49, 0.032), 0.1);
  d = smin(d, ell(X, y, z, 0.36, -0.21, 0.47, 0.12, 0.1, 0.1), 0.08);
  d = smin(d, cap(X, y, z, 0.42, -0.2, 0.4, 0.525, -0.175, 0.16, 0.035), 0.05);
  d = smin(d, cap(X, y, z, 0.525, -0.175, 0.16, 0.5, -0.18, -0.08, 0.033), 0.08);
  // maxilla (upper jaw) and its teeth
  d = smin(d, ell(x, y, z, 0, -0.44, 0.42, 0.29, 0.085, 0.28), 0.07);
  if (y < -0.45 && y > -0.74 && z > 0.28 && X < 0.34) d = smin(d, teeth(UPPER, x, y, z), 0.006);
  // mandible: the band of the body, the chin, the ramus up to the condyle and coronoid
  if (y < -0.1 && z > -0.25) {
    let m = jawBand(x, y, z);
    m = smin(m, ell(x, y, z, 0, -0.9, 0.57, 0.11, 0.065, 0.06), 0.06);                   // chin
    m = smin(m, ell(X, y, z, 0.41, -0.53, 0.02, 0.042, 0.3, 0.12), 0.06);                // ramus plate
    m = smin(m, ell(X, y, z, 0.44, -0.215, -0.07, 0.055, 0.036, 0.045), 0.04);           // condyle head
    m = smin(m, cap(X, y, z, 0.405, -0.42, 0.07, 0.415, -0.29, 0.13, 0.026), 0.05);       // coronoid process
    m = smax(m, -ell(X, y, z, 0.42, -0.27, 0.035, 0.08, 0.05, 0.05), 0.03);              // the notch between them
    if (y < -0.56 && z > 0.3 && X < 0.3) m = smin(m, teeth(LOWER, x, y, z), 0.006);
    d = smin(d, m, 0.012);
  }
  // carve: the orbits (deep, narrowing toward the back), the pear-shaped nasal aperture, the canine fossae
  d = smax(d, -ell(X, y, z, 0.19, -0.04, 0.6, 0.152, 0.134, 0.26), 0.045);
  d = smax(d, -ell(X, y, z, 0.17, -0.03, 0.36, 0.1, 0.09, 0.2), 0.05);
  d = smin(d, cap(x, y, z, 0, -0.02, 0.665, 0, -0.15, 0.715, 0.03), 0.05);               // nasal bones
  d = smax(d, -ell(x, y, z, 0, -0.215, 0.69, 0.052, 0.08, 0.24), 0.025);
  d = smax(d, -ell(x, y, z, 0, -0.33, 0.68, 0.095, 0.085, 0.24), 0.03);
  d = smax(d, -ell(X, y, z, 0.21, -0.36, 0.72, 0.075, 0.07, 0.06), 0.05);
  // the skull base behind the palate stays open, as on a real skull
  d = smax(d, -ell(x, y, z, 0, -0.52, 0.02, 0.3, 0.2, 0.34), 0.08);
  return d;
}

const B = { x: 0.66, y0: -0.99, y1: 0.93, z0: -0.92, z1: 0.8 };
/** The field for marching cubes on an n³ grid over [-1, 1]³ (positive inside), the skull lifted by `lift`. */
export function fieldFor(n, lift) {
  const f = new Float32Array(n * n * n), h = n / 2;
  for (let k = 0; k < n; k++) {
    const z = (k - h) / h;
    for (let j = 0; j < n; j++) {
      const y = (j - h) / h - lift;
      for (let i = 0; i < n; i++) {
        const x = (i - h) / h;
        const out = Math.max(Math.abs(x) - B.x, B.y0 - y, y - B.y1, B.z0 - z, z - B.z1);
        f[i + j * n + k * n * n] = out > 0.04 ? -out * 40 : -skullSDF(x, y, z) * 40;
      }
    }
  }
  return f;
}
/** Occlusion per vertex, from the field itself; normalises `nor` in place. The orbits and nose fall into darkness. */
export function aoFor(pos, nor, lift) {
  const count = pos.length / 3, col = new Float32Array(count * 3);
  for (let v = 0; v < count; v++) {
    const i3 = v * 3, px = pos[i3], py = pos[i3 + 1] - lift, pz = pos[i3 + 2];
    let nx = nor[i3], ny = nor[i3 + 1], nz = nor[i3 + 2]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    nor[i3] = nx; nor[i3 + 1] = ny; nor[i3 + 2] = nz;
    let occ = 0, wgt = 1;
    for (let s = 1; s <= 5; s++) { const hh = 0.045 * s; occ += wgt * Math.max(0, hh - skullSDF(px + nx * hh, py + ny * hh, pz + nz * hh)); wgt *= 0.72; }
    const X = Math.abs(px);
    const inOrbit = pz > 0.12 && ((X - 0.19) / 0.16) ** 2 + ((py + 0.04) / 0.14) ** 2 < 1 ? clamp((0.6 - pz) / 0.22, 0, 1) : 0;
    const inNose = pz > 0.3 && (px / 0.105) ** 2 + ((py + 0.28) / 0.16) ** 2 < 1 ? clamp((0.68 - pz) / 0.16, 0, 1) : 0;
    const ao = clamp(1 - occ * 3.2, 0, 1) * (1 - 0.92 * Math.sqrt(Math.max(inOrbit, inNose)));
    col[i3] = col[i3 + 1] = col[i3 + 2] = 0.05 + 0.95 * ao;
  }
  return col;
}
