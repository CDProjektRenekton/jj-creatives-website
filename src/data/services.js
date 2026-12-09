// The nine services from the JJ Creatives pubmat, kept in src/content/services.json (admin → Services & pricing).
// `line` is the pubmat's own description. Order = the order of the Services reel: each creation is followed by its
// animation, then image, film and depth.
import services from '../content/services.json' with { type: 'json' };

export { services };
export const serviceBySlug = Object.fromEntries(services.map((s) => [s.slug, s]));
