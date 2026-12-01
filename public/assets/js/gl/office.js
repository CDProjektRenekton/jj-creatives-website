// The studio: a black-and-gold designer's room at night, built to the reference brief, the chair left empty.
// The opening shot matches the reference composition (16:9, eye level, the monitor in the left foreground,
// the empty executive chair centred, the tablet on the right, the gold skull and the books at the front left).
// Scroll then drives the camera past the skull, round the monitor's edge and into the screen where the JC is open;
// frame(t, { lights, clock }) draws the shot for film time t, so the film is a pure function of the scroll.
import { createStage, THREE, seeded } from '/assets/kit/stage.js';
import { dust, noiseField, normalMap, roughnessMap, turned } from '/assets/kit/props.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { gpuTier } from './gpu.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { J, C, monogramGeometry } from './monogram3d.js';
import { createSkull } from './skull.js';

export const FILM = { length: 8.2, flash: 7.25 }; // film seconds: the scroll maps onto this timeline
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------------- surfaces ---------------- */
const NM = {}; // normal maps, made once
const nmap = (key, size, seed, scale, strength, repeat = 1) => { if (!NM[key]) NM[key] = normalMap(noiseField(size, seed, { octaves: 4, scale }), strength); const t = NM[key].clone(); t.needsUpdate = true; t.repeat.set(repeat, repeat); return t; };
// real metallic gold: a warm, slightly orange base reflectance with tight but not mirror-perfect roughness
const GOLD = '#f0c47a';
const M = {
  gold: (o = {}) => new THREE.MeshPhysicalMaterial({ color: GOLD, metalness: 1, roughness: 0.24, envMapIntensity: 2.4, ...o }),
  polished: () => new THREE.MeshPhysicalMaterial({ color: '#f5cc82', metalness: 1, roughness: 0.14, envMapIntensity: 2.4 }),
  brushed: () => new THREE.MeshPhysicalMaterial({ color: GOLD, metalness: 1, roughness: 0.34, envMapIntensity: 2.2, normalMap: nmap('brush', 128, 31, 48, 0.6, 2), normalScale: new THREE.Vector2(0.22, 0.22) }),
  lacquer: (o = {}) => new THREE.MeshPhysicalMaterial({ color: '#0b0a09', roughness: 0.3, metalness: 0.05, clearcoat: 0.8, clearcoatRoughness: 0.14, ...o }),
  satin: (c = '#121113') => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.46, metalness: 0.5, clearcoat: 0.15 }),
  matte: (c = '#121110') => new THREE.MeshStandardMaterial({ color: c, roughness: 0.88, metalness: 0.02 }),
  chrome: () => new THREE.MeshPhysicalMaterial({ color: '#cfcac0', metalness: 1, roughness: 0.14 }),
  leather: () => new THREE.MeshPhysicalMaterial({ color: '#0d0c0b', roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.38, sheen: 0.3, sheenColor: '#3a332b', normalMap: nmap('pebble', 256, 9, 90, 1.2, 3), normalScale: new THREE.Vector2(0.35, 0.35) }),
  paper: (c = '#e6dccb') => new THREE.MeshStandardMaterial({ color: c, roughness: 0.92 }),
  glass: () => new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.1, clearcoat: 1, depthWrite: false }),
  glow: (c = '#ffd78f', i = 4) => new THREE.MeshStandardMaterial({ color: '#000000', emissive: c, emissiveIntensity: i }),
};
const mesh = (g, m, { cast = true, receive = true } = {}) => { const x = new THREE.Mesh(g, m); x.castShadow = cast; x.receiveShadow = receive; return x; };
const rbox = (w, h, d, m, r = 0.004, s = 4) => mesh(new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2, h / 2, d / 2)), m);
const box = (w, h, d, m) => mesh(new THREE.BoxGeometry(w, h, d), m);
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const rod = (a, b, r, m, seg = 20) => { const d = b.clone().sub(a); const o = mesh(new THREE.CylinderGeometry(r, r, d.length(), seg), m); o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o; };
const tube = (pts, r, m, closed = false) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, 'centripetal'), Math.max(24, pts.length * 16), r, 12, closed), m);

/* ---------------- painted textures ---------------- */
const GOLD_STOPS = [[0, '#b9832f'], [0.28, '#f1d38a'], [0.5, '#fff0c2'], [0.7, '#d7ac5e'], [1, '#9c6f2a']];
function paint(w, h, draw, { color = true, repeat } = {}) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d');
  draw(x, w, h);
  const t = new THREE.CanvasTexture(cv); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
