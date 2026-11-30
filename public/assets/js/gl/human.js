// The designer: a seated figure in a hoodie, sculpted from lofted surfaces rather than primitives —
// a torso swept through elliptical sections, a deep hood with a rim and drawstrings, sleeves that taper,
// bunch at the elbow and end in ribbed cuffs, hands sculpted as distance fields, a gold watch and ring, jeans and sneakers.
// Right hand curled under the chin, thinking; left hand on the mouse. No face: the hood holds only shadow.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
import { noiseField, normalMap } from '/assets/kit/props.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (x) => x * x * (3 - 2 * x);
/** piecewise-smooth interpolation through [t, value] keys */
const keyed = (keys) => (t) => {
  for (let i = 0; i < keys.length - 1; i++) { const [t0, a] = keys[i], [t1, b] = keys[i + 1]; if (t <= t1) return lerp(a, b, smooth((t - t0) / (t1 - t0))); }
  return keys[keys.length - 1][1];
};

/** A surface swept along a curve: radius(t, angle) → [rx, ry] in the curve's frame. Caps close both ends. */
export function loft(curve, radius, { segments = 64, radial = 32, up = V(0, 1, 0), caps = true } = {}) {
  const pos = [], idx = [], uv = [];
  const T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), prevN = up.clone();
  for (let i = 0; i <= segments; i++) {
    const t = i / segments, P = curve.getPointAt(t);
    curve.getTangentAt(t, T);
    B.crossVectors(T, prevN).normalize(); if (B.lengthSq() < 1e-6) B.set(1, 0, 0);
    N.crossVectors(B, T).normalize(); prevN.copy(N); // a frame carried along the curve, so the section never flips
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2, [rx, ry] = radius(t, a);
      pos.push(P.x + B.x * Math.cos(a) * rx + N.x * Math.sin(a) * ry, P.y + B.y * Math.cos(a) * rx + N.y * Math.sin(a) * ry, P.z + B.z * Math.cos(a) * rx + N.z * Math.sin(a) * ry);
      uv.push(j / radial, t);
    }
  }
  const row = radial + 1;
  for (let i = 0; i < segments; i++) for (let j = 0; j < radial; j++) { const a = i * row + j; idx.push(a, a + row, a + 1, a + 1, a + row, a + row + 1); }
  if (caps) for (const [i, flip] of [[0, true], [segments, false]]) {
    const c = pos.length / 3, P = curve.getPointAt(i / segments); pos.push(P.x, P.y, P.z); uv.push(0.5, 0.5);
    for (let j = 0; j < radial; j++) { const a = i * row + j; flip ? idx.push(c, a + 1, a) : idx.push(c, a, a + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function knitNormals() {
  const n = normalMap(noiseField(256, 17, { octaves: 3, scale: 64 }), 1.4);
  n.repeat.set(6, 6); return n;
}
function materials() {
  const knit = knitNormals();
  return {
    hoodie: new THREE.MeshPhysicalMaterial({ color: '#141312', roughness: 0.94, sheen: 0.55, sheenColor: '#4a443c', sheenRoughness: 0.55, normalMap: knit, normalScale: new THREE.Vector2(0.45, 0.45), side: THREE.DoubleSide, vertexColors: true }),
    hood: new THREE.MeshPhysicalMaterial({ color: '#141312', roughness: 0.94, sheen: 0.55, sheenColor: '#4a443c', sheenRoughness: 0.55, normalMap: knit, normalScale: new THREE.Vector2(0.45, 0.45), side: THREE.DoubleSide, vertexColors: true }),
    rib: new THREE.MeshPhysicalMaterial({ color: '#100f0e', roughness: 0.96, sheen: 0.35, sheenColor: '#3a352f', normalMap: knit, normalScale: new THREE.Vector2(0.4, 0.4) }),
    skin: new THREE.MeshPhysicalMaterial({ color: '#5e4335', roughness: 0.58, sheen: 0.35, sheenColor: '#c99a80', sheenRoughness: 0.6 }),
    face: new THREE.MeshBasicMaterial({ color: '#000000' }),   // inside the hood there is only darkness
    denim: new THREE.MeshPhysicalMaterial({ color: '#1a1e26', roughness: 0.88, normalMap: knit, normalScale: new THREE.Vector2(0.6, 0.6), sheen: 0.2, sheenColor: '#4a5466' }),
    sole: new THREE.MeshStandardMaterial({ color: '#d9d3c7', roughness: 0.7 }),
    upper: new THREE.MeshPhysicalMaterial({ color: '#0e0d0c', roughness: 0.5, clearcoat: 0.3 }),
    gold: new THREE.MeshPhysicalMaterial({ color: '#e6bf68', metalness: 1, roughness: 0.22, clearcoat: 0.4 }),
    dial: new THREE.MeshStandardMaterial({ color: '#050505', roughness: 0.15, metalness: 0.4 }),
    dark: new THREE.MeshBasicMaterial({ color: '#020202' }),
  };
}

/* ---------- sculpted hands: a signed distance field (palm, thenar, wrist, jointed fingers, thumb) polygonised once ---------- */
const sminH = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
function cone(px, py, pz, a, b, ra, rb) { // a capsule whose radius runs from ra to rb
  const bax = b.x - a.x, bay = b.y - a.y, baz = b.z - a.z, pax = px - a.x, pay = py - a.y, paz = pz - a.z;
  const h = Math.min(1, Math.max(0, (pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz)));
  return Math.hypot(pax - bax * h, pay - bay * h, paz - baz * h) - (ra + (rb - ra) * h);
}
function ellH(px, py, pz, cx, cy, cz, rx, ry, rz) { const x = (px - cx) / rx, y = (py - cy) / ry, z = (pz - cz) / rz, k0 = Math.hypot(x, y, z); return k0 < 1 ? (k0 - 1) * Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / Math.hypot(x / rx, y / ry, z / rz); }
/**
 * A hand at life size. Local space: wrist at the origin, fingers along +z, the back of the hand +y, palm −y.
 * thumb = +1 puts the thumb on +x (a left hand palm-down), −1 on −x (a right hand).
 * curls: per finger [knuckle, middle, tip] flexion in radians; thumbPts: the thumb's joints, base to tip.
 */
function sculptedHand(material, { thumb = 1, curls, thumbPts, spread = 0.04 }) {
  const s = thumb, segs = [];
  const fingers = [[s * 0.031, 0.1, 0.0094, [0.042, 0.025, 0.02]], [s * 0.0095, 0.104, 0.0098, [0.047, 0.029, 0.021]], [-s * 0.0115, 0.1, 0.0093, [0.044, 0.027, 0.02]], [-s * 0.0315, 0.092, 0.0082, [0.034, 0.021, 0.018]]];
  fingers.forEach(([x0, z0, r, L], i) => {
    let p = V(x0, 0.002, z0), ang = 0; const fan = (1.5 - i) * spread * s;
    L.forEach((len, k) => { ang += curls[i][k]; const d = V(fan * (1 - k * 0.35), -Math.sin(ang), Math.cos(ang)).normalize(); const q = p.clone().addScaledVector(d, len); segs.push([p, q, r * (1 - k * 0.09), r * (1 - (k + 1) * 0.09) * (k === 2 ? 0.92 : 1)]); p = q; });
  });
  const tp = thumbPts.map(([x, y, z]) => V(x * s, y, z)), tr = [0.0135, 0.0118, 0.0106, 0.0092];
  for (let i = 0; i < tp.length - 1; i++) segs.push([tp[i], tp[i + 1], tr[i], tr[i + 1]]);
  const sdf = (x, y, z) => {
    const hx = 0.03 + 0.012 * Math.min(1, Math.max(0, z / 0.095)), qx = Math.abs(x) - hx + 0.011, qy = Math.abs(y + 0.001) - 0.0135 + 0.011, qz = Math.abs(z - 0.05) - 0.05 + 0.011;
    let d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - 0.011;   // the palm
    d = sminH(d, ellH(x, y, z, s * 0.024, -0.009, 0.036, 0.021, 0.014, 0.03), 0.012);                                // thenar
    d = sminH(d, ellH(x, y, z, -s * 0.03, -0.007, 0.05, 0.013, 0.011, 0.038), 0.01);                                 // hypothenar
    d = sminH(d, cone(x / 1.18, y, z, V(0, 0, -0.07), V(0, 0, 0.0), 0.022, 0.024), 0.014);                            // wrist
    let f = 1e9; for (let i = 0; i < 12; i++) f = Math.min(f, cone(x, y, z, segs[i][0], segs[i][1], segs[i][2], segs[i][3]));
    d = sminH(d, f, 0.008);
    for (let i = 12; i < segs.length; i++) d = sminH(d, cone(x, y, z, segs[i][0], segs[i][1], segs[i][2], segs[i][3]), 0.009);
    return d;
  };
  const res = 64, half = 0.112, c = V(0, -0.014, 0.078), mc = new MarchingCubes(res, material, false, false, 90000);
  mc.isolation = 0; const n = res, f = mc.field, h = n / 2;
  for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) f[i + j * n + k * n * n] = -sdf(c.x + ((i - h) / h) * half, c.y + ((j - h) / h) * half, c.z + ((k - h) / h) * half) / half * 40;
  mc.update();
  const pos = mc.positionArray.slice(0, mc.count * 3), nor = mc.normalArray.slice(0, mc.count * 3);
  for (let v = 0; v < pos.length; v += 3) { pos[v] = c.x + pos[v] * half; pos[v + 1] = c.y + pos[v + 1] * half; pos[v + 2] = c.z + pos[v + 2] * half; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.computeBoundingSphere();
  const hand = new THREE.Mesh(g, material); hand.castShadow = true; hand.receiveShadow = true;
  return { mesh: hand, segs };
}

/** The hood: a deep shell with its mouth pushed in, a peak, a rim, the head in its shadow. Local: front +z. */
function hood(m) {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(0.2, 128, 96), p = geo.attributes.position, col = [];
  // the opening: a tall pointed arch (narrower toward the crown), low on the front of the hood
  const half = (ny) => 0.48 * (1 - 0.42 * Math.max(0, ny + 0.05));
  const opening = (nx, ny) => { const ox = nx / half(ny), oy = (ny + 0.2) / 0.6; return ox * ox + oy * oy; };
  // one deformation for the shell and its rim, so the rolled edge sits exactly on the opening
  const deform = (x, y, z, o) => {
    const nx = x / 0.2, ny = y / 0.2, nz = z / 0.2;
    let shade = 1;
    if (nz > 0 && o < 1) { const d = 1 - o; z -= d * 0.32 * (0.35 + nz); shade = lerp(0.6, 0.02, Math.min(1, d * 2.2)); }
    // the brim overhangs the opening and droops a little, so you look up into shadow, never at a face
    if (nz > 0.2 && o >= 0.97 && o < 1.8 && ny > -0.25) { const lip = (1 - (o - 0.97) / 0.83) * smooth(Math.min(1, (ny + 0.25) / 0.6)); z += lip * 0.045; y -= lip * 0.02; }
    if (ny > 0.35) { const pk = (ny - 0.35) / 0.65; y += pk * pk * 0.03; z += pk * 0.035 * Math.max(0, nz + 0.3); x *= 1 - pk * 0.14; }  // a soft point over the brow
    if (ny < -0.25) { const k = -0.25 - ny; y -= k * 0.08; x *= 1 + k * 0.5; z -= k * 0.06; }  // drapes onto the shoulders
    z += (Math.sin(ny * 9 + nx * 4) * 0.004 + Math.sin(ny * 23 - nx * 7) * 0.0015) * (1 - Math.abs(nz) * 0.7);   // folds and creases in the cotton
    return [x, y * 1.02, z * 1.16, shade];
  };
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), [X, Y, Z, s] = deform(x, y, z, opening(x / 0.2, y / 0.2));
    p.setXYZ(i, X, Y, Z); col.push(s, s, s);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const shell = new THREE.Mesh(geo, m.hood); shell.castShadow = true; shell.receiveShadow = true; g.add(shell);
  // the rim around the opening: a soft rolled edge in the same cotton
  const ring = []; for (let i = 0; i <= 96; i++) { const a = (i / 96) * Math.PI * 2, ny = Math.sin(a) * 0.6 - 0.2, nx = Math.cos(a) * half(ny), nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)); const [X, Y, Z] = deform(nx * 0.2, ny * 0.2, nz * 0.2, 1); ring.push(V(X, Y, Z - 0.004)); }
  const rim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring, true), 192, 0.008, 10, true), m.rib); rim.castShadow = true; g.add(rim);
  // the head inside: chin and jaw catch a little light, the rest stays in shadow
  // the face stays in the hood's shadow, as in the reference: only the jaw and chin catch the screen's light
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 48, 36), m.face); head.scale.set(0.95, 1.18, 1.05); head.position.set(0, -0.02, -0.01); g.add(head);
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.06, 32, 24), m.face); jaw.scale.set(1, 0.78, 1); jaw.position.set(0, -0.09, 0.03); g.add(jaw);
  // a soft fall of shadow across the upper face (darkest at the brow, gone by the chin)
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const cx = cv.getContext('2d'); const gr = cx.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.7, 'rgba(0,0,0,.97)'); gr.addColorStop(1, 'rgba(0,0,0,.6)'); cx.fillStyle = gr; cx.fillRect(0, 0, 64, 128);
  const veil = new THREE.Mesh(new THREE.CircleGeometry(0.125, 48), new THREE.MeshBasicMaterial({ color: '#000000', alphaMap: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
  veil.scale.set(0.95, 1.15, 1); veil.position.set(0, 0.0, 0.085); g.add(veil);
  // drawstrings with gold aglets
  for (const s of [-1, 1]) {
    const top = V(s * 0.05, -0.2, 0.13), pts = [top, V(s * 0.055, -0.3, 0.16), V(s * 0.05, -0.42, 0.17)];
    const cord = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.0045, 8), m.rib); g.add(cord);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.03, 12), m.gold); tip.position.copy(pts[2]).add(V(0, -0.015, 0)); g.add(tip);
  }
  return g;
}

