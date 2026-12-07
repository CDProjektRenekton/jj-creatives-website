// Traces each logo into what its case study animates: the outlines (sketched, then inked as pen-tool curves with
// their anchors and handles), flat colour fills, and the palette. Output: src/data/logo-traces/<slug>.json.
// Pipeline: background from the border → colours by k-means → each pixel unmixed against the background
// (so anti-aliased edges give a true coverage) → marching squares contours → corners found → cubic Béziers
// fitted to each run between corners (Schneider's algorithm).
// The lines (sketched, then inked) are the edges of the artwork, each drawn once: near-identical colours count as
// one, an edge shared by two colours is kept from the larger shape only, and a line survives only where the
// artwork really changes colour across it (so gradients leave no seams). They are fitted more smoothly than the fills.
// Run: npm i --no-save sharp && node scripts/trace-logos.cjs [slug…]   (sharp is only needed here, not by the site build;
// with slugs, only those logos are traced). A logo with several versions is traced from its first (full/<slug>.webp).
// To add a logo: put its artwork in public/assets/img/work/full/<slug>.webp, add it to LOGOS below (k = how many
// colours it has; same = how close two colours must be to count as one for the lines, default SAME), run this, then add its words to src/data/logo-cases.js.
const sharp = require('sharp'); const fs = require('fs');
const site = require('path').join(__dirname, '..') + '/';
const LOGOS = [
  { slug: 'logo-pinguin', k: 2, lines: 'mask' },
  { slug: 'logo-ag-studio', k: 2, lines: 'clusters' },
  { slug: 'logo-phoenix-vrar', k: 5, lines: 'mask' },
  { slug: 'logo-rc-zenith', k: 3, lines: 'mask' },
  { slug: 'logo-spectre', k: 5, lines: 'mask' },
  { slug: 'logo-tampai', k: 4, lines: 'clusters' },
  { slug: 'logo-arky', k: 3, lines: 'mask' },
  { slug: 'logo-ykra', k: 2, lines: 'mask' },
  // from the Wix portfolio
  { slug: 'create-unlocked', k: 3, lines: 'clusters' },
  { slug: 'ideal-worx', k: 4, lines: 'clusters' },
  { slug: 'origami-bird', k: 6, lines: 'clusters' },
  { slug: 'freight-marks', k: 4, lines: 'clusters' },
  { slug: 'jl-brands', k: 3, lines: 'mask' },
  { slug: 'dragon-gaming', k: 7, lines: 'clusters' },
  { slug: 'ro-tubig', k: 7, lines: 'clusters' },
  { slug: 'move-mwss-ro', k: 4, lines: 'clusters', same: 60 },   // two purples, and an orange-to-yellow gradient
  { slug: 'eagle-emblem', k: 7, lines: 'clusters' },
  { slug: 'team-pusit', k: 3, lines: 'clusters' },
  { slug: 'high-noon-studios', k: 4, lines: 'clusters' },
  { slug: 'xeno', k: 3, lines: 'clusters' },
];
const WORK = 720;

/* ---------- vectors ---------- */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], add = (a, b) => [a[0] + b[0], a[1] + b[1]], mul = (a, s) => [a[0] * s, a[1] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1], len = (a) => Math.hypot(a[0], a[1]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };
const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;