const goldFill = (x, x0, y0, x1, y1) => { const g = x.createLinearGradient(x0, y0, x1, y1); GOLD_STOPS.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
const speckle = (x, w, h, seed, base, spread, n, a = 0.3) => { const r = seeded(seed); for (let i = 0; i < n; i++) { const v = base + r() * spread; x.fillStyle = `rgba(${v},${v - 1},${v - 3},${a * (0.5 + r())})`; x.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); } };
const tex = {
  // matte charcoal plaster for the walls
  plaster: () => paint(1024, 1024, (x, w, h) => { x.fillStyle = '#121212'; x.fillRect(0, 0, w, h); speckle(x, w, h, 4, 12, 12, 30000, 0.35); const r = seeded(7); for (let i = 0; i < 40; i++) { const g = x.createRadialGradient(r() * w, r() * h, 0, r() * w, r() * h, 80 + r() * 200); g.addColorStop(0, 'rgba(30,29,27,.25)'); g.addColorStop(1, 'rgba(30,29,27,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); } }, { repeat: [3, 2] }),
  floor: () => paint(1024, 1024, (x, w, h) => { x.fillStyle = '#0e0d0c'; x.fillRect(0, 0, w, h); speckle(x, w, h, 12, 10, 14, 40000, 0.4); }, { repeat: [6, 4] }),
  // a woven linen book cloth
  linen: () => paint(512, 512, (x, w, h) => { x.fillStyle = '#121212'; x.fillRect(0, 0, w, h); const r = seeded(3); for (let i = 0; i < w; i += 3) { x.fillStyle = `rgba(48,46,42,${0.18 + r() * 0.2})`; x.fillRect(i, 0, 1, h); x.fillStyle = `rgba(40,38,35,${0.15 + r() * 0.2})`; x.fillRect(0, i, w, 1); } }, { repeat: [2, 2] }),
  goodDesign: () => paint(960, 1600, (x, w, h) => { x.fillStyle = '#0d0c0b'; x.fillRect(0, 0, w, h); x.fillStyle = goldFill(x, 0, 300, w, 1300); x.font = '600 178px Archivo, Arial, sans-serif'; ['GOOD', 'DESIGN', 'GOOD', 'MOOD'].forEach((s, i) => x.fillText(s, 86, 520 + i * 196)); x.fillStyle = 'rgba(233,201,118,.55)'; x.font = '500 24px Archivo, Arial'; x.fillText('JJ CREATIVES — STUDIO PRINT 01', 86, h - 80); }),
  arches: () => paint(960, 1600, (x, w, h) => { x.fillStyle = '#0d0c0b'; x.fillRect(0, 0, w, h); x.strokeStyle = goldFill(x, 0, 0, w, h); x.lineWidth = 20; for (let i = 0; i < 6; i++) { const r = 110 + i * 62; x.beginPath(); x.moveTo(w / 2 - r, h); x.lineTo(w / 2 - r, 720); x.arc(w / 2, 720, r, Math.PI, 0); x.lineTo(w / 2 + r, h); x.stroke(); } }),
  moon: () => paint(960, 1600, (x, w, h) => { x.fillStyle = '#0d0c0b'; x.fillRect(0, 0, w, h); const g = x.createRadialGradient(420, 720, 30, 480, 780, 340); g.addColorStop(0, '#fbe3a0'); g.addColorStop(0.6, '#c9973d'); g.addColorStop(1, '#7a5420'); x.fillStyle = g; x.beginPath(); x.arc(480, 780, 340, 0, 7); x.fill(); const r = seeded(9); for (let i = 0; i < 1400; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 330; x.fillStyle = r() < 0.6 ? `rgba(60,38,12,${r() * 0.3})` : `rgba(255,236,180,${r() * 0.22})`; x.beginPath(); x.arc(480 + Math.cos(a) * d, 780 + Math.sin(a) * d, 2 + r() * 22, 0, 7); x.fill(); } }),
  star: () => paint(1200, 1600, (x, w, h) => { x.fillStyle = '#0d0c0b'; x.fillRect(0, 0, w, h); x.fillStyle = goldFill(x, 300, 300, 900, 1300); x.beginPath(); const c = [600, 760]; x.moveTo(c[0], 300); x.quadraticCurveTo(c[0] + 34, c[1] - 34, c[0] + 380, c[1]); x.quadraticCurveTo(c[0] + 34, c[1] + 34, c[0], 1220); x.quadraticCurveTo(c[0] - 34, c[1] + 34, c[0] - 380, c[1]); x.quadraticCurveTo(c[0] - 34, c[1] - 34, c[0], 300); x.fill(); }),
  // a black cloth spine: gold title and gold rules near each end
  spine: (title, bg = '#111111') => paint(1024, 128, (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); const r = seeded(title.length + 3); for (let i = 0; i < 1800; i++) { x.fillStyle = `rgba(60,58,54,${r() * 0.25})`; x.fillRect(r() * w, r() * h, 2, 1); } x.fillStyle = goldFill(x, 0, 0, w, 0); if (title) { x.font = '500 56px Archivo, Arial, sans-serif'; x.fillText(title, 96, 82); } x.fillRect(34, 16, 5, 96); x.fillRect(w - 40, 16, 5, 96); x.fillRect(w - 54, 16, 2, 96); }),
  pages: () => paint(512, 64, (x, w, h) => { x.fillStyle = '#ddd3bf'; x.fillRect(0, 0, w, h); for (let i = 0; i < h; i += 2) { x.fillStyle = `rgba(120,100,70,${0.08 + (i % 6 === 0 ? 0.1 : 0)})`; x.fillRect(0, i, w, 1); } }),
  mug: () => paint(2048, 512, (x, w, h) => { x.fillStyle = '#0b0a09'; x.fillRect(0, 0, w, h); x.fillStyle = goldFill(x, 820, 0, 1230, 0); x.font = '600 82px Archivo, Arial, sans-serif'; x.textAlign = 'center'; ['DESIGN', 'CREATE', 'INSPIRE'].forEach((s, i) => x.fillText(s, w / 2, 168 + i * 100)); }),
  aa: () => paint(512, 512, (x, w, h) => { x.fillStyle = '#0e0d0c'; x.fillRect(0, 0, w, h); x.fillStyle = goldFill(x, 0, 120, w, 380); x.font = '600 250px Georgia, serif'; x.fillText('Aa', 70, 345); }),
  swatch: () => paint(512, 680, (x, w, h) => { x.fillStyle = '#ede5d3'; x.fillRect(0, 0, w, h); ['#14110c', '#c9993f', '#14110c', '#e9c976', '#8f6a2f', '#2a2116', '#14110c', '#a87a32', '#3a2c18', '#c9993f', '#14110c', '#e2bd6a'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(104 + (i % 3) * 152, 110 + Math.floor(i / 3) * 150, 56, 0, 7); x.fill(); }); }),
  photo: (seed = 1) => paint(512, 640, (x, w, h) => { const r = seeded(seed); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#cfcac2'); g.addColorStop(1, '#2d2a27'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(16,15,14,.8)'; x.beginPath(); x.moveTo(0, 470); x.lineTo(160 + r() * 120, 280 + r() * 60); x.lineTo(w, 480); x.lineTo(w, 560); x.lineTo(0, 560); x.fill(); x.fillStyle = '#f1ebdf'; x.fillRect(0, 0, w, 24); x.fillRect(0, h - 80, w, 80); x.fillRect(0, 0, 24, h); x.fillRect(w - 24, 0, 24, h); }),
  card: (seed = 1) => paint(256, 320, (x, w, h) => { x.fillStyle = '#ece3d0'; x.fillRect(0, 0, w, h); const r = seeded(seed); x.fillStyle = '#b8873a'; x.font = '400 64px "Bebas Neue", Impact'; x.fillText(['TYPE', 'GRID', 'MOOD'][seed % 3], 28, 96); x.fillStyle = 'rgba(30,26,20,.5)'; for (let i = 0; i < 7; i++) x.fillRect(28, 130 + i * 22, 120 + r() * 80, 6); }),
  leaf: (dark = '#173a20', light = '#2f6236') => paint(512, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, light); g.addColorStop(1, dark); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(170,205,150,.3)'; x.lineWidth = 7; x.beginPath(); x.moveTo(w / 2, h); x.lineTo(w / 2, 0); x.stroke(); x.lineWidth = 2.5; for (let i = 1; i < 12; i++) { const y = h - i * 42; x.beginPath(); x.moveTo(w / 2, y); x.quadraticCurveTo(w * 0.3, y - 26, 0, y - 70); x.moveTo(w / 2, y); x.quadraticCurveTo(w * 0.7, y - 26, w, y - 70); x.stroke(); } }),
  darkGlass: (w0 = 1024, h0 = 720, art = false) => paint(w0, h0, (x, w, h) => { x.fillStyle = '#040404'; x.fillRect(0, 0, w, h); if (art) { x.strokeStyle = 'rgba(233,201,118,.16)'; x.lineWidth = 3; for (let i = 0; i < 7; i++) { x.beginPath(); x.arc(w / 2, h * 0.66, 50 + i * 30, Math.PI, 0); x.stroke(); } } const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,236,200,0)'); g.addColorStop(0.42, 'rgba(255,236,200,0)'); g.addColorStop(0.5, 'rgba(255,236,200,.05)'); g.addColorStop(0.62, 'rgba(255,236,200,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }),
  // the monitor: a design app with the JC open on its artboard
  screen: () => paint(2400, 1380, (x, w, h) => {
    x.fillStyle = '#121212'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#1b1b1b'; x.fillRect(0, 0, w, 66); x.fillRect(0, 66, 96, h); x.fillRect(w - 450, 66, 450, h);
    x.fillStyle = '#2a2a2a'; for (let i = 0; i < 12; i++) { x.beginPath(); x.roundRect(27, 104 + i * 78, 42, 42, 8); x.fill(); }
    for (let i = 0; i < 14; i++) { x.fillStyle = i === 2 ? '#3a3020' : '#232323'; x.fillRect(w - 426, 104 + i * 60, 402, 48); x.fillStyle = '#5a5a5a'; x.fillRect(w - 400, 122 + i * 60, 120 + ((i * 37) % 140), 12); }
    x.fillStyle = '#e9c976'; x.fillRect(w - 414, 228, 15, 24);
    ['File', 'Edit', 'Object', 'Type', 'Select', 'Effect', 'View', 'Window'].forEach((m, i) => { x.fillStyle = '#9a9a9a'; x.font = '500 26px Archivo, Arial'; x.fillText(m, 420 + i * 110, 43); });
    x.fillStyle = '#0b0a08'; x.fillRect(225, 135, w - 780, h - 210);
    const cx = 225 + (w - 780) / 2, cy = 135 + (h - 210) / 2, s = 0.54;
    x.save(); x.translate(cx - 514 * s, cy - 495 * s); x.scale(s, s);
    x.strokeStyle = 'rgba(201,166,90,.45)'; x.lineWidth = 3 / s * 0.5;
    [[367, 550, 367], [367, 550, 220], [660.5, 623.5, 367], [660.5, 623.5, 220]].forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.stroke(); });
    x.beginPath(); [0, 148, 550, 697].forEach((y) => { x.moveTo(-300, y); x.lineTo(1330, y); }); [0, 367, 587, 734, 1028].forEach((v) => { x.moveTo(v, -260); x.lineTo(v, 1250); }); x.setLineDash([12, 14]); x.stroke(); x.setLineDash([]);
    x.fillStyle = goldFill(x, 0, 0, 1028, 0); x.fill(new Path2D(J)); x.fill(new Path2D(C));
    x.strokeStyle = '#5fa8ff'; x.lineWidth = 3 / s; x.strokeRect(-20, -20, 1068, 1031);
    x.fillStyle = '#ffffff'; [[-20, -20], [514, -20], [1048, -20], [-20, 495], [1048, 495], [-20, 1011], [514, 1011], [1048, 1011]].forEach(([a, b]) => x.fillRect(a - 9 / s, b - 9 / s, 18 / s, 18 / s));
    x.restore();
    x.fillStyle = '#8a8a8a'; x.font = '500 30px Archivo, Arial, sans-serif'; x.fillText('JC_monogram.ai  @ 100%', 126, 108);
  }),
};

/* ---------------- props ---------------- */
// a leaf as a smooth parametric surface: stalk at the origin, tip up +y; half-width w(v) along its length,
// folded along the midrib, cupped across and arched back toward the tip
function leafGeometry(w, { cup = 0.5, fold = 0.12, arch = 0.25, cols = 10, rows = 22 } = {}) {
  const g = new THREE.PlaneGeometry(1, 1, cols, rows), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, v = p.getY(i) + 0.5, hw = w(v), x = u * hw;
    p.setXYZ(i, x, v, x * x * cup - Math.abs(x) * fold - v * v * arch + Math.sin(v * 9 + u * 2) * 0.004);
    uv.setXY(i, u * 0.5 + 0.5, v);
  }
  g.computeVertexNormals();
  return g;
}
const LEAVES = {
  ovate: (v) => Math.sin(Math.PI * Math.pow(Math.max(v, 0.001), 0.75)) * 0.2 * (1 - 0.2 * v) + 0.004,
  heart: (v) => Math.sin(Math.PI * Math.pow(Math.max(v, 0.001), 0.55)) * 0.42 * (1 - 0.25 * v) + 0.01,
};
function leafMesh(kind, size, material, opts) { const g = leafGeometry(LEAVES[kind], opts); g.scale(size, size, size); return mesh(g, material, { receive: false }); }
const leafMaterial = (t) => new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.45, side: THREE.DoubleSide, sheen: 0.25, sheenColor: '#8fc28a', clearcoat: 0.25, clearcoatRoughness: 0.5 });
// a broad-leaf plant (rubber plant / calathea) in the gold cube: leaves on short stalks in a vase shape,
// each turned to face out and up, the inner ones tall, the outer ones arching over the rim
function broadPlant(rnd, { leaves = 22, height = 0.7, size = 0.36, pot = 0.15 }) {
  const g = new THREE.Group(), m = leafMaterial(tex.leaf('#0f2a16', '#2d5c33')), stemM = new THREE.MeshStandardMaterial({ color: '#23401f', roughness: 0.6 });
  const planter = rbox(pot, pot, pot, M.brushed(), 0.006, 4); planter.position.y = pot / 2; g.add(planter);
  g.add(at(box(pot * 0.9, 0.006, pot * 0.9, M.matte('#17110b')), 0, pot - 0.012, 0));
  const up = V(0, 1, 0);
  for (let i = 0; i < leaves; i++) {
    const k = i / leaves, a = i * 2.39996 + rnd() * 0.3;                       // golden-angle spiral
    const tilt = 0.25 + k * 0.95 + (rnd() - 0.5) * 0.2;                          // inner leaves upright, outer ones leaning out
    const out = V(Math.cos(a), 0, Math.sin(a));
    const base = V(out.x * (0.01 + k * 0.05), pot + 0.02 + (1 - k) * height * 0.45 + rnd() * 0.05, out.z * (0.01 + k * 0.05));
    g.add(tube([V(out.x * 0.01, pot - 0.01, out.z * 0.01), V(base.x * 0.6, (pot + base.y) / 2, base.z * 0.6), base], 0.004, stemM));
    const dirY = out.clone().multiplyScalar(Math.sin(tilt)).addScaledVector(up, Math.cos(tilt)).normalize();
    const xA = new THREE.Vector3().crossVectors(dirY, out).normalize(), zA = new THREE.Vector3().crossVectors(xA, dirY).normalize();
    const l = leafMesh('ovate', size * (0.7 + rnd() * 0.45) * (1 - k * 0.2), m, { cup: 0.7, fold: 0.12, arch: 0.12 + k * 0.25 });
    l.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA, dirY, zA)); l.position.copy(base); g.add(l);
  }
  return g;
}
// a trailing plant: vines falling from a small pot, small heart leaves along them (one instanced mesh)
function trailingPlant(rnd, { vines = 7, length = 0.55, leaves = 16 } = {}) {
  const g = new THREE.Group();
  const pot = mesh(turned([[0, 0], [0.05, 0], [0.058, 0.08], [0.062, 0.085], [0.058, 0.088], [0, 0.088]], 48, { smooth: false }), M.lacquer()); g.add(pot);
  g.add(at(mesh(new THREE.TorusGeometry(0.06, 0.003, 8, 48), M.gold()), 0, 0.086, 0)); g.children[1].rotation.x = Math.PI / 2;
  const stemM = new THREE.MeshStandardMaterial({ color: '#28462a', roughness: 0.6 });
  const leafG = leafGeometry(LEAVES.heart, { cup: 0.4, fold: 0.15, arch: 0.1, cols: 6, rows: 8 });
  const inst = new THREE.InstancedMesh(leafG, leafMaterial(tex.leaf('#173d1e', '#3b7340')), vines * leaves), d = new THREE.Object3D();
  let n = 0;
  for (let v = 0; v < vines; v++) {
    const a = (v / vines) * Math.PI * 2 + rnd() * 0.5, len = length * (0.5 + rnd() * 0.6);
    const pts = [V(Math.cos(a) * 0.03, 0.085, Math.sin(a) * 0.03), V(Math.cos(a) * 0.09, 0.07, Math.sin(a) * 0.09)];
    for (let k = 1; k <= 4; k++) pts.push(V(Math.cos(a) * (0.1 + k * 0.012) + (rnd() - 0.5) * 0.03, 0.06 - (k / 4) * len, Math.sin(a) * (0.1 + k * 0.012) + (rnd() - 0.5) * 0.03));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    g.add(mesh(new THREE.TubeGeometry(curve, 48, 0.0018, 5), stemM, { receive: false }));
    for (let k = 0; k < leaves; k++) {
      const t = 0.08 + (k / leaves) * 0.92, p = curve.getPointAt(t), s = 0.026 + rnd() * 0.016;
      d.position.copy(p); d.rotation.set(-0.6 + rnd() * 0.5, a + (k % 2 ? 1.2 : -1.2) + (rnd() - 0.5), (rnd() - 0.5) * 0.8); d.scale.setScalar(s); d.updateMatrix(); inst.setMatrixAt(n++, d.matrix);
    }
  }
  inst.count = n; inst.castShadow = true; g.add(inst);
  return g;
}
function poster(texture, w, h) {
  const g = new THREE.Group();
  g.add(rbox(w + 0.06, h + 0.06, 0.032, M.gold({ roughness: 0.28 }), 0.004));
  const mat = box(w + 0.024, h + 0.024, 0.004, M.matte('#0b0a09')); mat.position.z = 0.016; g.add(mat);
  const art = mesh(new THREE.PlaneGeometry(w - 0.016, h - 0.016), new THREE.MeshPhysicalMaterial({ map: texture, roughness: 0.42, metalness: 0.55 }), { cast: false }); art.position.z = 0.0185; g.add(art);
  const pane = mesh(new THREE.PlaneGeometry(w + 0.024, h + 0.024), M.glass(), { cast: false, receive: false }); pane.position.z = 0.023; g.add(pane);
  return g;
}
function figurine() { // the gold collectible bear on the shelf
  const g = new THREE.Group(), m = M.polished();
  g.add(at(rbox(0.1, 0.12, 0.072, m, 0.028, 6), 0, 0.14, 0));
  g.add(at(mesh(new THREE.SphereGeometry(0.06, 48, 32), m), 0, 0.262, 0));
  g.add(at(mesh(new THREE.SphereGeometry(0.023, 32, 20), m), -0.045, 0.312, 0), at(mesh(new THREE.SphereGeometry(0.023, 32, 20), m), 0.045, 0.312, 0));
  g.add(at(rbox(0.042, 0.09, 0.05, m, 0.016, 5), -0.028, 0.045, 0), at(rbox(0.042, 0.09, 0.05, m, 0.016, 5), 0.028, 0.045, 0));
  g.add(at(rbox(0.03, 0.09, 0.04, m, 0.013, 5), -0.068, 0.152, 0), at(rbox(0.03, 0.09, 0.04, m, 0.013, 5), 0.068, 0.152, 0));
  return g;
}
const BOOKS = {};
/** a hardcover: linen boards, a printed spine at +z, page block. w across the spine, h its thickness/height, d depth */
function book(w, h, d, title, cover = '#111111') {
  const g = new THREE.Group(), board = 0.004;
  const cm = BOOKS['c' + cover] ||= new THREE.MeshPhysicalMaterial({ color: cover, map: tex.linen(), roughness: 0.7, sheen: 0.25, sheenColor: '#4a4238' });
  const spineM = BOOKS['s' + title + cover] ||= new THREE.MeshPhysicalMaterial({ map: tex.spine(title, cover), roughness: 0.55, metalness: 0.15 });
  g.add(at(box(w, board, d + 0.006, cm), 0, -h / 2 + board / 2, 0.003), at(box(w, board, d + 0.006, cm), 0, h / 2 - board / 2, 0.003));
  const spine = mesh(new THREE.BoxGeometry(w, h, 0.006), [cm, cm, cm, cm, spineM, cm]); spine.position.z = d / 2 + 0.003; g.add(spine);
  const pm = BOOKS.pages ||= new THREE.MeshStandardMaterial({ map: tex.pages(), roughness: 0.9 }), pp = BOOKS.paper ||= M.paper('#d9cfbb');
  g.add(at(mesh(new THREE.BoxGeometry(w - 0.006, h - board * 2, d - 0.004), [pm, pm, pp, pp, pm, pm]), 0, 0, -0.002));
  g.traverse((o) => { o.castShadow = o.receiveShadow = true; });
  return g;
}

