// The designer: a seated figure in a hoodie, sculpted from lofted surfaces rather than primitives —
// a torso swept through elliptical sections, a deep hood with a rim and drawstrings, sleeves that taper,
// bunch at the elbow and end in ribbed cuffs, jointed fingers, a gold watch, jeans and sneakers.
// Right hand curled under the chin, thinking; left hand on the mouse.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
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
    rib: new THREE.MeshPhysicalMaterial({ color: '#0f0e0d', roughness: 0.96, sheen: 0.4, sheenColor: '#3a352f' }),
    skin: new THREE.MeshPhysicalMaterial({ color: '#7a523c', roughness: 0.6, sheen: 0.3, sheenColor: '#e8a07a', sheenRoughness: 0.7 }),
    face: new THREE.MeshPhysicalMaterial({ color: '#160f0b', roughness: 0.75, sheen: 0.25, sheenColor: '#7a4e36' }),
    nail: new THREE.MeshPhysicalMaterial({ color: '#b48a74', roughness: 0.3, clearcoat: 0.6 }),
    denim: new THREE.MeshPhysicalMaterial({ color: '#1a1e26', roughness: 0.88, normalMap: knit, normalScale: new THREE.Vector2(0.6, 0.6), sheen: 0.2, sheenColor: '#4a5466' }),
    sole: new THREE.MeshStandardMaterial({ color: '#d9d3c7', roughness: 0.7 }),
    upper: new THREE.MeshPhysicalMaterial({ color: '#0e0d0c', roughness: 0.5, clearcoat: 0.3 }),
    gold: new THREE.MeshPhysicalMaterial({ color: '#e6bf68', metalness: 1, roughness: 0.22, clearcoat: 0.4 }),
    strap: new THREE.MeshPhysicalMaterial({ color: '#0d0c0b', roughness: 0.45, clearcoat: 0.4 }),
    dial: new THREE.MeshStandardMaterial({ color: '#050505', roughness: 0.15, metalness: 0.4 }),
    dark: new THREE.MeshBasicMaterial({ color: '#020202' }),
  };
}

/** A hand: palm, four jointed fingers and a thumb. Local space: wrist at origin, fingers along +z, palm facing −y. */
function hand(m, { curl = 0.25, thumbCurl = 0.3, side = 1, spread = 0.06 } = {}) {
  const g = new THREE.Group();
  const palm = new THREE.Mesh(new RoundedBoxGeometry(0.082, 0.028, 0.088, 5, 0.013), m.skin); palm.position.set(0, 0, 0.046); palm.castShadow = true; g.add(palm);
  const lengths = [0.072, 0.082, 0.077, 0.06], radii = [0.0076, 0.0079, 0.0077, 0.0066], curls = [1.0, 0.94, 1.05, 1.12];
  for (let i = 0; i < 4; i++) {
    const x0 = (i - 1.5) * 0.0205 * side, base = V(x0, 0.002, 0.088);
    const pts = [base]; let dir = V(Math.sin((i - 1.5) * spread) * side * 0.4, 0, 1).normalize(), p = base.clone();
    const segs = [0.45, 0.32, 0.23];
    segs.forEach((f, k) => { const ang = curl * curls[i] * (k === 0 ? 0.9 : 1.25); dir = dir.clone().applyAxisAngle(V(1, 0, 0), ang).normalize(); p = p.clone().addScaledVector(dir, lengths[i] * f); pts.push(p); });
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const r = radii[i];
    const fg = loft(curve, (t, a) => { const w = r * (1 - 0.18 * t) * (1 + 0.06 * Math.sin(t * Math.PI * 3)); return [w * 1.05, w]; }, { segments: 18, radial: 14 });
    const f = new THREE.Mesh(fg, m.skin); f.castShadow = true; g.add(f);
    const nail = new THREE.Mesh(new THREE.SphereGeometry(r * 0.8, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2.4), m.nail); nail.position.copy(p).addScaledVector(dir, -r * 0.6); nail.lookAt(p.clone().add(V(0, 1, 0).applyAxisAngle(V(1, 0, 0), curl * 3.4 * 0.5))); g.add(nail);
    const knuckle = new THREE.Mesh(new THREE.SphereGeometry(r * 1.15, 12, 8), m.skin); knuckle.position.copy(base).add(V(0, 0.004, 0)); g.add(knuckle);
  }
  // thumb: from the side of the palm, forward and in
  const tb = V(0.043 * side, -0.002, 0.03); let td = V(0.55 * side, -0.25, 0.8).normalize(), tp = tb.clone(); const tpts = [tb];
  [0.03, 0.026, 0.022].forEach((l, k) => { td = td.clone().applyAxisAngle(V(0, 1, 0), -thumbCurl * 0.7 * side).applyAxisAngle(V(1, 0, 0), thumbCurl * 0.4).normalize(); tp = tp.clone().addScaledVector(td, l); tpts.push(tp); });
  const th = new THREE.Mesh(loft(new THREE.CatmullRomCurve3(tpts), (t) => { const w = 0.0115 * (1 - 0.25 * t); return [w, w * 0.9]; }, { segments: 16, radial: 14 }), m.skin); th.castShadow = true; g.add(th);
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.033, 0.04, 20), m.skin); wrist.rotation.x = Math.PI / 2; wrist.scale.set(1.25, 1, 0.8); wrist.position.z = 0.005; g.add(wrist);
  return g;
}