/* ---------- Schneider curve fitting ---------- */
const B0 = (u) => (1 - u) ** 3, B1 = (u) => 3 * u * (1 - u) ** 2, B2 = (u) => 3 * u * u * (1 - u), B3 = (u) => u ** 3;
const bez = (b, t) => add(add(mul(b[0], B0(t)), mul(b[1], B1(t))), add(mul(b[2], B2(t)), mul(b[3], B3(t))));
function bezD(b, t) { const q = [mul(sub(b[1], b[0]), 3), mul(sub(b[2], b[1]), 3), mul(sub(b[3], b[2]), 3)]; return add(add(mul(q[0], (1 - t) ** 2), mul(q[1], 2 * t * (1 - t))), mul(q[2], t * t)); }
function bezDD(b, t) { const q = [mul(add(sub(b[2], mul(b[1], 2)), b[0]), 6), mul(add(sub(b[3], mul(b[2], 2)), b[1]), 6)]; return add(mul(q[0], 1 - t), mul(q[1], t)); }
function chord(p) { const u = [0]; for (let i = 1; i < p.length; i++) u.push(u[i - 1] + len(sub(p[i], p[i - 1]))); const L = u[u.length - 1] || 1; return u.map((x) => x / L); }
function generate(p, u, t1, t2) {
  const C = [[0, 0], [0, 0]], X = [0, 0], first = p[0], last = p[p.length - 1];
  for (let i = 0; i < p.length; i++) {
    const a0 = mul(t1, B1(u[i])), a1 = mul(t2, B2(u[i]));
    C[0][0] += dot(a0, a0); C[0][1] += dot(a0, a1); C[1][1] += dot(a1, a1);
    const tmp = sub(p[i], add(mul(first, B0(u[i]) + B1(u[i])), mul(last, B2(u[i]) + B3(u[i]))));
    X[0] += dot(a0, tmp); X[1] += dot(a1, tmp);
  }
  C[1][0] = C[0][1];
  const det = C[0][0] * C[1][1] - C[1][0] * C[0][1];
  let al = det ? (X[0] * C[1][1] - X[1] * C[0][1]) / det : 0, ar = det ? (C[0][0] * X[1] - C[1][0] * X[0]) / det : 0;
  const seg = len(sub(last, first)), eps = 1e-6 * seg;
  if (al < eps || ar < eps || al > seg * 3 || ar > seg * 3) { al = ar = seg / 3; }
  return [first, add(first, mul(t1, al)), add(last, mul(t2, ar)), last];
}
function maxErr(p, b, u) { let m = 0, at = Math.floor(p.length / 2); for (let i = 1; i < p.length - 1; i++) { const d = dist2(bez(b, u[i]), p[i]); if (d >= m) { m = d; at = i; } } return [m, at]; }
function reparam(p, b, u) { return u.map((t, i) => { const d = sub(bez(b, t), p[i]), q1 = bezD(b, t), q2 = bezDD(b, t); const den = dot(q1, q1) + dot(d, q2); return den ? Math.min(1, Math.max(0, t - dot(d, q1) / den)) : t; }); }
function fit(p, t1, t2, err, out) {
  if (p.length === 2) { const d = len(sub(p[1], p[0])) / 3; out.push([p[0], add(p[0], mul(t1, d)), add(p[1], mul(t2, d)), p[1]]); return; }
  let u = chord(p), b = generate(p, u, t1, t2), [m, at] = maxErr(p, b, u);
  if (m < err) { out.push(b); return; }
  if (m < err * 4) for (let k = 0; k < 6; k++) { u = reparam(p, b, u); b = generate(p, u, t1, t2); [m, at] = maxErr(p, b, u); if (m < err) { out.push(b); return; } }
  at = Math.max(1, Math.min(p.length - 2, at));
  const tc = norm(sub(p[at - 1], p[at + 1]));
  fit(p.slice(0, at + 1), t1, tc, err, out);
  fit(p.slice(at), mul(tc, -1), t2, err, out);
}

