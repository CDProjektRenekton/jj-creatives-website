// A polished gold anatomical skull: the distance field in skull-sdf.js, polygonised with marching cubes.
// The field and the occlusion are computed in a worker where the browser allows it (on the page otherwise);
// cavities (orbits, nose, between the teeth) are darkened from the field, so mirror gold doesn't fill them.
import * as THREE from 'three';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
import { fieldFor, aoFor } from './skull-sdf.js';

function worker() {
  let w = null;
  try { w = new Worker(new URL('./skull-worker.js', import.meta.url), { type: 'module' }); } catch { return null; }
  const ask = (msg, transfer = []) => new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), 20000);
    w.onmessage = (e) => { clearTimeout(t); resolve(e.data); };
    w.onerror = (e) => { clearTimeout(t); e.preventDefault?.(); reject(new Error('worker')); };
    w.postMessage(msg, transfer);
  });
  return { ask, end: () => w.terminate() };
}

/**
 * A gold skull mesh. resolution 96–144: higher is crisper and slower. size: metres per unit (0.118 ≈ life size).
 * The mesh's lowest point sits at mesh.userData.base (negative), so lift it by that to rest it on a surface.
 */
export async function createSkull(material, { resolution = 112, size = 0.118 } = {}) {
  const lift = 0.02, w = worker();
  let field = null;
  if (w) field = await w.ask({ type: 'field', n: resolution, lift }).then((r) => r.f).catch(() => null);
  if (!field) field = fieldFor(resolution, lift);
  const mc = new MarchingCubes(resolution, material, false, false, 260000);
  mc.isolation = 0; mc.field.set(field); mc.update();
  const pos = mc.positionArray.slice(0, mc.count * 3);
  let nor = mc.normalArray.slice(0, mc.count * 3), col = null;
  if (w) { const r = await w.ask({ type: 'ao', pos, nor, lift }, [nor.buffer]).catch(() => null); if (r) { col = r.c; nor = r.nor; } w.end(); }
  if (!col) { if (!nor.length && mc.count) nor = mc.normalArray.slice(0, mc.count * 3); col = aoFor(pos, nor, lift); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeBoundingSphere();
  // the occlusion darkens reflections too (metal has no diffuse to darken), so the cavities don't glint at grazing angles
  const mat = material.clone(); mat.vertexColors = true;
  mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight *= vColor.r;\n#include <opaque_fragment>'); };
  mat.customProgramCacheKey = () => 'skull-ao';
  const mesh = new THREE.Mesh(g, mat);
  mesh.scale.setScalar(size);
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.userData.base = (-0.955 + lift) * size;
  return mesh;
}
