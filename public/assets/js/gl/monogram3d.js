// The JC monogram as real 3D geometry, extruded from the same vector paths as src/monogram.js.
// World units: the mark is `height` tall, centred on the origin, front face toward +z.
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';

export const J = 'M367 0H734V550A367 367 0 0 1 0 550H147A220 220 0 0 0 587 550V148H367Z';
export const C = 'M1020.06 550A367 367 0 1 0 1020.06 697H867.86A220 220 0 1 1 867.86 550Z';
const CX = 513.75, CY = 495.25, H = 990.5; // centre and height of the mark in its own units

/** Map a point in logo units to world space for a mark of `height`. */
export const toWorld = (x, y, height = 2) => { const s = height / H; return new THREE.Vector3((x - CX) * s, -(y - CY) * s, 0); };

/** { j, c } extruded geometries plus useful points (the C's open counter, both centres). */
export function monogramGeometry({ height = 2, depth = 0.24, bevel = 0.03, curveSegments = 48, offsetJ = 0.012 } = {}) {
  const s = height / H;
  const data = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${J}"/><path d="${C}"/></svg>`);
  const make = (path, zOff) => {
    const g = new THREE.ExtrudeGeometry(path.toShapes(true), {
      depth: depth / s, curveSegments, bevelEnabled: bevel > 0,
      bevelThickness: bevel / s, bevelSize: (bevel * 0.7) / s, bevelSegments: 6,
    });
    g.translate(-CX, -CY, -depth / s / 2);
    g.scale(s, -s, -s);          // flip y (SVG is y-down) and z together, so the winding stays outward
    g.translate(0, 0, zOff);
    g.computeVertexNormals();
    return g;
  };
  return {
    j: make(data.paths[0], offsetJ),
    c: make(data.paths[1], 0),
    counter: toWorld(807, 623.5, height),  // the dark channel inside the C, right of the stem: the camera flies through it
    cCentre: toWorld(660.5, 623.5, height),
    jCentre: toWorld(367, 550, height),
    R: 367 * s, r: 220 * s, depth, height,
  };
}

/** Random points inside the J and C (front-face silhouette), for particles that assemble into the mark. */
export function sampleMonogram(count, rnd = Math.random, { height = 2, depth = 0.24 } = {}) {
  const cv = document.createElement('canvas'); cv.width = 1028; cv.height = 991;
  const ctx = cv.getContext('2d');
  const pj = new Path2D(J), pc = new Path2D(C);
  const out = new Float32Array(count * 3);
  let n = 0, guard = 0;
  while (n < count && guard++ < count * 40) {
    const x = rnd() * 1028, y = rnd() * 991;
    if (!ctx.isPointInPath(pj, x, y) && !ctx.isPointInPath(pc, x, y)) continue;
    const v = toWorld(x, y, height);
    out[n * 3] = v.x; out[n * 3 + 1] = v.y; out[n * 3 + 2] = (rnd() - 0.5) * depth;
    n++;
  }
  return out;
}

export const gold = (o = {}) => new THREE.MeshPhysicalMaterial({ color: '#e6bf68', metalness: 1, roughness: 0.24, clearcoat: 0.35, clearcoatRoughness: 0.2, ...o });
