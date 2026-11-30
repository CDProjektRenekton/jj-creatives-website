// The hooded designer, modelled as distance fields from a posed skeleton (worker-safe: no three.js here).
// Stage by stage, as the character brief asks: a complete adult body first (pelvis, spine, rib cage, chest,
// shoulder blades, trapezius, deltoids, arms with biceps/triceps/forearm masses, legs, a full head with jaw, nose,
// lips and ears), then the clothes built around that body: an oversized fleece hoodie whose folds come from the pose
// (elbows, the leaning belly, gravity at the hem and sleeves), ribbed cuffs and waistband, a lined hood with a rolled
// edge and centre seam, jeans. Seated on the chair, leaning in, the right fist under the chin, the left hand on the mouse.
// Units: metres, world space of the studio (desk top y = 0.78, the designer faces +z).
import { clamp, smin, smax, mix, sstep, add, sub, mul, dot, cross, len, norm, lerp3, frame, E, ell, S, cap, along, meshSDF, bakeAO } from './sdf.js';

export const SEAT = 0.535, DESK = 0.78, DESK_BACK = -1.33;
const deskD = (x, y, z) => Math.max(y - DESK - 0.001, DESK - 0.05 - y, DESK_BACK - z, z - 0.0, Math.abs(x) - 1.5);
const seatD = (x, y, z) => Math.max(y - SEAT + 0.004, SEAT - 0.11 - y, Math.abs(x - 0.27) - 0.29, Math.abs(z + 1.6) - 0.28);
const TAU = Math.PI * 2;

/* ================= the skeleton, posed ================= */
const lean = 0.26;                                                        // the torso leans in ~15°
const U = [0, Math.cos(lean), Math.sin(lean)], F = [0, -Math.sin(lean), Math.cos(lean)], X = [1, 0, 0];
const TF = { x: X, y: U, z: F };
const tor = (base, u, f = 0, x = 0) => add(add(add(base, mul(U, u)), mul(F, f)), mul(X, x));
const pelvis = [0.2, 0.635, -1.56];
const C7 = tor(pelvis, 0.51, -0.005);
const rot = (yaw, pitch, roll) => { // R = Ry(yaw) · Rx(pitch) · Rz(roll), as columns
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  const Rx = (v) => [v[0], cp * v[1] - sp * v[2], sp * v[1] + cp * v[2]], Ry = (v) => [cy * v[0] + sy * v[2], v[1], -sy * v[0] + cy * v[2]], Rz = (v) => [cr * v[0] - sr * v[1], sr * v[0] + cr * v[1], v[2]];
  const R = (v) => Ry(Rx(Rz(v)));
  return { x: R([1, 0, 0]), y: R([0, 1, 0]), z: R([0, 0, 1]) };
};
const HEAD = { c: tor(C7, 0.212, 0.09, -0.02), ...rot(-0.24, 0.28, 0.06) }; // lowered, turned toward the monitor, tilted to the hand
const toHead = (x, y, z) => { const dx = x - HEAD.c[0], dy = y - HEAD.c[1], dz = z - HEAD.c[2]; return [dx * HEAD.x[0] + dy * HEAD.x[1] + dz * HEAD.x[2], dx * HEAD.y[0] + dy * HEAD.y[1] + dz * HEAD.y[2], dx * HEAD.z[0] + dy * HEAD.z[1] + dz * HEAD.z[2]]; };
const fromHead = (l) => add(HEAD.c, add(add(mul(HEAD.x, l[0]), mul(HEAD.y, l[1])), mul(HEAD.z, l[2])));

export const J = {
  pelvis, C7,
  L3: tor(pelvis, 0.12, -0.005), T12: tor(pelvis, 0.24, -0.02), T6: tor(pelvis, 0.38, -0.03),
  sternum: tor(C7, -0.04, 0.11),
  skullBase: fromHead([0, -0.05, -0.035]),
  head: HEAD.c,
  shR: tor(C7, -0.042, 0.035, -0.185), shL: tor(C7, -0.042, 0.035, 0.185),
  elR: [0.03, 0.817, -1.19], wrR: [0.116, 1.07, -1.212],
  elL: [0.468, 0.822, -1.205], wrL: [0.414, 0.83, -0.962],
  hipR: tor(pelvis, -0.02, 0.03, -0.09), hipL: tor(pelvis, -0.02, 0.03, 0.09),
  knR: [0.085, 0.59, -1.11], knL: [0.335, 0.59, -1.11],
  anR: [0.07, 0.112, -1.06], anL: [0.36, 0.112, -1.03],
};
export const HEAD_FRAME = HEAD;

