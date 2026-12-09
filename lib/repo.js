// The site's files: read from and committed to the GitHub repo, so every save is a commit and Vercel republishes the
// site from it. Needs GITHUB_TOKEN (a fine-grained token for this one repository with Contents: read and write).
// In local preview the working copy stands in: files are written in place and the site is rebuilt.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { HttpError, isLocal } from './http.js';

const TOKEN = process.env.GITHUB_TOKEN || '';
const REPO = process.env.GITHUB_REPO
  || (process.env.VERCEL_GIT_REPO_OWNER && process.env.VERCEL_GIT_REPO_SLUG ? `${process.env.VERCEL_GIT_REPO_OWNER}/${process.env.VERCEL_GIT_REPO_SLUG}` : 'CDProjektRenekton/jj-creatives-website');
const BRANCH = process.env.GITHUB_BRANCH || 'main';
// local preview only: the working copy (set by scripts/serve.mjs; never read on Vercel)
const ROOT = process.env.JJC_ROOT || process.cwd();

export const repoReady = () => Boolean(TOKEN || isLocal);
export const repoInfo = () => ({ repo: REPO, branch: BRANCH, local: isLocal && !TOKEN });

/** Only these may be written: the content files and the work images. */
const WRITABLE = [/^src\/content\/[a-z0-9-]+\.json$/, /^public\/assets\/img\/work\/(?:full\/|v\/)?[a-z0-9-]+\.webp$/];
export const writable = (path) => WRITABLE.some((re) => re.test(path));
const READABLE = [/^src\/content\/[a-z0-9-]+\.json$/];

/** the sha git gives a file's contents */
const blobSha = (buf) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');

