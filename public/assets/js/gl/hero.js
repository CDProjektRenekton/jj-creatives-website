// Home hero on the kit's 3D stage: the gold JC monogram assembles out of particles, then the scroll
// moves the camera — first to frame the mark dead centre, then through the dark channel inside the C.
// Everything on screen is a pure function of (a = assembly 0–1, p = scroll 0–2, time, pointer).
import { createStage, THREE, seeded } from '/assets/kit/stage.js';
import { monogramGeometry, sampleMonogram, gold } from './monogram3d.js';
import { gpuTier } from './gpu.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p, a, b) => clamp((p - a) / (b - a));
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const outCubic = (x) => 1 - (1 - x) ** 3;
const inQuad = (x) => x * x;
const lerp = (a, b, k) => a + (b - a) * k;

export function createHero3D({ canvas, anchor, reduced = false, finePointer = false }) {
  const small = innerWidth < 860;
  const low = gpuTier() === 'low';
  const stage = createStage({ canvas, background: '#0b0a08', fov: 30, fitAspect: 0, bloom: true, shadows: false, msaa: small || low ? 0 : 2, dprMax: small ? 1.25 : low ? 1 : 1.4, dprMin: 0.75, pointer: false });
  if (!stage.ok) return null;
  const { scene, rig, look } = stage;
  stage.studio({ ambient: '#0e0b07', lights: [
    { pos: [-6, 7, 6], size: [7, 5], intensity: 9, color: '#fff0d2' },
    { pos: [7, 3, -6], size: [2, 10], intensity: 16, color: '#ffdca0' },
    { pos: [0, -3, 9], size: [12, 2], intensity: 2.4, color: '#ffffff' },
    { pos: [0, -7, 12], size: [14, 5], intensity: 6, color: '#ffe9c4' },   // seen in the face while the mark rests above the eye line
    { pos: [0.5, 10, 1.5], size: [5, 5], intensity: 5, color: '#fff3dc' },
    { pos: [3, 1, 8], size: [3, 3], intensity: 3, color: '#fff0d0' },
  ] });
  Object.assign(look, { bloom: 0.2, bloomThreshold: 0.88, vignette: 0.42, grain: 0.03, contrast: 1.06, temperature: 0.1, fadeColor: { r: 0.043, g: 0.039, b: 0.031 } });
  scene.fog = new THREE.FogExp2('#0b0a08', 0.018);

  /* the mark */
  const HGT = 2, DEPTH = 0.28;
  const g = monogramGeometry({ height: HGT, depth: DEPTH, bevel: 0.032 });
  const matJ = gold({ transparent: true }), matC = gold({ transparent: true });
  const logo = new THREE.Group(), body = new THREE.Group();
  const j = new THREE.Mesh(g.j, matJ);
  const cPivot = new THREE.Group(), c = new THREE.Mesh(g.c, matC);
  cPivot.position.copy(g.cCentre); c.position.copy(g.cCentre).negate(); cPivot.add(c);
  body.add(j, cPivot); logo.add(body); scene.add(logo);

  /* particles that fly in and become the mark */
  const rnd = seeded(11), N = small ? 2600 : 5200;
  const target = sampleMonogram(N, rnd, { height: HGT, depth: DEPTH });
  const start = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const th = rnd() * Math.PI * 2, ph = Math.acos(2 * rnd() - 1), r = 3.5 + rnd() * 6;
    start[i * 3] = Math.sin(ph) * Math.cos(th) * r; start[i * 3 + 1] = Math.sin(ph) * Math.sin(th) * r * 0.7; start[i * 3 + 2] = Math.cos(ph) * r * 0.6 + 2;
    seed[i] = rnd();
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(start, 3));
  pg.setAttribute('aTarget', new THREE.BufferAttribute(target, 3));
  pg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const pm = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uA: { value: 1 }, uFade: { value: 0 }, uScale: { value: 900 }, uTime: { value: 0 } },
    vertexShader: /* glsl */ `attribute vec3 aTarget; attribute float aSeed; uniform float uA, uScale, uTime; varying float vMove; varying float vSeed;
      void main(){
        float k = clamp((uA - aSeed * 0.25) / 0.45, 0.0, 1.0); k = 1.0 - pow(1.0 - k, 3.0);
        float sw = (1.0 - k) * (2.4 + aSeed * 2.0);
        vec3 s = position; float c = cos(sw), n = sin(sw); s.xz = mat2(c, -n, n, c) * s.xz;
        vec3 q = mix(s, aTarget, k);
        q += vec3(sin(uTime * 1.3 + aSeed * 40.0), cos(uTime * 1.1 + aSeed * 31.0), 0.0) * 0.006 * k;
        vec4 mv = modelViewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mv;
        vMove = 1.0 - k; vSeed = aSeed;
        gl_PointSize = (0.07 + vMove * 0.025) * uScale / -mv.z;
      }`,
    fragmentShader: /* glsl */ `uniform float uFade; varying float vMove; varying float vSeed;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d);
        vec3 col = mix(vec3(1.0, 0.84, 0.48), vec3(1.0, 0.96, 0.82), vSeed);
        gl_FragColor = vec4(col * (1.5 + vMove * 0.2), a * (1.0 - uFade) * (0.8 - vMove * 0.55)); }`,
  });
  pm.depthTest = false; // the sparks sit on the mark's surface and hand over to the metal; they must not be hidden by it
  const swarm = new THREE.Points(pg, pm); swarm.frustumCulled = false; swarm.renderOrder = 10; body.add(swarm);

  /* embers: a deep field the camera travels through on the dive */
  const E = small ? 450 : 1100, ep = new Float32Array(E * 3), es = new Float32Array(E);
  for (let i = 0; i < E; i++) { ep[i * 3] = (rnd() - 0.5) * 16; ep[i * 3 + 1] = (rnd() - 0.5) * 10; ep[i * 3 + 2] = 8 - rnd() * 40; es[i] = rnd(); }
  const eg = new THREE.BufferGeometry();
  eg.setAttribute('position', new THREE.BufferAttribute(ep, 3)); eg.setAttribute('aSeed', new THREE.BufferAttribute(es, 1));
  const em = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uScale: { value: 900 }, uStreak: { value: 0 } },
    vertexShader: /* glsl */ `attribute float aSeed; uniform float uTime, uScale, uStreak; varying float vA;
      void main(){ vec3 q = position; q.y = mod(q.y + uTime * (0.05 + aSeed * 0.12) + 5.0, 10.0) - 5.0;
        q.x += sin(uTime * 0.3 + aSeed * 20.0) * 0.25;
        vec4 mv = modelViewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = (0.025 + aSeed * 0.04) * (1.0 + uStreak * 2.5) * uScale / -mv.z;
        vA = (0.35 + 0.65 * sin(uTime * (0.6 + aSeed) + aSeed * 30.0) * 0.5 + 0.5) * smoothstep(-0.2, -1.5, mv.z); }`,
    fragmentShader: /* glsl */ `varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(1.0, 0.85, 0.52, smoothstep(0.5, 0.0, d) * vA * 0.7); }`,
  });
  const embers = new THREE.Points(eg, em); embers.frustumCulled = false; scene.add(embers);
  const buf = new THREE.Vector2();
  const sizeScale = () => { const h = stage.renderer.getDrawingBufferSize(buf).y; pm.uniforms.uScale.value = h; em.uniforms.uScale.value = h; };

  /* framing: where the mark rests (on the gate, like the pubmat) and where the camera ends up */
  const L = { D: 18, x: 0, y: 3, Dmid: 7 };
  const t = Math.tan(THREE.MathUtils.degToRad(30) / 2);
  function layout() {
    const cr = canvas.getBoundingClientRect(), ar = anchor.getBoundingClientRect();
    const W = cr.width || innerWidth, Hh = cr.height || innerHeight;
    const ax = ar.left + ar.width / 2 - cr.left, ay = ar.top + ar.height / 2 - cr.top;
    const markPx = ar.width * (991 / 1028);
    L.D = (HGT * Hh) / (markPx * 2 * t);
    L.y = ((Hh / 2 - ay) / (Hh / 2)) * L.D * t;
    L.x = ((ax - W / 2) / (W / 2)) * L.D * t * (W / Hh);
    L.Dmid = HGT / ((W / Hh < 0.8 ? 0.34 : 0.5) * 2 * t);
    logo.position.set(L.x, L.y, 0);
    sizeScale();
  }
  layout();
  addEventListener('resize', () => requestAnimationFrame(layout));

  const lean = { x: 0, y: 0, tx: 0, ty: 0 };
  if (finePointer && !reduced) {
    addEventListener('pointermove', (e) => { lean.ty = ((e.clientX / innerWidth) - 0.5) * 0.5; lean.tx = ((e.clientY / innerHeight) - 0.5) * 0.3; }, { passive: true });
  }

  /** Draw one frame. a: assembly 0–1 (intro). p: 0–1 centre then dive (hero main), 1–2 through and fade (exit). */
  function frame(time, a, p, dt = 1 / 60, pull = 0) {
    p = Math.max(p, 0.5 * pull); // pull 1 = the centred close-up (where the intro film hands over), 0 = the resting gate pose
    const k = 1 - Math.exp(-dt * 5);
    lean.x += (lean.tx - lean.x) * k; lean.y += (lean.ty - lean.y) * k;
    // intro: the J drops into place, the C turns in, the swarm settles and dissolves into the solid
    const aj = outCubic(seg(a, 0.25, 0.85)), ac = outCubic(seg(a, 0.35, 0.95)), solid = seg(a, 0.66, 0.97);
    j.position.y = (1 - aj) * 0.9;
    cPivot.rotation.z = (1 - ac) * -2.2;
    matJ.opacity = matC.opacity = solid;
    pm.uniforms.uA.value = a; pm.uniforms.uFade.value = seg(a, 0.82, 1); pm.uniforms.uTime.value = time;
    swarm.visible = a < 1;
    em.uniforms.uTime.value = reduced ? 0 : time;

    // camera: rest (mark on the gate) → centred close-up → into the C's opening → through, fade to black
    const u = ease(seg(p, 0, 0.5)), v = ease(seg(p, 0.5, 1)), w = inQuad(seg(p, 1, 2));
    const cx = L.x + g.counter.x, cy = L.y + g.counter.y;
    let x = lerp(0, L.x, u), y = lerp(0, L.y, u), z = lerp(L.D, L.Dmid, u);
    let lx = lerp(0, L.x, u), ly = lerp(0, L.y, u), lz = 0;
    x = lerp(x, cx, v); y = lerp(y, cy, v); z = lerp(z, 0.9, v); lx = lerp(lx, cx, v); ly = lerp(ly, cy, v); lz = lerp(lz, -4, v);
    z = lerp(z, -9, w); lz = lerp(lz, -16, w);
    Object.assign(rig, { x, y, z, lookX: lx, lookY: ly, lookZ: lz });
    em.uniforms.uStreak.value = seg(p, 0.6, 1.4);
    look.fade = seg(p, 1.35, 1.85);

    // the mark: a breath of float and a turn that shows its depth while it travels to centre
    const idle = reduced ? 0 : 1;
    body.rotation.y = Math.sin(time * 0.35) * 0.06 * idle + lean.y * (1 - v) + Math.sin(u * Math.PI) * 0.28;
    body.rotation.x = lean.x * (1 - v) + Math.sin(time * 0.27) * 0.025 * idle;
    body.position.y = Math.sin(time * 0.5) * 0.02 * idle;
    stage.render(time, { force: true });
  }
  // Warm up in the background: compile every shader (mark, swarm, embers, bloom, grade) in parallel, into the
  // composer's buffer so the variants match what is drawn, then draw two frames to upload the geometry. The hero
  // sits below the studio, so this is done long before its first frame is needed.
  const ready = (async () => {
    const r = stage.renderer, prev = r.getRenderTarget();
    r.setRenderTarget(stage.composer.readBuffer);
    try { await (r.compileAsync ? r.compileAsync(scene, stage.camera) : Promise.resolve(r.compile(scene, stage.camera))); } finally { r.setRenderTarget(prev); }
    await new Promise((res) => setTimeout(res, 0));
    frame(0, 1, 0); frame(0, 0, 0);
  })();
  return { stage, frame, layout, ready, set enabled(v) { stage.enabled = v; } };
}