// the hands' frames: the wrist at the origin, fingers along +z, the back of the hand along +y
const handFrame = (o, fingers, dorsal) => { const z = norm(fingers), x = norm(cross(norm(dorsal), z)), y = cross(z, x); return { o, x, y, z }; };
export const HANDS = {
  R: handFrame(J.wrR, [0.22, 0.95, -0.2], [-0.3, -0.12, 1]),   // a loose fist, knuckles under the chin, its back to the room
  L: handFrame(J.wrL, [-0.2, -0.16, 0.97], [0.02, 1, 0.12]),   // the palm over the mouse, fingers on its buttons
};
export const MOUSE = add(add(J.wrL, mul(HANDS.L.z, 0.078)), mul(HANDS.L.y, -0.042));

/* ================= the body ================= */
const deltF = (sh, el) => frame(sub(sh, el), F);
const armDirs = (sh, el, wr) => { const a = norm(sub(el, sh)), f = norm(sub(wr, el)); const ant = norm(sub(f, mul(a, dot(f, a)))); const side = norm(cross(f, ant)); return { a, f, ant, side }; };
function makeArm(sh, el, wr, sign) {
  const d = armDirs(sh, el, wr), upF = frame(sub(el, sh), d.ant), foF = frame(sub(wr, el), d.ant);
  return {
    sh, el, wr, d, upper: S(sh, el, 0.05, 0.04), fore: S(el, wr, 0.043, 0.028),
    deltoid: E(add(sh, mul(norm([sign, 0.15, 0]), 0.016)), [0.06, 0.072, 0.058], deltF(sh, el)),
    biceps: E(add(lerp3(sh, el, 0.56), mul(d.ant, 0.016)), [0.037, 0.09, 0.035], upF),
    triceps: E(add(lerp3(sh, el, 0.45), mul(d.ant, -0.018)), [0.038, 0.105, 0.033], upF),
    olecranon: E(add(el, mul(d.ant, -0.022)), [0.02, 0.022, 0.02]),
    flexor: E(add(lerp3(el, wr, 0.3), mul(d.side, 0.008)), [0.039, 0.09, 0.034], foF),
    wrist: E(wr, [0.028, 0.02, 0.03], foF),
  };
}
const ARM = { R: makeArm(J.shR, J.elR, J.wrR, -1), L: makeArm(J.shL, J.elL, J.wrL, 1) };
const T_ = {
  pelvis: E(pelvis, [0.165, 0.1, 0.115], TF),
  gluteR: E(tor(pelvis, -0.045, -0.05, -0.075), [0.085, 0.075, 0.08], TF), gluteL: E(tor(pelvis, -0.045, -0.05, 0.075), [0.085, 0.075, 0.08], TF),
  abdomen: E(tor(pelvis, 0.13, 0.02), [0.145, 0.115, 0.11], TF),
  ribs: E(tor(pelvis, 0.33, 0.03), [0.156, 0.17, 0.12], TF),
  girdle: E(tor(pelvis, 0.44, 0.015), [0.172, 0.08, 0.1], TF),
  pecR: E(tor(pelvis, 0.425, 0.1, -0.075), [0.09, 0.052, 0.026], { x: norm([0.9, 0.3, 0]), y: norm(cross(F, norm([0.9, 0.3, 0]))), z: F }), pecL: E(tor(pelvis, 0.425, 0.1, 0.075), [0.09, 0.052, 0.026], { x: norm([0.9, -0.3, 0]), y: norm(cross(F, norm([0.9, -0.3, 0]))), z: F }),
  scapR: E(tor(pelvis, 0.42, -0.085, -0.075), [0.065, 0.085, 0.026], TF), scapL: E(tor(pelvis, 0.42, -0.085, 0.075), [0.065, 0.085, 0.026], TF),
  trapR: S(tor(C7, 0.035, -0.02), tor(C7, -0.032, 0.012, -0.16), 0.036, 0.022), trapL: S(tor(C7, 0.035, -0.02), tor(C7, -0.032, 0.012, 0.16), 0.036, 0.022),
  neck: S(tor(C7, -0.01, 0.015), J.skullBase, 0.06, 0.052),
  clavR: S(J.sternum, tor(C7, -0.03, 0.04, -0.16), 0.014, 0.012), clavL: S(J.sternum, tor(C7, -0.03, 0.04, 0.16), 0.014, 0.012),
};
const TORSO_BOUND = E(tor(pelvis, 0.25, 0.0), [0.27, 0.4, 0.2], TF);
const DRAPE = ['R', 'L'].map((k) => S(tor(C7, 0.015, -0.005, k === 'R' ? -0.05 : 0.05), add(J['sh' + k], mul(norm(sub(J['el' + k], J['sh' + k])), 0.05)), 0.06, 0.058));
function torso(x, y, z, { seat = true, neck = true, cloth = false } = {}) {
  const b = ell(TORSO_BOUND, x, y, z); if (b > 0.16) return b;
  let d = ell(T_.pelvis, x, y, z);
  d = smin(d, ell(T_.abdomen, x, y, z), 0.05);
  d = smin(d, ell(T_.ribs, x, y, z), 0.05);
  d = smin(d, ell(T_.girdle, x, y, z), 0.04);
  d = smin(d, Math.min(ell(T_.pecR, x, y, z), ell(T_.pecL, x, y, z)), 0.03);
  d = smin(d, Math.min(ell(T_.scapR, x, y, z), ell(T_.scapL, x, y, z)), 0.03);
  d = smin(d, Math.min(cap(T_.trapR, x, y, z), cap(T_.trapL, x, y, z)), 0.04);
  d = smin(d, Math.min(cap(T_.clavR, x, y, z), cap(T_.clavL, x, y, z)), 0.02);
  d = cloth ? smin(d, Math.min(cap(DRAPE[0], x, y, z), cap(DRAPE[1], x, y, z)), 0.06) : smin(d, Math.min(ell(ARM.R.deltoid, x, y, z), ell(ARM.L.deltoid, x, y, z)), 0.035);
  if (seat) { d = smin(d, Math.min(ell(T_.gluteR, x, y, z), ell(T_.gluteL, x, y, z)), 0.07); d = smax(d, SEAT - y, 0.012); } // weight on the seat
  if (neck) d = smin(d, cap(T_.neck, x, y, z), 0.035);
  return d;
}
function arm(A, x, y, z) {
  const b = Math.min(cap(A.upper, x, y, z) - 0.02, cap(A.fore, x, y, z) - 0.015); if (b > 0.16) return b;
  let d = cap(A.upper, x, y, z);
  d = smin(d, Math.min(ell(A.biceps, x, y, z), ell(A.triceps, x, y, z)), 0.03);
  d = smin(d, cap(A.fore, x, y, z), 0.03);
  d = smin(d, Math.min(ell(A.olecranon, x, y, z), ell(A.flexor, x, y, z)), 0.025);
  return smin(d, ell(A.wrist, x, y, z), 0.02);
}
const LEG = ['R', 'L'].map((s) => ({ thigh: S(J['hip' + s], J['kn' + s], 0.086, 0.06), shin: S(J['kn' + s], J['an' + s], 0.054, 0.035), knee: E(J['kn' + s], [0.05, 0.05, 0.052]), calf: E(add(lerp3(J['kn' + s], J['an' + s], 0.3), [0, 0, -0.02]), [0.05, 0.095, 0.047], frame(sub(J['kn' + s], J['an' + s]), [0, 0, 1])) }));
function legs(x, y, z) {
  let d = 1e9;
  for (const L of LEG) { const b = Math.min(cap(L.thigh, x, y, z), cap(L.shin, x, y, z)) - 0.02; if (b > 0.06) { d = Math.min(d, b); continue; } let l = cap(L.thigh, x, y, z); l = smin(l, cap(L.shin, x, y, z), 0.03); l = smin(l, Math.min(ell(L.knee, x, y, z), ell(L.calf, x, y, z)), 0.03); d = Math.min(d, l); }
  return d;
}

