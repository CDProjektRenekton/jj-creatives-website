// Signed-distance modelling, with no dependencies so it runs in a worker as well as on the page:
// primitives (ellipsoids and tapered capsules in any orientation, rounded boxes), smooth booleans,
// and a mesher (sparse sampling + surface nets) that turns a field into an indexed, smooth-shaded mesh,
// with normals from the field's gradient and occlusion baked from the field itself.

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const mix = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ---------- small vector helpers (plain arrays) ---------- */
export const v3 = (x, y, z) => [x, y, z];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a) => mul(a, 1 / (len(a) || 1));
export const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/** an orthonormal frame whose y axis is `up`, with z as close to `fwd` as it can be */
export function frame(up, fwd = [0, 0, 1]) {
  const y = norm(up); let x = cross(y, fwd); if (len(x) < 1e-6) x = cross(y, [1, 0, 0]); x = norm(x);
  return { x, y, z: cross(x, y) };
}

/* ---------- primitives ---------- */
/** an ellipsoid: centre c, radii r = [rx, ry, rz] along the frame's axes (world axes if no frame) */
export function E(c, r, f) {
  const F = f || { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
  return { cx: c[0], cy: c[1], cz: c[2], ux: F.x[0], uy: F.x[1], uz: F.x[2], vx: F.y[0], vy: F.y[1], vz: F.y[2], wx: F.z[0], wy: F.z[1], wz: F.z[2], rx: r[0], ry: r[1], rz: r[2], rm: Math.min(r[0], r[1], r[2]) };
}
/** distance to an ellipsoid: the bound outside, a growing depth inside (so carved hollows stay hollow) */
export function ell(e, x, y, z) {
  const dx = x - e.cx, dy = y - e.cy, dz = z - e.cz;
  const u = (dx * e.ux + dy * e.uy + dz * e.uz) / e.rx, v = (dx * e.vx + dy * e.vy + dz * e.vz) / e.ry, w = (dx * e.wx + dy * e.wy + dz * e.wz) / e.rz;
  const k0 = Math.sqrt(u * u + v * v + w * w);
  if (k0 < 1) return (k0 - 1) * e.rm;
  const k1 = Math.sqrt((u / e.rx) ** 2 + (v / e.ry) ** 2 + (w / e.rz) ** 2);
  return (k0 * (k0 - 1)) / k1;
}
/** a capsule from a to b whose radius runs from ra to rb */
export function S(a, b, ra, rb = ra) { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2]; return { ax: a[0], ay: a[1], az: a[2], bx, by, bz, l2: bx * bx + by * by + bz * bz, ra, rb }; }
export function cap(s, x, y, z) {
  const px = x - s.ax, py = y - s.ay, pz = z - s.az, h = clamp((px * s.bx + py * s.by + pz * s.bz) / s.l2);
  return Math.hypot(px - s.bx * h, py - s.by * h, pz - s.bz * h) - (s.ra + (s.rb - s.ra) * h);
}
/** where along a capsule (0..1) a point projects, unclamped */
export const along = (s, x, y, z) => ((x - s.ax) * s.bx + (y - s.ay) * s.by + (z - s.az) * s.bz) / s.l2;
export function rbox(x, y, z, hx, hy, hz, r) {
  const qx = Math.abs(x) - hx + r, qy = Math.abs(y) - hy + r, qz = Math.abs(z) - hz + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
}

/* ---------- the mesher ---------- */
/**
 * Polygonise sdf(x, y, z) < 0 inside the box [lo, hi] at voxel size h.
 * The field is sampled coarsely first and only refined near the surface, so fine voxels cost little.
 * Returns { position, normal, index } (typed arrays): smooth quads from surface nets, each vertex
 * projected onto the true surface, normals from the field's gradient.
 */