/* ---------- marching squares ---------- */
function contours(f, W, H, iso = 0.5) {
  const PW = W + 2, PH = H + 2, g = new Float32Array(PW * PH);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g[(y + 1) * PW + x + 1] = f[y * W + x];
  const v = (x, y) => g[y * PW + x];
  const pts = new Map(), adj = new Map();
  const hId = (x, y) => (y * PW + x) * 2, vId = (x, y) => (y * PW + x) * 2 + 1;
  const pt = (id, x, y) => { if (!pts.has(id)) pts.set(id, [x - 1, y - 1]); return id; };
  const H_ = (x, y) => pt(hId(x, y), x + (iso - v(x, y)) / (v(x + 1, y) - v(x, y)), y);
  const V_ = (x, y) => pt(vId(x, y), x, y + (iso - v(x, y)) / (v(x, y + 1) - v(x, y)));
  const link = (a, b) => { (adj.get(a) || adj.set(a, []).get(a)).push(b); (adj.get(b) || adj.set(b, []).get(b)).push(a); };
  for (let y = 0; y < PH - 1; y++) for (let x = 0; x < PW - 1; x++) {
    const tl = v(x, y) > iso, tr = v(x + 1, y) > iso, br = v(x + 1, y + 1) > iso, bl = v(x, y + 1) > iso;
    const c = (tl << 3) | (tr << 2) | (br << 1) | bl;
    if (c === 0 || c === 15) continue;
    const T = () => H_(x, y), B = () => H_(x, y + 1), L = () => V_(x, y), R = () => V_(x + 1, y);
    const mid = (v(x, y) + v(x + 1, y) + v(x + 1, y + 1) + v(x, y + 1)) / 4 > iso;
    switch (c) {
      case 1: case 14: link(L(), B()); break;
      case 2: case 13: link(B(), R()); break;
      case 3: case 12: link(L(), R()); break;
      case 4: case 11: link(T(), R()); break;
      case 6: case 9: link(T(), B()); break;
      case 7: case 8: link(L(), T()); break;
      case 5: if (mid) { link(L(), T()); link(B(), R()); } else { link(L(), B()); link(T(), R()); } break;
      case 10: if (mid) { link(L(), B()); link(T(), R()); } else { link(L(), T()); link(B(), R()); } break;
    }
  }
  const seen = new Set(), loops = [];
  for (const start of adj.keys()) {
    if (seen.has(start)) continue;
    const loop = []; let prev = null, cur = start;
    while (cur != null && !seen.has(cur)) {
      seen.add(cur); loop.push(pts.get(cur));
      const nb = adj.get(cur); const next = nb.find((n) => n !== prev && !seen.has(n)); prev = cur; cur = next;
    }
    if (loop.length > 3) loops.push(loop);
  }
  return loops;
}
const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; };

/* ---------- a loop (or an open run) → Bézier segments ---------- */
function curves(loop, err = 0.7, closed = true, passes = 1) {
  // drop near-duplicate points, then smooth lightly (keeping corners and the ends of an open run)
  let p = loop.filter((q, i) => i === 0 || dist2(q, loop[i - 1]) > 0.04);
  const n = p.length, K = 4;
  if (n < 2) return [];
  const at = closed ? (i) => p[((i % n) + n) % n] : (i) => p[Math.max(0, Math.min(n - 1, i))];
  const ang = p.map((_, i) => { if (!closed && (i < K || i > n - 1 - K)) return 0; const a = norm(sub(at(i), at(i - K))), b = norm(sub(at(i + K), at(i))); return Math.acos(Math.max(-1, Math.min(1, dot(a, b)))); });
  const corners = [];
  for (let i = 0; i < n; i++) { if (ang[i] < 0.62) continue; let best = true; for (let j = -K; j <= K; j++) { const k = closed ? ((i + j) % n + n) % n : i + j; if (j && k >= 0 && k < n && ang[k] > ang[i]) best = false; } if (best && (!corners.length || i - corners[corners.length - 1] > 2)) corners.push(i); }
  const isC = new Set(corners);
  if (!closed) { isC.add(0); isC.add(n - 1); }
  for (let s = 0; s < passes; s++) p = p.map((q, i) => (isC.has(i) || isC.has((i + 1) % n) || isC.has((i - 1 + n) % n) ? q : mul(add(add(at(i - 1), at(i + 1)), mul(q, 2)), 0.25)));
  const ct = (i) => norm(sub(at(i + 1), at(i - 1)));
  const fwd = (i) => norm(sub(at(i + 2), at(i))), back = (i) => norm(sub(at(i - 2), at(i)));
  const out = [];
  if (!closed) {
    const splits = [0, ...corners.filter((c) => c > 0 && c < n - 1), n - 1];
    for (let s = 0; s + 1 < splits.length; s++) {
      const a = splits[s], b = splits[s + 1], run = p.slice(a, b + 1);
      if (run.length < 2) continue;
      fit(run, isC.has(a) ? fwd(a) : ct(a), isC.has(b) ? back(b) : mul(ct(b), -1), err, out);
    }
    return out;
  }
  const splits = corners.length ? corners : [0, Math.floor(n / 2)];
  for (let s = 0; s < splits.length; s++) {
    const a = splits[s], b = splits[(s + 1) % splits.length] + (s + 1 === splits.length ? n : 0);
    const run = []; for (let i = a; i <= b; i++) run.push(at(i));
    if (run.length < 2) continue;
    const t1 = isC.has(a % n) ? fwd(a) : ct(a), t2 = isC.has(b % n) ? back(b) : mul(ct(b), -1);
    fit(run, t1, t2, err, out);
  }
  return out;
}
const r1 = (v) => Math.round(v * 10) / 10;
const pathOf = (segs, closed = true) => segs.length ? `M${r1(segs[0][0][0])} ${r1(segs[0][0][1])}` + segs.map((b) => `C${r1(b[1][0])} ${r1(b[1][1])} ${r1(b[2][0])} ${r1(b[2][1])} ${r1(b[3][0])} ${r1(b[3][1])}`).join('') + (closed ? 'Z' : '') : '';
const runLength = (p) => p.reduce((s, q, i) => (i ? s + len(sub(q, p[i - 1])) : 0), 0);