/* ---------- the head (local frame: +z the face, +y up), complete beneath the hood ---------- */
const H_ = {
  cranium: E([0, 0.018, -0.012], [0.076, 0.092, 0.1]), face: E([0, -0.035, 0.03], [0.064, 0.075, 0.074]),
  jawR: S([-0.058, -0.035, -0.025], [0, -0.098, 0.062], 0.02, 0.016), jawL: S([0.058, -0.035, -0.025], [0, -0.098, 0.062], 0.02, 0.016),
  chin: E([0, -0.1, 0.07], [0.026, 0.02, 0.02]), cheekR: E([-0.05, -0.012, 0.062], [0.022, 0.015, 0.02]), cheekL: E([0.05, -0.012, 0.062], [0.022, 0.015, 0.02]),
  brow: S([-0.046, 0.032, 0.087], [0.046, 0.032, 0.087], 0.012), sockR: E([-0.032, 0.012, 0.1], [0.018, 0.013, 0.016]), sockL: E([0.032, 0.012, 0.1], [0.018, 0.013, 0.016]),
  lidR: E([-0.032, 0.011, 0.093], [0.013, 0.01, 0.01]), lidL: E([0.032, 0.011, 0.093], [0.013, 0.01, 0.01]),
  nose: S([0, 0.02, 0.1], [0, -0.024, 0.121], 0.008, 0.011), tip: E([0, -0.027, 0.119], [0.016, 0.012, 0.013]),
  lips: E([0, -0.053, 0.096], [0.024, 0.009, 0.011]), earR: E([-0.079, 0, -0.012], [0.009, 0.031, 0.02]), earL: E([0.079, 0, -0.012], [0.009, 0.031, 0.02]),
  concR: E([-0.085, 0.002, -0.008], [0.005, 0.018, 0.011]), concL: E([0.085, 0.002, -0.008], [0.005, 0.018, 0.011]),
};
function headLocal(x, y, z) {
  let d = ell(H_.cranium, x, y, z);
  d = smin(d, ell(H_.face, x, y, z), 0.04);
  d = smin(d, Math.min(cap(H_.jawR, x, y, z), cap(H_.jawL, x, y, z)), 0.02);
  d = smin(d, ell(H_.chin, x, y, z), 0.015);
  d = smin(d, Math.min(ell(H_.cheekR, x, y, z), ell(H_.cheekL, x, y, z)), 0.015);
  d = smin(d, cap(H_.brow, x, y, z), 0.015);
  d = smax(d, -Math.min(ell(H_.sockR, x, y, z), ell(H_.sockL, x, y, z)), 0.008);
  d = smin(d, Math.min(ell(H_.lidR, x, y, z), ell(H_.lidL, x, y, z)), 0.006);
  d = smin(d, Math.min(cap(H_.nose, x, y, z), ell(H_.tip, x, y, z)), 0.008);
  d = smin(d, ell(H_.lips, x, y, z), 0.008);
  d = smin(d, Math.min(ell(H_.earR, x, y, z), ell(H_.earL, x, y, z)), 0.01);
  return smax(d, -Math.min(ell(H_.concR, x, y, z), ell(H_.concL, x, y, z)), 0.004);
}
const head = (x, y, z) => { const r = Math.hypot(x - HEAD.c[0], y - HEAD.c[1], z - HEAD.c[2]) - 0.135; if (r > 0.12) return r; const l = toHead(x, y, z); return headLocal(l[0], l[1], l[2]); };

