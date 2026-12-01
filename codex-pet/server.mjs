import { createServer } from 'node:http';
import { readFile, readdir, unlink, mkdir, stat, realpath } from 'node:fs/promises';
import { createReadStream, watch } from 'node:fs';
import { resolve, sep, extname } from 'node:path';
import { randomBytes } from 'node:crypto';
import { PetState } from './state.mjs';

export async function createPetServer({ packageRoot, eventsDir, size = 320 }) {
  const basePath = '/' + randomBytes(32).toString('hex') + '/dsh-pet-7340';
  const assets = resolve(packageRoot, 'assets');
  const raw = await readFile(resolve(assets, 'config.jsonc'), 'utf8');
  const config = JSON.parse(raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^\\:])\/\/.*$/gm, '$1'));
  config.pets = [{ ...config.pets[0], id: 'codex', size, display: 'desktop', balanceEnabled: false,
    whisperEnabled: false, workStatusEnabled: true, position: { corner: 'bottom-right', marginX: 36, marginY: 36 } }];
  const state = new PetState();
  let receivedAt = null;
  await mkdir(eventsDir, { recursive: true, mode: 0o700 });
  let reading = false, rerun = false, closed = false, scheduled, watcher;
  function scheduleIngest() {
    if (closed) return;
    if (reading) { rerun = true; return; }
    if (scheduled) return;
    scheduled = setTimeout(() => { scheduled = undefined; void ingest().catch(error => console.error('[DSWhale]', error.message)); }, 25);
    scheduled.unref();
  }
  async function ingest() {
    if (closed) return;
    if (reading) { rerun = true; return; }
    reading = true;
    try {
      const files = (await readdir(eventsDir)).filter(x => x.endsWith('.json')).sort();
      for (const name of files) {
        const path = resolve(eventsDir, name);
        try { if (state.accept(JSON.parse(await readFile(path, 'utf8')))) receivedAt = Date.now(); } catch {}
        await unlink(path).catch(() => {});
      }
    } finally { reading = false; if (rerun) { rerun = false; scheduleIngest(); } }
  }
  try {
    watcher = watch(eventsDir, { persistent: false }, (_event, name) => {
      if (!name || String(name).endsWith('.json')) scheduleIngest();
    });
    watcher.on('error', () => { watcher?.close(); watcher = undefined; });
  } catch { /* Low-frequency polling also covers unsupported or unavailable watchers. */ }
  await ingest();
  const poll = setInterval(scheduleIngest, 5000);
  poll.unref();
  const json = (res, value) => { res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store', 'access-control-allow-origin': 'null' }); res.end(JSON.stringify(value)); };
  const server = createServer(async (req, res) => {
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); res.end(); return; }
      if (req.headers.host !== `127.0.0.1:${server.address().port}` || (req.headers.origin && req.headers.origin !== 'null')) { res.writeHead(403); res.end(); return; }
      const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const base = basePath;
      if (!path.startsWith(base + '/')) { res.writeHead(403); res.end(); return; }
      res.setHeader('Referrer-Policy', 'no-referrer');
      if (path === base + '/config') return json(res, { main: config });
      if (path === base + '/work-status') return json(res, state.snapshot());
      if (path === base + '/diagnostics') return json(res, { receivedAt });
      if (path === base + '/broadcast') return json(res, { ts: 0 });
      if (path === base + '/health') return json(res, { app: 'Codex Pet', ...state.snapshot() });
      const match = path.slice(base.length).match(/^\/(thumb\/main|font|pic)\/(.+)$/);
      if (!match) { res.writeHead(404); res.end(); return; }
      const root = resolve(assets, { 'thumb/main': 'webm', font: 'fonts', pic: 'pic' }[match[1]]);
      let file = resolve(root, match[2]);
      if (!file.startsWith(root + sep)) { res.writeHead(403); res.end(); return; }
      file = await realpath(file);
      const realRoot = await realpath(root);
      if (!file.startsWith(realRoot + sep)) { res.writeHead(403); res.end(); return; }
      const info = await stat(file);
      if (!info.isFile()) { res.writeHead(404); res.end(); return; }
      const mime = { '.webm': 'video/webm', '.ttf': 'font/ttf', '.png': 'image/png' }[extname(file)] || 'application/octet-stream';
      let start = 0, end = info.size - 1;
      if (req.headers.range) {
        const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
        if (!range || Number(range[1]) >= info.size || (range[2] && Number(range[2]) < Number(range[1]))) {
          res.writeHead(416, { 'content-range': `bytes */${info.size}` }); res.end(); return;
        }
        start = Number(range[1]); end = range[2] ? Math.min(Number(range[2]), end) : end;
      }
      res.writeHead(req.headers.range ? 206 : 200, { 'content-type': mime, 'content-length': end - start + 1, 'accept-ranges': 'bytes', 'access-control-allow-origin': 'null', ...(req.headers.range ? { 'content-range': `bytes ${start}-${end}/${info.size}` } : {}) });
      if (req.method === 'HEAD') return res.end();
      const stream = createReadStream(file, { start, end });
      stream.on('error', () => res.destroy()); res.on('close', () => stream.destroy()); stream.pipe(res);
    } catch (error) { if (!res.headersSent) res.writeHead(error.code === 'ENOENT' ? 404 : 400); res.end(); }
  });
  server.on('close', () => { closed = true; clearInterval(poll); clearTimeout(scheduled); watcher?.close(); });
  return { server, config, state, basePath };
}
