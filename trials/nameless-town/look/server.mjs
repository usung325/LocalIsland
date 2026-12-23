// Serves the town's page (/), and the cave seen from the side (/cave). It listens on this computer and on Tailscale only, never on the home network, and it has
// nothing private on it, so it needs no key.   node server.mjs [--port 7180], or ../start.command
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), INK = path.resolve(process.env.INK_STUDIO || path.join(HERE, 'ink-studio'));
if (!fs.existsSync(path.join(INK, 'dist', 'ink-studio.bake.js'))) { console.error(`Ink Studio isn't in ${INK}. It isn't in Git: RESULTS.md says how to fetch it again.`); process.exit(1); }
const at = process.argv.indexOf('--port'), PORT = at > 0 ? Number(process.argv[at + 1]) : 7180;

// what can be fetched, and from where. Nothing else can be reached
const MOUNTS = [['/page/', path.join(HERE, 'page')], ['/models/', path.join(HERE, 'models')], ['/baked/', path.join(HERE, 'baked')], ['/ink/dist/', path.join(INK, 'dist')], ['/ink/src/', path.join(INK, 'src')]];
const FILES = { '/': path.join(HERE, 'page', 'index.html'), '/cave': path.join(HERE, 'page', 'cave.html'), '/side': path.join(HERE, 'page', 'side.html'), '/ink/webgl.mjs': path.join(INK, 'webgl.mjs'), '/ink/webgpu.mjs': path.join(INK, 'webgpu.mjs'), '/ink/show-control.mjs': path.join(INK, 'show-control.mjs') };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.cjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.bin': 'application/octet-stream', '.json': 'application/json; charset=utf-8' };

function find(url) {
  if (FILES[url]) return FILES[url];
  for (const [prefix, dir] of MOUNTS) if (url.startsWith(prefix)) { const file = path.resolve(dir, url.slice(prefix.length)); return file.startsWith(dir + path.sep) ? file : null; }
  return null;
}

// what a page measured, one line each. Nothing else can be sent here
const NUMBERS = path.join(HERE, 'numbers.jsonl');
function takeNumbers(req, res, say) {
  const parts = []; let size = 0;
  req.on('data', (d) => { size += d.length; if (size > 20000) { say(413, 'too much'); req.destroy(); } else parts.push(d); });
  req.on('end', () => {
    if (size > 20000) return;
    try { const got = JSON.parse(Buffer.concat(parts).toString('utf8')); if (!Array.isArray(got?.table)) throw 0; fs.appendFileSync(NUMBERS, JSON.stringify({ at: new Date().toISOString(), from: String(req.headers['user-agent'] || '').slice(0, 200), ...got }) + '\n'); say(200, 'written down'); } catch { say(400, 'bad request'); }
  });
}

const zipped = new Map();   // a file is zipped once, and again when it has changed
function handle(req, res) {
  const say = (code, text) => { res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end(text); };
  if (req.method === 'POST' && req.url === '/numbers' && req.headers['content-type'] === 'application/json') return takeNumbers(req, res, say);
  if (req.method !== 'GET' && req.method !== 'HEAD') return say(405, 'not allowed');
  let url; try { url = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return say(400, 'bad request'); }
  const file = find(url), type = file && TYPES[path.extname(file)];
  if (!type) return say(404, 'not found');
  const ready = path.extname(file) === '.bin' ? `${file}.gz` : null;   // baked things are zipped already, and never change under the same address
  let st; try { st = fs.statSync(ready || file); } catch { return say(404, 'not found'); }
  const key = `${file} ${st.mtimeMs}`;
  if (ready) zipped.set(key, fs.readFileSync(ready));
  else if (!zipped.has(key)) {
    let body = fs.readFileSync(file);
    // the models are written for Node, where the picture script reads them. A page gets the same file as a module
    // (and what a model needs from another file, it imports)
    if (path.extname(file) === '.cjs') {
      const wants = [], text = String(body).replace(/(?<!typeof )\brequire\((['"])(\.[^'"]+)\1\)/g, (all, _, from) => (wants.push(from), `required${wants.length}`));
      body = Buffer.from(`${wants.map((from, i) => `import required${i + 1} from '${from}';`).join('')}const module = { exports: {} };\n${text}\nexport default module.exports;\n`);
    }
    zipped.set(key, zlib.gzipSync(body, { level: 6 }));
  }
  const body = zipped.get(key); if (ready) zipped.delete(key);
  res.writeHead(200, { 'Content-Type': type, 'Content-Encoding': 'gzip', 'Content-Length': body.length, 'Cache-Control': ready ? 'max-age=31536000, immutable' : 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" });
  res.end(req.method === 'HEAD' ? undefined : body);
}

// the land and its houses are baked here once, and again when a model or the baking has changed
const age = (f) => { try { return fs.statSync(f).mtimeMs; } catch { return 0; } };
const PIECES = ['houses', 'home', 'decaying', 'caves', 'closed', 'spring', 'props', 'layout'].map((f) => `models/assets/${f}.cjs`);
if (age(path.join(HERE, 'baked', 'index.json')) < Math.max(...[...PIECES, 'models/plate.cjs', 'models/palette.cjs', 'models/town.cjs', 'page/geo.mjs', 'page/land.mjs', 'page/pieces.mjs', 'page/rooms.mjs', 'page/slots.mjs', 'page/bake.mjs', 'prebake.mjs'].map((f) => age(path.join(HERE, f))))) spawn(process.execPath, [path.join(HERE, 'prebake.mjs')], { stdio: 'inherit', env: { ...process.env, INK_STUDIO: INK } });

const isTailscale = (a) => { const p = a.split('.').map(Number); return p.length === 4 && p[0] === 100 && p[1] >= 64 && p[1] <= 127; };
const tailscale = Object.values(os.networkInterfaces()).flat().filter((a) => a?.family === 'IPv4' && !a.internal && isTailscale(a.address)).map((a) => a.address);
for (const host of ['127.0.0.1', ...tailscale]) {
  const server = http.createServer(handle);
  server.on('error', (err) => console.error(`couldn't listen on ${host}:${PORT} (${err.code})`));
  server.listen(PORT, host, () => console.log(`the town: http://${host}:${PORT}`));
}
// so that ../start.command stop finds it: closing the window it runs in doesn't stop it
const PID = path.join(HERE, `running-${PORT}.pid`); fs.writeFileSync(PID, String(process.pid));
for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(s, () => { try { if (fs.readFileSync(PID, 'utf8') === String(process.pid)) fs.unlinkSync(PID); } catch {} process.exit(0); });
