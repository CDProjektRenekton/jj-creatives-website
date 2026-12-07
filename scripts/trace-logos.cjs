// Traces each logo into what its case study animates: the outlines (sketched, then inked as pen-tool curves with
// their anchors and handles), flat colour fills, and the palette. Output: src/data/logo-traces/<slug>.json.
// Pipeline: background from the border → colours by k-means → each pixel unmixed against the background
// (so anti-aliased edges give a true coverage) → marching squares contours → corners found → cubic Béziers
// fitted to each run between corners (Schneider's algorithm).
// Run: npm i --no-save sharp && node scripts/trace-logos.cjs [slug…]   (sharp is only needed here, not by the site build;
// with slugs, only those logos are traced). A logo with several versions is traced from its first (full/<slug>.webp).
// To add a logo: put its artwork in public/assets/img/work/full/<slug>.webp, add it to LOGOS below (k = how many
// colours it has), run this, then add its words to src/data/logo-cases.js.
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
  { slug: 'move-mwss-ro', k: 4, lines: 'clusters' },
  { slug: 'eagle-emblem', k: 7, lines: 'mask' },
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

/* ---------- a loop → Bézier segments ---------- */
function curves(loop, err = 0.7) {
  // drop near-duplicate points, then smooth lightly (keeping corners)
  let p = loop.filter((q, i) => i === 0 || dist2(q, loop[i - 1]) > 0.04);
  const n = p.length, K = 4;
  const at = (i) => p[((i % n) + n) % n];
  const ang = p.map((_, i) => { const a = norm(sub(at(i), at(i - K))), b = norm(sub(at(i + K), at(i))); return Math.acos(Math.max(-1, Math.min(1, dot(a, b)))); });
  const corners = [];
  for (let i = 0; i < n; i++) { if (ang[i] < 0.62) continue; let best = true; for (let j = -K; j <= K; j++) if (j && ang[((i + j) % n + n) % n] > ang[i]) best = false; if (best && (!corners.length || i - corners[corners.length - 1] > 2)) corners.push(i); }
  const isC = new Set(corners);
  p = p.map((q, i) => (isC.has(i) || isC.has((i + 1) % n) || isC.has((i - 1 + n) % n) ? q : mul(add(add(at(i - 1), at(i + 1)), mul(q, 2)), 0.25)));
  const ct = (i) => norm(sub(at(i + 1), at(i - 1)));
  const fwd = (i) => norm(sub(at(i + 2), at(i))), back = (i) => norm(sub(at(i - 2), at(i)));
  const splits = corners.length ? corners : [0, Math.floor(n / 2)];
  const out = [];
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
const pathOf = (segs) => segs.length ? `M${r1(segs[0][0][0])} ${r1(segs[0][0][1])}` + segs.map((b) => `C${r1(b[1][0])} ${r1(b[1][1])} ${r1(b[2][0])} ${r1(b[2][1])} ${r1(b[3][0])} ${r1(b[3][1])}`).join('') + 'Z' : '';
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
    // the lines that are sketched, then inked
    const lineLoops = L.lines === 'mask' ? traced(alpha) : clusterLoops.flat();
    lineLoops.sort((a, b) => { const ca = a.l.reduce((s, p) => s + p[0], 0) / a.l.length, cb = b.l.reduce((s, p) => s + p[0], 0) / b.l.length; return ca - cb; }); // drawn left to right
    const anchors = [];
    for (const t of lineLoops) t.segs.forEach((b, i) => { const prev = t.segs[(i - 1 + t.segs.length) % t.segs.length]; anchors.push([b[0][0], b[0][1], prev[2][0], prev[2][1], b[1][0], b[1][1]].map(r1)); });
    let x0 = W, y0 = H, x1 = 0, y1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (alpha[y * W + x] > 0.5) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const total = counts.reduce((a, b) => a + b, 0);
    const palette = cents.map((c, k) => ({ hex: hex(c), share: +(counts[k] / total).toFixed(3) })).filter((p) => p.share > 0.015).sort((a, b) => b.share - a.share);
    const out = { w: W, h: H, bg: hex(bg), box: [x0, y0, x1 - x0 + 1, y1 - y0 + 1], lines: lineLoops.map((t) => pathOf(t.segs)), anchors, fills: fills.map(({ c, d }) => ({ c, d })), palette };
    const json = JSON.stringify(out);
    fs.writeFileSync(site + `src/data/logo-traces/${L.slug}.json`, json);
    console.log(cents.map((c, k) => hex(c) + ':' + counts[k]).join(' '));
    console.log(L.slug, `${W}x${H}`, 'bg', out.bg, 'lines', out.lines.length, 'anchors', anchors.length, 'fills', fills.map((f) => f.c).join(','), Math.round(json.length / 1024) + 'KB');
  }
})();
