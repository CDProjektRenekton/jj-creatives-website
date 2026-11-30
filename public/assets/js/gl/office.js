// The intro film: a designer's studio at night, built from primitives on the kit's stage.
// The lights come on, the camera crosses the room, arcs behind the designer's shoulder and pushes into the
// monitor, where the JC monogram is open on the canvas. frame(t) draws the shot for film time t (seconds),
// so the film is a pure function of the clock and can be skipped or scrubbed.
import { createStage, THREE, seeded } from '/assets/kit/stage.js';
import { dust } from '/assets/kit/props.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { J, C, monogramGeometry, gold } from './monogram3d.js';

export const FILM = { length: 8.2, flash: 7.25 }; // film seconds: the scroll maps onto this timeline
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------------- materials ---------------- */
const M = {
  gold: () => gold({ roughness: 0.26 }),
  goldSoft: () => gold({ roughness: 0.42, clearcoat: 0 }),
  lacquer: () => new THREE.MeshPhysicalMaterial({ color: '#0d0c0a', roughness: 0.28, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08 }),
  matte: (c = '#141311') => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0.05 }),
  wood: () => new THREE.MeshStandardMaterial({ color: '#1c1610', roughness: 0.6, metalness: 0.1 }),
  fabric: () => new THREE.MeshPhysicalMaterial({ color: '#0c0b0a', roughness: 0.97, sheen: 0.35, sheenColor: '#2e2a25', sheenRoughness: 0.6 }),
  leather: () => new THREE.MeshPhysicalMaterial({ color: '#0e0d0c', roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 }),
  skin: () => new THREE.MeshStandardMaterial({ color: '#9b6f52', roughness: 0.62 }),
  leaf: () => new THREE.MeshStandardMaterial({ color: '#1f3b24', roughness: 0.55, metalness: 0, side: THREE.DoubleSide }),
  glow: (c = '#ffd78f', i = 4) => new THREE.MeshStandardMaterial({ color: '#000000', emissive: c, emissiveIntensity: i }),
};
const mesh = (g, m, { cast = true, receive = true } = {}) => { const x = new THREE.Mesh(g, m); x.castShadow = cast; x.receiveShadow = receive; return x; };
const box = (w, h, d, m, r = 0) => mesh(r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d), m);
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const rod = (a, b, r, m) => { const d = b.clone().sub(a); const o = mesh(new THREE.CylinderGeometry(r, r, d.length(), 20), m); o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o; };
const limb = (a, b, r, m) => { const d = b.clone().sub(a); const o = mesh(new THREE.CapsuleGeometry(r, Math.max(0.001, d.length()), 6, 16), m); o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o; };

