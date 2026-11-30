// The studio: a designer's room at night on the kit's stage, modelled in detail after the Intro.png reference.
// Scroll drives the camera across the room, behind the designer and into the monitor where the JC is open;
// frame(t, { lights, clock }) draws the shot for film time t, so the film is a pure function of the scroll.
import { createStage, THREE, seeded } from '/assets/kit/stage.js';
import { dust, noiseField, normalMap, roughnessMap, turned } from '/assets/kit/props.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { J, C, monogramGeometry, gold } from './monogram3d.js';
import { createDesigner, loft } from './human.js';

export const FILM = { length: 8.2, flash: 7.25 }; // film seconds: the scroll maps onto this timeline
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------------- surfaces ---------------- */
const NM = {}; // normal maps, made once
const nmap = (key, size, seed, scale, strength, repeat = 1) => { if (!NM[key]) NM[key] = normalMap(noiseField(size, seed, { octaves: 4, scale }), strength); const t = NM[key].clone(); t.needsUpdate = true; t.repeat.set(repeat, repeat); return t; };
const M = {
  gold: (o = {}) => gold({ roughness: 0.24, ...o }),
  brushed: () => gold({ roughness: 0.34, clearcoat: 0, normalMap: nmap('brush', 128, 31, 48, 0.6, 2), normalScale: new THREE.Vector2(0.25, 0.25) }),
  lacquer: (o = {}) => new THREE.MeshPhysicalMaterial({ color: '#0d0c0a', roughness: 0.26, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08, ...o }),
  satin: (c = '#16151a') => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.42, metalness: 0.55, clearcoat: 0.2 }),
  matte: (c = '#141311') => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0.05 }),
  chrome: () => new THREE.MeshPhysicalMaterial({ color: '#d8d4cc', metalness: 1, roughness: 0.12 }),
  leather: () => new THREE.MeshPhysicalMaterial({ color: '#0f0e0d', roughness: 0.48, clearcoat: 0.45, clearcoatRoughness: 0.35, sheen: 0.3, sheenColor: '#3a332b', normalMap: nmap('pebble', 256, 9, 90, 1.2, 3), normalScale: new THREE.Vector2(0.35, 0.35) }),
  paper: (c = '#e6dccb') => new THREE.MeshStandardMaterial({ color: c, roughness: 0.92 }),
  glass: () => new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.12, clearcoat: 1, depthWrite: false }),
  glow: (c = '#ffd78f', i = 4) => new THREE.MeshStandardMaterial({ color: '#000000', emissive: c, emissiveIntensity: i }),
};
const mesh = (g, m, { cast = true, receive = true } = {}) => { const x = new THREE.Mesh(g, m); x.castShadow = cast; x.receiveShadow = receive; return x; };
const rbox = (w, h, d, m, r = 0.004, s = 4) => mesh(new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2, h / 2, d / 2)), m);
const box = (w, h, d, m) => mesh(new THREE.BoxGeometry(w, h, d), m);
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const rod = (a, b, r, m, seg = 20) => { const d = b.clone().sub(a); const o = mesh(new THREE.CylinderGeometry(r, r, d.length(), seg), m); o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o; };
const tube = (pts, r, m, closed = false) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, 'centripetal'), Math.max(24, pts.length * 16), r, 12, closed), m);

/* ---------------- painted textures ---------------- */
const GOLD_STOPS = [[0, '#c8963f'], [0.3, '#f3d98c'], [0.5, '#fff1c0'], [0.72, '#d9b064'], [1, '#a87a32']];
function paint(w, h, draw, { color = true, repeat } = {}) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d');
  draw(x, w, h);
  const t = new THREE.CanvasTexture(cv); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