async function gh(path, init = {}) {
  if (!TOKEN) throw new HttpError(503, 'Publishing is not connected yet: add GITHUB_TOKEN in Vercel.', { setup: true });
  const res = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
    ...init,
    headers: { authorization: `Bearer ${TOKEN}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'jj-creatives-admin', ...(init.body && { 'content-type': 'application/json' }) },
  });
  if (res.status === 401 || res.status === 403) throw new HttpError(502, 'GitHub refused the token. Check that GITHUB_TOKEN is valid and can write to this repository.', { setup: true });
  return res;
}

/** { text, sha } of a content file */
export async function readFile(path) {
  if (!READABLE.some((re) => re.test(path))) throw new HttpError(400, 'That file cannot be read here.');
  if (!TOKEN && isLocal) {
    const buf = readFileSync(join(ROOT, path));
    return { text: buf.toString('utf8'), sha: blobSha(buf) };
  }
  const res = await gh(`/contents/${path}?ref=${encodeURIComponent(BRANCH)}`);
  if (!res.ok) throw new HttpError(502, `Could not read ${path} from GitHub (${res.status}).`);
  const j = await res.json();
  const text = j.content ? Buffer.from(j.content, 'base64').toString('utf8') : await (await gh(`/git/blobs/${j.sha}`, { headers: { accept: 'application/vnd.github.raw+json' } })).text();
  return { text, sha: j.sha };
}

/** names of the files in a folder (to know which logos have been traced) */
export async function listDir(path) {
  if (!/^src\/data\/logo-traces$/.test(path)) throw new HttpError(400, 'That folder cannot be listed here.');
  if (!TOKEN && isLocal) return readdirSync(join(ROOT, path));
  const res = await gh(`/contents/${path}?ref=${encodeURIComponent(BRANCH)}`);
  if (!res.ok) return [];
  return (await res.json()).map((f) => f.name);
}

/** Store an uploaded file's bytes ahead of the commit; returns the id to commit it by. */
export async function upload(path, base64) {
  if (!writable(path)) throw new HttpError(400, `Uploads cannot go to ${path}.`);
  const buf = Buffer.from(base64, 'base64');
  if (!buf.length || buf.length > 3_000_000) throw new HttpError(413, 'Each image must be under 3 MB after resizing.');
  if (buf.subarray(0, 4).toString() !== 'RIFF' || buf.subarray(8, 12).toString() !== 'WEBP') throw new HttpError(400, 'Images must be WebP.');
  if (!TOKEN && isLocal) {
    const id = blobSha(buf);
    mkdirSync(join(ROOT, '.data/uploads'), { recursive: true });
    writeFileSync(join(ROOT, '.data/uploads', id), buf);
    return id;
  }
  const res = await gh('/git/blobs', { method: 'POST', body: JSON.stringify({ content: base64, encoding: 'base64' }) });
  if (!res.ok) throw new HttpError(502, `GitHub did not take the upload (${res.status}).`);
  return (await res.json()).sha;
}

/**
 * One commit with all the changes.
 * @param {{path:string, text?:string, blob?:string, remove?:boolean}[]} changes
 * @param {Record<string,string>} expect  path → sha it had when it was opened (a different sha means someone else saved)
 */
export async function commit(changes, message, expect = {}) {
  for (const c of changes) if (!writable(c.path)) throw new HttpError(400, `${c.path} cannot be changed here.`);
  if (!TOKEN && isLocal) return commitLocal(changes, expect);

  for (let attempt = 0; attempt < 3; attempt++) {
    const ref = await (await gh(`/git/ref/heads/${encodeURIComponent(BRANCH)}`)).json();
    const head = ref.object?.sha;
    if (!head) throw new HttpError(502, 'Could not find the branch on GitHub.');
    for (const [path, sha] of Object.entries(expect)) {
      const res = await gh(`/contents/${path}?ref=${head}`, { method: 'GET' });
      const now = res.ok ? (await res.json()).sha : null;
      if (sha && now !== sha) throw new HttpError(409, 'This was changed somewhere else since you opened it. Reload to get the latest version, then make your change again.', { conflict: path });
    }
    const base = await (await gh(`/git/commits/${head}`)).json();
    let todo = changes;
    if (changes.some((c) => c.remove)) {
      // removing a file that is not there would fail the whole commit: skip those
      const all = await (await gh(`/git/trees/${base.tree.sha}?recursive=1`)).json();
      const have = new Set((all.tree || []).map((t) => t.path));
      todo = changes.filter((c) => !c.remove || have.has(c.path));
    }
    const tree = todo.map((c) => (c.remove ? { path: c.path, mode: '100644', type: 'blob', sha: null }
      : c.blob ? { path: c.path, mode: '100644', type: 'blob', sha: c.blob }
      : { path: c.path, mode: '100644', type: 'blob', content: c.text }));
    const t = await gh('/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: base.tree.sha, tree }) });
    if (!t.ok) throw new HttpError(502, `GitHub could not prepare the change (${t.status}).`);
    const made = await gh('/git/commits', { method: 'POST', body: JSON.stringify({ message, tree: (await t.json()).sha, parents: [head] }) });
    if (!made.ok) throw new HttpError(502, `GitHub could not make the commit (${made.status}).`);
    const sha = (await made.json()).sha;
    const moved = await gh(`/git/refs/heads/${encodeURIComponent(BRANCH)}`, { method: 'PATCH', body: JSON.stringify({ sha, force: false }) });
    if (moved.ok) return { commit: sha };
    if (moved.status !== 422) throw new HttpError(502, `GitHub did not accept the commit (${moved.status}).`);
    // someone pushed in between: go again on top of it
  }
  throw new HttpError(409, 'The site changed several times while saving. Try again.');
}

let building = Promise.resolve();
function commitLocal(changes, expect) {
  for (const [path, sha] of Object.entries(expect)) {
    const p = join(ROOT, path);
    if (sha && existsSync(p) && blobSha(readFileSync(p)) !== sha) throw new HttpError(409, 'This was changed somewhere else since you opened it. Reload to get the latest version.', { conflict: path });
  }
  for (const c of changes) {
    const p = join(ROOT, c.path);
    if (c.remove) { rmSync(p, { force: true }); continue; }
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, c.blob ? readFileSync(join(ROOT, '.data/uploads', c.blob)) : c.text);
  }
  // rebuild the preview so the change shows at once
  building = building.then(() => { try { execFileSync(process.execPath, ['build.mjs'], { cwd: ROOT, stdio: 'ignore' }); } catch (e) { console.error('local rebuild failed', e.message); } });
  return building.then(() => ({ commit: `local-${Date.now().toString(36)}` }));
}
