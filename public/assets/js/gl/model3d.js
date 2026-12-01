// 3D Modelling, live: the monogram is extruded from its flat outline, shown as wireframe, then solid clay,
// then rendered gold — the three viewport modes a modeller works through — on a turntable driven by scroll.
import { createStage, THREE } from '/assets/kit/stage.js';
import { monogramGeometry, gold } from './monogram3d.js';
import { gpuTier } from './gpu.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p, a, b) => clamp((p - a) / (b - a));
const inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const outCubic = (x) => 1 - (1 - x) ** 3;

export function createModel3D(container, { finePointer = false, reduced = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'm3d-gl'; canvas.setAttribute('aria-hidden', 'true');
  container.prepend(canvas);
  const low = gpuTier() === 'low';
  const stage = createStage({ canvas, alpha: true, fov: 30, fitAspect: 0, bloom: false, shadows: false, msaa: low ? 0 : 4, dprMax: low ? 1.25 : 1.75, pointer: false });
  if (!stage.ok) { canvas.remove(); return null; }
  const { scene, rig } = stage;
  stage.studio({ ambient: '#0e0b07', lights: [
    { pos: [-6, 7, 6], size: [7, 5], intensity: 9, color: '#fff0d2' },
    { pos: [7, 3, -6], size: [2, 10], intensity: 16, color: '#ffdca0' },
    { pos: [0, -3, 9], size: [12, 2], intensity: 2.4, color: '#ffffff' },
    { pos: [0.5, 10, 1.5], size: [5, 5], intensity: 5, color: '#fff3dc' },
    { pos: [3, 1, 8], size: [3, 3], intensity: 3, color: '#fff0d0' },
    { pos: [-1, 2.5, 8], size: [8, 4], intensity: 7, color: '#fff3dc' },   // broad front box: gold needs something bright to reflect
    { pos: [0, 6, -3], size: [8, 2], intensity: 8, color: '#ffe2ad' },
    { pos: [7, 2, 5], size: [6, 7], intensity: 9, color: '#fff0d2' },    // wrap-around boxes: the model turns, so its faces
    { pos: [-7, 2, 5], size: [6, 7], intensity: 7, color: '#ffe6b8' },   // reflect a bright surface at every angle
  ], blur: 0.06 });
  stage.look.exposure = 1.15;
  const hemi = new THREE.HemisphereLight('#fff1d6', '#1a120a', 1.2); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff3dc', 1.6); sun.position.set(-3, 5, 4); scene.add(sun);

  const g = monogramGeometry({ height: 2, depth: 0.5, bevel: 0.035, curveSegments: 32 });
  const model = new THREE.Group(); scene.add(model);
  const goldM = gold(), clay = new THREE.MeshStandardMaterial({ color: '#7a6446', roughness: 0.72, metalness: 0.05, flatShading: true });
  const mj = new THREE.Mesh(g.j, clay), mc = new THREE.Mesh(g.c, clay); model.add(mj, mc);
  const wireMat = new THREE.LineBasicMaterial({ color: '#e9c976', transparent: true, opacity: 0.85 });
  const wire = new THREE.Group(); wire.add(new THREE.LineSegments(new THREE.WireframeGeometry(g.j), wireMat), new THREE.LineSegments(new THREE.WireframeGeometry(g.c), wireMat)); model.add(wire);
  const grid = new THREE.GridHelper(12, 24, '#7a5a26', '#33280f'); grid.position.y = -1.3;
  grid.material.transparent = true; grid.material.opacity = 0.7; scene.add(grid);
  Object.assign(rig, { x: 0, y: 0.55, z: 6.4, lookX: 0, lookY: -0.05, lookZ: 0 });

  const lean = { x: 0, y: 0, tx: 0, ty: 0 };
  if (finePointer && !reduced) {
    container.addEventListener('pointermove', (e) => { const r = container.getBoundingClientRect(); lean.ty = ((e.clientX - r.left) / r.width - 0.5) * 0.6; lean.tx = ((e.clientY - r.top) / r.height - 0.5) * 0.3; });
    container.addEventListener('pointerleave', () => { lean.tx = lean.ty = 0; });
  }
  let mode = -1, last = 0;
  return {
    /** p: the service's playhead 0–1. Returns the viewport mode (0 wireframe, 1 solid, 2 render). */
    render(p, time = 0) {
      const dt = Math.min(0.1, Math.max(0, time - last) || 1 / 60); last = time;
      const k = 1 - Math.exp(-dt * 5); lean.x += (lean.tx - lean.x) * k; lean.y += (lean.ty - lean.y) * k;
      model.scale.z = 0.06 + 0.94 * outCubic(seg(p, 0.04, 0.3));
      const m = p < 0.34 ? 0 : p < 0.7 ? 1 : 2;
      if (m !== mode) {
        mj.visible = mc.visible = m > 0;
        mj.material = mc.material = m === 2 ? goldM : clay;
        wire.visible = m < 2; wireMat.opacity = m === 0 ? 0.85 : 0.22;
        mode = m;
      }
      const turn = inOut(seg(p, 0, 0.96));
      model.rotation.y = -1.05 + 1.45 * turn + lean.y + (reduced ? 0 : Math.sin(time * 0.4) * 0.03);
      model.rotation.x = 0.2 - 0.12 * turn + lean.x;
      stage.render(time, { force: true });
      return m;
    },
    set enabled(v) { stage.enabled = v; },
  };
}
