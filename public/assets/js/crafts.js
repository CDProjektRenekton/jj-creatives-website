import { createModel3D } from '/assets/js/gl/model3d.js';
// The nine service performances. Each `setup(scene)` returns { render(p, t) }:
// p (0–1) is the service's own playhead, driven by scroll; t is ambient time for loops (frozen in reduced motion).
// Every render is a pure function of (p, t), so any scroll position reproduces the same frame.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p, a, b) => clamp((p - a) / (b - a));
const outCubic = (x) => 1 - (1 - x) ** 3;
const inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const outBack = (x) => { const c = 1.5; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
const n2 = (v) => Math.round(v * 100) / 100;
const pad = (n, w = 2) => String(Math.floor(n)).padStart(w, '0');
const timecode = (sec, fps = 24) => `00:${pad(sec / 60)}:${pad(sec % 60)}:${pad((sec % 1) * fps)}`;
const setVar = (el, k, v) => el && el.style.setProperty(k, typeof v === 'number' ? n2(v) : v);

/* 1 · Logo Creation — guides, then outline, then gold, then the measurements */
function logoCreation(scene) {
  const s = scene.querySelector('.lc');
  const guides = [...s.querySelectorAll('.lc-g')], circles = [...s.querySelectorAll('.lc-c')], outlines = [...s.querySelectorAll('.lc-o')];
  const fill = s.querySelector('.lc-fill'), guideG = s.querySelector('.lc-guides'), notes = [...s.querySelectorAll('.lc-n')];
  return {
    render(p) {
      guides.forEach((g, i) => setVar(g, '--d', 1 - seg(p, i * 0.016, 0.2 + i * 0.016)));
      circles.forEach((c, i) => setVar(c, '--d', 1 - seg(p, 0.1 + i * 0.05, 0.36 + i * 0.05)));
      outlines.forEach((o, i) => setVar(o, '--d', 1 - seg(p, 0.34 + i * 0.07, 0.6 + i * 0.07)));
      fill.style.opacity = n2(seg(p, 0.6, 0.76));
      guideG.style.opacity = n2(1 - 0.6 * seg(p, 0.7, 0.88));
      notes.forEach((n, i) => { n.style.opacity = n2(seg(p, 0.78 + i * 0.045, 0.86 + i * 0.045)); });
    },
  };
}

/* 2 · Logo Animations — the finished mark performs: the J hops, the C turns a full circle, light crosses, the name lands */
function logoAnimations(scene) {
  const s = scene.querySelector('.la');
  const j = s.querySelector('.la-j'), c = s.querySelector('.la-c'), shine = s.querySelector('.la-shine'), word = s.querySelector('.la-word');
  const keys = scene.querySelector('.keys'), time = keys?.querySelector('.key-time');
  return {
    render(p) {
      const pj = seg(p, 0.05, 0.42);
      const lift = Math.sin(Math.PI * pj);
      const land = pj > 0.85 ? Math.sin(Math.PI * seg(pj, 0.85, 1)) : 0;   // squash on landing
      j.setAttribute('transform', `translate(367 990) scale(${n2(1 + land * 0.06)} ${n2(1 - land * 0.1)}) translate(-367 -990) translate(0 ${n2(-320 * lift)})`);
      const pc = inOut(seg(p, 0.18, 0.6));
      const sc = 1 - 0.22 * Math.sin(Math.PI * pc);
      c.setAttribute('transform', `rotate(${n2(360 * pc)} 660.5 623.5) translate(660.5 623.5) scale(${n2(sc)}) translate(-660.5 -623.5)`);
      shine.setAttribute('transform', `translate(${n2(-600 + 1900 * seg(p, 0.55, 0.82))} 0) skewX(-18)`);
      const pw = seg(p, 0.68, 0.94);
      word.style.opacity = n2(pw);
      word.setAttribute('letter-spacing', n2(70 - 58 * outCubic(pw)));
      if (keys) { setVar(keys, '--p', p); time.textContent = timecode(p * 6); }
    },
  };
}

/* 3 · Vector Creation — anchors, handles, paths, then flat colour; the pen tool leaves */
function vectorCreation(scene) {
  const s = scene.querySelector('.vc');
  const shapes = [...s.querySelectorAll('.vc-shape')], anchors = [...s.querySelectorAll('.vc-anchor')], strip = s.querySelector('.vc-strip');
  return {
    render(p) {
      setVar(s, '--pen', seg(p, 0, 0.06) * (1 - seg(p, 0.84, 0.96)));
      setVar(s, '--hd', seg(p, 0.12, 0.24) * (1 - seg(p, 0.58, 0.7)));
      anchors.forEach((a, i) => { a.style.opacity = n2(seg(p, 0.01 + i * 0.005, 0.06 + i * 0.005)); });
      shapes.forEach((sh, i) => { setVar(sh, '--d', 1 - seg(p, 0.16 + i * 0.045, 0.42 + i * 0.045)); setVar(sh, '--fill', seg(p, 0.56 + i * 0.03, 0.72 + i * 0.03)); });
      setVar(s, '--detail', seg(p, 0.74, 0.9));
      strip.style.opacity = n2(seg(p, 0.7, 0.86));
    },
  };
}

/* 4 · Vector Animation — the same camera, now alive: three hops with squash and stretch, reels turning, film running */
function vectorAnimation(scene) {
  const s = scene.querySelector('.va');
  const rig = s.querySelector('.va-rig'), reels = [...s.querySelectorAll('.va-reel')], shadow = s.querySelector('.va-shadow');
  const strip = s.querySelector('.va-strip'), ghosts = [...s.querySelectorAll('.va-ghost')], frame = s.querySelector('.va-frame');
  const centres = [[345, 300], [610, 262]];
  const pose = (p) => {
    const hp = seg(p, 0.06, 0.9) * 3, k = hp % 1, moving = hp > 0 && hp < 3;
    const h = moving ? Math.sin(Math.PI * k) : 0;
    const edge = moving ? Math.max(0, 1 - Math.min(k, 1 - k) / 0.14) : 0;
    return { x: n2(70 * Math.sin(p * Math.PI * 2)), y: n2(-180 * h), sx: n2(1 + 0.08 * edge - 0.04 * h), sy: n2(1 - 0.12 * edge + 0.06 * h), r: n2(moving ? -7 * Math.cos(Math.PI * k) * h : 0), h };
  };
  const tf = (o) => `translate(${o.x} ${o.y}) rotate(${o.r} 470 720) translate(470 720) scale(${o.sx} ${o.sy}) translate(-470 -720)`;
  return {
    render(p, t) {
      const o = pose(p);
      rig.setAttribute('transform', tf(o));
      reels.forEach((r, i) => r.setAttribute('transform', `rotate(${n2((p * 720 + t * 80) * (i ? 1 : 1.12))} ${centres[i][0]} ${centres[i][1]})`));
      shadow.setAttribute('transform', `translate(${o.x} 0) translate(470 900) scale(${n2(1 - 0.45 * o.h)} 1) translate(-470 -900)`);
      shadow.style.opacity = n2(1 - 0.5 * o.h);
      setVar(strip, '--s', -(p * 2 + t * 0.2));
      ghosts.forEach((g, i) => {
        const go = pose(clamp(p - 0.025 * (i + 1)));
        g.setAttribute('transform', tf(go));
        g.style.opacity = n2(Math.abs(go.y - o.y) > 8 ? 0.28 - i * 0.1 : 0);
      });
      frame.textContent = `Frame ${String(Math.round(p * 96)).padStart(2, '0')} / 96`;
    },
  };
}

/* 5 · Photo Enhancement — the scroll moves the split; a drag (or arrow keys) takes it over */
function photoEnhancement(scene) {
  const pe = scene.querySelector('[data-pe]'), range = pe.querySelector('.pe-range'), ops = [...scene.querySelectorAll('.pe-ops li')];
  const FROM = 92, TO = 36;
  let user = null;
  const apply = (split) => {
    pe.style.setProperty('--split', `${n2(split)}%`);
    range.value = String(Math.round(split));
    range.setAttribute('aria-valuetext', `${Math.round(100 - split)}% of the photo shown enhanced`);
    const q = clamp((FROM - split) / (FROM - TO));
    ops.forEach((li) => li.classList.toggle('on', q >= parseFloat(li.dataset.at)));
  };
  range.addEventListener('input', () => { user = +range.value; apply(user); });
  return {
    render(p) { apply(user ?? FROM - (FROM - TO) * inOut(seg(p, 0.04, 0.86))); },
    reset() { user = null; },
  };
}

/* 6 · Photo Montage — loose photos fly in, pile up, then lock into one composed sequence */
function photoMontage(scene) {
  const plates = [...scene.querySelectorAll('.pm-plate')], card = scene.querySelector('.pm-card');
  const START = [[-480, -190, -40], [-60, -420, 28], [420, -230, 32], [-460, 260, -26], [40, 380, 36], [440, 240, -32]];
  const PILE = [[-62, -14, -14], [-38, 4, 9], [-52, -22, 4], [-46, 2, -8], [-58, -6, 16], [-42, -16, -3]];
  const FINAL = [[-150, -32, -5], [-50, -48, 2], [52, -30, -2], [-100, 40, 3], [4, 46, -3], [108, 38, 4]];
  const lerp = (a, b, k) => a + (b - a) * k;
  return {
    render(p) {
      plates.forEach((el, i) => {
        const a = outCubic(seg(p, i * 0.035, 0.3 + i * 0.035));
        const b = inOut(seg(p, 0.4 + i * 0.04, 0.72 + i * 0.04));
        const v = [0, 1, 2].map((d) => lerp(lerp(START[i][d], PILE[i][d], a), FINAL[i][d], b));
        el.style.transform = `translate(${n2(v[0])}%, ${n2(v[1])}%) rotate(${n2(v[2])}deg)`;
        el.style.opacity = n2(seg(p, i * 0.035, 0.08 + i * 0.035));
      });
      setVar(card, '--card', seg(p, 0.8, 0.92));
    },
  };
}

/* 7 · Video Editing — the playhead is the scroll; clips cut the monitor; click a clip to jump the edit */
function videoEditing(scene, { seek }) {
  const ve = scene.querySelector('[data-ve]');
  const shots = [...ve.querySelectorAll('.ve-shot')], clips = [...ve.querySelectorAll('.ve-clip')], tc = ve.querySelector('.ve-tc'), lower = ve.querySelector('.ve-lower');
  const spans = clips.map((c) => { const x = parseFloat(c.style.getPropertyValue('--x')), w = parseFloat(c.style.getPropertyValue('--w')); return [x, x + w]; });
  let last = -1;
  clips.forEach((c, i) => c.addEventListener('click', () => seek(spans[i][0] + (spans[i][1] - spans[i][0]) * 0.35)));
  return {
    render(p) {
      setVar(ve, '--p', p);
      let i = spans.findIndex(([a, b]) => p >= a && p < b);
      if (i < 0) i = spans.length - 1;
      if (i !== last) { shots.forEach((s, k) => s.classList.toggle('on', k === i)); clips.forEach((c, k) => c.classList.toggle('on', k === i)); last = i; }
      setVar(lower, '--lower', seg(p, 0.34, 0.37) * (1 - seg(p, 0.55, 0.58)));
      tc.textContent = timecode(p * 30);
    },
  };
}

/* 8 · Drone Mastershots — the camera climbs: the land shrinks below, contours draw in, altitude reads out */
function droneMastershots(scene) {
  const dr = scene.querySelector('[data-dr]'), world = dr.querySelector('.dr-world');
  const contours = [...dr.querySelectorAll('.dr-c')], river = dr.querySelector('.dr-river'), road = dr.querySelector('.dr-road');
  const alt = dr.querySelector('.dr-alt'), hdg = dr.querySelector('.dr-hdg');
  return {
    render(p, t) {
      const climb = outCubic(seg(p, 0, 0.92));
      world.style.transform = `scale(${n2(2.7 - 1.7 * climb)}) rotate(${n2(16 - 16 * climb)}deg)`;
      contours.forEach((c, k) => setVar(c, '--d', 1 - seg(p, 0.02 + k * 0.036, 0.28 + k * 0.036)));
      setVar(river, '--d', 1 - seg(p, 0.08, 0.5));
      setVar(road, '--d', 1 - seg(p, 0.2, 0.62));
      alt.textContent = String(Math.round(18 + 102 * climb)).padStart(3, '0');
      const h = (344 + 32 * p) % 360;
      hdg.textContent = String(Math.round(h)).padStart(3, '0');
      setVar(dr, '--hdg', n2(h > 180 ? h - 360 : h));
      setVar(dr, '--blink', Math.floor(t * 1.4) % 2 ? 0.25 : 1);
    },
  };
}

/* 9 · 3D Modelling — extrude, wireframe to solid to render, turn; a fine pointer can lean the model */
function modelling(scene, { finePointer, gsap, reduced }) {
  const m = scene.querySelector('[data-m3d]'), obj = m.querySelector('.m3d-obj'), modes = [...m.querySelectorAll('.m3d-modes li')];
  // live WebGL model when available; the CSS-layered extrusion below is the fallback
  let gl = null;
  try { gl = createModel3D(m, { finePointer, reduced }); } catch (err) { console.warn('[3d] fallback:', err.message); }
  if (gl) {
    m.classList.add('gl-on');
    let mode = -1;
    return {
      render(p, t = 0) { const k = gl.render(p, t); if (k !== mode) { modes.forEach((li, i) => li.classList.toggle('on', i === k)); mode = k; } },
      set enabled(v) { gl.enabled = v; },
    };
  }
  const lean = { x: 0, y: 0 };
  if (finePointer && gsap && !reduced) {
    const toX = gsap.quickTo(lean, 'x', { duration: 0.6, ease: 'power3.out' }), toY = gsap.quickTo(lean, 'y', { duration: 0.6, ease: 'power3.out' });
    m.addEventListener('pointermove', (e) => { const r = m.getBoundingClientRect(); toY(((e.clientX - r.left) / r.width - 0.5) * 18); toX(-((e.clientY - r.top) / r.height - 0.5) * 12); });
    m.addEventListener('pointerleave', () => { toX(0); toY(0); });
  }
  let mode = -1;
  return {
    render(p) {
      const turn = inOut(seg(p, 0, 0.96));
      setVar(obj, '--ry', `${n2(-62 + 90 * turn + lean.y)}deg`);
      setVar(obj, '--rx', `${n2(18 - 8 * turn + lean.x)}deg`);
      setVar(obj, '--dz', `${n2(1.5 + 6 * outCubic(seg(p, 0.06, 0.36)))}px`);
      setVar(obj, '--wire', 1 - 0.85 * seg(p, 0.36, 0.56));
      setVar(obj, '--solid', seg(p, 0.32, 0.56));
      const k = p < 0.34 ? 0 : p < 0.7 ? 1 : 2;
      if (k !== mode) { modes.forEach((li, i) => li.classList.toggle('on', i === k)); mode = k; }
    },
    get ambient() { return lean.x !== 0 || lean.y !== 0; },
  };
}

export const CRAFTS = {
  'logo-creation': logoCreation,
  'logo-animations': logoAnimations,
  'vector-creation': vectorCreation,
  'vector-animation': vectorAnimation,
  'photo-enhancement': photoEnhancement,
  'photo-montage': photoMontage,
  'video-editing': videoEditing,
  'drone-mastershots': droneMastershots,
  '3d-modelling': modelling,
};
export const AMBIENT = new Set(['vector-animation', 'drone-mastershots', '3d-modelling']);
