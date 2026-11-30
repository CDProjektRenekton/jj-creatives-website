// Meshes the designer's parts off the main thread (see figure.js), so the page keeps scrolling while he's built.
import { buildPart } from './figure.js';

onmessage = ({ data: { parts, q } }) => {
  for (const name of parts) {
    const m = buildPart(name, q);
    const transfer = [m.position.buffer, m.normal.buffer, m.index.buffer];
    for (const k of ['color', 'breath', 'tips', 'ring']) if (m[k]) transfer.push(m[k].buffer);
    postMessage({ name, m }, transfer);
  }
};