/** the whole body under the clothes */
export function bodySDF(x, y, z) {
  let d = torso(x, y, z);
  d = smin(d, Math.min(arm(ARM.R, x, y, z), arm(ARM.L, x, y, z)), 0.035);
  return smin(d, legs(x, y, z), 0.04);
}

/* ================= the clothes ================= */
// how far the sleeve runs down the forearm before the cuff (0 = elbow, 1 = wrist)
const CUFF = { R: 0.7, L: 0.84 };
const cuffPt = (A, t) => lerp3(A.el, A.wr, t);
const tf = (x, y, z) => { const rx = x - pelvis[0], ry = y - pelvis[1], rz = z - pelvis[2]; return [rx, ry * U[1] + rz * U[2], ry * F[1] + rz * F[2]]; }; // [x, up, forward] in the torso frame
const hemU = (fwd) => -0.03 + 0.5 * Math.max(fwd, 0) + 0.22 * Math.min(fwd, 0); // the hem rides up over the lap, drops to the seat behind

function sleeve(A, x, y, z, cuffT) {
  // a roomy sleeve: the arm's long bones only, inflated, the forearm cut square at the cuff
  let d = smin(cap(A.upper, x, y, z), cap(A.fore, x, y, z), 0.05);
  const c = cuffPt(A, cuffT);
  return smax(d, (x - c[0]) * A.d.f[0] + (y - c[1]) * A.d.f[1] + (z - c[2]) * A.d.f[2], 0.006);
}
function sleeveFolds(A, x, y, z, cuffT) {
  const ex = x - A.el[0], ey = y - A.el[1], ez = z - A.el[2], e = Math.hypot(ex, ey, ez);
  const ea = ex * A.d.ant[0] + ey * A.d.ant[1] + ez * A.d.ant[2], es = ex * A.d.side[0] + ey * A.d.side[1] + ez * A.d.side[2];
  const inner = 0.4 + 0.6 * sstep(-0.01, 0.03, ea);
  let f = 0.0058 * Math.sin((TAU * e) / 0.034 + 2.4 * Math.sin(Math.atan2(es, ea) * 3)) * (1 - sstep(0.035, 0.1, e)) * inner;   // compression folds in the bend
  const s = along(A.fore, x, y, z), L = Math.sqrt(A.fore.l2);
  if (s > 0 && s < cuffT) {
    const rx = x - (A.el[0] + A.fore.bx * s), ry = y - (A.el[1] + A.fore.by * s), rz = z - (A.el[2] + A.fore.bz * s);
    const phi = Math.atan2(rx * A.d.side[0] + ry * A.d.side[1] + rz * A.d.side[2], rx * A.d.ant[0] + ry * A.d.ant[1] + rz * A.d.ant[2]), u = s * L;
    const w = 0.6 * Math.sin((TAU * (u + 0.017 * phi)) / 0.036) + 0.45 * Math.sin((TAU * (u - 0.023 * phi)) / 0.047 + 1.3);
    f += 0.0062 * w * (0.45 + 0.55 * Math.sin(phi * 2.3 + u * 41)) * sstep(cuffT - 0.5, cuffT - 0.12, s) * (1 - sstep(cuffT - 0.04, cuffT, s)); // bunched above the cuff
  }
  const su = along(A.upper, x, y, z);
  if (su > 0.1 && su < 0.95) f += 0.003 * Math.sin(su * 7 + Math.atan2(y - A.sh[1], x - A.sh[0]) * 3 + 1.5 * Math.sin(su * 13)) * sstep(0.1, 0.35, su) * (1 - sstep(0.75, 0.95, su)); // drape along the upper sleeve
  return f;
}
/** the hoodie's body and sleeves: the torso and arms inflated (oversized), folds from the pose, cut at the hem and cuffs */
export function hoodieSDF(x, y, z) {
  const bound = Math.min(ell(TORSO_BOUND, x, y, z), cap(ARM.R.upper, x, y, z) - 0.03, cap(ARM.R.fore, x, y, z) - 0.03, cap(ARM.L.upper, x, y, z) - 0.03, cap(ARM.L.fore, x, y, z) - 0.03) - 0.06;
  if (bound > 0.1) return bound;
  const [tx, tu, tfw] = tf(x, y, z);
  const belly = sstep(0.0, 0.1, tfw) * (1 - sstep(0.18, 0.3, tu));
  let d = torso(x, y, z, { seat: false, neck: false, cloth: true }) - (0.042 + 0.02 * belly + 0.012 * (1 - sstep(0.0, 0.2, tu)) + 0.006 * sstep(0.36, 0.46, tu));
  d = smin(d, sleeve(ARM.R, x, y, z, CUFF.R) - (0.036 + 0.008 * (1 - sstep(0.04, 0.12, Math.hypot(x - J.elR[0], y - J.elR[1], z - J.elR[2])))), 0.07);
  d = smin(d, sleeve(ARM.L, x, y, z, CUFF.L) - 0.036, 0.07);
  // folds: the belly compressed by the lean, drape at the hem, tension across the back, the sleeves
  let f = 0.0055 * Math.sin((TAU * (tu + 0.012 * Math.sin(tx * 14))) / 0.044) * sstep(0.02, 0.08, tfw) * sstep(0.06, 0.12, tu) * (1 - sstep(0.24, 0.32, tu));
  f += 0.0042 * Math.sin(Math.atan2(tx, tfw) * 9 + tu * 22) * (1 - sstep(0.05, 0.17, tu));
  f += 0.0022 * Math.sin((TAU * (Math.abs(tx) * 0.72 + tu * 0.62)) / 0.06 + 1.6 * Math.sin(tx * 17 + tu * 11)) * sstep(0.0, 0.06, -tfw) * sstep(0.24, 0.4, tu) * (0.5 + 0.5 * Math.sin(tx * 9 - tu * 6));
  for (const [A, c] of [[ARM.R, CUFF.R], [ARM.L, CUFF.L]]) { const w = 1 - sstep(0.09, 0.14, Math.min(cap(A.upper, x, y, z), cap(A.fore, x, y, z))); if (w > 0) f += w * sleeveFolds(A, x, y, z, c); }
  f += 0.0028 * Math.sin(x * 11 + y * 7) * Math.sin(z * 9 + y * 5);
  d -= f;
  d = smax(d, hemU(tfw) - tu, 0.012);                                    // the hem
  d = smax(d, tu - 0.545, 0.02);                                           // the neckline: the hood takes over above it
  d = smax(d, -deskD(x, y, z), 0.006);                                    // sleeves rest on the desk, not in it
  return d;
}
/** the ribbed waistband: snug around the hips, vertical ribs */
export function waistbandSDF(x, y, z) {
  const [tx, tu, tfw] = tf(x, y, z), h0 = hemU(tfw);
  let d = torso(x, y, z, { seat: false, neck: false, cloth: true }) - 0.046 - 0.0012 * Math.sin(Math.atan2(tx, tfw + 0.02) * 92);
  d = Math.abs(d + 0.004) - 0.004;
  d = smax(d, Math.max(h0 - 0.004 - tu, tu - (h0 + 0.055)), 0.003);
  return d;
}
/** a ribbed cuff around the wrist, where the sleeve ends */
function cuffSDF(A, t) {
  const a = cuffPt(A, t - 0.24), b = cuffPt(A, t), r0 = mix(A.fore.ra, A.fore.rb, t - 0.12) + 0.013;
  const seg = S(a, b, r0, r0 - 0.002);
  return (x, y, z) => {
    const s = along(seg, x, y, z), rx = x - (a[0] + seg.bx * s), ry = y - (a[1] + seg.by * s), rz = z - (a[2] + seg.bz * s);
    const phi = Math.atan2(rx * A.d.side[0] + ry * A.d.side[1] + rz * A.d.side[2], rx * A.d.ant[0] + ry * A.d.ant[1] + rz * A.d.ant[2]);
    const r = Math.hypot(rx, ry, rz) - (r0 + (seg.rb - seg.ra) * s) - 0.001 * Math.sin(phi * 28);
    const ends = Math.max(-s, s - 1) * Math.sqrt(seg.l2);
    return smax(r, ends, 0.004);
  };
}