/** A surface swept along a curve: radius(t, angle) → [rx, ry] in the curve's frame. Caps close both ends. */
function loft(curve, radius, { segments = 64, radial = 32, up = V(0, 1, 0), caps = true } = {}) {
  const pos = [], idx = [];
  const T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), prevN = up.clone();
  for (let i = 0; i <= segments; i++) {
    const t = i / segments, P = curve.getPointAt(t);
    curve.getTangentAt(t, T);
    B.crossVectors(T, prevN).normalize(); if (B.lengthSq() < 1e-6) B.set(1, 0, 0);
    N.crossVectors(B, T).normalize(); prevN.copy(N); // a frame carried along the curve, so the section never flips
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2, [rx, ry] = radius(t, a);
      pos.push(P.x + B.x * Math.cos(a) * rx + N.x * Math.sin(a) * ry, P.y + B.y * Math.cos(a) * rx + N.y * Math.sin(a) * ry, P.z + B.z * Math.cos(a) * rx + N.z * Math.sin(a) * ry);
    }
  }
  const row = radial + 1;
  for (let i = 0; i < segments; i++) for (let j = 0; j < radial; j++) { const a = i * row + j; idx.push(a, a + row, a + 1, a + 1, a + row, a + row + 1); }
  if (caps) for (const [i, flip] of [[0, true], [segments, false]]) {
    const c = pos.length / 3, P = curve.getPointAt(i / segments); pos.push(P.x, P.y, P.z);
    for (let j = 0; j < radial; j++) { const a = i * row + j; flip ? idx.push(c, a + 1, a) : idx.push(c, a, a + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* ---------------- static batching ---------------- */
// The room is hundreds of small meshes and is drawn up to four times a frame (view, reflection, occlusion, depth).
// Everything that never moves is merged, per look-alike material, into one mesh each. Meshes under `keep`, and any
// whose material is animated (`live`), are left as they are; merged meshes with children are hidden on a spare layer.
const texKey = (t) => (t ? `${t.source.uuid}:${t.repeat.x},${t.repeat.y}` : '-');
const matKey = (m) => [m.type, m.color?.getHexString(), m.emissive?.getHexString(), m.emissiveIntensity, m.roughness, m.metalness, m.clearcoat, m.clearcoatRoughness, m.sheen, m.envMapIntensity, m.side, m.transparent, m.opacity, m.depthWrite, m.vertexColors,
  texKey(m.map), texKey(m.normalMap), m.normalScale?.x, texKey(m.roughnessMap), texKey(m.emissiveMap), texKey(m.alphaMap)].join('|');
function pieces(o) {
  const g = o.geometry;
  if (!Array.isArray(o.material)) return [[g, o.material]];
  return g.groups.map((grp) => {
    const sub = g.clone(); sub.clearGroups();
    if (g.index) sub.setIndex(Array.from(g.index.array.slice(grp.start, grp.start + grp.count)));
    else sub.setDrawRange(grp.start, grp.count);
    return [sub, o.material[grp.materialIndex]];
  });
}
async function batchStatic(scene, keep, live) {
  let slice = performance.now();
  scene.updateMatrixWorld(true);
  const buckets = new Map(), done = [];
  scene.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.matrixWorld.determinant() <= 0) return;
    for (let p = o; p; p = p.parent) if (keep.has(p)) return;
    const parts = pieces(o);
    if (parts.some(([g, m]) => live.has(m) || g.drawRange.count !== Infinity || !g.attributes.position)) return;
    for (const [g0, m] of parts) {
      const g = g0.clone();
      for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      g.morphAttributes = {}; g.applyMatrix4(o.matrixWorld);
      const k = matKey(m) + `|${o.castShadow}|${o.receiveShadow}`;
      if (!buckets.has(k)) buckets.set(k, { m, cast: o.castShadow, receive: o.receiveShadow, geos: [] });
      buckets.get(k).geos.push(g);
    }
    done.push(o);
  });
  for (const o of done) { if (o.children.length) o.layers.set(31); else o.removeFromParent(); }
  for (const { m, cast, receive, geos } of buckets.values()) {
    const indexed = geos.every((g) => g.index);
    const merged = mergeGeometries(indexed ? geos : geos.map((g) => (g.index ? g.toNonIndexed() : g)), false);
    if (!merged) continue;
    const x = new THREE.Mesh(merged, m); x.castShadow = cast; x.receiveShadow = receive; x.matrixAutoUpdate = false; scene.add(x);
    if (performance.now() - slice > 30) { await new Promise((r) => setTimeout(r, 0)); slice = performance.now(); }
  }
}