/* ---------------- painted textures ---------------- */
const GOLD_STOPS = [[0, '#c8963f'], [0.3, '#f3d98c'], [0.5, '#fff1c0'], [0.72, '#d9b064'], [1, '#a87a32']];
function paint(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d');
  draw(x, w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const goldFill = (x, x0, y0, x1, y1) => { const g = x.createLinearGradient(x0, y0, x1, y1); GOLD_STOPS.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
const tex = {
  plaster: () => paint(512, 512, (x, w, h) => { x.fillStyle = '#191817'; x.fillRect(0, 0, w, h); const r = seeded(4); for (let i = 0; i < 9000; i++) { const v = 18 + r() * 16; x.fillStyle = `rgba(${v},${v - 1},${v - 3},${0.25 + r() * 0.3})`; x.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); } }),
  goodDesign: () => paint(600, 800, (x, w, h) => { x.fillStyle = '#0c0b0a'; x.fillRect(0, 0, w, h); x.fillStyle = goldFill(x, 0, 0, w, h); x.font = '800 128px Archivo, Arial, sans-serif'; ['GOOD', 'DESIGN', 'GOOD', 'MOOD'].forEach((s, i) => x.fillText(s, 52, 210 + i * 140)); }),
  arches: () => paint(600, 800, (x, w, h) => { x.fillStyle = '#0c0b0a'; x.fillRect(0, 0, w, h); x.strokeStyle = goldFill(x, 0, 0, w, h); x.lineWidth = 14; for (let i = 0; i < 6; i++) { const r = 70 + i * 38; x.beginPath(); x.moveTo(w / 2 - r, h); x.lineTo(w / 2 - r, 380); x.arc(w / 2, 380, r, Math.PI, 0); x.lineTo(w / 2 + r, h); x.stroke(); } }),
  moon: () => paint(600, 800, (x, w, h) => { x.fillStyle = '#0c0b0a'; x.fillRect(0, 0, w, h); const g = x.createRadialGradient(270, 360, 20, 300, 400, 200); g.addColorStop(0, '#fbe6a6'); g.addColorStop(0.6, '#c9993f'); g.addColorStop(1, '#7a5420'); x.fillStyle = g; x.beginPath(); x.arc(300, 400, 200, 0, 7); x.fill(); const r = seeded(9); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(60,38,12,${r() * 0.35})`; x.beginPath(); x.arc(300 + (r() - 0.5) * 340, 400 + (r() - 0.5) * 340, 2 + r() * 16, 0, 7); x.fill(); } }),
  star: () => paint(600, 800, (x, w, h) => { x.fillStyle = '#0c0b0a'; x.fillRect(0, 0, w, h); x.fillStyle = goldFill(x, 150, 150, 450, 650); x.beginPath(); const c = [300, 400]; x.moveTo(c[0], 130); x.quadraticCurveTo(c[0] + 18, c[1] - 18, c[0] + 230, c[1]); x.quadraticCurveTo(c[0] + 18, c[1] + 18, c[0], 670); x.quadraticCurveTo(c[0] - 18, c[1] + 18, c[0] - 230, c[1]); x.quadraticCurveTo(c[0] - 18, c[1] - 18, c[0], 130); x.fill(); }),
  spine: (title) => paint(1024, 128, (x, w, h) => { x.fillStyle = '#121110'; x.fillRect(0, 0, w, h); x.fillStyle = goldFill(x, 0, 0, w, 0); x.font = '600 58px Archivo, Arial, sans-serif'; x.fillText(title, 46, 84); x.fillRect(w - 70, 30, 6, 68); }),
  mug: () => paint(1024, 256, (x, w, h) => { x.fillStyle = '#0d0c0b'; x.fillRect(0, 0, w, h); x.fillStyle = goldFill(x, 0, 0, w, 0); x.font = '700 52px Archivo, Arial, sans-serif'; ['DESIGN', 'CREATE', 'INSPIRE'].forEach((s, i) => x.fillText(s, 330, 70 + i * 62)); }),
  keys: () => paint(512, 160, (x, w, h) => { x.fillStyle = '#0d0c0b'; x.fillRect(0, 0, w, h); x.fillStyle = '#1c1a17'; for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) x.fillRect(10 + c * 33, 10 + r * 29, 28, 24); }),
  aa: () => paint(256, 256, (x, w, h) => { x.fillStyle = '#efe8d8'; x.fillRect(0, 0, w, h); x.fillStyle = '#b9893a'; x.font = '700 120px Georgia, serif'; x.fillText('Aa', 40, 170); }),
  swatch: () => paint(256, 320, (x, w, h) => { x.fillStyle = '#efe8d8'; x.fillRect(0, 0, w, h); ['#14110c', '#c9993f', '#e9c976', '#5a4320', '#8f6a2f', '#2a2116', '#f3e3b0', '#a87a32', '#3a2c18'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(52 + (i % 3) * 76, 60 + Math.floor(i / 3) * 90, 30, 0, 7); x.fill(); }); }),
  photo: () => paint(256, 320, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#d9d4cc'); g.addColorStop(1, '#3d3a36'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#efe8d8'; x.fillRect(0, 0, w, 14); x.fillRect(0, h - 40, w, 40); x.fillStyle = 'rgba(20,18,16,.7)'; x.beginPath(); x.moveTo(0, 230); x.lineTo(120, 150); x.lineTo(256, 240); x.lineTo(256, 280); x.lineTo(0, 280); x.fill(); }),
  // the monitor: a design app with the JC open on its artboard
  screen: () => paint(1600, 920, (x, w, h) => {
    x.fillStyle = '#121212'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#1b1b1b'; x.fillRect(0, 0, w, 44); x.fillRect(0, 44, 64, h); x.fillRect(w - 300, 44, 300, h);
    x.fillStyle = '#2a2a2a'; for (let i = 0; i < 11; i++) x.fillRect(18, 70 + i * 52, 28, 28);
    for (let i = 0; i < 12; i++) { x.fillStyle = i === 2 ? '#3a3020' : '#232323'; x.fillRect(w - 284, 70 + i * 40, 268, 32); }
    x.fillStyle = '#e9c976'; x.fillRect(w - 276, 152, 10, 16);
    x.fillStyle = '#0b0a08'; x.fillRect(150, 90, w - 520, h - 140);
    const cx = 150 + (w - 520) / 2, cy = 90 + (h - 140) / 2, s = 0.36;
    x.save(); x.translate(cx - 514 * s, cy - 495 * s); x.scale(s, s);
    x.strokeStyle = 'rgba(201,166,90,.45)'; x.lineWidth = 3 / s * 0.5;
    [[367, 550, 367], [367, 550, 220], [660.5, 623.5, 367], [660.5, 623.5, 220]].forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.stroke(); });
    x.beginPath(); [0, 148, 550, 697].forEach((y) => { x.moveTo(-300, y); x.lineTo(1330, y); }); [0, 367, 587, 734, 1028].forEach((v) => { x.moveTo(v, -260); x.lineTo(v, 1250); }); x.setLineDash([12, 14]); x.stroke(); x.setLineDash([]);
    x.fillStyle = goldFill(x, 0, 0, 1028, 0); x.fill(new Path2D(J)); x.fill(new Path2D(C));
    x.strokeStyle = '#5fa8ff'; x.lineWidth = 3 / s; x.strokeRect(-20, -20, 1068, 1031);
    x.fillStyle = '#ffffff'; [[-20, -20], [514, -20], [1048, -20], [-20, 495], [1048, 495], [-20, 1011], [514, 1011], [1048, 1011]].forEach(([a, b]) => x.fillRect(a - 9 / s, b - 9 / s, 18 / s, 18 / s));
    x.restore();
    x.fillStyle = '#8a8a8a'; x.font = '500 20px Archivo, Arial, sans-serif'; x.fillText('JC_monogram.ai  @ 100%', 84, 29);
  }),
};

/* ---------------- the set ---------------- */
function leafShape() { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.09, 0.08, 0.1, 0.24, 0, 0.36); s.bezierCurveTo(-0.1, 0.24, -0.09, 0.08, 0, 0); return new THREE.ShapeGeometry(s, 8); }
function plant(rnd, { leaves = 30, spread = 0.5, height = 1.1, size = 1, pot }) {
  const g = new THREE.Group(), lg = leafShape(), lm = M.leaf();
  if (pot) g.add(pot);
  for (let i = 0; i < leaves; i++) {
    const a = rnd() * Math.PI * 2, h = 0.25 + rnd() * height, r = rnd() * spread;
    const l = mesh(lg, lm, { receive: false }); l.scale.setScalar(size * (0.7 + rnd() * 0.8));
    l.position.set(Math.cos(a) * r, h, Math.sin(a) * r); l.rotation.set(-0.6 - rnd() * 0.9, a + Math.PI / 2, (rnd() - 0.5) * 0.8);
    g.add(l);
  }
  return g;
}
function poster(texture, w, h) {
  const g = new THREE.Group();
  g.add(box(w + 0.05, h + 0.05, 0.03, M.gold()));
  const p = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.55, metalness: 0.25 }), { cast: false }); p.position.z = 0.017; g.add(p);
  return g;
}
function figurine() { // the gold collectible bear on the shelf
  const g = new THREE.Group(), m = M.gold();
  g.add(at(box(0.1, 0.12, 0.07, m, 0.02), 0, 0.14, 0));
  g.add(at(mesh(new THREE.SphereGeometry(0.06, 24, 16), m), 0, 0.26, 0));
  g.add(at(mesh(new THREE.SphereGeometry(0.022, 16, 12), m), -0.045, 0.31, 0), at(mesh(new THREE.SphereGeometry(0.022, 16, 12), m), 0.045, 0.31, 0));
  g.add(at(box(0.04, 0.09, 0.05, m, 0.012), -0.03, 0.045, 0), at(box(0.04, 0.09, 0.05, m, 0.012), 0.03, 0.045, 0));
  g.add(at(box(0.03, 0.09, 0.04, m, 0.01), -0.07, 0.15, 0), at(box(0.03, 0.09, 0.04, m, 0.01), 0.07, 0.15, 0));
  return g;
}

export async function createOffice({ canvas, small = false }) {
  if (document.fonts?.load) await Promise.race([Promise.all([document.fonts.load('800 60px Archivo'), document.fonts.load('600 40px Archivo')]), new Promise((r) => setTimeout(r, 1200))]).catch(() => {});
  const stage = createStage({ canvas, background: '#070605', fov: 32, bloom: true, shadows: true, msaa: small ? 0 : 4, dprMax: small ? 1.4 : 1.6, pointer: false });
  if (!stage.ok) return null;
  const { scene, rig, look, renderer } = stage;
  stage.studio({ ambient: '#0a0806', intensity: 0.55, lights: [
    { pos: [-4, 5, 4], size: [5, 4], intensity: 6, color: '#ffe3b5' },
    { pos: [4, 3, -4], size: [2, 8], intensity: 9, color: '#ffd596' },
    { pos: [0, 6, 2], size: [6, 3], intensity: 4, color: '#fff0d6' },
  ] });
  Object.assign(look, { bloom: 0.28, bloomThreshold: 0.8, vignette: 0.5, grain: 0.04, contrast: 1.08, temperature: 0.14, lift: 0.008, fadeColor: { r: 0.03, g: 0.025, b: 0.02 } });
  scene.fog = new THREE.FogExp2('#070605', 0.075);
  const rnd = seeded(21);
  const lights = []; // [light, fullIntensity]
  const strips = [];
  const L = (l, full) => { l.intensity = 0; lights.push([l, full]); scene.add(l); return l; };

  /* room */
  const plaster = tex.plaster(); plaster.wrapS = plaster.wrapT = THREE.RepeatWrapping; plaster.repeat.set(3, 2);
  const wallM = new THREE.MeshStandardMaterial({ map: plaster, roughness: 0.95, color: '#ffffff' });
  const floor = mesh(new THREE.PlaneGeometry(14, 10), new THREE.MeshPhysicalMaterial({ color: '#0b0a09', roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25 }), { cast: false }); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  scene.add(at(mesh(new THREE.PlaneGeometry(14, 4.5), wallM, { cast: false }), 0, 2.25, -2.4));
  const left = mesh(new THREE.PlaneGeometry(8, 4.5), wallM, { cast: false }); left.rotation.y = Math.PI / 2; scene.add(at(left, -3.3, 2.25, 0.6));
  const right = mesh(new THREE.PlaneGeometry(8, 4.5), wallM, { cast: false }); right.rotation.y = -Math.PI / 2; scene.add(at(right, 3.5, 2.25, 0.6));

  /* shelves, left of the back wall, lit from under each board */
  const shelfM = M.wood();
  [1.05, 1.6, 2.15, 2.7].forEach((y, si) => {
    scene.add(at(box(1.5, 0.04, 0.34, shelfM), -2.35, y, -2.22));
    const strip = at(box(1.44, 0.008, 0.012, M.glow('#ffcf7a', 0)), -2.35, y - 0.025, -2.08); strips.push(strip.material); strip.castShadow = false; scene.add(strip);
    const pl = L(new THREE.PointLight('#ffc874', 0, 1.6, 2), 1.6); pl.position.set(-2.35, y - 0.12, -2.0);
    let x = -3.0;
    while (x < -1.7) {
      if (si === 1 && x > -2.7 && x < -2.35) { const f = figurine(); f.position.set(-2.55, y + 0.02, -2.2); f.rotation.y = 0.4; scene.add(f); x = -2.3; continue; }
      if (si === 2 && x > -2.4 && x < -2.0) { const pot = at(mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.12, 24), M.gold()), 0, 0.06, 0); const p = plant(rnd, { leaves: 26, spread: 0.12, height: 0.18, size: 0.42, pot }); p.position.set(-2.2, y + 0.02, -2.22); scene.add(p); x = -1.95; continue; }
      const bw = 0.035 + rnd() * 0.035, bh = 0.2 + rnd() * 0.12;
      const b = box(bw, bh, 0.22, rnd() < 0.22 ? M.goldSoft() : M.matte(['#121110', '#1a1714', '#0e0d0c'][Math.floor(rnd() * 3)]));
      b.position.set(x + bw / 2, y + 0.02 + bh / 2, -2.24); b.rotation.z = rnd() < 0.1 ? 0.12 : 0; scene.add(b);
      x += bw + 0.004;
    }
  });
  const trail = plant(rnd, { leaves: 40, spread: 0.18, height: 0.5, size: 0.38 }); trail.position.set(-1.75, 2.2, -2.2); trail.rotation.x = Math.PI; scene.add(trail);

  /* posters with gallery light */
  [[tex.goodDesign(), -0.7], [tex.arches(), 0.1], [tex.moon(), 0.9], [tex.star(), 1.75]].forEach(([t, x], i) => {
    const p = poster(t, 0.6, 0.8); p.position.set(x, 2.0 + (i === 3 ? 0.08 : 0), -2.37); scene.add(p);
  });
  [-0.3, 1.3].forEach((x) => { const s = L(new THREE.SpotLight('#ffd9a0', 0, 5, 0.55, 0.7, 1.6), 5); s.position.set(x, 3.6, -1.2); s.target.position.set(x, 1.9, -2.4); scene.add(s.target); });

  /* mood board */
  const board = new THREE.Group(), wire = M.gold();
  for (let i = 0; i <= 6; i++) board.add(at(box(0.006, 0.66, 0.006, wire), -0.36 + i * 0.12, 0, 0));
  for (let i = 0; i <= 5; i++) board.add(at(box(0.72, 0.006, 0.006, wire), 0, -0.33 + i * 0.132, 0));
  [[tex.aa(), -0.2, 0.06, 0.18, 0.18], [tex.photo(), 0.04, 0.12, 0.15, 0.19], [tex.swatch(), 0.22, -0.08, 0.15, 0.19], [tex.photo(), -0.1, -0.18, 0.13, 0.16]].forEach(([t, x, y, w, h]) => {
    const c = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 }), { cast: false }); c.position.set(x, y, 0.012); c.rotation.z = (rnd() - 0.5) * 0.08; board.add(c);
    board.add(at(box(0.02, 0.03, 0.01, wire), x, y + h / 2, 0.02));
  });
  board.position.set(2.75, 1.55, -2.36); scene.add(board);

  /* desk and its still life */
  const desk = new THREE.Group();
  desk.add(at(box(3.0, 0.05, 1.15, new THREE.MeshPhysicalMaterial({ color: '#0d0c0a', roughness: 0.48, clearcoat: 0.3, clearcoatRoughness: 0.4 })), 0, 0.755, -0.75));
  desk.add(at(box(0.05, 0.73, 1.05, M.matte('#0f0e0d')), -1.42, 0.365, -0.75), at(box(0.05, 0.73, 1.05, M.matte('#0f0e0d')), 1.42, 0.365, -0.75));
  desk.add(at(box(2.8, 0.42, 0.03, M.matte('#0f0e0d')), 0, 0.52, -0.25));
  desk.add(at(box(3.0, 0.008, 0.012, M.gold()), 0, 0.735, -0.18));
  scene.add(desk);
  const top = 0.78;
  // books: Graphic Design, Branding, Typography, Visual Identity
  ['Visual Identity', 'Typography', 'Branding', 'Graphic Design'].forEach((title, i) => {
    const w = 0.62 - i * 0.02, h = 0.055, d = 0.42;
    const mats = [M.matte('#d8d2c4'), M.matte('#d8d2c4'), M.matte('#141210'), M.matte('#141210'), new THREE.MeshStandardMaterial({ map: tex.spine(title), roughness: 0.6 }), M.matte('#141210')];
    const b = mesh(new THREE.BoxGeometry(w, h, d), mats); b.position.set(-1.1, top + h / 2 + i * h, -0.42); b.rotation.y = (rnd() - 0.5) * 0.12; scene.add(b);
  });
  const sculpt = mesh(new THREE.IcosahedronGeometry(0.1, 1), gold({ roughness: 0.38, flatShading: true, color: '#c9a04f' })); sculpt.scale.set(1, 1.18, 1.05); sculpt.position.set(-1.12, top + 0.22 + 0.12, -0.42); sculpt.rotation.y = 0.5; scene.add(sculpt);
  // monitor, its screen facing the designer
  const mon = new THREE.Group();
  mon.add(at(box(0.3, 0.014, 0.2, M.matte('#1a1917')), 0, 0.007, 0));
  mon.add(at(box(0.05, 0.34, 0.03, M.matte('#1a1917')), 0, 0.18, 0.04));
  const panel = at(box(0.96, 0.56, 0.035, M.lacquer(), 0.01), 0, 0.42, 0); mon.add(panel);
  const screenTex = tex.screen();
  const screenM = new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveMap: screenTex, emissiveIntensity: 0, roughness: 0.92, metalness: 0 });
  const screen = mesh(new THREE.PlaneGeometry(0.92, 0.529), screenM, { cast: false }); screen.position.set(0, 0.42, -0.0185); screen.rotation.y = Math.PI; mon.add(screen);
  const emblemG = monogramGeometry({ height: 0.11, depth: 0.006, bevel: 0.002, curveSegments: 24 });
  const emblem = new THREE.Group(); emblem.add(mesh(emblemG.j, M.gold()), mesh(emblemG.c, M.gold())); emblem.position.set(0, 0.45, 0.021); mon.add(emblem);
  mon.position.set(-0.5, top, -0.55); scene.add(mon);
  const screenLight = L(new THREE.PointLight('#ffe6b8', 0, 2.2, 2), 1.4); screenLight.position.set(-0.5, 1.2, -0.85);
  const cursor = mesh(new THREE.PlaneGeometry(0.008, 0.012), M.glow('#fff1c2', 0.7), { cast: false }); cursor.rotation.y = Math.PI; scene.add(cursor);
  // keyboard, mouse, tablet, mug with pens, gold cube
  const kb = box(0.44, 0.018, 0.14, new THREE.MeshStandardMaterial({ map: tex.keys(), roughness: 0.6 })); kb.position.set(-0.32, top + 0.009, -0.95); kb.rotation.y = Math.PI; scene.add(kb);
  const mouse = box(0.06, 0.025, 0.1, M.lacquer(), 0.012); scene.add(mouse);
  const pad = box(0.34, 0.008, 0.24, M.matte('#151412')); pad.position.set(0.32, top + 0.004, -0.98); scene.add(pad);
  const tab = new THREE.Group(); tab.add(at(box(0.42, 0.29, 0.012, M.lacquer(), 0.01), 0, 0.17, 0)); tab.add(at(box(0.4, 0.27, 0.002, M.lacquer()), 0, 0.17, 0.007));
  tab.add(rod(V(-0.12, 0, -0.08), V(-0.12, 0.13, 0.02), 0.006, M.gold()), rod(V(0.12, 0, -0.08), V(0.12, 0.13, 0.02), 0.006, M.gold()));
  tab.rotation.x = -0.32; tab.rotation.y = -0.35; tab.position.set(1.12, top, -0.42); scene.add(tab);
  const mug = new THREE.Group();
  mug.add(mesh(new THREE.CylinderGeometry(0.055, 0.052, 0.12, 40, 1, true), new THREE.MeshPhysicalMaterial({ map: tex.mug(), roughness: 0.2, clearcoat: 1, side: THREE.DoubleSide })));
  mug.add(at(mesh(new THREE.TorusGeometry(0.055, 0.004, 8, 48), M.gold()), 0, 0.06, 0)); mug.children[1].rotation.x = Math.PI / 2;
  const handle = mesh(new THREE.TorusGeometry(0.03, 0.008, 10, 24, Math.PI), M.lacquer()); handle.rotation.z = -Math.PI / 2; handle.position.set(0.058, 0, 0); mug.add(handle);
  for (let i = 0; i < 6; i++) { const a = rnd() * 6.28, r = rnd() * 0.03; mug.add(rod(V(Math.cos(a) * r, -0.03, Math.sin(a) * r), V(Math.cos(a) * r * 2.4 + (rnd() - 0.5) * 0.04, 0.16 + rnd() * 0.05, Math.sin(a) * r * 2.4), 0.0045, rnd() < 0.5 ? M.gold() : M.lacquer())); }
  mug.position.set(0.55, top + 0.06, -0.33); mug.rotation.y = -0.9; scene.add(mug);
  scene.add(at(box(0.09, 0.05, 0.09, M.gold(), 0.006), 0.82, top + 0.025, -0.24));
  const bigPot = at(box(0.36, 0.36, 0.36, M.gold(), 0.02), 0, 0.18, 0);
  const tall = plant(rnd, { leaves: 46, spread: 0.32, height: 1.25, size: 1.15, pot: bigPot }); tall.position.set(3.0, 0, -1.9); scene.add(tall);

  /* the lamp: arm, shade, bulb, a cone of light with dust in it */
  const lamp = new THREE.Group(), lampM = M.lacquer();
  lamp.add(at(mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.03, 32), lampM), 0, 0.015, 0));
  lamp.add(rod(V(0, 0.02, 0), V(0.08, 0.62, 0.04), 0.012, lampM), rod(V(0.08, 0.62, 0.04), V(0.42, 0.86, 0.18), 0.012, lampM));
  const shade = mesh(new THREE.SphereGeometry(0.17, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), [lampM][0]); shade.material.side = THREE.DoubleSide; shade.position.set(0.48, 0.86, 0.2); shade.rotation.set(0.25, 0, -0.35); lamp.add(shade);
  const inner = mesh(new THREE.SphereGeometry(0.165, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffd590', emissiveIntensity: 0, side: THREE.BackSide })); inner.position.copy(shade.position); inner.rotation.copy(shade.rotation); lamp.add(inner);
  lamp.position.set(-1.3, top, -0.98); scene.add(lamp);
  const lampWorld = new THREE.Vector3(); shade.getWorldPosition(lampWorld); lamp.updateMatrixWorld(); shade.getWorldPosition(lampWorld);
  const spot = L(new THREE.SpotLight('#ffcd85', 0, 6, 0.75, 0.55, 1.4), 8); spot.position.copy(lampWorld).add(V(0, -0.04, 0));
  spot.target.position.set(-0.45, top, -0.55); scene.add(spot.target);
  spot.castShadow = true; spot.shadow.mapSize.set(small ? 512 : 1024, small ? 512 : 1024); spot.shadow.bias = -0.0004; spot.shadow.radius = 4;
  const motes = dust({ count: small ? 160 : 320, box: [2.4, 1.4, 1.6], center: [-0.7, 1.25, -0.7], size: 0.022, color: '#ffe0a8', opacity: 0.45, seed: 5 }); scene.add(motes.points);
  const roomDust = dust({ count: small ? 140 : 260, box: [6, 2.8, 5], center: [0, 1.5, 0.3], size: 0.018, color: '#ffe8bf', opacity: 0.22, seed: 8 }); scene.add(roomDust.points);

  /* the chair and the designer, hood up, thinking */
  const chair = new THREE.Group(), lea = M.leather();
  chair.add(at(box(0.56, 0.09, 0.52, lea, 0.04), 0, 0.5, 0));
  const back = at(box(0.56, 0.86, 0.1, lea, 0.05), 0, 1.0, -0.3); back.rotation.x = -0.12; chair.add(back);
  chair.add(at(box(0.004, 0.86, 0.11, M.gold()), -0.285, 1.0, -0.29), at(box(0.004, 0.86, 0.11, M.gold()), 0.285, 1.0, -0.29));
  chair.add(at(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 16), M.matte('#1b1a18')), 0, 0.28, 0));
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; chair.add(rod(V(0, 0.08, 0), V(Math.cos(a) * 0.3, 0.04, Math.sin(a) * 0.3), 0.016, M.matte('#1b1a18'))); }
  chair.position.set(0.22, 0, -1.55); scene.add(chair);
  const fab = M.fabric(), skin = M.skin();
  const rim = L(new THREE.SpotLight('#ffcf8a', 0, 5, 0.45, 0.6, 1.5), 9); rim.position.set(0.95, 2.7, -2.25); rim.target.position.set(0.2, 1.45, -1.3); scene.add(rim.target);
  const person = new THREE.Group(); scene.add(person);
  const torso = mesh(new THREE.CapsuleGeometry(0.2, 0.36, 8, 20), fab); torso.scale.set(1.38, 1, 0.85); torso.position.set(0.22, 1.02, -1.4); torso.rotation.x = 0.16; person.add(torso);
  const hood = mesh(new THREE.SphereGeometry(0.17, 36, 24), fab); hood.scale.set(1.08, 1.25, 1.22); person.add(hood);
  const hollow = mesh(new THREE.SphereGeometry(0.115, 24, 16), new THREE.MeshBasicMaterial({ color: '#020202' })); hollow.scale.set(1, 1.1, 0.5); person.add(hollow);
  const head = new THREE.Vector3(0.2, 1.52, -1.27);
  [[0.0, 1.3, -1.38], [0.44, 1.3, -1.38]].forEach(([x, y, z]) => person.add(at(mesh(new THREE.SphereGeometry(0.12, 20, 14), fab), x, y, z)));
  person.add(limb(V(0.42, 0.62, -1.3), V(0.42, 0.62, -0.95), 0.085, fab), limb(V(0.02, 0.62, -1.3), V(0.02, 0.62, -0.95), 0.085, fab));
  person.add(limb(V(0.42, 0.62, -0.92), V(0.42, 0.12, -0.9), 0.07, fab), limb(V(0.02, 0.62, -0.92), V(0.02, 0.12, -0.9), 0.07, fab));
  // right arm (toward −x): elbow on the desk, hand at the chin
  const rEl = V(-0.08, 0.84, -1.02), rHand = V(0.12, 1.36, -1.12);
  person.add(limb(V(0.0, 1.27, -1.38), rEl, 0.075, fab), limb(rEl, rHand.clone().add(V(-0.02, -0.06, 0)), 0.065, fab));
  const rh = at(mesh(new THREE.SphereGeometry(0.048, 20, 14), skin), rHand.x, rHand.y, rHand.z); rh.scale.set(1, 1.2, 0.9); person.add(rh);
  const watch = mesh(new THREE.TorusGeometry(0.05, 0.012, 10, 32), M.gold()); watch.position.copy(rEl.clone().lerp(rHand, 0.78)); watch.lookAt(rHand); person.add(watch);
  // left arm reaches the mouse; the hand moves
  const lShoulder = V(0.46, 1.27, -1.38), lEl = V(0.5, 0.88, -1.15);
  const lUpper = limb(lShoulder, lEl, 0.075, fab); person.add(lUpper);
  const lFore = mesh(new THREE.CapsuleGeometry(0.062, 1, 6, 16), fab); person.add(lFore);
  const orient = (o, a, b) => { const d = b.clone().sub(a); o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); o.scale.set(1, d.length(), 1); };
  const lh = mesh(new THREE.SphereGeometry(0.045, 20, 14), skin); lh.scale.set(1.1, 0.7, 1.3); person.add(lh);

  /* shader warm-up and first frame */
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
    inner.material.emissiveIntensity = 2.2 * k;
    scene.environmentIntensity = 0.12 + 0.55 * k;
    strips.forEach((m) => { m.emissiveIntensity = 5 * k; });
    scene.fog.density = 0.06 * (1 - 0.75 * seg(t, 5, 7));
    screenM.emissiveIntensity = 0.25 + 0.9 * on + 5.5 * seg(t, FILM.flash, FILM.length) ** 2;
    look.exposure = 0.6 + 0.4 * on + 0.9 * seg(t, FILM.flash + 0.3, FILM.length) ** 2;
    look.bloom = 0.28 + 1.6 * seg(t, FILM.flash, FILM.length) ** 2;
    // camera: across the room, around the desk, over the shoulder, into the screen
    const u = ease(clamp(t / FILM.length));
    rigAt(path.getPointAt(u), aims.getPointAt(u), 32 - 6 * seg(t, 5.2, FILM.length));
    rig.breathe = 0.006;
    // the designer breathes, thinks, works the mouse; the cursor answers on screen
    const br = Math.sin(clock * 1.4) * 0.01;
    torso.scale.y = 1 + br; hood.position.copy(head).add(V(0, br * 0.4, 0)); hood.rotation.set(0.42, -0.32 + Math.sin(clock * 0.3) * 0.03, 0.06);
    hollow.position.copy(hood.position).add(V(-0.03, -0.03, 0.13)); hollow.rotation.copy(hood.rotation);
    const mx = 0.3 + Math.sin(clock * 0.9) * 0.03, mz = -0.98 + Math.cos(clock * 0.7) * 0.02;
    mouse.position.set(mx, top + 0.0125, mz); lh.position.set(mx, top + 0.04, mz - 0.01);
    orient(lFore, lEl, lh.position.clone().add(V(0, 0.01, -0.05)));
    cursor.position.set(-0.5 + 0.18 - (mx - 0.3) * 4, top + 0.42 + (mz + 0.98) * 3 + 0.05, -0.574);
    motes.tick(clock); roomDust.tick(clock);
    stage.render(clock, { force: true });
  }
  renderer.compile(scene, stage.camera);
  frame(FILM.length * 0.6, { lights: 1 }); frame(FILM.length * 0.95, { lights: 1 });
  frame(0, { lights: 0 });
  return { frame, stage, set enabled(v) { stage.enabled = v; }, dispose: () => stage.dispose() };
}
