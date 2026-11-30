// Builds the skull's field and its occlusion off the main thread, so the page keeps scrolling while it sculpts.
import { fieldFor, aoFor } from './skull-sdf.js';

onmessage = ({ data }) => {
  if (data.type === 'field') { const f = fieldFor(data.n, data.lift); postMessage({ f }, [f.buffer]); }
  else if (data.type === 'ao') { const c = aoFor(data.pos, data.nor, data.lift); postMessage({ c, nor: data.nor }, [c.buffer, data.nor.buffer]); }
};