/* ---------- the hood: a lined shell around the head, an arched opening with a rolled edge, a centre seam ---------- */
// oversized: ~6 cm of room around the skull, a deep brim that projects past the face, a collar round the neck
const HOOD = {
  outer: E([0, 0.018, 0.0], [0.17, 0.162, 0.182]), peak: E([0, 0.07, 0.085], [0.11, 0.078, 0.108]),
  collar: E([0, -0.125, -0.01], [0.15, 0.075, 0.13]),
  drape: E(tor(C7, 0.0, -0.085), [0.15, 0.12, 0.05], TF), t: 0.012,
};
// the opening, in the head frame: a tall arch, narrower toward the crown, open toward +z
const openD = (x, y) => { const yy = (y + 0.035) / 0.135, w = 0.082 * (1 - 0.34 * clamp(yy)); return (Math.hypot(x / w, yy) - 1) * Math.min(w, 0.135); };
function hoodOuter(x, y, z) {
  const l = toHead(x, y, z);
  let d = smin(ell(HOOD.outer, l[0], l[1], l[2]), ell(HOOD.peak, l[0], l[1], l[2]), 0.06);
  d = smin(d, ell(HOOD.collar, l[0], l[1], l[2]), 0.06);
  d = smin(d, ell(HOOD.drape, x, y, z), 0.07);
  const side = sstep(0.05, 0.1, Math.abs(l[0])), back = sstep(0.0, -0.08, l[2]);
  d -= 0.0045 * Math.sin(l[1] * 21 + 2.2 * Math.sin(l[2] * 17 + l[0] * 9)) * Math.sin(l[2] * 13 + 1.3) * side;   // a few soft, uneven folds down the sides
  d -= 0.004 * Math.sin(l[1] * 34 + 1.5 * Math.sin(l[0] * 21)) * back * sstep(-0.04, -0.14, l[1]);                 // where it slumps onto the back
  d -= 0.0042 * Math.sin(Math.atan2(l[0], l[2] + 0.02) * 7 + l[1] * 22) * sstep(-0.06, -0.13, l[1]);              // gathered where it meets the collar
  d += 0.0016 * Math.exp(-(((Math.abs(l[0]) - 0.048) / 0.005) ** 2)) * sstep(-0.04, 0.03, l[1]);                 // the panel seams over the crown
  return { d, l };
}
const HOOD_BOUND = E(add(HEAD.c, [0, -0.07, -0.05]), [0.25, 0.31, 0.3]);
export function hoodSDF(x, y, z) {
  const b = ell(HOOD_BOUND, x, y, z); if (b > 0.08) return b;
  const { d: o, l } = hoodOuter(x, y, z);
  let d = Math.abs(o + HOOD.t / 2) - HOOD.t / 2;                                       // the shell: outer fabric and lining
  const op = openD(l[0], l[1]), front = l[2] - 0.02;
  d = smax(d, -Math.max(op, -front), 0.004);                                            // cut the opening (inside the arch, in front)
  d = smin(d, Math.hypot(op, o + HOOD.t / 2) - 0.0085 + (front < -0.04 ? 1 : 0), 0.004); // the rolled edge around it
  return d;
}