const goldFill = (x, x0, y0, x1, y1) => { const g = x.createLinearGradient(x0, y0, x1, y1); GOLD_STOPS.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
const tex = {
  plaster: () => paint(1024, 1024, (x, w, h) => { x.fillStyle = '#1a1918'; x.fillRect(0, 0, w, h); const r = seeded(4); for (let i = 0; i < 26000; i++) { const v = 19 + r() * 15; x.fillStyle = `rgba(${v},${v - 1},${v - 3},${0.2 + r() * 0.3})`; x.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 4); } }, { repeat: [3, 2] }),
  walnut: () => paint(2048, 512, (x, w, h) => { x.fillStyle = '#16110c'; x.fillRect(0, 0, w, h); const r = seeded(6); for (let i = 0; i < 260; i++) { const y = r() * h, a = 0.05 + r() * 0.1; x.strokeStyle = `rgba(${60 + r() * 40},${40 + r() * 25},${20 + r() * 12},${a})`; x.lineWidth = 1 + r() * 3; x.beginPath(); x.moveTo(0, y); for (let k = 0; k <= 16; k++) x.lineTo((k / 16) * w, y + Math.sin(k * 0.9 + i) * (4 + r() * 8)); x.stroke(); } }),
  planks: () => paint(2048, 2048, (x, w, h) => { const r = seeded(12); const pw = 160; for (let i = 0; i < w / pw; i++) { let y = -r() * 600; while (y < h) { const len = 500 + r() * 700, v = 20 + r() * 12; x.fillStyle = `rgb(${v + 6},${v + 2},${v - 2})`; x.fillRect(i * pw, y, pw - 3, len - 3); for (let k = 0; k < 18; k++) { x.strokeStyle = `rgba(70,50,30,${0.04 + r() * 0.06})`; x.lineWidth = 1 + r() * 2; x.beginPath(); const gx = i * pw + r() * pw; x.moveTo(gx, y); x.lineTo(gx + (r() - 0.5) * 12, y + len); x.stroke(); } y += len; } } }, { repeat: [2, 2] }),
  rug: () => paint(1600, 1100, (x, w, h) => { x.fillStyle = '#121110'; x.fillRect(0, 0, w, h); const r = seeded(3); for (let i = 0; i < 60000; i++) { const v = 14 + r() * 14; x.fillStyle = `rgba(${v},${v},${v - 2},.5)`; x.fillRect(r() * w, r() * h, 2, 2); } x.strokeStyle = '#7a5f2c'; x.lineWidth = 10; x.strokeRect(60, 60, w - 120, h - 120); x.lineWidth = 3; x.strokeRect(90, 90, w - 180, h - 180); x.strokeStyle = 'rgba(122,95,44,.45)'; x.lineWidth = 2; for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(w / 2, h / 2, 120 + i * 50, 0, 7); x.stroke(); } }),
  city: () => paint(2048, 1024, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#05070b'); g.addColorStop(0.6, '#0b0f17'); g.addColorStop(1, '#1a140d'); x.fillStyle = g; x.fillRect(0, 0, w, h); const r = seeded(14); x.fillStyle = '#04050a'; for (let i = 0; i < 40; i++) { const bw = 40 + r() * 120, bh = 120 + r() * 520; x.fillRect(i * 52 - 20, h - bh, bw, bh); } for (let i = 0; i < 520; i++) { const rad = 2 + r() * 16, cx = r() * w, cy = h * 0.35 + r() * h * 0.65; const c = r() < 0.75 ? `rgba(255,${190 + r() * 50},${110 + r() * 60},` : `rgba(150,${180 + r() * 40},255,`; const gg = x.createRadialGradient(cx, cy, 0, cx, cy, rad); gg.addColorStop(0, c + (0.35 + r() * 0.5) + ')'); gg.addColorStop(1, c + '0)'); x.fillStyle = gg; x.beginPath(); x.arc(cx, cy, rad, 0, 7); x.fill(); } }),
  goodDesign: () => paint(1200, 1600, (x, w, h) => { x.fillStyle = '#0c0b0a'; x.fillRect(0, 0, w, h); x.fillStyle = goldFill(x, 0, 0, w, h); x.font = '800 256px Archivo, Arial, sans-serif'; ['GOOD', 'DESIGN', 'GOOD', 'MOOD'].forEach((s, i) => x.fillText(s, 104, 420 + i * 280)); x.fillStyle = 'rgba(233,201,118,.6)'; x.font = '500 30px Archivo, Arial'; x.fillText('JJ CREATIVES — STUDIO PRINT 01', 104, h - 90); }),
  arches: () => paint(1200, 1600, (x, w, h) => { x.fillStyle = '#0c0b0a'; x.fillRect(0, 0, w, h); x.strokeStyle = goldFill(x, 0, 0, w, h); x.lineWidth = 26; for (let i = 0; i < 6; i++) { const r = 140 + i * 76; x.beginPath(); x.moveTo(w / 2 - r, h); x.lineTo(w / 2 - r, 760); x.arc(w / 2, 760, r, Math.PI, 0); x.lineTo(w / 2 + r, h); x.stroke(); } }),
  moon: () => paint(1200, 1600, (x, w, h) => { x.fillStyle = '#0c0b0a'; x.fillRect(0, 0, w, h); const g = x.createRadialGradient(540, 720, 40, 600, 800, 400); g.addColorStop(0, '#fbe6a6'); g.addColorStop(0.6, '#c9993f'); g.addColorStop(1, '#7a5420'); x.fillStyle = g; x.beginPath(); x.arc(600, 800, 400, 0, 7); x.fill(); const r = seeded(9); for (let i = 0; i < 900; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 380; x.fillStyle = `rgba(60,38,12,${r() * 0.32})`; x.beginPath(); x.arc(600 + Math.cos(a) * d, 800 + Math.sin(a) * d, 2 + r() * 28, 0, 7); x.fill(); } }),
  star: () => paint(1200, 1600, (x, w, h) => { x.fillStyle = '#0c0b0a'; x.fillRect(0, 0, w, h); x.fillStyle = goldFill(x, 300, 300, 900, 1300); x.beginPath(); const c = [600, 800]; x.moveTo(c[0], 260); x.quadraticCurveTo(c[0] + 36, c[1] - 36, c[0] + 460, c[1]); x.quadraticCurveTo(c[0] + 36, c[1] + 36, c[0], 1340); x.quadraticCurveTo(c[0] - 36, c[1] + 36, c[0] - 460, c[1]); x.quadraticCurveTo(c[0] - 36, c[1] - 36, c[0], 260); x.fill(); }),
  spine: (title, bg = '#121110') => paint(1024, 128, (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = goldFill(x, 0, 0, w, 0); x.font = '600 58px Archivo, Arial, sans-serif'; x.fillText(title, 46, 84); x.fillRect(w - 70, 30, 6, 68); }),
  pages: () => paint(512, 64, (x, w, h) => { x.fillStyle = '#e8dfcc'; x.fillRect(0, 0, w, h); for (let i = 0; i < h; i += 2) { x.fillStyle = `rgba(120,100,70,${0.08 + (i % 6 === 0 ? 0.1 : 0)})`; x.fillRect(0, i, w, 1); } }),
  mug: () => paint(2048, 512, (x, w, h) => { x.fillStyle = '#0d0c0b'; x.fillRect(0, 0, w, h); x.fillStyle = goldFill(x, 0, 0, w, 0); x.font = '700 92px Archivo, Arial, sans-serif'; ['DESIGN', 'CREATE', 'INSPIRE'].forEach((s, i) => x.fillText(s, 640, 150 + i * 112)); }),
  aa: () => paint(512, 512, (x, w, h) => { x.fillStyle = '#efe8d8'; x.fillRect(0, 0, w, h); x.fillStyle = '#b9893a'; x.font = '700 240px Georgia, serif'; x.fillText('Aa', 80, 340); }),
  swatch: () => paint(512, 640, (x, w, h) => { x.fillStyle = '#efe8d8'; x.fillRect(0, 0, w, h); ['#14110c', '#c9993f', '#e9c976', '#5a4320', '#8f6a2f', '#2a2116', '#f3e3b0', '#a87a32', '#3a2c18'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(104 + (i % 3) * 152, 120 + Math.floor(i / 3) * 180, 60, 0, 7); x.fill(); }); }),
  photo: (seed = 1) => paint(512, 640, (x, w, h) => { const r = seeded(seed); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#d9d4cc'); g.addColorStop(1, '#3d3a36'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(20,18,16,.75)'; x.beginPath(); x.moveTo(0, 470); x.lineTo(160 + r() * 120, 300 + r() * 60); x.lineTo(w, 480); x.lineTo(w, 560); x.lineTo(0, 560); x.fill(); x.fillStyle = '#efe8d8'; x.fillRect(0, 0, w, 24); x.fillRect(0, h - 80, w, 80); }),
  leaf: () => paint(512, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#2c5a34'); g.addColorStop(1, '#173a20'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(160,200,140,.35)'; x.lineWidth = 8; x.beginPath(); x.moveTo(w / 2, h); x.lineTo(w / 2, 0); x.stroke(); x.lineWidth = 3; for (let i = 1; i < 10; i++) { const y = h - i * 50; x.beginPath(); x.moveTo(w / 2, y); x.quadraticCurveTo(w * 0.3, y - 30, 0, y - 80); x.moveTo(w / 2, y); x.quadraticCurveTo(w * 0.7, y - 30, w, y - 80); x.stroke(); } }),
  dial: () => paint(256, 256, (x, w, h) => { x.fillStyle = '#0a0a0a'; x.fillRect(0, 0, w, h); }),
  tabletArt: () => paint(1024, 720, (x, w, h) => { x.fillStyle = '#0d0c0a'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(233,201,118,.7)'; x.lineWidth = 4; for (let i = 0; i < 7; i++) { x.beginPath(); x.arc(w / 2, h * 0.62, 60 + i * 34, Math.PI, 0); x.stroke(); } x.fillStyle = '#e9c976'; x.font = '400 64px "Bebas Neue", Impact'; x.fillText('SKETCH 04', 60, 100); }),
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
function monsteraLeaf(size, texture) {
  const s = new THREE.Shape(), pts = [];
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2, heart = 0.5 + 0.5 * Math.sin(a);
    let r = 0.5 * (0.55 + 0.45 * heart) * (1 - 0.12 * Math.cos(a * 2));
    const notch = Math.abs(Math.sin(a * 5)) < 0.18 && Math.cos(a) > -0.3 ? 0.55 : 1; r *= notch;   // the splits along the edge
    pts.push(new THREE.Vector2(Math.cos(a) * r * 0.85, Math.sin(a) * r + 0.25));
  }
  s.setFromPoints(pts);
  const g = new THREE.ShapeGeometry(s, 24), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, x * x * 0.55 - (y - 0.25) * (y - 0.25) * 0.25); uv.setXY(i, x + 0.5, y); }
  g.computeVertexNormals(); g.scale(size, size, size);
  return mesh(g, new THREE.MeshPhysicalMaterial({ map: texture, roughness: 0.5, side: THREE.DoubleSide, sheen: 0.2, sheenColor: '#8fc28a' }), { receive: false });
}
function plant(rnd, { leaves = 9, height = 1.1, size = 0.45, potW = 0.36 }) {
  const g = new THREE.Group(), leafTex = tex.leaf();
  const pot = rbox(potW, potW * 0.95, potW, M.brushed(), 0.02, 6); pot.position.y = potW * 0.475; g.add(pot);
  const soil = box(potW * 0.9, 0.01, potW * 0.9, M.matte('#1b140d')); soil.position.y = potW * 0.92; g.add(soil);
  const stemM = new THREE.MeshStandardMaterial({ color: '#2a4a2c', roughness: 0.6 });
  for (let i = 0; i < leaves; i++) {
    const a = rnd() * Math.PI * 2, top = potW + 0.25 + rnd() * height, out = 0.12 + rnd() * 0.28;
    const tip = V(Math.cos(a) * out, top, Math.sin(a) * out);
    g.add(tube([V((rnd() - 0.5) * 0.04, potW * 0.9, (rnd() - 0.5) * 0.04), V(tip.x * 0.4, top * 0.7, tip.z * 0.4), tip], 0.007, stemM));
    const l = monsteraLeaf(size * (0.7 + rnd() * 0.5), leafTex); l.position.copy(tip); l.rotation.set(-0.9 - rnd() * 0.6, a + Math.PI / 2 + (rnd() - 0.5) * 0.6, (rnd() - 0.5) * 0.5); g.add(l);
  }
  return g;
}
function poster(texture, w, h) {
  const g = new THREE.Group();
  g.add(rbox(w + 0.07, h + 0.07, 0.035, M.gold({ roughness: 0.3 }), 0.004));
  const mat = box(w + 0.03, h + 0.03, 0.004, M.paper('#0e0d0c')); mat.position.z = 0.017; g.add(mat);
  const art = mesh(new THREE.PlaneGeometry(w - 0.02, h - 0.02), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.55, metalness: 0.3 }), { cast: false }); art.position.z = 0.0195; g.add(art);
  const pane = mesh(new THREE.PlaneGeometry(w + 0.03, h + 0.03), M.glass(), { cast: false, receive: false }); pane.position.z = 0.024; g.add(pane);
  return g;
}
function figurine() { // the gold collectible bear on the shelf
  const g = new THREE.Group(), m = M.gold({ roughness: 0.18 });
  g.add(at(rbox(0.1, 0.12, 0.072, m, 0.028, 6), 0, 0.14, 0));
  g.add(at(mesh(new THREE.SphereGeometry(0.06, 48, 32), m), 0, 0.262, 0));
  g.add(at(mesh(new THREE.SphereGeometry(0.023, 32, 20), m), -0.045, 0.312, 0), at(mesh(new THREE.SphereGeometry(0.023, 32, 20), m), 0.045, 0.312, 0));
  g.add(at(rbox(0.042, 0.09, 0.05, m, 0.016, 5), -0.028, 0.045, 0), at(rbox(0.042, 0.09, 0.05, m, 0.016, 5), 0.028, 0.045, 0));
  g.add(at(rbox(0.03, 0.09, 0.04, m, 0.013, 5), -0.068, 0.152, 0), at(rbox(0.03, 0.09, 0.04, m, 0.013, 5), 0.068, 0.152, 0));
  return g;
}
const BOOKS = {};
function book(w, h, d, title, rnd, cover = '#121110') {
  const g = new THREE.Group(), board = 0.004;
  const cm = BOOKS['c' + cover] ||= M.matte(cover);
  const spineM = BOOKS['s' + title + cover] ||= new THREE.MeshStandardMaterial({ map: tex.spine(title, cover), roughness: 0.55 });
  g.add(at(box(w, board, d + 0.006, cm), 0, -h / 2 + board / 2, 0.003), at(box(w, board, d + 0.006, cm), 0, h / 2 - board / 2, 0.003));
  const spine = mesh(new THREE.BoxGeometry(w, h, 0.006), [cm, cm, cm, cm, spineM, cm]); spine.position.z = d / 2 + 0.003; g.add(spine);
  const pm = BOOKS.pages ||= new THREE.MeshStandardMaterial({ map: tex.pages(), roughness: 0.9 }), pp = BOOKS.paper ||= M.paper();
  g.add(at(mesh(new THREE.BoxGeometry(w - 0.006, h - board * 2, d - 0.004), [pm, pm, pp, pp, pm, pm]), 0, 0, -0.002));
  return g;
}