// the desk's reflections: the room drawn again from below the desk top, softened, and added to the lit surface
const DeskReflect = {
  name: 'DeskReflect',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, strength: { value: 0.45 }, blur: { value: 0.002 } },
  vertexShader: /* glsl */`uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vView; varying vec3 vNormal;
    #include <common>
    #include <logdepthbuf_pars_vertex>
    void main() { vUv = textureMatrix * vec4(position, 1.0); vec4 mv = modelViewMatrix * vec4(position, 1.0); vView = -mv.xyz; vNormal = normalMatrix * vec3(0.0, 0.0, 1.0); gl_Position = projectionMatrix * mv;
    #include <logdepthbuf_vertex>
    }`,
  fragmentShader: /* glsl */`uniform sampler2D tDiffuse; uniform float strength; uniform float blur; varying vec4 vUv; varying vec3 vView; varying vec3 vNormal;
    #include <logdepthbuf_pars_fragment>
    void main() {
      #include <logdepthbuf_fragment>
      vec2 uv = vUv.xy / vUv.w; vec3 c = vec3(0.0); float t = 0.0;
      for (int i = -3; i <= 3; i++) for (int j = -3; j <= 3; j++) { float w = exp(-0.25 * float(i * i + j * j)); c += texture2D(tDiffuse, uv + vec2(float(i), float(j)) * blur).rgb * w; t += w; }
      float f = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vView)), 0.0, 1.0), 3.0);   // stronger toward grazing
      gl_FragColor = vec4(c / t * strength * (0.18 + 0.82 * f), 1.0);
    }`,
};

