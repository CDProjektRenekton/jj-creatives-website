// Dust in the projector beam: a sparse layer of gold motes in front of every page.
// Near motes are large, soft and faint (out of focus); far ones are small points. Scrolling lifts them
// against the direction of travel, so the page feels like a camera moving through air.
// Canvas 2D, one draw per reel frame, nothing when the tab is hidden; off under reduced motion.

export function createDust({ reel, seed = 7 }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'dust'; canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  let a = seed >>> 0;
  const rnd = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // one pre-blurred sprite, tinted gold
  const sprite = document.createElement('canvas'); sprite.width = sprite.height = 64;
  const s = sprite.getContext('2d'), gr = s.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,244,205,1)'); gr.addColorStop(0.25, 'rgba(249,225,150,.55)'); gr.addColorStop(1, 'rgba(233,201,118,0)');
  s.fillStyle = gr; s.fillRect(0, 0, 64, 64);

  const count = innerWidth < 860 ? 34 : 68;
  const motes = Array.from({ length: count }, () => ({ x: rnd(), y: rnd(), z: rnd() ** 1.6, ph: rnd() * 6.283, sp: 0.4 + rnd() }));
  let W = 0, H = 0, dpr = 1;
  const resize = () => { dpr = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); };
  resize(); addEventListener('resize', resize);

  let lift = 0;
  function draw(time, dt, velocity) {
    if (document.hidden) return;
    lift += ((-velocity * 0.6) - lift) * Math.min(1, dt * 3);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (const m of motes) {
      const depth = 0.25 + m.z * 0.75;
      m.y -= (0.006 + 0.012 * m.sp * depth) * dt + lift * depth * dt * 0.9;
      m.x += Math.sin(time * 0.2 * m.sp + m.ph) * 0.0009 * depth;
      if (m.y < -0.08) { m.y = 1.08; m.x = rnd(); } else if (m.y > 1.08) { m.y = -0.08; m.x = rnd(); }
      const size = 2 + m.z * m.z * 30;
      const tw = 0.6 + 0.4 * Math.sin(time * (0.5 + m.sp) + m.ph);
      ctx.globalAlpha = (0.05 + 0.22 * (1 - m.z) + 0.07 * m.z) * tw;
      ctx.drawImage(sprite, m.x * W - size / 2, m.y * H - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
  }
  reel.onFrame((f) => draw(f.time, f.dt, f.velocity));
  return { canvas };
}