export function meshSDF(sdf, lo, hi, h) {
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1;
  const B = 4, H = B * h, cx = Math.ceil((nx - 1) / B), cy = Math.ceil((ny - 1) / B), cz = Math.ceil((nz - 1) / B);
  const cnx = cx + 1, cny = cy + 1, cnz = cz + 1, coarse = new Float32Array(cnx * cny * cnz);
  for (let k = 0; k < cnz; k++) for (let j = 0; j < cny; j++) for (let i = 0; i < cnx; i++) coarse[i + cnx * (j + cny * k)] = sdf(lo[0] + i * H, lo[1] + j * H, lo[2] + k * H);
  // a coarse cell is "near" if the surface could pass through it
  const near = new Uint8Array(cx * cy * cz), reach = H * 1.95;
  for (let k = 0; k < cz; k++) for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) {
    let m = Infinity; for (let c = 0; c < 8; c++) m = Math.min(m, Math.abs(coarse[(i + (c & 1)) + cnx * ((j + ((c >> 1) & 1)) + cny * (k + (c >> 2)))]));
    if (m < reach) near[i + cx * (j + cy * k)] = 1;
  }
  // a fine point is sampled exactly if any block it touches is near (points on a block face belong to two)
  const span = (n, cn) => { const lo_ = new Int32Array(n), hi_ = new Int32Array(n); for (let i = 0; i < n; i++) { hi_[i] = Math.min(cn - 1, (i / B) | 0); lo_[i] = i > 0 && i % B === 0 ? Math.min(cn - 1, ((i - 1) / B) | 0) : hi_[i]; } return [lo_, hi_]; };
  const [ilo, ihi] = span(nx, cx), [jlo, jhi] = span(ny, cy), [klo, khi] = span(nz, cz);
  const isNear = (i, j, k) => {
    for (let c = klo[k]; c <= khi[k]; c++) for (let b = jlo[j]; b <= jhi[j]; b++) for (let a_ = ilo[i]; a_ <= ihi[i]; a_++) if (near[a_ + cx * (b + cy * c)]) return true;
    return false;
  };
  const v = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) {
    const bk = Math.min(cz - 1, (k / B) | 0), fk = (k - bk * B) / B, z = lo[2] + k * h;
    for (let j = 0; j < ny; j++) {
      const bj = Math.min(cy - 1, (j / B) | 0), fj = (j - bj * B) / B, y = lo[1] + j * h;
      for (let i = 0; i < nx; i++) {
        const bi = Math.min(cx - 1, (i / B) | 0), x = lo[0] + i * h;
        if (isNear(i, j, k)) { v[i + nx * (j + ny * k)] = sdf(x, y, z); continue; }
        const fi = (i - bi * B) / B, c0 = bi + cnx * (bj + cny * bk);
        const c = (di, dj, dk) => coarse[c0 + di + cnx * (dj + cny * dk)];
        const x00 = mix(c(0, 0, 0), c(1, 0, 0), fi), x10 = mix(c(0, 1, 0), c(1, 1, 0), fi), x01 = mix(c(0, 0, 1), c(1, 0, 1), fi), x11 = mix(c(0, 1, 1), c(1, 1, 1), fi);
        v[i + nx * (j + ny * k)] = mix(mix(x00, x10, fj), mix(x01, x11, fj), fk);
      }
    }
  }
  // surface nets: one vertex per cell the surface crosses, at the mean of its edge crossings
  const E12 = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const cellV = new Int32Array((nx - 1) * (ny - 1) * (nz - 1)).fill(-1), P = [];
  const g = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0;
    for (let c = 0; c < 8; c++) { const val = v[(i + (c & 1)) + nx * ((j + ((c >> 1) & 1)) + ny * (k + (c >> 2)))]; g[c] = val; if (val < 0) mask |= 1 << c; }
    if (mask === 0 || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of E12) {
      if ((g[a] < 0) === (g[b] < 0)) continue;
      const t = g[a] / (g[a] - g[b]);
      sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++;
    }
    cellV[i + (nx - 1) * (j + (ny - 1) * k)] = P.length / 3;
    P.push(lo[0] + (i + sx / n) * h, lo[1] + (j + sy / n) * h, lo[2] + (k + sz / n) * h);
  }
  const cell = (i, j, k) => cellV[i + (nx - 1) * (j + (ny - 1) * k)];
  const Q = [];
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? Q.push(a, d, c, b) : Q.push(a, b, c, d); };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const s0 = v[i + nx * (j + ny * k)] < 0;
    if (i < nx - 1 && j > 0 && k > 0 && j < ny - 1 && k < nz - 1 && (v[i + 1 + nx * (j + ny * k)] < 0) !== s0) quad(cell(i, j - 1, k - 1), cell(i, j, k - 1), cell(i, j, k), cell(i, j - 1, k), s0);
    if (j < ny - 1 && i > 0 && k > 0 && i < nx - 1 && k < nz - 1 && (v[i + nx * (j + 1 + ny * k)] < 0) !== s0) quad(cell(i - 1, j, k - 1), cell(i - 1, j, k), cell(i, j, k), cell(i, j, k - 1), s0);
    if (k < nz - 1 && i > 0 && j > 0 && i < nx - 1 && j < ny - 1 && (v[i + nx * (j + ny * (k + 1))] < 0) !== s0) quad(cell(i - 1, j - 1, k), cell(i, j - 1, k), cell(i, j, k), cell(i - 1, j, k), s0);
  }
  // project each vertex onto the surface and take its normal from the gradient
  const count = P.length / 3, position = new Float32Array(P), normal = new Float32Array(count * 3), e = h * 0.5;
  for (let p = 0; p < count; p++) {
    const x = position[p * 3], y = position[p * 3 + 1], z = position[p * 3 + 2], d = sdf(x, y, z);
    const gx = sdf(x + e, y, z) - d, gy = sdf(x, y + e, z) - d, gz = sdf(x, y, z + e) - d;
    const gl = Math.hypot(gx, gy, gz) || 1, step = clamp(d, -h, h);
    normal[p * 3] = gx / gl; normal[p * 3 + 1] = gy / gl; normal[p * 3 + 2] = gz / gl;
    position[p * 3] = x - (gx / gl) * step; position[p * 3 + 1] = y - (gy / gl) * step; position[p * 3 + 2] = z - (gz / gl) * step;
  }
  // split quads along the shorter diagonal, wound so faces point along the field's gradient
  const index = new Uint32Array((Q.length / 4) * 6);
  let o = 0;
  const d2 = (a, b) => (position[a * 3] - position[b * 3]) ** 2 + (position[a * 3 + 1] - position[b * 3 + 1]) ** 2 + (position[a * 3 + 2] - position[b * 3 + 2]) ** 2;
  for (let q = 0; q < Q.length; q += 4) {
    let [a, b, c, d] = [Q[q], Q[q + 1], Q[q + 2], Q[q + 3]];
    // orientation check against the vertex normals
    const ux = position[b * 3] - position[a * 3], uy = position[b * 3 + 1] - position[a * 3 + 1], uz = position[b * 3 + 2] - position[a * 3 + 2];
    const wx = position[c * 3] - position[a * 3], wy = position[c * 3 + 1] - position[a * 3 + 1], wz = position[c * 3 + 2] - position[a * 3 + 2];
    const fx = uy * wz - uz * wy, fy = uz * wx - ux * wz, fz = ux * wy - uy * wx;
    const ax = normal[a * 3] + normal[c * 3], ay = normal[a * 3 + 1] + normal[c * 3 + 1], az = normal[a * 3 + 2] + normal[c * 3 + 2];
    if (fx * ax + fy * ay + fz * az < 0) { const t = b; b = d; d = t; }
    if (d2(a, c) <= d2(b, d)) { index[o++] = a; index[o++] = b; index[o++] = c; index[o++] = a; index[o++] = c; index[o++] = d; }
    else { index[o++] = a; index[o++] = b; index[o++] = d; index[o++] = b; index[o++] = c; index[o++] = d; }
  }
  return { position, normal, index };
}

/** Occlusion per vertex from a field (1 = open, toward 0 = enclosed): short marches along the normal. */
export function bakeAO(sdf, position, normal, { step = 0.012, steps = 5, strength = 3.5, floor = 0.06 } = {}) {
  const n = position.length / 3, out = new Float32Array(n * 3);
  for (let p = 0; p < n; p++) {
    const x = position[p * 3], y = position[p * 3 + 1], z = position[p * 3 + 2], a = normal[p * 3], b = normal[p * 3 + 1], c = normal[p * 3 + 2];
    let occ = 0, w = 1;
    for (let s = 1; s <= steps; s++) { const t = step * s; occ += w * Math.max(0, t - sdf(x + a * t, y + b * t, z + c * t)) / t; w *= 0.7; }
    const ao = floor + (1 - floor) * clamp(1 - (occ / steps) * strength);
    out[p * 3] = out[p * 3 + 1] = out[p * 3 + 2] = ao;
  }
  return out;
}