/** progress(fraction, note) reports how far the room is built (0 → 1), for the splash. */
export async function createOffice({ canvas, small = false, hd = false, progress = () => {} }) {
  if (document.fonts?.load) await Promise.race([Promise.all([document.fonts.load('600 60px Archivo'), document.fonts.load('500 40px Archivo'), document.fonts.load('400 40px "Bebas Neue"')]), new Promise((r) => setTimeout(r, 1200))]).catch(() => {});
  // the room is built in slices of ~30 ms, so scrolling and the intro stay smooth while it's made
  await new Promise((r) => setTimeout(r, 0)); // let the hero's setup finish its frame first
  let slice = performance.now();
  const breathe = async () => { if (performance.now() - slice > 30) { await new Promise((r) => setTimeout(r, 0)); slice = performance.now(); } };
  const low = gpuTier() === 'low';
  const rich = !small && !low; // discrete desktop GPUs add the desk reflections (dropped again if the GPU turns out slow)
  const stage = createStage({ canvas, background: '#050404', fov: 36, bloom: true, dof: false, shadows: true, msaa: hd ? 4 : low ? 0 : 2, dprMax: hd ? 1 : small ? 1.25 : low ? 1 : 1.25, dprMin: 0.75, pointer: false });
  if (!stage.ok) return null;
  const { scene, rig, look, renderer, composer, camera } = stage;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // nothing that casts a shadow ever moves: the shadow maps are drawn once
  stage.studio({ ambient: '#070605', intensity: 0.4, lights: [
    { pos: [-4, 5, 4], size: [5, 4], intensity: 5, color: '#ffe3b5' },
    { pos: [4, 3, -4], size: [2, 8], intensity: 8, color: '#ffd596' },
    { pos: [0, 6, 2], size: [6, 3], intensity: 3, color: '#fff0d6' },
  ] });
  Object.assign(look, { bloom: 0.18, bloomThreshold: 0.9, vignette: 0.55, grain: 0.03, contrast: 1.1, temperature: 0.14, lift: 0.004, fadeColor: { r: 0.03, g: 0.025, b: 0.02 } });
  scene.fog = new THREE.FogExp2('#050404', 0.04);
  const rnd = seeded(21);
  const lights = []; const glows = [];
  const L = (l, full) => { l.intensity = 0; lights.push([l, full]); scene.add(l); return l; };
  const shadowSize = small ? 1024 : 2048;
  const top = 0.78; // the desk top

  /* ---------- the room: matte charcoal walls, a dark floor, an enclosed studio ---------- */
  const wallM = new THREE.MeshStandardMaterial({ map: tex.plaster(), roughness: 0.96, normalMap: nmap('plaster', 256, 4, 40, 1.2, 4), normalScale: new THREE.Vector2(0.35, 0.35) });
  const floor = mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshPhysicalMaterial({ map: tex.floor(), roughness: 0.5, roughnessMap: roughnessMap(noiseField(256, 13, { octaves: 4, scale: 8 }), 0.35, 0.7), clearcoat: 0.25, clearcoatRoughness: 0.4 }), { cast: false }); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  scene.add(at(mesh(new THREE.PlaneGeometry(10, 4), wallM, { cast: false }), 0, 2, -2.4));
  const leftW = mesh(new THREE.PlaneGeometry(8, 4), wallM, { cast: false }); leftW.rotation.y = Math.PI / 2; scene.add(at(leftW, -2.6, 2, 0.8));
  const rightW = mesh(new THREE.PlaneGeometry(8, 4), wallM, { cast: false }); rightW.rotation.y = -Math.PI / 2; scene.add(at(rightW, 2.8, 2, 0.8));
  const ceil = mesh(new THREE.PlaneGeometry(10, 10), M.matte('#080707'), { cast: false }); ceil.rotation.x = Math.PI / 2; ceil.position.y = 3.2; scene.add(ceil);
  scene.add(at(box(10, 0.08, 0.02, M.satin('#0c0b0b')), 0, 0.04, -2.39));

  /* ---------- the sideboard along the back wall, under the art ---------- */
  const sbM = M.lacquer({ color: '#0c0b0a', roughness: 0.38 });
  scene.add(at(rbox(3.7, 0.9, 0.42, sbM, 0.01, 4), 0.1, 0.47, -2.18));
  scene.add(at(box(3.7, 0.008, 0.008, M.gold()), 0.1, 0.92, -1.966));
  for (let i = 0; i < 6; i++) { const x = -1.75 + 0.31 + i * 0.617; scene.add(at(box(0.004, 0.8, 0.004, M.matte('#050505')), x + 0.3, 0.47, -1.968)); scene.add(at(rbox(0.012, 0.16, 0.02, M.brushed(), 0.004), x + 0.26, 0.55, -1.955)); }
  // on top: books standing under the shelves, gold boxes and a lying stack at the right
  for (let x = -0.43, i = 0; x < -0.18; i++) { const bw = 0.03 + rnd() * 0.03, bh = 0.22 + rnd() * 0.08; const b = book(bw, bh, 0.2, '', i % 3 ? '#121212' : '#18140f'); b.position.set(x + bw / 2, 0.92 + bh / 2, -2.2); scene.add(b); x += bw + 0.004; }
  [[1.25, 0.12, 0.05], [1.42, 0.09, 0.07], [1.56, 0.14, 0.04]].forEach(([x, w, h]) => scene.add(at(rbox(w, h, 0.09, M.brushed(), 0.004), x, 0.92 + h / 2, -2.15)));
  for (let k = 0; k < 3; k++) { const b = book(0.26 - k * 0.02, 0.03, 0.2, '', '#141414'); b.position.set(1.78, 0.935 + k * 0.03, -2.16); b.rotation.y = (rnd() - 0.5) * 0.3; scene.add(b); }

  progress(0.14, 'Setting the lights'); await breathe();
  /* ---------- shelves at the left: black boards, gold edges, warm LED strips underneath ---------- */
  const shelf = { x0: -1.78, x1: -0.44, z: -2.24 }, sw = shelf.x1 - shelf.x0, scx = (shelf.x0 + shelf.x1) / 2;
  const boardM = M.lacquer({ color: '#0d0c0b', roughness: 0.42 });
  const shelves = [1.5, 1.98, 2.46], cards = [];
  // the LED strips' wash on the wall below each shelf, painted rather than computed: bright under the strip, fading down
  const ledGlow = paint(64, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(0.12, 'rgba(255,255,255,0.45)'); g.addColorStop(0.5, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); const s = x.createLinearGradient(0, 0, w, 0); s.addColorStop(0, 'rgba(0,0,0,0.6)'); s.addColorStop(0.12, 'rgba(0,0,0,0)'); s.addColorStop(0.88, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,0.6)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = s; x.fillRect(0, 0, w, h); });
  { const pl = L(new THREE.PointLight('#ffc070', 0, 2.2, 2), 1.5); pl.position.set(scx, 2.0, shelf.z + 0.4); }
  shelves.forEach((y, si) => {
    scene.add(at(rbox(sw, 0.035, 0.3, boardM, 0.005), scx, y, shelf.z));
    scene.add(at(box(sw, 0.006, 0.004, M.gold()), scx, y + 0.0, shelf.z + 0.152));
    const strip = at(box(sw - 0.06, 0.006, 0.012, M.glow('#ffc66e', 0)), scx, y - 0.021, shelf.z + 0.11); strip.castShadow = false; glows.push([strip.material, 5]); scene.add(strip);
    const card = mesh(new THREE.PlaneGeometry(sw - 0.04, 0.44), new THREE.MeshBasicMaterial({ map: ledGlow, color: '#ffb25a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }), { cast: false, receive: false });
    card.position.set(scx, y - 0.24, -2.392); cards.push(card.material); scene.add(card);
    let x = shelf.x0 + 0.04;
    while (x < shelf.x1 - 0.05) {
      if (si === 0 && x > shelf.x0 + 0.2 && x < shelf.x0 + 0.45) { const f = figurine(); f.position.set(shelf.x0 + 0.34, y + 0.018, shelf.z); f.rotation.y = 0.35; f.scale.setScalar(1.05); scene.add(f); x = shelf.x0 + 0.5; continue; }
      if (si === 0 && x > shelf.x0 + 0.75 && x < shelf.x0 + 1.0) { const vase = mesh(turned([[0, 0], [0.045, 0], [0.06, 0.05], [0.055, 0.12], [0.028, 0.19], [0.032, 0.23], [0.028, 0.235]], 64), M.polished()); vase.position.set(shelf.x0 + 0.9, y + 0.018, shelf.z); scene.add(vase); x = shelf.x0 + 1.02; continue; }
      if (si === 1 && x > shelf.x0 + 0.5 && x < shelf.x0 + 0.8) { const tp = trailingPlant(rnd, { vines: 8, length: 0.5 }); tp.position.set(shelf.x0 + 0.65, y + 0.018, shelf.z + 0.02); scene.add(tp); x = shelf.x0 + 0.84; continue; }
      if (si === 2 && x > shelf.x0 + 0.15 && x < shelf.x0 + 0.45) { const tp = trailingPlant(rnd, { vines: 9, length: 0.62 }); tp.position.set(shelf.x0 + 0.3, y + 0.018, shelf.z + 0.02); scene.add(tp); x = shelf.x0 + 0.48; continue; }
      if (si === 1 && x > shelf.x0 + 1.05 && x < shelf.x0 + 1.2) { for (let k = 0; k < 4; k++) { const b = book(0.22 - k * 0.012, 0.032, 0.18, '', '#121212'); b.position.set(shelf.x0 + 1.17, y + 0.034 + k * 0.032, shelf.z); b.rotation.y = (rnd() - 0.5) * 0.2; scene.add(b); } x = shelf.x0 + 1.3; continue; }
      const bw = 0.028 + rnd() * 0.032, bh = 0.2 + rnd() * 0.1, lean = rnd() < 0.12 ? 0.16 : 0;
      const b = book(bw, bh, 0.22, '', rnd() < 0.25 ? '#1a150e' : '#111111'); b.position.set(x + bw / 2, y + 0.018 + bh / 2, shelf.z - 0.02);
      if (lean) { b.rotation.z = -lean; b.position.x += 0.02; }
      scene.add(b); x += bw + 0.003;
    }
  });
  scene.add(at(box(0.012, 1.3, 0.3, M.gold()), shelf.x0 - 0.006, 1.95, shelf.z), at(box(0.012, 1.3, 0.3, M.gold()), shelf.x1 + 0.006, 1.95, shelf.z));

  progress(0.22, 'Stocking the shelves'); await breathe();
  /* ---------- the wall: three gold-framed artworks, the typography poster, the mood board ---------- */
  [[tex.goodDesign(), -0.19, 2.05, 0.46, 0.77], [tex.arches(), 0.32, 2.05, 0.46, 0.77], [tex.moon(), 0.85, 2.05, 0.46, 0.77], [tex.star(), 1.45, 2.16, 0.56, 0.75]].forEach(([t, x, y, w, h]) => {
    const p = poster(t, w, h); p.position.set(x, y, -2.37); scene.add(p);
  });
  [0.06, 1.15].forEach((x) => { const s = L(new THREE.SpotLight('#ffd49a', 0, 4, 0.6, 0.8, 1.6), 3.2); s.position.set(x, 3.1, -1.3); s.target.position.set(x, 2.0, -2.4); scene.add(s.target); });
  const board = new THREE.Group(), wire = M.gold({ roughness: 0.3 });
  for (let i = 0; i <= 7; i++) board.add(at(mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.56, 8), wire), -0.31 + i * 0.0886, 0, 0));
  for (let i = 0; i <= 6; i++) { const r = mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.62, 8), wire); r.rotation.z = Math.PI / 2; r.position.set(0, -0.28 + i * 0.0933, 0); board.add(r); }
  [[tex.aa(), -0.17, 0.02, 0.17, 0.17], [tex.photo(2), 0.03, 0.1, 0.14, 0.175], [tex.swatch(), 0.18, -0.06, 0.13, 0.17], [tex.card(1), -0.03, -0.16, 0.09, 0.11], [tex.card(2), 0.2, 0.17, 0.08, 0.1]].forEach(([t, x, y, w, h]) => {
    const c = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, side: THREE.DoubleSide }), { cast: false }); c.position.set(x, y, 0.008); c.rotation.z = (rnd() - 0.5) * 0.06; board.add(c);
    board.add(at(rbox(0.02, 0.03, 0.008, M.polished(), 0.003), x, y + h / 2, 0.014));
  });
  board.position.set(1.47, 1.45, -2.36); scene.add(board);

  progress(0.28, 'Hanging the prints'); await breathe();
  /* ---------- the desk: polished black with controlled reflections, black panel ends, a gold inlay ---------- */
  const deskD = 1.32, deskZ = -0.67;
  const deskM = new THREE.MeshPhysicalMaterial({ color: '#080807', roughness: 0.2, roughnessMap: roughnessMap(noiseField(256, 27, { octaves: 4, scale: 6 }), 0.55, 1), metalness: 0.1, clearcoat: 0.7, clearcoatRoughness: 0.12 });
  const deskTop = rbox(3.0, 0.05, deskD, deskM, 0.008, 4); deskTop.position.set(0, top - 0.025, deskZ); scene.add(deskTop);
  scene.add(at(box(3.0, 0.006, 0.004, M.gold()), 0, top - 0.03, deskZ + deskD / 2 + 0.001));
  for (const sx of [-1.47, 1.47]) scene.add(at(rbox(0.05, top - 0.05, deskD - 0.06, M.lacquer(), 0.006), sx, (top - 0.05) / 2, deskZ));
  scene.add(at(rbox(2.9, top - 0.09, 0.03, M.lacquer({ roughness: 0.36 }), 0.006), 0, (top - 0.05) / 2 + 0.02, deskZ + deskD / 2 - 0.05));
  scene.add(at(box(2.9, 0.004, 0.004, M.gold()), 0, 0.09, deskZ + deskD / 2 - 0.034));
  let reflector = null;
  if (rich) {
    reflector = new Reflector(new THREE.PlaneGeometry(2.96, deskD - 0.04), { shader: DeskReflect, textureWidth: hd ? 2048 : 640, textureHeight: hd ? 1152 : 360, clipBias: 0.0005, multisample: 0 });
    Object.assign(reflector.material, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    reflector.rotation.x = -Math.PI / 2; reflector.position.set(0, top + 0.0006, deskZ); reflector.renderOrder = 1; scene.add(reflector);
  }

  /* ---------- the still life at the front left: four books, spines out; the gold skull on a black block ---------- */
  ['Graphic Design', 'Branding', 'Typography', 'Visual Identity'].reverse().forEach((title, i) => {
    const b = book(0.34 - i * 0.006, 0.042, 0.25, title); b.position.set(-0.3 + (rnd() - 0.5) * 0.02, top + 0.021 + i * 0.042, -0.4); b.rotation.y = 0.24 + (rnd() - 0.5) * 0.06; scene.add(b);
  });
  const block = rbox(0.28, 0.1, 0.24, M.lacquer({ roughness: 0.22 }), 0.004); block.position.set(-0.66, top + 0.05, -0.86); block.rotation.y = 0.3; scene.add(block);
  scene.add(at(box(0.282, 0.004, 0.004, M.gold()), -0.66, top + 0.094, -0.86).rotateY(0.3).translateZ(0.12));
  const skull = await createSkull(new THREE.MeshPhysicalMaterial({ color: '#f3c87e', metalness: 1, roughness: 0.22, envMapIntensity: 1.5 }), { resolution: hd ? 144 : small ? 84 : 112, size: 0.13 });
  skull.position.set(-0.66, top + 0.1 - skull.userData.base, -0.86); skull.rotation.y = 0.7; scene.add(skull);

  progress(0.5, 'Casting the gold skull'); await breathe();
  /* ---------- the monitor: a large black widescreen, turned toward the chair, on a slab stand ---------- */
  const mon = new THREE.Group(), alu = M.satin('#151417'), MW = 0.74, MH = 0.43, MY = 0.14 + MH / 2;
  mon.add(at(rbox(MW, MH, 0.016, M.satin('#0a0a0b'), 0.006, 5), 0, MY, 0));                                 // the bezel and panel
  mon.add(at(rbox(MW - 0.04, MH - 0.05, 0.026, M.lacquer({ color: '#0c0c0d', roughness: 0.34 }), 0.012, 5), 0, MY, 0.017)); // the back shell
  for (let i = 0; i < 7; i++) mon.add(at(box(0.36, 0.003, 0.002, M.matte('#050505')), 0, MY + 0.15 + i * 0.006, 0.031));
  mon.add(at(rbox(0.3, 0.012, 0.21, alu, 0.006, 5), 0, 0.006, 0.07));                                       // base plate
  const column = rbox(0.12, 0.33, 0.022, alu, 0.006, 5); column.position.set(0, 0.17, 0.1); column.rotation.x = -0.12; mon.add(column);
  mon.add(at(rbox(0.13, 0.06, 0.05, alu, 0.008, 4), 0, MY - 0.06, 0.05));                                     // hinge
  const hole = mesh(new THREE.TorusGeometry(0.022, 0.004, 12, 40), M.gold()); hole.position.set(0, 0.085, 0.113); hole.rotation.x = -0.12; mon.add(hole);
  mon.add(at(mesh(new THREE.CircleGeometry(0.02, 32), M.matte('#020202')), 0, 0.085, 0.1135));
  mon.add(tube([V(0.05, MY - 0.1, 0.034), V(0.03, 0.2, 0.09), V(0.0, 0.085, 0.112), V(-0.02, 0.012, 0.15), V(-0.2, 0.006, 0.18), V(-0.38, 0.006, 0.12)], 0.0042, M.matte('#070707')));
  const screenTex = tex.screen();
  const screenM = new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveMap: screenTex, emissiveIntensity: 0, roughness: 0.9, metalness: 0 });
  const screen = mesh(new THREE.PlaneGeometry(MW - 0.016, MH - 0.016), screenM, { cast: false }); screen.position.set(0, MY, -0.0085); screen.rotation.y = Math.PI; mon.add(screen);
  const emblemG = monogramGeometry({ height: 0.12, depth: 0.003, bevel: 0.0012, curveSegments: 32, offsetJ: 0 });
  const emblem = new THREE.Group(); const emblemM = M.brushed(); emblemM.emissive.set('#8a6424'); emblemM.emissiveIntensity = 0.55; // catches the lamp from behind the screen
  emblem.add(mesh(emblemG.j, emblemM), mesh(emblemG.c, emblemM)); emblem.position.set(0, MY + 0.055, 0.0305); mon.add(emblem);
  mon.position.set(-0.31, top, -0.72); mon.rotation.y = -0.6; scene.add(mon);
  mon.updateMatrixWorld();
  const S = new THREE.Vector3(); screen.getWorldPosition(S);
  const N = V(0, 0, 1).applyQuaternion(screen.getWorldQuaternion(new THREE.Quaternion())).normalize(); // the screen faces the chair
  const side = V(0, 1, 0).cross(N).normalize(); // along the screen, toward the monitor's far end
  const screenLight = L(new THREE.PointLight('#ffe9c4', 0, 1.6, 2), 1.1); screenLight.position.copy(S).addScaledVector(N, 0.25);
  const cursor = mesh(new THREE.PlaneGeometry(0.006, 0.009), M.glow('#fff1c2', 0.7), { cast: false }); scene.add(cursor);
  cursor.quaternion.copy(screen.getWorldQuaternion(new THREE.Quaternion()));
  cursor.position.copy(S).addScaledVector(side, 0.12).add(V(0, 0.04, 0)).addScaledVector(N, 0.001);

  await breathe();
  /* ---------- keyboard, mouse, the pen tablet in front, the tablet on its stand at the right ---------- */
  const kb = new THREE.Group(), keyM = M.satin('#0e0d0f');
  kb.add(at(rbox(0.43, 0.011, 0.135, M.satin('#111013'), 0.004, 4), 0, 0.0055, 0));
  const keyG = new RoundedBoxGeometry(0.0168, 0.006, 0.0168, 2, 0.0025), keys = new THREE.InstancedMesh(keyG, keyM, 80), dm = new THREE.Object3D();
  let k = 0;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) { if (r === 4 && c > 3 && c < 11) continue; dm.position.set(-0.196 + c * 0.028 + (r % 2) * 0.006, 0.013, -0.052 + r * 0.026); dm.updateMatrix(); keys.setMatrixAt(k++, dm.matrix); }
  keys.count = k; keys.castShadow = true; kb.add(keys);
  kb.add(at(rbox(0.19, 0.006, 0.0168, keyM, 0.0025, 2), 0, 0.013, -0.052 + 4 * 0.026));
  kb.add(at(rbox(0.0168, 0.0062, 0.0168, M.gold(), 0.0025, 2), 0.196, 0.0132, -0.052));
  kb.position.set(-0.04, top, -0.92); kb.rotation.y = 2.75; scene.add(kb);
  const mouse = new THREE.Group();
  const shell = mesh(new THREE.SphereGeometry(0.03, 48, 32), M.lacquer()); shell.scale.set(1, 0.5, 1.75); shell.position.y = 0.012; mouse.add(shell);
  const wheel = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.006, 20), M.gold()); wheel.rotation.z = Math.PI / 2; wheel.position.set(0, 0.028, 0.03); mouse.add(wheel);
  mouse.position.set(0.4, top + 0.002, -0.9); mouse.rotation.y = -0.2; scene.add(mouse);
  const pad = new THREE.Group(); pad.add(rbox(0.42, 0.009, 0.27, new THREE.MeshPhysicalMaterial({ color: '#080808', roughness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.2, envMapIntensity: 0.1 }), 0.008, 4));
  pad.add(at(mesh(new THREE.PlaneGeometry(0.33, 0.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex.darkGlass(660, 400) }), { cast: false }), 0.03, 0.0047, 0)); pad.add(at(box(0.004, 0.0008, 0.2, M.gold()), -0.155, 0.005, 0));
  for (let i = 0; i < 4; i++) pad.add(at(rbox(0.022, 0.003, 0.012, M.satin('#1a191b'), 0.002), -0.18, 0.006, -0.07 + i * 0.045));
  pad.position.set(0.04, top, -0.6); pad.rotation.y = 0.06; scene.add(pad);
  const stylus = new THREE.Group(); stylus.add(mesh(new THREE.CylinderGeometry(0.0052, 0.0044, 0.155, 20), M.lacquer())); stylus.add(at(mesh(new THREE.ConeGeometry(0.0044, 0.016, 20), M.gold()), 0, -0.0855, 0)); stylus.children[1].rotation.x = Math.PI; stylus.add(at(mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.012, 20), M.gold()), 0, 0.06, 0));
  stylus.rotation.set(Math.PI / 2, 0, 1.1); stylus.position.set(0.16, top + 0.016, -0.56); scene.add(stylus);
  const tab = new THREE.Group();
  tab.add(at(rbox(0.36, 0.25, 0.009, M.lacquer({ color: '#070707', roughness: 0.2, envMapIntensity: 0.2 }), 0.012, 5), 0, 0.15, 0));
  tab.add(at(mesh(new THREE.PlaneGeometry(0.34, 0.23), new THREE.MeshBasicMaterial({ map: tex.darkGlass(1024, 720, true) }), { cast: false, receive: false }), 0, 0.15, 0.0047));
  tab.add(at(rbox(0.364, 0.004, 0.011, M.gold(), 0.002), 0, 0.15 - 0.126, 0), at(rbox(0.004, 0.254, 0.011, M.gold(), 0.002), 0.182, 0.15, 0));
  tab.add(rod(V(-0.11, 0.0, -0.1), V(-0.11, 0.12, -0.012), 0.005, M.gold()), rod(V(0.11, 0.0, -0.1), V(0.11, 0.12, -0.012), 0.005, M.gold()), at(rbox(0.28, 0.008, 0.12, M.gold(), 0.003), 0, 0.004, -0.06), at(rbox(0.3, 0.012, 0.03, M.lacquer(), 0.004), 0, 0.03, 0.012));
  tab.rotation.set(-0.36, -0.5, 0, 'YXZ'); tab.position.set(0.7, top, -0.37); scene.add(tab);

  progress(0.56, 'Waking the monitor'); await breathe();
  /* ---------- the mug (gold pens and pencils in it), a gold block, a pen cup, the plant in its gold cube ---------- */
  const mug = new THREE.Group();
  mug.add(mesh(turned([[0, 0], [0.05, 0], [0.053, 0.006], [0.056, 0.115], [0.054, 0.122], [0.05, 0.12], [0.047, 0.012], [0, 0.012]], 96, { smooth: false }), M.lacquer({ side: THREE.DoubleSide, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 })));
  const sleeve = mesh(new THREE.CylinderGeometry(0.0563, 0.0533, 0.1, 96, 1, true), new THREE.MeshPhysicalMaterial({ map: tex.mug(), roughness: 0.14, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 })); sleeve.position.y = 0.062; mug.add(sleeve);
  const rimG = mesh(new THREE.TorusGeometry(0.0545, 0.0022, 12, 96), M.polished()); rimG.rotation.x = Math.PI / 2; rimG.position.y = 0.121; mug.add(rimG);
  const baseG = mesh(new THREE.TorusGeometry(0.0515, 0.002, 12, 96), M.polished()); baseG.rotation.x = Math.PI / 2; baseG.position.y = 0.006; mug.add(baseG);
  mug.add(tube([V(0.054, 0.098, 0), V(0.086, 0.094, 0), V(0.092, 0.06, 0), V(0.084, 0.03, 0), V(0.054, 0.028, 0)], 0.0072, M.lacquer({ roughness: 0.12 })));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.28 + rnd() * 0.5, r = 0.012 + rnd() * 0.018, pen = new THREE.Group(), len = 0.16 + rnd() * 0.05, pencil = i % 3 === 2;
    if (pencil) { pen.add(mesh(new THREE.CylinderGeometry(0.0042, 0.0042, len, 6), M.gold({ roughness: 0.3 }))); pen.add(at(mesh(new THREE.ConeGeometry(0.0042, 0.018, 6), M.paper('#d8c6a0')), 0, len / 2 + 0.009, 0)); }
    else { pen.add(mesh(new THREE.CylinderGeometry(0.0046, 0.0046, len, 20), i % 2 ? M.polished() : M.lacquer())); pen.add(at(mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.022, 20), M.polished()), 0, len / 2 - 0.011, 0)); pen.add(at(box(0.0018, 0.04, 0.003, M.polished()), 0.0052, len / 2 - 0.03, 0)); }
    pen.position.set(Math.cos(a) * r, 0.02 + len / 2, Math.sin(a) * r); pen.rotation.set((rnd() - 0.5) * 0.4, rnd() * 6, (rnd() - 0.5) * 0.4); mug.add(pen);
  }
  // turn the printed words to face the camera, the handle to the left
  mug.position.set(0.33, top, -0.3); mug.rotation.y = -0.15 - Math.PI; mug.traverse((o) => { o.castShadow = true; o.receiveShadow = true; }); scene.add(mug);
  scene.add(at(rbox(0.085, 0.028, 0.055, M.brushed(), 0.004), 0.49, top + 0.014, -0.2));
  const cup = new THREE.Group(); cup.add(mesh(turned([[0, 0], [0.034, 0], [0.036, 0.004], [0.036, 0.1], [0.033, 0.1], [0.033, 0.01], [0, 0.01]], 64, { smooth: false }), M.lacquer({ side: THREE.DoubleSide })));
  cup.add(at(mesh(new THREE.TorusGeometry(0.0345, 0.0018, 10, 64), M.polished()), 0, 0.1, 0)); cup.children[1].rotation.x = Math.PI / 2;
  for (let i = 0; i < 5; i++) { const p = mesh(new THREE.CylinderGeometry(0.0038, 0.0038, 0.17, 6), M.gold({ roughness: 0.3 })); p.position.set((rnd() - 0.5) * 0.03, 0.09, (rnd() - 0.5) * 0.03); p.rotation.set((rnd() - 0.5) * 0.3, 0, (rnd() - 0.5) * 0.3); cup.add(p); }
  cup.position.set(0.98, top, -0.95); scene.add(cup);
  const deskPlant = broadPlant(rnd, { leaves: 14, height: 0.75, size: 0.34 }); deskPlant.position.set(1.02, top, -0.95); scene.add(deskPlant);

  progress(0.6, 'Filling the pen cup'); await breathe();
  /* ---------- the lamp: a turned base, a post, a boom, a black dome shade lit gold inside ---------- */
  const lamp = new THREE.Group(), lampM = M.lacquer();
  lamp.add(mesh(turned([[0, 0], [0.105, 0], [0.11, 0.008], [0.106, 0.022], [0.066, 0.03], [0.022, 0.034], [0, 0.034]], 72), lampM));
  lamp.add(rod(V(0, 0.03, 0), V(0, 0.9, 0), 0.008, lampM));
  lamp.add(at(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 24), M.gold()), 0, 0.05, 0), at(mesh(new THREE.SphereGeometry(0.016, 24, 16), M.gold()), 0, 0.9, 0));
  const shadeAt = V(0.86, 0.72, -0.02);
  lamp.add(rod(V(-0.14, 0.9, 0), V(shadeAt.x, 0.9, shadeAt.z), 0.0065, lampM));
  lamp.add(at(mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.07, 24), M.gold()), -0.16, 0.9, 0)); lamp.children[lamp.children.length - 1].rotation.z = Math.PI / 2;
  lamp.add(rod(V(shadeAt.x, 0.9, shadeAt.z), V(shadeAt.x, shadeAt.y + 0.15, shadeAt.z), 0.005, M.gold()));
  const shadeGeo = turned([[0.165, 0], [0.163, 0.01], [0.155, 0.045], [0.135, 0.088], [0.1, 0.122], [0.055, 0.143], [0.014, 0.152]], 96);
  const shade = mesh(shadeGeo, new THREE.MeshPhysicalMaterial({ color: '#0a0a0a', roughness: 0.5, metalness: 0.3, clearcoat: 0.3, clearcoatRoughness: 0.4, side: THREE.DoubleSide })); shade.position.copy(shadeAt); lamp.add(shade);
  const inner = mesh(shadeGeo.clone().scale(0.975, 0.975, 0.975), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffcf86', emissiveIntensity: 0, side: THREE.BackSide })); inner.position.copy(shadeAt); lamp.add(inner);
  const lip = mesh(new THREE.TorusGeometry(0.165, 0.0035, 12, 96), M.polished()); lip.rotation.x = Math.PI / 2; shade.add(lip);
  const bulb = mesh(new THREE.SphereGeometry(0.034, 32, 20), M.glow('#fff1cf', 0)); bulb.position.set(0, 0.06, 0); shade.add(bulb); glows.push([bulb.material, 3]);
  lamp.position.set(-1.2, top, -1.22); scene.add(lamp);
  lamp.updateMatrixWorld(); const lampWorld = new THREE.Vector3(); bulb.getWorldPosition(lampWorld);
  const spot = L(new THREE.SpotLight('#ffc77a', 0, 6, 0.62, 0.65, 1.4), 9); spot.position.copy(lampWorld).add(V(0, -0.02, 0));
  spot.target.position.set(-0.1, top, -0.78); scene.add(spot.target);
  spot.castShadow = true; spot.shadow.mapSize.set(shadowSize, shadowSize); spot.shadow.bias = -0.0003; spot.shadow.normalBias = 0.02; spot.shadow.radius = 3;
  const motes = dust({ count: small ? 120 : 220, box: [1.6, 1.0, 1.2], center: [-0.4, 1.35, -1.0], size: 0.014, color: '#ffe0a8', opacity: 0.28, seed: 5 }); scene.add(motes.points);
  const roomDust = dust({ count: small ? 90 : 160, box: [4.2, 2.2, 2.6], center: [0, 1.6, -0.9], size: 0.012, color: '#ffe8bf', opacity: 0.12, seed: 8 }); scene.add(roomDust.points);

  progress(0.64, 'Warming the lamp'); await breathe();
  /* ---------- the executive chair: high stitched back, gold piping, padded arms, gas lift, five-star base ---------- */
  const chair = new THREE.Group(), lea = M.leather();
  chair.add(at(rbox(0.58, 0.11, 0.54, lea, 0.05, 6), 0, 0.48, 0));
  const back = new THREE.Group(); back.add(rbox(0.62, 0.9, 0.1, lea, 0.05, 6));
  for (let i = 0; i < 6; i++) back.add(at(rbox(0.56, 0.012, 0.006, M.matte('#060606'), 0.002), 0, -0.32 + i * 0.13, 0.052));
  for (const cx of [-0.3, 0.3]) back.add(at(rbox(0.008, 0.88, 0.104, M.polished(), 0.004), cx, 0, 0));
  back.add(at(rbox(0.6, 0.008, 0.104, M.polished(), 0.004), 0, 0.446, 0));
  back.position.set(0, 1.02, -0.29); back.rotation.x = -0.1; chair.add(back);
  for (const sx of [-1, 1]) { chair.add(tube([V(sx * 0.29, 0.46, -0.16), V(sx * 0.32, 0.58, -0.12), V(sx * 0.32, 0.64, 0.02), V(sx * 0.32, 0.64, 0.14)], 0.012, M.chrome())); chair.add(at(rbox(0.07, 0.03, 0.28, lea, 0.014), sx * 0.32, 0.66, 0.03)); }
  chair.add(at(mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.16, 32), M.chrome()), 0, 0.33, 0), at(mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.14, 32), M.satin('#121113')), 0, 0.2, 0));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3, endP = V(Math.cos(a) * 0.33, 0.07, Math.sin(a) * 0.33);
    chair.add(mesh(loft(new THREE.CatmullRomCurve3([V(0, 0.13, 0), V(Math.cos(a) * 0.16, 0.1, Math.sin(a) * 0.16), endP]), (t) => [0.022 * (1 - t * 0.35), 0.014], { segments: 20, radial: 16 }), M.polished()));
    const cast = new THREE.Group(); cast.add(at(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.022, 24), M.matte('#0b0b0b')), 0, 0.03, 0)); cast.children[0].rotation.z = Math.PI / 2;
    cast.position.set(endP.x, 0, endP.z); cast.rotation.y = -a; chair.add(cast);
  }
  chair.position.set(0.27, 0, -1.6); chair.rotation.y = -0.22; chair.traverse((o) => { o.castShadow = true; o.receiveShadow = true; }); scene.add(chair);

  /* ---------- a golden rim on the empty chair, a soft key across its back, a low fill that keeps the shadows readable ---------- */
  const rim = L(new THREE.SpotLight('#ffc77e', 0, 5, 0.5, 0.65, 1.5), 9); rim.position.set(0.85, 2.55, -2.2); rim.target.position.set(0.27, 1.0, -1.7); scene.add(rim.target);
  rim.castShadow = true; rim.shadow.mapSize.set(small ? 512 : 1024, small ? 512 : 1024); rim.shadow.bias = -0.0004;
  const fill = L(new THREE.PointLight('#ffd9a6', 0, 3, 2), 0.7); fill.position.set(0.3, 1.25, 0.2);
  const key = L(new THREE.SpotLight('#ffc983', 0, 4, 0.32, 0.9, 1.5), 7); key.position.set(-0.75, 2.5, -0.55); key.target.position.set(0.27, 1.15, -1.78); scene.add(key.target);

  progress(0.7, 'Pulling up the chair'); await breathe();
  /* ---------- batch everything that never moves into a few dozen draw calls ---------- */
  const live = new Set([screenM, emblemM, inner.material, bulb.material, cursor.material, ...glows.map(([m]) => m), ...cards]);
  await batchStatic(scene, new Set([cursor, skull, reflector].filter(Boolean)), live);

  /* ---------- camera path: the reference shot, past the skull, round the monitor's edge, into the screen ---------- */
  const rigAt = (p, l, fov) => Object.assign(rig, { x: p.x, y: p.y, z: p.z, lookX: l.x, lookY: l.y, lookZ: l.z, fov });
  const approach = N.clone().multiplyScalar(Math.cos(0.8)).addScaledVector(side, Math.sin(0.8)).normalize(); // from the monitor's far end
  // The move ends square on the JC on the monitor, centred in the frame and half the frame's height (a third on
  // a tall phone screen): exactly where, and as large as, the hero's 3D mark assembles after the cut (hero.js, pull 1).
  // The JC is drawn on the screen texture (2400 × 1380) centred on the artboard at (1035, 720), 0.54 of its 991 px.
  const SCR = { w: MW - 0.016, h: MH - 0.016 };
  const JC = S.clone().addScaledVector(side, (1035 / 2400 - 0.5) * SCR.w).add(V(0, -(720 / 1380 - 0.5) * SCR.h, 0));
  const JC_H = ((991 * 0.54) / 1380) * SCR.h;
  const endFov = (a) => (a < 1 ? 24 : 28);                 // the lens at the end of the move
  const endDistance = (a) => { const widen = a < 1.25 ? 1.25 / a : 1, half = Math.atan(Math.tan(THREE.MathUtils.degToRad(endFov(a)) / 2) * widen); return JC_H / ((a < 0.8 ? 0.34 : 0.5) * 1.04 * 2 * Math.tan(half)); }; // 1.04: the 3D mark's bevel and depth read a touch larger than the flat one
  const D0 = endDistance(16 / 9);
  const atJC = (d, dir = N, up = 0) => JC.clone().addScaledVector(dir, d).add(V(0, up, 0));
  const path = new THREE.CatmullRomCurve3([V(0.16, 1.0, 0.75), V(-0.18, 1.07, 0.5), V(-1.02, 1.24, -0.08), V(-1.17, 1.33, -0.88), atJC(1.0, approach, 0.05), atJC(D0 + 0.22, N, 0.01), atJC(D0)], false, 'centripetal');
  const aims = new THREE.CatmullRomCurve3([V(0.16, 1.2, -1.2), V(-0.3, 1.13, -0.95), V(-0.64, 1.0, -0.86), V(-0.36, 1.16, -0.98), JC.clone(), JC.clone(), JC.clone()], false, 'centripetal');
  const ease = (x) => x * x * (3 - 2 * x);

  /**
   * t: the camera's place in the film (0 → FILM.length), driven by scroll.
   * lights: 0 → 1 as the room switches on (a time-based beat on page load), with one flicker on the way up.
   * clock: real seconds, for the ambient life (breathing, the mouse, dust) that continues while the camera holds.
   */
  // Drawn only as fast as it needs to be: every frame while the camera or the lights move, a third of the frames
  // while only the dust drifts. The shadow maps are drawn once.
  let frames = 0, lastKey = '', idle = 0;
  function frame(t, { lights: power = 1, clock = t } = {}) {
    const key = t.toFixed(4) + '|' + power.toFixed(3), still = key === lastKey; lastKey = key;
    if (still && idle++ % 3 !== 0) return;
    if (!still) idle = 0;
    if (frames++ < 3) renderer.shadowMap.needsUpdate = true;
    const on = power;
    const flick = power > 0.18 && power < 0.3 ? 0.08 : 1;
    const k = on * flick;
    for (const [l, full] of lights) l.intensity = full * k;
    inner.material.emissiveIntensity = 0.6 * k;
    scene.environmentIntensity = 0.04 + 0.22 * k;
    glows.forEach(([m, full]) => { m.emissiveIntensity = full * k; });
    cards.forEach((m) => { m.opacity = 0.6 * k; });
    emblemM.emissiveIntensity = 0.55 * k;
    screenM.emissiveIntensity = 0.2 + 0.75 * on + 5.5 * seg(t, FILM.flash, FILM.length) ** 2;
    look.exposure = 0.6 + 0.45 * on + 0.9 * seg(t, FILM.flash + 0.3, FILM.length) ** 2;
    look.bloom = 0.18 + 1.6 * seg(t, FILM.flash, FILM.length) ** 2;
    // the camera arrives as the flare begins and holds still through it (no breathing), the JC dead centre
    const u = ease(clamp(t / FILM.flash)), pos = path.getPointAt(u);
    pos.addScaledVector(N, (endDistance(camera.aspect) - D0) * ease(seg(u, 0.8, 1)));   // the same framing on any screen shape
    rigAt(pos, aims.getPointAt(u), (camera.aspect < 1 ? 29 : 36) - (camera.aspect < 1 ? 5 : 8) * seg(t, 5.2, FILM.flash));
    rig.breathe = 0.005 * (1 - seg(t, FILM.flash - 0.7, FILM.flash - 0.1));
    motes.tick(clock); roomDust.tick(clock);
    stage.render(clock, { force: true, measure: !still });
  }
  progress(0.76, 'Polishing the gold');
  // (into the composer's buffer, so the variants match: linear, no tone mapping, which the output pass applies)
  { const prev = renderer.getRenderTarget(); renderer.setRenderTarget(composer.readBuffer);
    try { await (renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(renderer.compile(scene, camera))); } finally { renderer.setRenderTarget(prev); } }
  // The first draw uploads every buffer and texture to the GPU, which would stall one frame for most of a second:
  // instead, draw the room a few meshes at a time into a 1 × 1 target, between slices.
  {
    const parts = []; scene.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible) parts.push(o); });
    const tiny = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }), prev = renderer.getRenderTarget(), culled = parts.map((o) => o.frustumCulled);
    parts.forEach((o) => { o.visible = false; o.frustumCulled = false; });
    renderer.shadowMap.needsUpdate = false;
    const size = (o) => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position?.count || 0) * (o.isInstancedMesh ? 1 : 1);
    for (let i = 0; i < parts.length;) {
      const chunk = []; let load = 0;
      while (i < parts.length && (load < 240000 || !chunk.length)) { load += size(parts[i]); chunk.push(parts[i++]); } // ~80k triangles a slice
      chunk.forEach((o) => (o.visible = true));
      renderer.setRenderTarget(tiny); renderer.render(scene, camera); renderer.setRenderTarget(prev);
      chunk.forEach((o) => (o.visible = false));
      progress(0.84 + 0.13 * (i / parts.length), 'Dimming the room');
      slice = 0; await breathe();
    }
    parts.forEach((o, i) => { o.visible = true; o.frustumCulled = culled[i]; });
    tiny.dispose();
  }
  frame(FILM.length * 0.6, { lights: 1 }); slice = 0; await breathe();
  frame(FILM.length * 0.95, { lights: 1 }); slice = 0; await breathe();
  // a quick check of this GPU: if the room costs too much, drop the desk reflections, then the resolution
  if (!hd) {
    const gl = renderer.getContext(), cost = () => { const ts = []; for (let i = 0; i < 5; i++) { const t0 = performance.now(); frame(0.5 + i * 0.01, { lights: 1 }); gl.finish(); ts.push(performance.now() - t0); } return ts.sort((a, b) => a - b)[2]; };
    let ms = cost();
    if (reflector && ms > 7) { reflector.removeFromParent(); reflector = null; ms = cost(); }
    if (ms > 14 && stage.quality.dpr > 1) { stage.quality.dpr = 1; stage.resize(); }
  }
  frame(0, { lights: 0 });
  progress(1, 'Lights on');
  return { frame, stage, set enabled(v) { stage.enabled = v; }, dispose: () => stage.dispose() };
}