/* ---------- jeans ---------- */
export function jeansSDF(x, y, z) {
  const [, tu] = tf(x, y, z);
  let d = smin(legs(x, y, z) - 0.012, smax(Math.min(ell(T_.pelvis, x, y, z), ell(T_.gluteR, x, y, z), ell(T_.gluteL, x, y, z)) - 0.012, tu - 0.1, 0.02), 0.04);
  d = smax(d, -seatD(x, y, z), 0.01);                                                  // the seat presses the denim flat
  d -= 0.003 * Math.sin(y * 70 + x * 20) * (1 - sstep(0.03, 0.09, Math.min(Math.hypot(x - J.knR[0], y - J.knR[1], z - J.knR[2]), Math.hypot(x - J.knL[0], y - J.knL[1], z - J.knL[2]))));
  return smax(d, 0.13 - y, 0.01);                                                       // into the shoes
}

/* ---------- hands (local frame: wrist at the origin, fingers +z, back of the hand +y) ---------- */
const HAND_POSE = {
  R: { thumb: -1, curls: [[1.25, 1.55, 0.85], [1.35, 1.6, 0.85], [1.45, 1.6, 0.8], [1.55, 1.55, 0.75]], thumbPts: [[0.026, -0.012, 0.022], [0.044, -0.022, 0.058], [0.03, -0.036, 0.086], [0.008, -0.042, 0.098]], spread: 0.02 },
  L: { thumb: 1, curls: [[0.42, 0.5, 0.3], [0.44, 0.52, 0.3], [0.5, 0.56, 0.32], [0.56, 0.6, 0.34]], thumbPts: [[0.026, -0.012, 0.022], [0.046, -0.026, 0.05], [0.054, -0.04, 0.076], [0.055, -0.05, 0.098]], spread: 0.045 },
};
export function handModel(side) {
  const { thumb: s, curls, thumbPts, spread } = HAND_POSE[side], segs = [], tips = [];
  // index, middle, ring, little: base on the knuckle line, three phalanges each (lengths in m), radii taper to the tip
  const fingers = [[s * 0.0322, 0.1, 0.0087, [0.042, 0.025, 0.02]], [s * 0.0105, 0.104, 0.0091, [0.047, 0.029, 0.021]], [-s * 0.0113, 0.1, 0.0086, [0.044, 0.027, 0.02]], [-s * 0.0322, 0.092, 0.0075, [0.034, 0.021, 0.018]]];
  fingers.forEach(([x0, z0, r, Lp], i) => {
    let p = [x0, 0.002, z0], ang = 0; const fan = (1.5 - i) * spread * s;
    Lp.forEach((l, k) => { ang += curls[i][k]; const d = norm([fan * (1 - k * 0.35), -Math.sin(ang), Math.cos(ang)]); const q = add(p, mul(d, l)); segs.push(S(p, q, r * (1 - k * 0.09), r * (1 - (k + 1) * 0.09) * (k === 2 ? 0.9 : 1))); if (k === 2) tips.push({ p: q, d, up: norm([0, Math.cos(ang), Math.sin(ang)]), r: r * 0.72 }); p = q; });
  });
  const tp = thumbPts.map(([x, y, z]) => [x * s, y, z]), tr = [0.0135, 0.0118, 0.0106, 0.0092];
  for (let i = 0; i < tp.length - 1; i++) segs.push(S(tp[i], tp[i + 1], tr[i], tr[i + 1]));
  { const d = norm(sub(tp[3], tp[2])); tips.push({ p: tp[3], d, up: norm(cross(d, [s, 0, 0])), r: 0.0095 * 0.75 }); }
  const knuckles = [0, 1, 2, 3].map((i) => E([segs[i * 3].ax, segs[i * 3].ay + 0.006, segs[i * 3].az], [0.0085, 0.006, 0.008]));
  const tendons = [0, 1, 2, 3].map((i) => S([segs[i * 3].ax * 0.45, 0.0105, 0.012], [segs[i * 3].ax, 0.0112, segs[i * 3].az - 0.008], 0.0022, 0.0026));
  const thenar = E([s * 0.024, -0.009, 0.036], [0.021, 0.014, 0.03]), hypo = E([-s * 0.03, -0.007, 0.05], [0.013, 0.011, 0.038]), wrist = S([0, 0, -0.075], [0, 0, 0.0], 0.022, 0.024);
  const sdf = (x, y, z) => {
    const hx = 0.03 + 0.012 * clamp(z / 0.095), qx = Math.abs(x) - hx + 0.011, qy = Math.abs(y + 0.001) - 0.0135 + 0.011, qz = Math.abs(z - 0.05) - 0.05 + 0.011;
    let d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - 0.011;   // the palm
    d = smin(d, ell(thenar, x, y, z), 0.012);
    d = smin(d, ell(hypo, x, y, z), 0.01);
    d = smin(d, cap(wrist, x / 1.18, y, z), 0.014);
    for (const k of knuckles) d = smin(d, ell(k, x, y, z), 0.006);
    for (const t of tendons) d = smin(d, cap(t, x, y, z), 0.008);
    let f = 1e9; for (let i = 0; i < 12; i++) f = Math.min(f, cap(segs[i], x, y, z));
    d = smin(d, f, 0.008);
    for (let i = 12; i < segs.length; i++) d = smin(d, cap(segs[i], x, y, z), 0.009);
    return d;
  };
  return { sdf, segs, tips, lo: [-0.08, -0.08, -0.07], hi: [0.08, 0.06, 0.2] };
}