/* ---------- the lines: every edge of the artwork once, only where its colour really changes ---------- */
const EDGE = 40;      // the colour difference (RGB distance) across a line for it to count as an edge
const SAME = 48;      // clusters closer than this are one colour (k-means splits flat colours in two)
function edgeLines(cands, rgbAt) {   // cands: [{ l: loop points, a: area }]
  const cell = 2, hash = new Map(), out = [];
  const key = (x, y) => x + ',' + y;
  const near = (p) => { const cx = Math.floor(p[0] / cell), cy = Math.floor(p[1] / cell); for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const q of hash.get(key(cx + dx, cy + dy)) || []) if (dist2(p, q) < 4) return true; return false; };
  const put = (p) => { const k = key(Math.floor(p[0] / cell), Math.floor(p[1] / cell)); (hash.get(k) || hash.set(k, []).get(k)).push(p); };
  for (const c of cands.sort((a, b) => b.a - a.a)) {
    const l = c.l, n = l.length;
    const raw = l.map((p, i) => {
      const t = norm(sub(l[(i + 2) % n], l[(i - 2 + n) % n])), nv = [-t[1], t[0]];
      const c1 = rgbAt(p[0] + nv[0] * 1.6, p[1] + nv[1] * 1.6), c2 = rgbAt(p[0] - nv[0] * 1.6, p[1] - nv[1] * 1.6);   // just either side of the line
      return Math.hypot(c1[0] - c2[0], c1[1] - c2[1], c1[2] - c2[2]) > EDGE && !near(p);
    });
    const keep = raw.map((_, i) => { let k = 0; for (let j = -2; j <= 2; j++) k += raw[(i + j + n) % n]; return k >= 3; });  // no flicker
    l.forEach((p, i) => { if (keep[i]) put(p); });
    if (keep.every(Boolean)) { out.push({ segs: curves(l, 1.5, true, 2), closed: true, a: c.a }); continue; }
    const start = keep.indexOf(false); let run = [];
    for (let s = 1; s <= n; s++) {
      const i = (start + s) % n;
      if (keep[i]) run.push(l[i]);
      if ((!keep[i] || s === n) && run.length) { if (run.length >= 5 && runLength(run) >= 10) out.push({ segs: curves(run, 1.5, false, 2), closed: false, a: c.a }); run = []; }
    }
  }
  return out.filter((t) => t.segs.length);
}
const hex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');

