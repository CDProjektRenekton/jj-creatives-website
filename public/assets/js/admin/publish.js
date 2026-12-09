// Admin: saving. Each save is one commit; Vercel then rebuilds the site (about a minute). The pill in the corner
// follows the build by reading /build.json, which every build writes with the commit it was made from.
import { h, api, toast } from './ui.js';

const KEY = 'jjc-admin-publish';
let pill;

export async function save({ files = [], images = [], remove = [], message }) {
  const res = await api('save', { body: { files, images, remove, message } });
  if (res.local) {
    toast('Saved. The local preview has been rebuilt.', 'good');
  } else {
    localStorage.setItem(KEY, JSON.stringify({ commit: res.commit, at: Date.now(), message }));
    toast('Saved. The live site updates in about a minute.', 'good');
    track();
  }
  return res;
}

/** the status pill: Publishing… → Live */
export function publishPill() {
  pill = h('span', { class: 'publish', hidden: true, role: 'status' }, h('i'), h('span'));
  track();
  return pill;
}

let timer;
export function track() {
  clearTimeout(timer);
  const last = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (!pill || !last) return;
  const set = (cls, text) => { pill.hidden = false; pill.className = `publish ${cls}`; pill.lastChild.textContent = text; };
  const check = async () => {
    const age = Date.now() - last.at;
    try {
      const live = await (await fetch(`/build.json?t=${Date.now()}`, { cache: 'no-store' })).json();
      if (live.commit === last.commit) {
        set('live', 'Live on the site');
        if (age > 10 * 60_000) pill.hidden = true;
        return;
      }
    } catch { /* not built yet */ }
    if (age > 6 * 60_000) { set('slow', 'Not live yet: check Vercel → Deployments'); return; }
    set('', age < 15_000 ? 'Publishing…' : `Publishing… ${Math.round(age / 1000)} s`);
    timer = setTimeout(check, 5000);
  };
  check();
}
