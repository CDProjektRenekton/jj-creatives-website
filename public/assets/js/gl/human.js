// The hooded designer, as a real figure: a complete body under an oversized fleece hoodie, built in figure.js as
// distance fields from a posed skeleton and meshed in workers. This module turns those meshes into the character:
// woven fleece and denim (triplanar, so no seams), skin with occlusion in every crease, fingernails, a gold ring,
// the gold watch on the bare right wrist, drawstrings with gold aglets, stitched seams, sneakers.
// Life: the chest rises and falls, the head settles a little, the left hand works the mouse.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { noiseField, normalMap } from '/assets/kit/props.js';
import { J, HANDS, HEAD_FRAME, MOUSE, buildPart, hoodieSDF, hoodSDF } from './figure.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const A = (a) => new THREE.Vector3(a[0], a[1], a[2]);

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

/* ---------- materials: triplanar weave on meshes that have no UVs ---------- */
let WEAVE = null;
const weave = () => { if (!WEAVE) { WEAVE = normalMap(noiseField(256, 17, { octaves: 3, scale: 64 }), 1.6); WEAVE.wrapS = WEAVE.wrapT = THREE.RepeatWrapping; } return WEAVE; };
/**
 * A physical material with a triplanar fabric/skin normal (scale: repeats per metre), occlusion from vertex
 * colours carried into the sheen and highlights too (`deep`), and an optional breathing displacement.
 */
