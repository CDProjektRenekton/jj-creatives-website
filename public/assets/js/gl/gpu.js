// Which GPU is drawing: integrated and mobile GPUs share memory bandwidth with the CPU and run out of fill rate long
// before anything else, so the 3D scenes give them fewer pixels, no multisampling and no extra passes.
let tier = null;

/** 'low' for integrated, mobile and software GPUs; 'high' for discrete ones. Cached. */
export function gpuTier() {
  if (tier) return tier;
  tier = 'high';
  try {
    const c = document.createElement('canvas'), gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return (tier = 'low');
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    if (/intel|iris|uhd|hd graphics|radeon\(tm\)|radeon graphics|vega \d|mali|adreno|powervr|apple gpu|swiftshader|llvmpipe|software|microsoft basic/i.test(name)) tier = 'low';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { tier = 'low'; }
  return tier;
}