export async function createOffice({ canvas, small = false }) {
  if (document.fonts?.load) await Promise.race([Promise.all([document.fonts.load('800 60px Archivo'), document.fonts.load('600 40px Archivo'), document.fonts.load('400 40px "Bebas Neue"')]), new Promise((r) => setTimeout(r, 1200))]).catch(() => {});
  const stage = createStage({ canvas, background: '#060505', fov: 32, bloom: true, shadows: true, msaa: small ? 2 : 4, dprMax: small ? 1.6 : 2, pointer: false });
  if (!stage.ok) return null;
  const { scene, rig, look, renderer } = stage;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  stage.studio({ ambient: '#0a0806', intensity: 0.55, lights: [
    { pos: [-4, 5, 4], size: [5, 4], intensity: 6, color: '#ffe3b5' },
    { pos: [4, 3, -4], size: [2, 8], intensity: 9, color: '#ffd596' },
    { pos: [0, 6, 2], size: [6, 3], intensity: 4, color: '#fff0d6' },
    { pos: [6, 2, 0], size: [3, 4], intensity: 3, color: '#b9c8e6' },
  ] });
  Object.assign(look, { bloom: 0.26, bloomThreshold: 0.82, vignette: 0.5, grain: 0.035, contrast: 1.08, temperature: 0.12, lift: 0.006, fadeColor: { r: 0.03, g: 0.025, b: 0.02 } });
  scene.fog = new THREE.FogExp2('#060505', 0.06);
  const rnd = seeded(21);
  const lights = []; const strips = [];
  const L = (l, full) => { l.intensity = 0; lights.push([l, full]); scene.add(l); return l; };
  const shadowSize = small ? 1024 : 2048;

  /* ---------- the room ---------- */
  const plaster = tex.plaster();
  const wallM = new THREE.MeshStandardMaterial({ map: plaster, roughness: 0.95, normalMap: nmap('plaster', 256, 4, 40, 1.2, 4), normalScale: new THREE.Vector2(0.4, 0.4) });
  const floorT = tex.planks();
  const floor = mesh(new THREE.PlaneGeometry(14, 10), new THREE.MeshPhysicalMaterial({ map: floorT, roughness: 0.42, roughnessMap: roughnessMap(noiseField(256, 13, { octaves: 4, scale: 8 }), 0.3, 0.7), clearcoat: 0.35, clearcoatRoughness: 0.3 }), { cast: false }); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  scene.add(at(mesh(new THREE.PlaneGeometry(14, 4.5), wallM, { cast: false }), 0, 2.25, -2.4));
  const left = mesh(new THREE.PlaneGeometry(8, 4.5), wallM, { cast: false }); left.rotation.y = Math.PI / 2; scene.add(at(left, -3.3, 2.25, 0.6));
  const ceil = mesh(new THREE.PlaneGeometry(14, 10), M.matte('#0a0908'), { cast: false }); ceil.rotation.x = Math.PI / 2; ceil.position.y = 3.4; scene.add(ceil);
  // the right wall carries a window onto the city at night, slatted walnut either side
  const rx = 3.5, win = { z0: -1.3, z1: 0.5, y0: 0.95, y1: 2.6 };
  const wallPart = (w, h, y, z) => { const p = mesh(new THREE.PlaneGeometry(w, h), wallM, { cast: false }); p.rotation.y = -Math.PI / 2; p.position.set(rx, y, z); scene.add(p); };
  wallPart(4.6 - 0.5, 4.5, 2.25, 0.5 + (4.6 - 0.5) / 2); wallPart(1.1, 4.5, 2.25, -1.3 - 0.55); wallPart(1.8, win.y0, win.y0 / 2, -0.4); wallPart(1.8, 4.5 - win.y1, (4.5 + win.y1) / 2, -0.4);
  const outside = mesh(new THREE.PlaneGeometry(9, 4.5), new THREE.MeshBasicMaterial({ map: tex.city(), fog: false }), { cast: false, receive: false }); outside.rotation.y = -Math.PI / 2; outside.position.set(rx + 3, 1.8, -0.4); scene.add(outside);
  const frameM = M.satin('#121112');
  [win.z0, win.z1].forEach((z) => scene.add(at(box(0.08, win.y1 - win.y0, 0.05, frameM), rx - 0.02, (win.y0 + win.y1) / 2, z)));
  [win.y0, win.y1, (win.y0 + win.y1) / 2].forEach((y) => scene.add(at(box(0.08, 0.05, win.z1 - win.z0, frameM), rx - 0.02, y, (win.z0 + win.z1) / 2)));
  scene.add(at(box(0.05, win.y1 - win.y0, 0.025, frameM), rx - 0.02, (win.y0 + win.y1) / 2, (win.z0 + win.z1) / 2));
  const pane = mesh(new THREE.PlaneGeometry(win.z1 - win.z0, win.y1 - win.y0), M.glass(), { cast: false, receive: false }); pane.rotation.y = -Math.PI / 2; pane.position.set(rx - 0.01, (win.y0 + win.y1) / 2, (win.z0 + win.z1) / 2); scene.add(pane);
  const windowLight = L(new THREE.SpotLight('#a9bce0', 0, 7, 0.9, 0.8, 1.4), 0.8); windowLight.position.set(rx + 1, 2.2, -0.4); windowLight.target.position.set(0.5, 0.8, -0.8); scene.add(windowLight.target);
  const slatM = new THREE.MeshStandardMaterial({ map: tex.walnut(), roughness: 0.55 });
  const slatG = new THREE.BoxGeometry(0.05, 3.1, 0.035), slats = new THREE.InstancedMesh(slatG, slatM, 30), dm = new THREE.Object3D();
  for (let i = 0; i < 30; i++) { dm.position.set(rx - 0.025, 1.55, (i < 15 ? -2.38 + i * 0.07 : 0.65 + (i - 15) * 0.07)); dm.updateMatrix(); slats.setMatrixAt(i, dm.matrix); }
  slats.castShadow = slats.receiveShadow = true; scene.add(slats);
  const base = M.satin('#0f0e0d');
  scene.add(at(box(14, 0.09, 0.02, base), 0, 0.045, -2.39));
  const lb = box(8, 0.09, 0.02, base); lb.rotation.y = Math.PI / 2; scene.add(at(lb, -3.29, 0.045, 0.6));
  const rug = mesh(new RoundedBoxGeometry(3.4, 0.012, 2.4, 2, 0.006), new THREE.MeshStandardMaterial({ map: tex.rug(), roughness: 1 }), { cast: false }); rug.position.set(0.1, 0.006, -1.0); scene.add(rug);

  /* ---------- shelves: walnut boards, gold trims, LED strips, books, a bear, a vase, a framed photo ---------- */
  const shelfM = new THREE.MeshStandardMaterial({ map: tex.walnut(), roughness: 0.5 });
  [1.05, 1.6, 2.15, 2.7].forEach((y, si) => {
    scene.add(at(rbox(1.5, 0.04, 0.34, shelfM, 0.006), -2.35, y, -2.22));
    scene.add(at(box(1.5, 0.006, 0.006, M.gold()), -2.35, y + 0.017, -2.05));
    const strip = at(box(1.44, 0.008, 0.012, M.glow('#ffcf7a', 0)), -2.35, y - 0.025, -2.08); strips.push(strip.material); strip.castShadow = false; scene.add(strip);
    const pl = L(new THREE.PointLight('#ffc874', 0, 1.7, 2), 1.7); pl.position.set(-2.35, y - 0.12, -2.0);
    let x = -3.0;
    while (x < -1.68) {
      if (si === 1 && x > -2.72 && x < -2.35) { const f = figurine(); f.position.set(-2.56, y + 0.02, -2.2); f.rotation.y = 0.4; scene.add(f); x = -2.3; continue; }
      if (si === 2 && x > -2.45 && x < -2.05) { const p = plant(rnd, { leaves: 5, height: 0.12, size: 0.2, potW: 0.12 }); p.position.set(-2.22, y + 0.02, -2.22); scene.add(p); x = -1.98; continue; }
      if (si === 0 && x > -2.6 && x < -2.2) { // a lying stack and a vase
        for (let k = 0; k < 4; k++) { const b = book(0.24 - k * 0.01, 0.035, 0.18, '', rnd, ['#121110', '#1c1712', '#0e0d0c'][k % 3]); b.position.set(-2.42, y + 0.02 + 0.0175 + k * 0.035, -2.22); b.rotation.set(0, (rnd() - 0.5) * 0.2, 0); b.traverse((o) => { o.castShadow = true; }); scene.add(b); }
        const vase = mesh(turned([[0, 0], [0.04, 0], [0.055, 0.04], [0.05, 0.1], [0.025, 0.16], [0.03, 0.2], [0.026, 0.205]], 64), M.gold({ roughness: 0.2 })); vase.position.set(-2.42, y + 0.02 + 0.14, -2.22); scene.add(vase);
        x = -2.15; continue;
      }
      const bw = 0.03 + rnd() * 0.035, bh = 0.19 + rnd() * 0.12, lean = x > -1.85 && rnd() < 0.5 ? 0.18 : 0;
      const cover = rnd() < 0.2 ? '#4a3a1c' : ['#121110', '#1a1714', '#0e0d0c', '#201a14'][Math.floor(rnd() * 4)];
      const b = book(bw, bh, 0.22, '', rnd, cover); b.position.set(x + bw / 2, y + 0.02 + bh / 2, -2.24);
      if (lean) { b.rotation.x = 0; b.rotation.z = lean; b.position.x += 0.02; }
      b.traverse((o) => { o.castShadow = true; }); scene.add(b);
      x += bw + 0.003;
    }
    if (si === 3) { const fr = new THREE.Group(); fr.add(rbox(0.16, 0.2, 0.015, M.gold(), 0.003)); const ph = mesh(new THREE.PlaneGeometry(0.13, 0.17), new THREE.MeshStandardMaterial({ map: tex.photo(5), roughness: 0.6 })); ph.position.z = 0.009; fr.add(ph); fr.position.set(-1.82, y + 0.12, -2.2); fr.rotation.x = -0.12; scene.add(fr); }
  });
  scene.add(at(box(0.012, 2.0, 0.3, M.gold()), -1.6, 1.88, -2.22), at(box(0.012, 2.0, 0.3, M.gold()), -3.1, 1.88, -2.22));
  const trail = plant(rnd, { leaves: 7, height: 0.1, size: 0.22, potW: 0.001 }); trail.position.set(-1.75, 2.75, -2.2); trail.rotation.x = Math.PI; scene.add(trail);

  /* ---------- posters under gallery light, mood board ---------- */
  [[tex.goodDesign(), -0.7], [tex.arches(), 0.1], [tex.moon(), 0.9], [tex.star(), 1.75]].forEach(([t, x], i) => {
    const p = poster(t, 0.6, 0.8); p.position.set(x, 2.0 + (i === 3 ? 0.08 : 0), -2.36); scene.add(p);
  });
  [-0.3, 1.3].forEach((x) => { const s = L(new THREE.SpotLight('#ffd9a0', 0, 5, 0.55, 0.7, 1.6), 5); s.position.set(x, 3.3, -1.2); s.target.position.set(x, 1.9, -2.4); scene.add(s.target); });
  [-0.3, 1.3].forEach((x) => { const can = mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 32), M.satin('#111')); can.position.set(x, 3.34, -1.2); can.rotation.x = 0.5; scene.add(can); });
  const board = new THREE.Group(), wire = M.gold();
  for (let i = 0; i <= 6; i++) board.add(at(mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.66, 8), wire), -0.36 + i * 0.12, 0, 0));
  for (let i = 0; i <= 5; i++) { const r = mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.72, 8), wire); r.rotation.z = Math.PI / 2; r.position.set(0, -0.33 + i * 0.132, 0); board.add(r); }
  [[tex.aa(), -0.2, 0.06, 0.18, 0.18], [tex.photo(2), 0.04, 0.12, 0.15, 0.19], [tex.swatch(), 0.22, -0.08, 0.15, 0.19], [tex.photo(3), -0.1, -0.18, 0.13, 0.16]].forEach(([t, x, y, w, h]) => {
    const c = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, side: THREE.DoubleSide }), { cast: false }); c.position.set(x, y, 0.012); c.rotation.z = (rnd() - 0.5) * 0.08; board.add(c);
    board.add(at(rbox(0.022, 0.032, 0.01, wire, 0.003), x, y + h / 2, 0.02));
  });
  board.position.set(2.75, 1.55, -2.35); scene.add(board);

  /* ---------- desk: walnut-black top on gold legs, leather mat ---------- */
  const top = 0.78;
  const deskT = tex.walnut(); deskT.wrapS = deskT.wrapT = THREE.RepeatWrapping;
  const deskTop = rbox(3.0, 0.05, 1.15, new THREE.MeshPhysicalMaterial({ map: deskT, color: '#9a8a78', roughness: 0.48, clearcoat: 0.25, clearcoatRoughness: 0.35 }), 0.01, 5); deskTop.position.set(0, 0.755, -0.75); scene.add(deskTop);
  for (const sx of [-1.38, 1.38]) for (const sz of [-1.25, -0.25]) scene.add(at(rbox(0.04, 0.73, 0.04, M.brushed(), 0.006), sx, 0.365, sz));
  for (const sx of [-1.38, 1.38]) scene.add(at(rbox(0.04, 0.04, 1.0, M.brushed(), 0.006), sx, 0.08, -0.75), at(rbox(0.04, 0.04, 1.0, M.brushed(), 0.006), sx, 0.71, -0.75));
  scene.add(at(rbox(2.72, 0.03, 0.03, M.brushed(), 0.006), 0, 0.71, -1.25));
  const matTop = rbox(0.95, 0.006, 0.42, M.leather(), 0.003); matTop.position.set(-0.05, top + 0.003, -0.98); scene.add(matTop);

  /* ---------- still life on the desk ---------- */
  ['Visual Identity', 'Typography', 'Branding', 'Graphic Design'].forEach((title, i) => {
    const b = book(0.62 - i * 0.02, 0.055, 0.42, title, rnd); b.rotation.y = (rnd() - 0.5) * 0.12; b.position.set(-1.1, top + 0.0275 + i * 0.055, -0.42);
    b.traverse((o) => { o.castShadow = o.receiveShadow = true; }); scene.add(b);
  });
  const sculpt = mesh(new THREE.IcosahedronGeometry(0.1, 1), gold({ roughness: 0.3, flatShading: true, color: '#c9a04f' })); sculpt.scale.set(1, 1.18, 1.05); sculpt.position.set(-1.12, top + 0.22 + 0.12, -0.42); sculpt.rotation.y = 0.5; scene.add(sculpt);
  const plinth = mesh(turned([[0, 0], [0.06, 0], [0.06, 0.012], [0.045, 0.02], [0, 0.02]], 48, { smooth: false }), M.lacquer()); plinth.position.set(-1.12, top + 0.22, -0.42); scene.add(plinth);
  // monitor: thin bezel, housing, sculpted arm, cable — the screen faces the designer
  const mon = new THREE.Group(), alu = M.satin('#1b1a1d');
  mon.add(at(rbox(0.27, 0.012, 0.19, alu, 0.006, 6), 0, 0.006, 0.02));
  const arm = mesh(loft(new THREE.CatmullRomCurve3([V(0, 0.01, 0.05), V(0, 0.14, 0.085), V(0, 0.3, 0.07), V(0, 0.39, 0.04)]), () => [0.026, 0.011], { segments: 40, radial: 20 }), alu); mon.add(arm);
  mon.add(at(rbox(0.96, 0.56, 0.016, M.satin('#0c0c0e'), 0.008, 6), 0, 0.42, 0));
  mon.add(at(rbox(0.58, 0.36, 0.035, alu, 0.016, 6), 0, 0.42, 0.022));
  for (let i = 0; i < 9; i++) mon.add(at(box(0.3, 0.004, 0.002, M.matte('#060606')), 0, 0.53 + i * 0.008, 0.0405));
  const screenTex = tex.screen();
  const screenM = new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveMap: screenTex, emissiveIntensity: 0, roughness: 0.92, metalness: 0 });
  const screen = mesh(new THREE.PlaneGeometry(0.94, 0.54), screenM, { cast: false }); screen.position.set(0, 0.42, -0.0085); screen.rotation.y = Math.PI; mon.add(screen);
  const emblemG = monogramGeometry({ height: 0.1, depth: 0.004, bevel: 0.0015, curveSegments: 32 });
  const emblem = new THREE.Group(); emblem.add(mesh(emblemG.j, M.gold()), mesh(emblemG.c, M.gold())); emblem.position.set(0, 0.45, 0.0415); mon.add(emblem);
  mon.add(tube([V(0.02, 0.3, 0.05), V(0.03, 0.12, 0.12), V(0.05, 0.0, 0.2), V(0.2, -0.0, 0.26)], 0.004, M.matte('#0a0a0a')));
  mon.position.set(-0.5, top, -0.55); scene.add(mon);
  const screenLight = L(new THREE.PointLight('#ffe6b8', 0, 2.2, 2), 1.5); screenLight.position.set(-0.5, 1.2, -0.85);
  const cursor = mesh(new THREE.PlaneGeometry(0.006, 0.009), M.glow('#fff1c2', 0.7), { cast: false }); cursor.rotation.y = Math.PI; scene.add(cursor);
  // keyboard with real keys
  const kb = new THREE.Group();
  kb.add(at(rbox(0.43, 0.012, 0.14, alu, 0.004, 4), 0, 0.006, 0));
  const keyG = new RoundedBoxGeometry(0.0168, 0.007, 0.0168, 2, 0.0025), keyM = M.satin('#141316'), keys = new THREE.InstancedMesh(keyG, keyM, 80);
  let k = 0;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) { if (r === 4 && c > 3 && c < 11) continue; dm.position.set(-0.196 + c * 0.0281 * 0.995 + (r % 2) * 0.006, 0.014, -0.054 + r * 0.0262); dm.rotation.set(0, 0, 0); dm.updateMatrix(); keys.setMatrixAt(k++, dm.matrix); }
  keys.count = k; keys.castShadow = true; kb.add(keys);
  kb.add(at(rbox(0.19, 0.007, 0.0168, keyM, 0.0025, 2), 0, 0.014, -0.054 + 4 * 0.0262));
  kb.add(at(rbox(0.0168, 0.0072, 0.0168, M.gold(), 0.0025, 2), -0.196, 0.0142, -0.054));
  kb.position.set(-0.3, top + 0.006, -0.97); kb.rotation.y = Math.PI; scene.add(kb);
  // mouse: sculpted shell, gold wheel
  const mouse = new THREE.Group();
  const shell = mesh(new THREE.SphereGeometry(0.03, 48, 32), M.lacquer()); shell.scale.set(1, 0.55, 1.75); shell.position.y = 0.012; mouse.add(shell);
  const wheel = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.006, 20), M.gold()); wheel.rotation.z = Math.PI / 2; wheel.position.set(0, 0.03, 0.03); mouse.add(wheel);
  scene.add(mouse);
  // pen tablet and stylus
  const pad = new THREE.Group(); pad.add(rbox(0.3, 0.008, 0.2, M.satin('#111013'), 0.006)); pad.add(at(box(0.22, 0.0005, 0.14, M.matte('#0a0a0a')), 0.02, 0.0045, 0));
  pad.position.set(0.62, top + 0.004, -1.0); pad.rotation.y = 0.2; scene.add(pad);
  const stylus = new THREE.Group(); stylus.add(mesh(new THREE.CylinderGeometry(0.0055, 0.0045, 0.16, 20), M.lacquer())); stylus.add(at(mesh(new THREE.ConeGeometry(0.0045, 0.018, 20), M.gold()), 0, -0.089, 0)); stylus.children[1].rotation.x = Math.PI;
  stylus.rotation.set(Math.PI / 2, 0, 0.9); stylus.position.set(0.68, top + 0.014, -0.97); scene.add(stylus);
  // tablet on its stand, a sketch glowing on it
  const tab = new THREE.Group(); tab.add(at(rbox(0.42, 0.29, 0.012, M.satin('#121114'), 0.012, 5), 0, 0.17, 0));
  tab.add(at(mesh(new THREE.PlaneGeometry(0.4, 0.27), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffffff', emissiveMap: tex.tabletArt(), emissiveIntensity: 0.35 }), { cast: false }), 0, 0.17, 0.0065));
  tab.add(rod(V(-0.12, 0, -0.08), V(-0.12, 0.13, 0.02), 0.006, M.gold()), rod(V(0.12, 0, -0.08), V(0.12, 0.13, 0.02), 0.006, M.gold()), at(rbox(0.3, 0.01, 0.1, M.gold(), 0.004), 0, 0.005, -0.06));
  tab.rotation.x = -0.32; tab.rotation.y = -0.35; tab.position.set(1.12, top, -0.42); scene.add(tab);
  // the mug: walls with thickness, coffee, handle, the printed sleeve, pens
  const mug = new THREE.Group();
  mug.add(mesh(turned([[0, 0], [0.05, 0], [0.053, 0.006], [0.056, 0.115], [0.054, 0.122], [0.05, 0.12], [0.047, 0.012], [0, 0.012]], 96, { smooth: false }), M.lacquer({ side: THREE.DoubleSide })));
  const sleeve = mesh(new THREE.CylinderGeometry(0.0563, 0.0533, 0.1, 96, 1, true), new THREE.MeshPhysicalMaterial({ map: tex.mug(), roughness: 0.2, clearcoat: 1, transparent: true })); sleeve.position.y = 0.062; mug.add(sleeve);
  mug.add(at(mesh(new THREE.TorusGeometry(0.0545, 0.0025, 12, 96), M.gold()), 0, 0.121, 0)); mug.children[2].rotation.x = Math.PI / 2;
  mug.add(tube([V(0.054, 0.095, 0), V(0.085, 0.09, 0), V(0.09, 0.055, 0), V(0.083, 0.03, 0), V(0.054, 0.028, 0)], 0.0075, M.lacquer()));
  for (let i = 0; i < 6; i++) {
    const a = rnd() * 6.28, r = rnd() * 0.025, pen = new THREE.Group(), len = 0.15 + rnd() * 0.04, m = rnd() < 0.5 ? M.gold() : M.lacquer();
    pen.add(mesh(new THREE.CylinderGeometry(0.0048, 0.0048, len, 20), m));
    pen.add(at(mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.02, 20), M.gold()), 0, len / 2 - 0.01, 0));
    pen.add(at(box(0.002, 0.04, 0.003, M.gold()), 0.005, len / 2 - 0.03, 0));
    pen.position.set(Math.cos(a) * r, 0.02 + len / 2, Math.sin(a) * r); pen.rotation.set((rnd() - 0.5) * 0.35, rnd() * 6, (rnd() - 0.5) * 0.35); mug.add(pen);
  }
  mug.position.set(0.55, top, -0.33); mug.rotation.y = -0.9; mug.traverse((o) => { o.castShadow = true; }); scene.add(mug);
  scene.add(at(rbox(0.09, 0.05, 0.09, M.gold({ roughness: 0.15 }), 0.006), 0.82, top + 0.025, -0.24));
  const tall = plant(rnd, { leaves: 11, height: 0.95, size: 0.62 }); tall.position.set(3.0, 0, -1.9); scene.add(tall);

  /* ---------- the lamp: turned base, two-rod arms with springs, gold joints, a lipped shade ---------- */
  const lamp = new THREE.Group(), lampM = M.lacquer();
  lamp.add(mesh(turned([[0, 0], [0.1, 0], [0.104, 0.008], [0.1, 0.024], [0.06, 0.032], [0.02, 0.036], [0, 0.036]], 72), lampM));
  lamp.add(at(rbox(0.016, 0.008, 0.024, M.gold(), 0.003), 0.07, 0.03, 0));
  const j0 = V(0, 0.05, 0), j1 = V(0.08, 0.62, 0.04), j2 = V(0.42, 0.86, 0.18);
  for (const off of [-0.012, 0.012]) { const o = V(0, 0, off); lamp.add(rod(j0.clone().add(o), j1.clone().add(o), 0.0055, lampM), rod(j1.clone().add(o), j2.clone().add(o), 0.0055, lampM)); }
  for (const [a, b] of [[j0, j1], [j1, j2]]) { const pts = [], d = b.clone().sub(a), n = V(0, 0, 1).cross(d).normalize().multiplyScalar(0.03); for (let i = 0; i <= 120; i++) { const t = 0.2 + (i / 120) * 0.45, ang = i * 0.9; pts.push(a.clone().addScaledVector(d, t).add(n).add(V(0, Math.cos(ang) * 0.006, Math.sin(ang) * 0.006))); } lamp.add(tube(pts, 0.0016, M.gold())); }
  for (const j of [j0, j1, j2]) lamp.add(at(mesh(new THREE.SphereGeometry(0.017, 24, 16), M.gold()), j.x, j.y, j.z));
  const shadeGeo = turned([[0.178, 0.0], [0.172, 0.012], [0.155, 0.07], [0.11, 0.13], [0.05, 0.165], [0.02, 0.17]], 96); // bottom to top, so the faces point outward
  const shade = mesh(shadeGeo, M.lacquer({ side: THREE.DoubleSide })); shade.position.set(0.48, 0.71, 0.2); shade.rotation.set(0.25, 0, -0.35); lamp.add(shade);
  const inner = mesh(shadeGeo.clone().scale(0.97, 0.97, 0.97), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffd590', emissiveIntensity: 0, side: THREE.BackSide })); inner.position.copy(shade.position); inner.rotation.copy(shade.rotation); lamp.add(inner);
  const lip = mesh(new THREE.TorusGeometry(0.178, 0.004, 12, 96), M.gold()); lip.rotation.x = Math.PI / 2; lip.position.y = 0.0; shade.add(lip);
  const bulb = mesh(new THREE.SphereGeometry(0.03, 32, 20), M.glow('#fff1cf', 0)); bulb.position.set(0, 0.07, 0); shade.add(bulb); strips.push(bulb.material);
  lamp.position.set(-1.3, top, -0.98); scene.add(lamp);
  lamp.updateMatrixWorld(); const lampWorld = new THREE.Vector3(); bulb.getWorldPosition(lampWorld);
  const spot = L(new THREE.SpotLight('#ffcd85', 0, 6, 0.75, 0.55, 1.4), 8); spot.position.copy(lampWorld);
  spot.target.position.set(-0.45, top, -0.55); scene.add(spot.target);
  spot.castShadow = true; spot.shadow.mapSize.set(shadowSize, shadowSize); spot.shadow.bias = -0.0003; spot.shadow.normalBias = 0.02; spot.shadow.radius = 3;
  const motes = dust({ count: small ? 200 : 420, box: [2.4, 1.4, 1.6], center: [-0.7, 1.25, -0.7], size: 0.02, color: '#ffe0a8', opacity: 0.42, seed: 5 }); scene.add(motes.points);
  const roomDust = dust({ count: small ? 160 : 320, box: [6, 2.8, 5], center: [0, 1.5, 0.3], size: 0.016, color: '#ffe8bf', opacity: 0.2, seed: 8 }); scene.add(roomDust.points);

  /* ---------- the chair: stitched channels, gold piping, arms, gas lift, casters ---------- */
  const chair = new THREE.Group(), lea = M.leather();
  chair.add(at(rbox(0.54, 0.1, 0.5, lea, 0.045, 6), 0, 0.5, 0));
  for (const cx of [-0.09, 0.09]) chair.add(at(box(0.004, 0.003, 0.46, M.matte('#050505')), cx, 0.551, 0));
  const back = new THREE.Group(); back.add(rbox(0.5, 0.76, 0.085, lea, 0.04, 6));
  for (const cx of [-0.09, 0.09]) back.add(at(box(0.004, 0.7, 0.003, M.matte('#050505')), cx, 0, 0.0435));
  back.add(at(rbox(0.36, 0.16, 0.08, lea, 0.035, 6), 0, 0.47, 0.01));
  for (const cx of [-0.252, 0.252]) back.add(at(rbox(0.006, 0.76, 0.09, M.gold(), 0.003), cx, 0, 0));
  back.position.set(0, 0.98, -0.27); back.rotation.x = -0.12; chair.add(back);
  for (const sx of [-1, 1]) { chair.add(tube([V(sx * 0.27, 0.48, -0.15), V(sx * 0.3, 0.6, -0.12), V(sx * 0.3, 0.66, 0.0), V(sx * 0.3, 0.66, 0.12)], 0.012, M.brushed())); chair.add(at(rbox(0.06, 0.025, 0.26, lea, 0.012), sx * 0.3, 0.68, 0.02)); }
  chair.add(at(mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.18, 32), M.chrome()), 0, 0.36, 0), at(mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.14, 32), M.satin('#151416')), 0, 0.2, 0));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3, endP = V(Math.cos(a) * 0.32, 0.07, Math.sin(a) * 0.32);
    chair.add(mesh(loft(new THREE.CatmullRomCurve3([V(0, 0.13, 0), V(Math.cos(a) * 0.16, 0.1, Math.sin(a) * 0.16), endP]), (t) => [0.022 * (1 - t * 0.35), 0.014], { segments: 20, radial: 16 }), M.satin('#151416')));
    const cast = new THREE.Group(); cast.add(at(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.022, 24), M.matte('#0b0b0b')), 0, 0.03, 0)); cast.children[0].rotation.z = Math.PI / 2;
    cast.position.set(endP.x, 0, endP.z); cast.rotation.y = -a; chair.add(cast);
  }
  chair.position.set(0.22, 0, -1.55); chair.traverse((o) => { o.castShadow = true; o.receiveShadow = true; }); scene.add(chair);

  /* ---------- the designer ---------- */
  const designer = createDesigner(); scene.add(designer.group);
  const rim = L(new THREE.SpotLight('#ffcf8a', 0, 5, 0.45, 0.6, 1.5), 10); rim.position.set(0.95, 2.7, -2.25); rim.target.position.set(0.2, 1.4, -1.3); scene.add(rim.target);
  rim.castShadow = true; rim.shadow.mapSize.set(small ? 512 : 1024, small ? 512 : 1024); rim.shadow.bias = -0.0004;
  const fill = L(new THREE.PointLight('#ffdcae', 0, 2.4, 2), 0.9); fill.position.set(0.6, 1.4, -0.4);

  /* ---------- camera path ---------- */
  const rigAt = (p, l, fov) => Object.assign(rig, { x: p.x, y: p.y, z: p.z, lookX: l.x, lookY: l.y, lookZ: l.z, fov });
  const path = new THREE.CatmullRomCurve3([V(-1.6, 1.78, 3.3), V(-0.75, 1.5, 1.75), V(-2.45, 1.62, -0.2), V(-1.25, 1.5, -2.0), V(-0.44, 1.19, -1.42), V(-0.44, 1.19, -1.12)], false, 'centripetal');
  const aims = new THREE.CatmullRomCurve3([V(-0.1, 1.25, -1.4), V(-0.2, 1.18, -1.1), V(-0.4, 1.2, -1.1), V(-0.47, 1.19, -0.55), V(-0.44, 1.19, -0.55), V(-0.44, 1.19, -0.5)], false, 'centripetal');
  const ease = (x) => x * x * (3 - 2 * x);

  /**
   * t: the camera's place in the film (0 → FILM.length), driven by scroll.
   * lights: 0 → 1 as the room switches on (a time-based beat on page load), with one flicker on the way up.
   * clock: real seconds, for the ambient life (breathing, the mouse, dust) that continues while the camera holds.
   */
  function frame(t, { lights: power = 1, clock = t, dt = 1 / 60 } = {}) {
    const on = power;
    const flick = power > 0.18 && power < 0.3 ? 0.08 : 1;
    const k = on * flick;
    for (const [l, full] of lights) l.intensity = full * k;
    inner.material.emissiveIntensity = 0.55 * k;
    scene.environmentIntensity = 0.12 + 0.55 * k;
    strips.forEach((m) => { m.emissiveIntensity = (m === bulb.material ? 2.5 : 5) * k; });
    scene.fog.density = 0.055 * (1 - 0.75 * seg(t, 5, 7));
    screenM.emissiveIntensity = 0.25 + 0.9 * on + 5.5 * seg(t, FILM.flash, FILM.length) ** 2;
    look.exposure = 0.62 + 0.42 * on + 0.9 * seg(t, FILM.flash + 0.3, FILM.length) ** 2;
    look.bloom = 0.26 + 1.6 * seg(t, FILM.flash, FILM.length) ** 2;
    const u = ease(clamp(t / FILM.length));
    rigAt(path.getPointAt(u), aims.getPointAt(u), 32 - 6 * seg(t, 5.2, FILM.length));
    rig.breathe = 0.006;
    const mx = Math.sin(clock * 0.9) * 0.025, mz = Math.cos(clock * 0.7) * 0.018;
    const hp = designer.update(clock, mx, mz);
    mouse.position.set(hp.x - 0.012, top + 0.002, hp.z + 0.04);
    cursor.position.set(-0.5 + 0.2 - mx * 4, top + 0.42 + mz * 3 + 0.05, -0.5605);
    motes.tick(clock); roomDust.tick(clock);
    stage.render(clock, { force: true });
  }
  renderer.compile(scene, stage.camera);
  frame(FILM.length * 0.6, { lights: 1 }); frame(FILM.length * 0.95, { lights: 1 });
  frame(0, { lights: 0 });
  return { frame, stage, set enabled(v) { stage.enabled = v; }, dispose: () => stage.dispose() };
}