/* ================= parts, meshed ================= */
const box = (pts, pad) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of pts) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i] - pad); hi[i] = Math.max(hi[i], p[i] + pad); } return [lo, hi]; };
const hoodOcc = (x, y, z) => Math.min(hoodSDF(x, y, z), head(x, y, z));
function cuffPart(side, q) {
  const A = ARM[side], f = cuffSDF(A, CUFF[side]);
  const [lo, hi] = box([cuffPt(A, CUFF[side] - 0.26), cuffPt(A, CUFF[side] + 0.02)], 0.06);
  const m = meshSDF(f, lo, hi, 0.003 * q);
  m.color = bakeAO((x, y, z) => Math.min(f(x, y, z), hoodieSDF(x, y, z)), m.position, m.normal, { step: 0.006 });
  return m;
}
export const PARTS = {
  hoodie: (q) => {
    const m = meshSDF(hoodieSDF, [-0.17, 0.5, -1.8], [0.65, 1.26, -0.86], 0.007 * q);
    m.color = bakeAO((x, y, z) => Math.min(hoodieSDF(x, y, z), hoodOcc(x, y, z)), m.position, m.normal, { step: 0.014, strength: 3 });
    // where the chest rises and falls with the breath
    const b = new Float32Array(m.position.length / 3);
    for (let i = 0; i < b.length; i++) { const [, tu, tfw] = tf(m.position[i * 3], m.position[i * 3 + 1], m.position[i * 3 + 2]); b[i] = sstep(0.1, 0.26, tu) * (1 - sstep(0.4, 0.5, tu)) * clamp(0.4 + tfw / 0.12); }
    m.breath = b;
    return m;
  },
  waistband: (q) => { const m = meshSDF(waistbandSDF, [-0.06, 0.5, -1.78], [0.46, 0.8, -1.3], 0.0052 * q); m.color = bakeAO((x, y, z) => Math.min(waistbandSDF(x, y, z), hoodieSDF(x, y, z)), m.position, m.normal, { step: 0.008 }); return m; },
  cuffR: (q) => cuffPart('R', q), cuffL: (q) => cuffPart('L', q),
  hood: (q) => {
    const [lo, hi] = box([fromHead([0, 0.22, 0.12]), fromHead([0.17, -0.22, -0.2]), fromHead([-0.17, -0.22, -0.2]), fromHead([0.17, 0.14, 0.22]), fromHead([-0.17, 0.14, 0.22]), fromHead([0, -0.22, 0.17]), tor(C7, 0.0, -0.2, 0.18), tor(C7, 0.0, -0.2, -0.18)], 0.03);
    const m = meshSDF(hoodSDF, lo, hi, 0.0062 * q);
    m.color = bakeAO(hoodOcc, m.position, m.normal, { step: 0.016, strength: 4, floor: 0.02 });
    return m;
  },
  head: (q) => {
    const f = (x, y, z) => smin(head(x, y, z), cap(T_.neck, x, y, z), 0.03);
    const [lo, hi] = box([fromHead([0.11, 0.13, 0.15]), fromHead([-0.11, -0.13, -0.13]), tor(C7, -0.02, 0.02)], 0.03);
    const m = meshSDF(f, lo, hi, 0.01 * q);
    m.color = new Float32Array(m.position.length).fill(1);
    return m;
  },
  jeans: (q) => { const m = meshSDF(jeansSDF, [-0.06, 0.08, -1.78], [0.48, 0.74, -0.94], 0.017 * q); m.color = bakeAO(jeansSDF, m.position, m.normal, { step: 0.015 }); return m; },
  body: (q) => { const m = meshSDF(bodySDF, [-0.16, 0.05, -1.8], [0.64, 1.5, -0.86], 0.0055 * q); m.color = bakeAO(bodySDF, m.position, m.normal, { step: 0.012 }); return m; },
  handR: (q) => handPart('R', q), handL: (q) => handPart('L', q),
};
function handPart(side, q) {
  const h = handModel(side), m = meshSDF(h.sdf, h.lo, h.hi, 0.0021 * q);
  m.color = bakeAO(h.sdf, m.position, m.normal, { step: 0.004, strength: 2.6, floor: 0.25 });
  m.tips = new Float32Array(h.tips.flatMap((t) => [...t.p, ...t.d, ...t.up, t.r]));
  const ring = h.segs[6]; m.ring = new Float32Array([ring.ax, ring.ay, ring.az, ring.bx, ring.by, ring.bz]);
  return m;
}
export function buildPart(name, q = 1) {
  const m = PARTS[name](q);
  return m;
}