/** The hood: a deep shell with its mouth pushed in, a peak, a rim, the head in its shadow. Local: front +z. */
function hood(m) {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(0.2, 96, 72), p = geo.attributes.position, col = [];
  const opening = (nx, ny) => { const ox = nx / 0.6, oy = (ny + 0.12) / 0.66; return ox * ox + oy * oy; };
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const nx = x / 0.2, ny = y / 0.2, nz = z / 0.2, o = opening(nx, ny);
    let shade = 1;
    if (nz > 0 && o < 1) { const d = 1 - o; z -= d * 0.3 * (0.35 + nz); shade = lerp(1, 0.05, Math.min(1, d * 1.6)); }
    if (ny > 0.35) { const pk = (ny - 0.35) / 0.65; y += pk * pk * 0.035; z += pk * 0.03 * Math.max(0, nz + 0.3); x *= 1 - pk * 0.12; }  // the hood rises to a soft point over the brow
    if (ny < -0.25) { const k = -0.25 - ny; y -= k * 0.08; x *= 1 + k * 0.45; z -= k * 0.06; }  // drapes onto the shoulders
    z += Math.sin(ny * 9 + nx * 4) * 0.0035 * (1 - Math.abs(nz));        // folds in the fabric
    p.setXYZ(i, x * 1.0, y * 1.12, z * 1.18); col.push(shade, shade, shade);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const shell = new THREE.Mesh(geo, m.hood); shell.castShadow = true; shell.receiveShadow = true; g.add(shell);
  // the rim around the opening: a rolled fabric edge
  const ring = []; for (let i = 0; i <= 64; i++) { const a = (i / 64) * Math.PI * 2; const nx = Math.cos(a) * 0.6, ny = Math.sin(a) * 0.66 - 0.12; const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)); ring.push(V(nx * 0.2, ny * 0.2 * 1.12, nz * 0.2 * 1.18 * 0.98)); }
  const rim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring, true), 128, 0.011, 12, true), m.rib); rim.castShadow = true; g.add(rim);
  // the head inside: chin and jaw catch a little light, the rest stays in shadow
  // the face stays in the hood's shadow, as in the reference: only the jaw and chin catch the screen's light
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 48, 36), m.face); head.scale.set(0.95, 1.18, 1.05); head.position.set(0, -0.02, -0.01); g.add(head);
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.06, 32, 24), m.face); jaw.scale.set(1, 0.78, 1); jaw.position.set(0, -0.09, 0.03); g.add(jaw);
  // a soft fall of shadow across the upper face (darkest at the brow, gone by the chin)
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const cx = cv.getContext('2d'); const gr = cx.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.55, 'rgba(0,0,0,.92)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 64, 128);
  const veil = new THREE.Mesh(new THREE.CircleGeometry(0.1, 48), new THREE.MeshBasicMaterial({ color: '#000000', alphaMap: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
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
  const w = keyed([[0, 0.168], [0.08, 0.16], [0.14, 0.168], [0.45, 0.18], [0.66, 0.205], [0.82, 0.218], [0.92, 0.17], [1, 0.075]]);
  const d = keyed([[0, 0.12], [0.08, 0.115], [0.4, 0.122], [0.66, 0.132], [0.82, 0.118], [0.92, 0.1], [1, 0.065]]);
  const torsoGeo = loft(spine, (t, a) => {
    const front = Math.sin(a) > 0 ? 1.04 : 0.96;
    const fold = 1 + 0.022 * Math.sin(a * 6 + t * 26) * smooth(Math.min(1, t * 3)) * (1 - t);   // drape and bunching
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
    let r = keyed([[0, 0.068], [0.2, 0.06], [0.45, 0.054], [0.55, 0.056], [0.85, 0.046], [1, 0.044]])(t);
    if (t > 0.4 && t < 0.62) r *= 1 + 0.06 * Math.sin(t * 90) * Math.sin((t - 0.4) / 0.22 * Math.PI);   // bunching at the elbow
    if (t > cuffAt) r *= 0.9 + 0.025 * Math.sin(a * 40);                                                // ribbed cuff
    return [r, r * 0.92];
  }, { segments: 64, radial: 36 });
  const rShoulder = V(0.02, 1.24, -1.33), lShoulder = V(0.42, 1.24, -1.33);
  add(sleeve([rShoulder, V(-0.05, 1.06, -1.22), V(-0.07, 0.87, -1.05), V(0.0, 1.04, -1.06), V(0.075, 1.22, -1.1)]), m.hoodie);
  const lElbow = V(0.53, 0.93, -1.2);
  add(sleeve([lShoulder, V(0.5, 1.08, -1.3), lElbow, V(0.47, 0.86, -1.08), V(0.38, 0.83, -1.0)]), m.hoodie);
  for (const s of [rShoulder, lShoulder]) { const cap = add(new THREE.SphereGeometry(0.064, 32, 24), m.hoodie); cap.position.copy(s).add(V(0, -0.005, 0)); cap.scale.set(1, 0.85, 1); }

  /* hands */
  const rh = hand(m, { curl: 1.35, thumbCurl: 1.15, side: -1, spread: 0.02 }); // a fist under the chin, knuckles up, fingers curled toward the face
  { const zA = V(0.08, 1, -0.22).normalize(), yA0 = V(0, -0.15, 1).normalize(), xA = new THREE.Vector3().crossVectors(yA0, zA).normalize(), yA = new THREE.Vector3().crossVectors(zA, xA);
    rh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA, yA, zA)); rh.position.set(0.085, 1.235, -1.1); rh.scale.setScalar(0.86); }
  group.add(rh);
  const watch = new THREE.Group();
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.007, 12, 48), m.strap); strap.scale.set(1.15, 1, 1); watch.add(strap);
  const caseM = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.011, 40), m.gold); caseM.rotation.x = Math.PI / 2; caseM.position.z = 0.0; caseM.position.y = 0.04; watch.add(caseM);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.0155, 40), m.dial); dial.position.set(0, 0.0456, 0); dial.rotation.x = -Math.PI / 2; watch.add(dial);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, tick = new THREE.Mesh(new THREE.BoxGeometry(0.0012, 0.0005, 0.004), m.gold); tick.position.set(Math.cos(a) * 0.0125, 0.0462, Math.sin(a) * 0.0125); tick.rotation.y = -a; watch.add(tick); }
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.005, 12), m.gold); crown.rotation.z = Math.PI / 2; crown.position.set(0.021, 0.04, 0); watch.add(crown);
  watch.position.set(0.062, 1.19, -1.09); watch.lookAt(V(0.09, 1.27, -1.1)); watch.rotateX(Math.PI / 2); group.add(watch);

  const lhPivot = new THREE.Group(); lhPivot.position.copy(V(0.38, 0.83, -1.0)); group.add(lhPivot);
  const lh = hand(m, { curl: 0.28, thumbCurl: 0.2, side: 1 }); lh.scale.setScalar(0.9); lh.rotation.set(0.12, -0.5, 0); lh.position.set(0, -0.012, 0.0); lhPivot.add(lh);

  /* the hood, turned a little toward the screen, head bowed */
  const hd = hood(m); hd.position.set(0.19, 1.5, -1.26); hd.rotation.set(0.38, -0.3, 0.05); group.add(hd);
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