function blur(f, W, H) { // 3×3 binomial
  const o = new Float32Array(W * H), k = [1, 2, 1];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, w = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const xx = x + i, yy = y + j; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const kk = k[i + 1] * k[j + 1]; s += f[yy * W + xx] * kk; w += kk; } o[y * W + x] = s / w; }
  return o;
}

(async () => {
  fs.mkdirSync(site + 'src/data/logo-traces', { recursive: true });
  const only = process.argv.slice(2);
  for (const L of LOGOS.filter((l) => !only.length || only.includes(l.slug))) {
    const { data, info } = await sharp(site + `public/assets/img/work/full/${L.slug}.webp`).resize(WORK, WORK, { fit: 'inside' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const W = info.width, H = info.height, N = W * H, px = (i) => [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
    // background: the median of the border
    const border = []; for (let x = 0; x < W; x++) for (const y of [0, 1, 2, H - 3, H - 2, H - 1]) border.push(px(y * W + x)); for (let y = 0; y < H; y++) for (const x of [0, 1, 2, W - 3, W - 2, W - 1]) border.push(px(y * W + x));
    const bg = [0, 1, 2].map((c) => border.map((p) => p[c]).sort((a, b) => a - b)[border.length >> 1]);
    const dBg = (p) => Math.hypot(p[0] - bg[0], p[1] - bg[1], p[2] - bg[2]);
    // k-means on solid foreground pixels (deterministic k-means++)
    const near = (i, j) => { const p = px(i), q = px(j); return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) < 36; };
    const solid = []; for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) { const i = y * W + x; if (dBg(px(i)) > 40 && near(i, i - 2) && near(i, i + 2) && near(i, i - 2 * W) && near(i, i + 2 * W)) solid.push(px(i)); }
    const sample = solid.filter((_, i) => i % Math.max(1, Math.floor(solid.length / 30000)) === 0);
    const cents = [sample[Math.floor(sample.length / 2)]];
    while (cents.length < L.k) { let best = null, bd = -1; for (const p of sample) { const d = Math.min(...cents.map((c) => dist2([p[0], p[1]], [c[0], c[1]]) + (p[2] - c[2]) ** 2)); if (d > bd) { bd = d; best = p; } } cents.push(best); }
    for (let it = 0; it < 20; it++) {
      const sum = cents.map(() => [0, 0, 0, 0]);
      for (const p of sample) { let k = 0, kd = Infinity; cents.forEach((c, j) => { const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (d < kd) { kd = d; k = j; } }); sum[k][0] += p[0]; sum[k][1] += p[1]; sum[k][2] += p[2]; sum[k][3]++; }
      sum.forEach((s, j) => { if (s[3]) cents[j] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
    }
    // unmix every pixel: coverage of its best colour over the background
    const alpha = new Float32Array(N), label = new Int8Array(N).fill(-1);
    for (let i = 0; i < N; i++) {
      const p = px(i); if (dBg(p) < 10) continue;
      let best = -1, br = Infinity, ba = 0;
      cents.forEach((c, j) => { const v = [c[0] - bg[0], c[1] - bg[1], c[2] - bg[2]], q = [p[0] - bg[0], p[1] - bg[1], p[2] - bg[2]]; const vv = v[0] ** 2 + v[1] ** 2 + v[2] ** 2 || 1; const a = Math.max(0, Math.min(1, (q[0] * v[0] + q[1] * v[1] + q[2] * v[2]) / vv)); const r = (q[0] - a * v[0]) ** 2 + (q[1] - a * v[1]) ** 2 + (q[2] - a * v[2]) ** 2; if (r < br) { br = r; best = j; ba = a; } });
      alpha[i] = ba; label[i] = best;
    }
    const minArea = 10;
    const traced = (field) => contours(field, W, H).filter((l) => Math.abs(area(l)) >= minArea).map((l) => ({ l, a: Math.abs(area(l)), segs: curves(l) }));
    // fills, one compound path per colour, largest first
    const counts = cents.map(() => 0); for (let i = 0; i < N; i++) if (label[i] >= 0 && alpha[i] > 0.5) counts[label[i]]++;
    const clusterLoops = cents.map((_, k) => { const m = new Float32Array(N); for (let i = 0; i < N; i++) if (label[i] === k) m[i] = alpha[i]; return traced(blur(m, W, H)); });
    const fills = cents.map((c, k) => ({ c: hex(c), n: counts[k], d: clusterLoops[k].map((t) => pathOf(t.segs)).join('') })).filter((f) => f.n > 0 && f.d).sort((a, b) => b.n - a.n);
    // the lines that are sketched, then inked: the silhouette ('mask') or the edge of every colour ('clusters'),
    // near-identical colours merged, each edge once, big shapes first
    const grp = cents.map((_, k) => k);
    const root = (k) => (grp[k] === k ? k : (grp[k] = root(grp[k])));
    cents.forEach((c, i) => cents.forEach((d, j) => { if (j > i && Math.hypot(c[0] - d[0], c[1] - d[1], c[2] - d[2]) < (L.same || SAME)) grp[root(j)] = root(i); }));
    const groups = [...new Set(cents.map((_, k) => root(k)))];
    const outline = (field) => contours(field, W, H).map((l) => ({ l, a: Math.abs(area(l)) })).filter((c) => c.a >= 16);
    const cands = L.lines === 'mask' ? outline(alpha) : groups.flatMap((g) => { const m = new Float32Array(N); for (let i = 0; i < N; i++) if (label[i] >= 0 && root(label[i]) === g) m[i] = alpha[i]; return outline(blur(m, W, H)); });
    const rgbAt = (x, y) => { x = Math.max(0, Math.min(W - 1.001, x)); y = Math.max(0, Math.min(H - 1.001, y)); const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0; const q = (xx, yy) => px(yy * W + xx); const a = q(x0, y0), b = q(x0 + 1, y0), c = q(x0, y0 + 1), d = q(x0 + 1, y0 + 1); return [0, 1, 2].map((k) => (a[k] * (1 - fx) + b[k] * fx) * (1 - fy) + (c[k] * (1 - fx) + d[k] * fx) * fy); };
    const lineSet = edgeLines(cands, rgbAt);
    const anchors = [];
    for (const t of lineSet) {
      t.segs.forEach((b, i) => { const prev = t.closed ? t.segs[(i - 1 + t.segs.length) % t.segs.length] : t.segs[i - 1]; anchors.push([b[0][0], b[0][1], prev ? prev[2][0] : b[0][0], prev ? prev[2][1] : b[0][1], b[1][0], b[1][1]].map(r1)); });
      if (!t.closed) { const b = t.segs[t.segs.length - 1]; anchors.push([b[3][0], b[3][1], b[2][0], b[2][1], b[3][0], b[3][1]].map(r1)); }
    }
    let x0 = W, y0 = H, x1 = 0, y1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (alpha[y * W + x] > 0.5) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const total = counts.reduce((a, b) => a + b, 0);
    const palette = cents.map((c, k) => ({ hex: hex(c), share: +(counts[k] / total).toFixed(3) })).filter((p) => p.share > 0.015).sort((a, b) => b.share - a.share);
    const out = { w: W, h: H, bg: hex(bg), box: [x0, y0, x1 - x0 + 1, y1 - y0 + 1], lines: lineSet.map((t) => pathOf(t.segs, t.closed)), anchors, fills: fills.map(({ c, d }) => ({ c, d })), palette };
    const json = JSON.stringify(out);
    fs.writeFileSync(site + `src/data/logo-traces/${L.slug}.json`, json);
    console.log(cents.map((c, k) => hex(c) + ':' + counts[k]).join(' '));
    console.log(L.slug, `${W}x${H}`, 'bg', out.bg, 'lines', out.lines.length, 'anchors', anchors.length, 'fills', fills.map((f) => f.c).join(','), Math.round(json.length / 1024) + 'KB');
  }
})();
