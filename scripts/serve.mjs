// Tiny static server for local preview of ./dist (supports byte ranges, trailing-slash directories, 404 page).
// It also runs the functions in /api the way Vercel does, in local mode: the admin's password is the one in
// .env.example (ADMIN_DEV_PASSWORD), inquiries go to .data/store.json, and saves write the files here and rebuild.
// Put real settings in .env.development.local to try them locally instead.
// Usage: node scripts/serve.mjs [port]
import { createServer } from 'node:http';
import { stat, readFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../dist/', import.meta.url));
const REPO = fileURLToPath(new URL('../', import.meta.url));
process.env.JJC_LOCAL = '1';
process.env.JJC_ROOT = REPO;
try { process.loadEnvFile(join(REPO, '.env.development.local')); } catch { /* none */ }

/** /api/<name> → the handler exported by api/<name>.js for this method */
async function api(req, res, url) {
  const name = url.pathname.replace(/^\/api\/|\/$/g, '');
  if (!/^[a-z-]+$/.test(name)) { res.writeHead(404).end(); return; }
  const mod = await import(new URL(`../api/${name}.js`, import.meta.url)).catch(() => null);
  const fn = mod?.[req.method];
  if (!fn) { res.writeHead(mod ? 405 : 404).end(); return; }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const request = new Request(`http://${req.headers.host}${req.url}`, {
    method: req.method,
    headers: Object.entries(req.headers).filter(([, v]) => typeof v === 'string'),
    body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks),
  });
  const response = await fn(request);
  const headers = {};
  response.headers.forEach((v, k) => { headers[k] = v; });
  res.writeHead(response.status, headers).end(Buffer.from(await response.arrayBuffer()));
}
const PORT = Number(process.argv[2] || process.env.PORT || 4173);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json',
};

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (url.pathname.startsWith('/api/')) { await api(req, res, url); return; }
    let path = normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, '');
    if (path.includes('..')) { res.writeHead(400).end(); return; }
    let file = join(ROOT, path);
    let info = await stat(file).catch(() => null);
    if (info?.isDirectory()) {
      if (!url.pathname.endsWith('/')) { res.writeHead(308, { Location: url.pathname + '/' + url.search }).end(); return; }
      file = join(file, 'index.html');
      info = await stat(file).catch(() => null);
    }
    if (!info) {
      const html = await readFile(join(ROOT, '404.html')).catch(() => 'Not found');
      res.writeHead(404, { 'Content-Type': TYPES['.html'] }).end(html);
      return;
    }
    const type = TYPES[extname(file).toLowerCase()] || 'application/octet-stream';
    const range = req.headers.range && /bytes=(\d*)-(\d*)/.exec(req.headers.range);
    if (range) {
      const start = range[1] ? +range[1] : 0, end = range[2] ? +range[2] : info.size - 1;
      res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${info.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1 });
      createReadStream(file, { start, end }).pipe(res);
      return;
    }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': info.size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' });
    createReadStream(file).pipe(res);
  } catch (err) {
    res.writeHead(500).end(String(err));
  }
}).listen(PORT, () => console.log(`JJ Creatives preview → http://localhost:${PORT}/`));