export function createDesigner() {
  const m = materials();
  const group = new THREE.Group();
  const add = (geo, mat) => { const x = new THREE.Mesh(geo, mat); x.castShadow = true; x.receiveShadow = true; group.add(x); return x; };

  /* torso: elliptical sections swept up a spine that leans toward the desk */
  const spine = new THREE.CatmullRomCurve3([V(0.22, 0.54, -1.46), V(0.22, 0.78, -1.45), V(0.22, 1.02, -1.4), V(0.215, 1.22, -1.34), V(0.21, 1.35, -1.29)]);
  const w = keyed([[0, 0.19], [0.08, 0.182], [0.14, 0.19], [0.45, 0.2], [0.66, 0.226], [0.82, 0.24], [0.92, 0.19], [1, 0.08]]);
  const d = keyed([[0, 0.132], [0.08, 0.126], [0.4, 0.134], [0.66, 0.142], [0.82, 0.128], [0.92, 0.108], [1, 0.068]]);
  const torsoGeo = loft(spine, (t, a) => {
    const front = Math.sin(a) > 0 ? 1.04 : 0.96;
    const fold = 1 + 0.03 * Math.sin(a * 6 + t * 26) * smooth(Math.min(1, t * 3)) * (1 - t) + 0.012 * Math.sin(a * 13 + t * 41) * (1 - t);   // drape, bunching and loose cotton folds
    const band = t < 0.08 ? 1 + 0.01 * Math.sin(a * 60) : 1;                                     // ribbed hem
    return [w(t) * fold * band, d(t) * front * fold * band];
  }, { segments: 72, radial: 64, up: V(0, 0, 1) });
  const torsoCol = new Float32Array(torsoGeo.attributes.position.count * 3).fill(1);
  torsoGeo.setAttribute('color', new THREE.BufferAttribute(torsoCol, 3));
  const torsoCentre = V(0.22, 0.95, -1.4);
  torsoGeo.translate(-torsoCentre.x, -torsoCentre.y, -torsoCentre.z);
  const torso = add(torsoGeo, m.hoodie); torso.position.copy(torsoCentre); // breathing scales about the body, not the room
  // kangaroo pocket seam and the waistband
  const pocket = []; for (let i = 0; i <= 24; i++) { const k = i / 24; pocket.push(V(0.22 + (k - 0.5) * 0.2, 0.72 + Math.sin(k * Math.PI) * 0.1, -1.335 + Math.sin(k * Math.PI) * 0.012)); }
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pocket), 48, 0.004, 6), m.rib);

  /* shoulders and sleeves: one surface each, tapering, bunching at the elbow, ending in a ribbed cuff */
  const sleeve = (pts, cuffAt = 0.9) => loft(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), (t, a) => {
    let r = keyed([[0, 0.078], [0.2, 0.07], [0.45, 0.064], [0.55, 0.066], [0.78, 0.058], [0.88, 0.056], [1, 0.046]])(t);
    if (t > 0.38 && t < 0.64) r *= 1 + 0.08 * Math.sin(t * 90) * Math.sin((t - 0.38) / 0.26 * Math.PI);   // bunching at the elbow
    if (t > 0.7 && t < 0.9) r *= 1 + 0.06 * Math.sin(t * 120 + a * 2) * Math.sin((t - 0.7) / 0.2 * Math.PI); // the oversized sleeve pooling at the wrist
    if (t > cuffAt) r *= 0.9 + 0.025 * Math.sin(a * 40);                                                // ribbed cuff
    return [r, r * 0.92];
  }, { segments: 64, radial: 36 });
  const rShoulder = V(0.0, 1.22, -1.33), lShoulder = V(0.44, 1.22, -1.33); // dropped shoulders
  add(sleeve([rShoulder, V(-0.05, 1.06, -1.22), V(-0.07, 0.87, -1.05), V(0.01, 1.03, -1.075), V(0.085, 1.165, -1.105)]), m.hoodie); // pushed back off the wrist
  const lElbow = V(0.53, 0.93, -1.2);
  add(sleeve([lShoulder, V(0.5, 1.08, -1.3), lElbow, V(0.47, 0.86, -1.08), V(0.38, 0.83, -1.0)]), m.hoodie);
  for (const s of [rShoulder, lShoulder]) { const cap = add(new THREE.SphereGeometry(0.078, 32, 24), m.hoodie); cap.position.copy(s).add(V(0, -0.012, 0)); cap.scale.set(1, 0.82, 1); }

  /* hands */
  // the right hand: a loose fist under the chin, the back of the hand to the room, fingers curled toward the face,
  // the thumb tucked across them; a gold ring, and the gold watch on the bare wrist
  const fist = sculptedHand(m.skin, { thumb: -1, curls: [[1.25, 1.55, 0.85], [1.35, 1.6, 0.85], [1.45, 1.6, 0.8], [1.55, 1.55, 0.75]], thumbPts: [[0.026, -0.012, 0.022], [0.044, -0.022, 0.058], [0.03, -0.036, 0.086], [0.008, -0.042, 0.098]], spread: 0.02 });
  const rh = new THREE.Group(); rh.add(fist.mesh);
  { const zA = V(0.16, 1, -0.24).normalize(), yA0 = V(-0.25, -0.1, 1).normalize(), xA = new THREE.Vector3().crossVectors(yA0, zA).normalize(), yA = new THREE.Vector3().crossVectors(zA, xA);
    rh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA, yA, zA)); rh.position.set(0.112, 1.225, -1.115); }
  group.add(rh);
  { const [a, b] = fist.segs[6]; const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0103, 0.0019, 10, 32), m.gold); ring.position.copy(a).lerp(b, 0.42); ring.quaternion.setFromUnitVectors(V(0, 0, 1), b.clone().sub(a).normalize()); rh.add(ring); }
  const watch = new THREE.Group();
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.027, 0.0055, 12, 56), m.gold); band.scale.set(1.2, 0.86, 1.6); watch.add(band);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, l = new THREE.Mesh(new THREE.BoxGeometry(0.0006, 0.011, 0.0175), m.dial); l.position.set(Math.cos(a) * 0.0324 * 1.2, Math.sin(a) * 0.0324 * 0.86, 0); l.rotation.z = a; watch.add(l); }   // the bracelet's link lines
  const caseM = new THREE.Mesh(new THREE.CylinderGeometry(0.0175, 0.0175, 0.009, 48), m.gold); caseM.position.y = 0.0275; watch.add(caseM);
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.0165, 0.0018, 10, 48), m.gold); bezel.rotation.x = Math.PI / 2; bezel.position.y = 0.032; watch.add(bezel);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.0148, 48), m.dial); dial.rotation.x = -Math.PI / 2; dial.position.y = 0.0322; watch.add(dial);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, tick = new THREE.Mesh(new THREE.BoxGeometry(0.0011, 0.0005, i % 3 ? 0.0028 : 0.0045), m.gold); tick.position.set(Math.cos(a) * 0.0118, 0.0326, Math.sin(a) * 0.0118); tick.rotation.y = -a + Math.PI / 2; watch.add(tick); }
  for (const [len, a] of [[0.009, 0.6], [0.012, 2.4]]) { const hand_ = new THREE.Mesh(new THREE.BoxGeometry(0.0012, 0.0005, len), m.gold); hand_.position.set(Math.sin(a) * len / 2, 0.0329, Math.cos(a) * len / 2); hand_.rotation.y = a; watch.add(hand_); }
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.0026, 0.0026, 0.005, 12), m.gold); crown.rotation.z = Math.PI / 2; crown.position.set(0.02, 0.0275, 0); watch.add(crown);
  watch.position.set(0, 0, -0.03); rh.add(watch);

  // the left hand: relaxed on the mouse
  const lhPivot = new THREE.Group(); lhPivot.position.copy(V(0.38, 0.83, -1.0)); group.add(lhPivot);
  const lh = sculptedHand(m.skin, { thumb: 1, curls: [[0.22, 0.38, 0.22], [0.26, 0.4, 0.24], [0.32, 0.45, 0.25], [0.4, 0.5, 0.28]], thumbPts: [[0.026, -0.012, 0.022], [0.048, -0.022, 0.056], [0.058, -0.03, 0.086], [0.062, -0.034, 0.11]], spread: 0.05 }).mesh;
  lh.rotation.set(0.12, -0.5, 0); lh.position.set(0, -0.002, -0.04); lhPivot.add(lh);

  /* the hood, turned a little toward the screen, head bowed */
  const hd = hood(m); hd.position.set(0.19, 1.5, -1.26); hd.rotation.set(0.36, -0.28, 0.04); hd.scale.setScalar(1.02); group.add(hd);
  const neck = add(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 24), m.face); neck.position.set(0.2, 1.36, -1.28); neck.rotation.x = 0.3;

  /* seated legs in jeans, sneakers under the desk */
  for (const [hx, kx, fx] of [[0.12, 0.08, 0.06], [0.32, 0.36, 0.39]]) {
    const leg = new THREE.CatmullRomCurve3([V(hx, 0.56, -1.42), V(kx, 0.57, -1.12), V(kx, 0.52, -0.98), V(fx, 0.3, -0.95), V(fx, 0.1, -0.93)], false, 'centripetal');
    add(loft(leg, (t, a) => { const r = keyed([[0, 0.085], [0.35, 0.07], [0.5, 0.062], [0.75, 0.052], [1, 0.05]])(t) * (1 + 0.02 * Math.sin(a * 3 + t * 30) * (t > 0.85 ? 1 : 0.3)); return [r, r]; }, { segments: 56, radial: 28 }), m.denim);
    const shoe = new THREE.Group();
    const sole = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.03, 0.27, 4, 0.012), m.sole); sole.position.y = 0.015; shoe.add(sole);
    const upper = new THREE.Mesh(new RoundedBoxGeometry(0.094, 0.075, 0.24, 6, 0.035), m.upper); upper.position.set(0, 0.06, -0.005); shoe.add(upper);
    const swoosh = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.006, 0.08), m.gold); swoosh.position.set(0, 0.055, 0.02); swoosh.rotation.x = 0.25; shoe.add(swoosh);
    shoe.position.set(fx, 0, -0.86); shoe.rotation.y = (fx - 0.22) * 0.8; shoe.traverse((o) => { o.castShadow = true; }); group.add(shoe);
  }

  return {
    group,
    /** breathing and the mouse hand; returns the hand's world position so the mouse can follow it */
    update(clock, mx = 0, mz = 0) {
      const br = Math.sin(clock * 1.4);
      torso.scale.set(1 + br * 0.006, 1, 1 + br * 0.01);
      hd.position.y = 1.5 + br * 0.003;
      hd.rotation.y = -0.3 + Math.sin(clock * 0.3) * 0.025;
      lhPivot.position.set(0.38 + mx, 0.83, -1.0 + mz);
      lhPivot.rotation.y = mx * 3;
      return lhPivot.position;
    },
  };
}
