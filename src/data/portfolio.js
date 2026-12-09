// The studio's real work, from "JJC Portfolio.pdf". The list lives in src/content/works.json (edited in the admin,
// /admin/ → Works). Each piece plays or opens in-page from where it lives (Google Drive or YouTube) or from the
// site itself; thumbnails are hosted on the site (public/assets/img/work/<slug>.webp).
// media: [label, source] where source is 'd:<Drive file id>' or 'y:<YouTube id>'. The first is the main piece.
// A picture with no source lives on the site: public/assets/img/work/full/<slug>.webp, then <slug>-2.webp, -3… for
// its other versions. `unit` names the parts on the tile ("8 versions"); the default is "parts".
// groups set the filters on the Work page; `featured` pieces lead the gallery and appear on Home; `hidden` pieces
// are left off the site. src/content/work-media.json holds each piece's cover type and the shape of its parts.
import data from '../content/works.json' with { type: 'json' };

export const groups = data.groups;
export const works = data.works.filter((w) => !w.hidden);

/** where a source opens and embeds */
export const mediaUrl = (src) => (src.startsWith('y:') ? `https://www.youtube.com/watch?v=${src.slice(2)}` : `https://drive.google.com/file/d/${src.slice(2)}/view`);
export const embedUrl = (src) => (src.startsWith('y:') ? `https://www.youtube-nocookie.com/embed/${src.slice(2)}?autoplay=1&rel=0&modestbranding=1` : `https://drive.google.com/file/d/${src.slice(2)}/preview`);