function tri(params, { scale = 90, strength = 0.5, deep = 0.6 } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, ...params });
  const breath = { value: 0 };
  m.userData.breath = breath;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uWeave: { value: weave() }, uWeaveScale: { value: scale }, uWeaveStrength: { value: strength }, uBreath: breath, uDeep: { value: deep } });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float breath;\nuniform float uBreath;\nvarying vec3 vTriPos;\nvarying vec3 vTriNrm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += objectNormal * breath * uBreath;\nvTriPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvTriNrm = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uWeave;\nuniform float uWeaveScale;\nuniform float uWeaveStrength;\nuniform float uDeep;\nvarying vec3 vTriPos;\nvarying vec3 vTriNrm;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          vec3 wn = normalize(vTriNrm); vec3 bw = pow(abs(wn), vec3(4.0)); bw /= (bw.x + bw.y + bw.z);
          vec2 tx = texture2D(uWeave, vTriPos.zy * uWeaveScale).xy * 2.0 - 1.0;
          vec2 ty = texture2D(uWeave, vTriPos.xz * uWeaveScale).xy * 2.0 - 1.0;
          vec2 tz = texture2D(uWeave, vTriPos.xy * uWeaveScale).xy * 2.0 - 1.0;
          vec3 pert = vec3(0.0, tx.y, tx.x) * bw.x + vec3(ty.x, 0.0, ty.y) * bw.y + vec3(tz.x, tz.y, 0.0) * bw.z;
          normal = normalize((viewMatrix * vec4(normalize(wn + pert * uWeaveStrength), 0.0)).xyz);
        }`)
      .replace('#include <opaque_fragment>', 'outgoingLight *= mix(1.0, vColor.r, uDeep);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'tri-weave';
  return m;
}
function materials() {
  return {
    fleece: tri({ color: '#141414', roughness: 0.94, sheen: 0.75, sheenColor: '#5c574f', sheenRoughness: 0.5 }, { scale: 120, strength: 0.42 }),
    rib: tri({ color: '#111111', roughness: 0.95, sheen: 0.6, sheenColor: '#4e4a43', sheenRoughness: 0.55 }, { scale: 150, strength: 0.35 }),
    lining: tri({ color: '#0d0d0d', roughness: 0.9, sheen: 0.4, sheenColor: '#3a3631' }, { scale: 160, strength: 0.3, deep: 0.85 }),
    denim: tri({ color: '#1b1f28', roughness: 0.86, sheen: 0.3, sheenColor: '#4d586c' }, { scale: 140, strength: 0.55 }),
    skin: tri({ color: '#6b5044', roughness: 0.55, sheen: 0.45, sheenColor: '#d49a80', sheenRoughness: 0.5, clearcoat: 0.08, clearcoatRoughness: 0.6 }, { scale: 420, strength: 0.12, deep: 0.35 }),
    shadowSkin: new THREE.MeshBasicMaterial({ color: '#010101' }), // the head stays in the hood's darkness: no light reaches a face
    nail: new THREE.MeshPhysicalMaterial({ color: '#b58f7c', roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.25 }),
    gold: new THREE.MeshPhysicalMaterial({ color: '#f0c47a', metalness: 1, roughness: 0.2, envMapIntensity: 2.4 }),
    dial: new THREE.MeshPhysicalMaterial({ color: '#060606', roughness: 0.12, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 }),
    cord: tri({ color: '#121212', roughness: 0.9, sheen: 0.5, sheenColor: '#55504a' }, { scale: 300, strength: 0.3, deep: 0 }),
    stitch: new THREE.MeshStandardMaterial({ color: '#1c1b1a', roughness: 0.9 }),
    sole: new THREE.MeshStandardMaterial({ color: '#d9d3c7', roughness: 0.7 }),
    upper: new THREE.MeshPhysicalMaterial({ color: '#0e0d0c', roughness: 0.5, clearcoat: 0.3 }),
  };
}

/* ---------- building the parts (in workers where the browser allows) ---------- */
const GROUPS = [['hoodie'], ['hood', 'head', 'cuffR', 'cuffL'], ['handR', 'handL', 'waistband', 'jeans']];
async function buildAll(names, q) {
  const want = new Set(names), out = {};
  const jobs = GROUPS.map((g) => g.filter((n) => want.has(n))).filter((g) => g.length);
  try {
    await Promise.all(jobs.map((parts) => new Promise((resolve, reject) => {
      const w = new Worker(new URL('./figure-worker.js', import.meta.url), { type: 'module' });
      let left = parts.length;
      const t = setTimeout(() => { w.terminate(); reject(new Error('timeout')); }, 45000);
      w.onmessage = ({ data }) => { out[data.name] = data.m; if (--left === 0) { clearTimeout(t); w.terminate(); resolve(); } };
      w.onerror = (e) => { clearTimeout(t); e.preventDefault?.(); w.terminate(); reject(new Error('worker')); };
      w.postMessage({ parts, q });
    })));
  } catch { /* no module workers: build what's missing here */ }
  for (const n of want) if (!out[n]) out[n] = buildPart(n, q);
  return out;
}
function geometry(m) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(m.normal, 3));
  if (m.color) g.setAttribute('color', new THREE.BufferAttribute(m.color, 3));
  if (m.breath) g.setAttribute('breath', new THREE.BufferAttribute(m.breath, 1));
  g.setIndex(new THREE.BufferAttribute(m.index, 1));
  g.computeBoundingSphere();
  return g;
}
const solid = (g, mat) => { const x = new THREE.Mesh(g, mat); x.castShadow = true; x.receiveShadow = true; return x; };

/** move a point onto a surface (by the field's gradient), then out along it by `off` */
function onSurface(sdf, p, off = 0) {
  let x = p[0], y = p[1], z = p[2]; const e = 0.0015;
  for (let i = 0; i < 6; i++) {
    const d = sdf(x, y, z), gx = sdf(x + e, y, z) - d, gy = sdf(x, y + e, z) - d, gz = sdf(x, y, z + e) - d, l = Math.hypot(gx, gy, gz) || 1;
    const step = i < 5 ? d : d - off; x -= (gx / l) * step; y -= (gy / l) * step; z -= (gz / l) * step;
  }
  return V(x, y, z);
}
const curveOn = (sdf, pts, off) => new THREE.CatmullRomCurve3(pts.map((p) => onSurface(sdf, p, off)), false, 'centripetal');
/** a seam: a soft raised welt along the curve, and the stitches either side of it */
function seam(sdf, pts, m, { stitches = true, closed = false } = {}) {
  const g = new THREE.Group();
  const c = curveOn(sdf, pts, 0.0004); c.closed = closed;
  g.add(solid(new THREE.TubeGeometry(c, Math.max(32, pts.length * 24), 0.0017, 6, closed), m.cord));
  if (stitches) {
    const L = c.getLength(), n = Math.floor(L / 0.0045), inst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0008, 0.0028, 0.0006), m.stitch, n * 2), d = new THREE.Object3D(), T = new THREE.Vector3(), up = new THREE.Vector3(), side = new THREE.Vector3();
    let k = 0;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, p = c.getPointAt(t); c.getTangentAt(t, T);
      const e = 0.0015, gx = sdf(p.x + e, p.y, p.z) - sdf(p.x - e, p.y, p.z), gy = sdf(p.x, p.y + e, p.z) - sdf(p.x, p.y - e, p.z), gz = sdf(p.x, p.y, p.z + e) - sdf(p.x, p.y, p.z - e);
      up.set(gx, gy, gz).normalize(); side.crossVectors(T, up).normalize();
      for (const s of [-1, 1]) { d.position.copy(p).addScaledVector(side, s * 0.0038).addScaledVector(up, 0.0006); d.quaternion.setFromUnitVectors(V(0, 1, 0), T); d.updateMatrix(); inst.setMatrixAt(k++, d.matrix); }
    }
    inst.count = k; g.add(inst);
  }
  return g;
}

/** the gold watch: a bracelet of links, a case with a bezel, a black dial with indices and hands, a crown */
function watch(m) {
  const w = new THREE.Group();
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.027, 0.0055, 12, 64), m.gold); band.scale.set(1.2, 0.86, 1.6); w.add(band);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, l = new THREE.Mesh(new THREE.BoxGeometry(0.0006, 0.011, 0.0178), m.dial); l.position.set(Math.cos(a) * 0.0325 * 1.2, Math.sin(a) * 0.0325 * 0.86, 0); l.rotation.z = a; w.add(l); }
  const caseM = new THREE.Mesh(new THREE.CylinderGeometry(0.0175, 0.0178, 0.009, 64), m.gold); caseM.position.y = 0.0275; w.add(caseM);
  for (const s of [-1, 1]) { const lug = new THREE.Mesh(new RoundedBoxGeometry(0.012, 0.006, 0.01, 2, 0.002), m.gold); lug.position.set(0, 0.026, s * 0.019); w.add(lug); } // lugs
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.0165, 0.0018, 10, 64), m.gold); bezel.rotation.x = Math.PI / 2; bezel.position.y = 0.032; w.add(bezel);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.0148, 48), m.dial); dial.rotation.x = -Math.PI / 2; dial.position.y = 0.0322; w.add(dial);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, tick = new THREE.Mesh(new THREE.BoxGeometry(0.0011, 0.0005, i % 3 ? 0.0028 : 0.0045), m.gold); tick.position.set(Math.cos(a) * 0.0118, 0.0326, Math.sin(a) * 0.0118); tick.rotation.y = -a + Math.PI / 2; w.add(tick); }
  for (const [l, a] of [[0.009, 0.6], [0.012, 2.4]]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.0012, 0.0005, l), m.gold); h.position.set(Math.sin(a) * l / 2, 0.0329, Math.cos(a) * l / 2); h.rotation.y = a; w.add(h); }
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.0026, 0.0026, 0.005, 16), m.gold); crown.rotation.z = Math.PI / 2; crown.position.set(0.02, 0.0275, 0); w.add(crown);
  w.traverse((o) => { o.castShadow = true; });
  return w;
}
const handMatrix = (H) => new THREE.Matrix4().makeBasis(A(H.x), A(H.y), A(H.z)).setPosition(A(H.o));

/**
 * The designer. quality: 1 desktop, ~1.6 phone (coarser voxels), <1 for stills.
 * anatomy: the body without the hoodie (the hood stays on, so the face stays hidden) — for checking proportions.
 */
export async function createDesigner({ quality = 1, anatomy = false } = {}) {
  const m = materials();
  const names = anatomy ? ['body', 'hood', 'head', 'handR', 'handL'] : ['hoodie', 'waistband', 'cuffR', 'cuffL', 'hood', 'head', 'jeans', 'handR', 'handL'];
  const P = await buildAll(anatomy ? ['hood', 'head', 'handR', 'handL'] : names, quality);
  if (anatomy) P.body = buildPart('body', quality);
  const group = new THREE.Group();

  // clothes and body
  if (anatomy) group.add(solid(geometry(P.body), m.skin));
  else {
    group.add(solid(geometry(P.hoodie), m.fleece), solid(geometry(P.waistband), m.rib), solid(geometry(P.cuffR), m.rib), solid(geometry(P.cuffL), m.rib), solid(geometry(P.jeans), m.denim));
  }
  // the head and hood turn together about the top of the neck
  const pivot = A(J.skullBase), headPivot = new THREE.Group(); headPivot.position.copy(pivot); group.add(headPivot);
  const hood = solid(geometry(P.hood), m.fleece); hood.position.copy(pivot).negate(); headPivot.add(hood);
  if (P.head) { const head = solid(geometry(P.head), m.shadowSkin); head.position.copy(pivot).negate(); headPivot.add(head); }

  // hands: the right one at the chin with its ring and the watch, the left one on the mouse
  const fingertips = (part, parent) => {
    const t = part.tips;
    for (let i = 0; i < t.length; i += 10) {
      const p = V(t[i], t[i + 1], t[i + 2]), d = V(t[i + 3], t[i + 4], t[i + 5]), up = V(t[i + 6], t[i + 7], t[i + 8]), r = t[i + 9];
      const nail = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), m.nail);
      const x = new THREE.Vector3().crossVectors(up, d).normalize(), z = new THREE.Vector3().crossVectors(x, up).normalize();
      nail.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, z));
      nail.scale.set(r * 0.95, r * 0.28, r * 1.25); nail.position.copy(p).addScaledVector(d, -r * 1.05).addScaledVector(up, r * 0.62); parent.add(nail);
    }
  };
  const handR = new THREE.Group(); handR.matrixAutoUpdate = false; handR.matrix.copy(handMatrix(HANDS.R)); group.add(handR);
  handR.add(solid(geometry(P.handR), m.skin)); fingertips(P.handR, handR);
  { const r = P.handR.ring, a = V(r[0], r[1], r[2]), b = V(r[3], r[4], r[5]); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0102, 0.0019, 12, 40), m.gold); ring.position.copy(a).addScaledVector(b, 0.42); ring.quaternion.setFromUnitVectors(V(0, 0, 1), b.clone().normalize()); handR.add(ring); }
  const w = watch(m); w.position.set(0, 0, -0.03); handR.add(w);
  const lhPivot = new THREE.Group(); lhPivot.position.copy(A(J.wrL)); group.add(lhPivot);
  const handL = new THREE.Group(); handL.matrixAutoUpdate = false; handL.matrix.copy(handMatrix({ ...HANDS.L, o: [0, 0, 0] })); lhPivot.add(handL);
  handL.add(solid(geometry(P.handL), m.skin)); fingertips(P.handL, handL);

  if (!anatomy) {
    // drawstrings from the hood's opening, resting on the chest, gold aglets
    const H = HEAD_FRAME, fromHead = (l) => [H.c[0] + H.x[0] * l[0] + H.y[0] * l[1] + H.z[0] * l[2], H.c[1] + H.x[1] * l[0] + H.y[1] * l[1] + H.z[1] * l[2], H.c[2] + H.x[2] * l[0] + H.y[2] * l[1] + H.z[2] * l[2]];
    for (const s of [-1, 1]) {
      const top = fromHead([s * 0.045, -0.13, 0.1]);
      const pts = [top, [top[0] + s * 0.004, top[1] - 0.06, top[2] + 0.02], [top[0] + s * 0.01, top[1] - 0.14, top[2] + 0.03], [top[0] + s * 0.012, top[1] - 0.21, top[2] + 0.035]];
      const c = curveOn((x, y, z) => Math.min(hoodieSDF(x, y, z), hoodSDF(x, y, z)), pts, 0.005);
      group.add(solid(new THREE.TubeGeometry(c, 48, 0.0042, 10), m.cord));
      const end = c.getPointAt(1), dir = c.getTangentAt(1);
      const aglet = solid(new THREE.CylinderGeometry(0.005, 0.0055, 0.028, 20), m.gold); aglet.position.copy(end).addScaledVector(dir, 0.012); aglet.quaternion.setFromUnitVectors(V(0, 1, 0), dir); group.add(aglet);
    }
    // stitched seams: the dropped shoulders, the kangaroo pocket
    for (const [sh, el, sgn] of [[J.shR, J.elR, -1], [J.shL, J.elL, 1]]) {
      const a = A(el).sub(A(sh)).normalize(), c0 = A(sh).addScaledVector(a, 0.075), u = new THREE.Vector3().crossVectors(a, V(0, 0, 1)).normalize(), v = new THREE.Vector3().crossVectors(a, u).normalize(), pts = [];
      for (let i = 0; i <= 24; i++) { const t = (i / 24) * Math.PI * 2; pts.push(c0.clone().addScaledVector(u, Math.cos(t) * 0.085).addScaledVector(v, Math.sin(t) * 0.085).toArray()); }
      group.add(seam(hoodieSDF, pts, m, { closed: true }));
      void sgn;
    }
    // the hood: two panel seams over the crown, front to nape, and the stitched hem of the opening
    for (const s of [-1, 1]) {
      const pts = []; for (let i = 0; i <= 18; i++) { const a = -0.15 + (i / 18) * 2.6; pts.push(fromHead([s * 0.048, 0.02 + 0.2 * Math.cos(a), 0.2 * Math.sin(a) + 0.01])); }
      group.add(seam(hoodSDF, pts.filter((p, i) => i > 0), m));
    }
    { const pts = []; for (let i = 0; i <= 28; i++) { const t = Math.PI * (0.06 + 0.88 * (i / 28)) - Math.PI, yy = Math.sin(t) * -1, wy = 0.082 * (1 - 0.34 * Math.max(0, Math.min(1, yy))); pts.push(fromHead([Math.cos(t) * -wy * 1.05, -0.035 + 0.135 * yy, 0.2])); } group.add(seam(hoodSDF, pts, m)); }
    const pk = []; for (let i = 0; i <= 20; i++) { const k = i / 20, x = 0.2 + (k - 0.5) * 0.24, arch = Math.sin(k * Math.PI); pk.push([x, 0.73 + arch * 0.11, -1.36 + arch * 0.04]); }
    group.add(seam(hoodieSDF, pk, m));
  }

  // sneakers, flat on the floor under the ankles
  for (const an of [J.anR, J.anL]) {
    const shoe = new THREE.Group();
    const sole = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.03, 0.28, 4, 0.012), m.sole); sole.position.y = 0.015; shoe.add(sole);
    const upper = new THREE.Mesh(new RoundedBoxGeometry(0.094, 0.08, 0.25, 6, 0.036), m.upper); upper.position.set(0, 0.062, -0.005); shoe.add(upper);
    const swoosh = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.006, 0.08), m.gold); swoosh.position.set(0, 0.055, 0.02); swoosh.rotation.x = 0.25; shoe.add(swoosh);
    shoe.position.set(an[0], 0, an[2] + 0.07); shoe.rotation.y = (an[0] - 0.22) * 0.5; shoe.traverse((o) => { o.castShadow = true; }); group.add(shoe);
  }

  const mouse = A(MOUSE), out = new THREE.Vector3();
  const breathing = [m.fleece, m.rib].map((x) => x.userData.breath);
  return {
    group, materials: m,
    /** breathing, the head settling, the mouse hand; returns where the mouse should be */
    update(clock, mx = 0, mz = 0) {
      const br = Math.sin(clock * 1.35);
      breathing.forEach((b) => { b.value = br * 0.0035; });
      headPivot.rotation.set(Math.sin(clock * 0.31) * 0.012, Math.sin(clock * 0.23) * 0.02, 0);
      lhPivot.position.set(J.wrL[0] + mx * 0.35, J.wrL[1], J.wrL[2] + mz * 0.35);
      lhPivot.rotation.y = mx * 1.2;
      return out.set(mouse.x + mx * 0.35, mouse.y, mouse.z + mz * 0.35);
    },
  };
}
