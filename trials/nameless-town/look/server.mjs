// Serves the town's page (/), and the cave seen from the side (/cave), and keeps the game's one save. It listens on this computer and on Tailscale only, never on
// the home network, and it has nothing private on it, so it needs no key: everybody there can look, and only this computer can write to the save.
//   node server.mjs [--port 7180] [--save <folder>] [--sounds <folder>] [--no-bake], or ../start.command.   For tests: a folder of their own, and nothing baked
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), INK = path.resolve(process.env.INK_STUDIO || path.join(HERE, 'ink-studio'));
if (import.meta.main && !fs.existsSync(path.join(INK, 'dist', 'ink-studio.bake.js'))) { console.error(`Ink Studio isn't in ${INK}. It isn't in Git: RESULTS.md says how to fetch it again.`); process.exit(1); }
const option = (name, otherwise) => { const at = process.argv.indexOf(name); return at > 0 ? process.argv[at + 1] : otherwise; }, PORT = Number(option('--port', 7180));

// what can be fetched, and from where. Nothing else can be reached
const SOUNDS = path.resolve(option('--sounds', path.join(HERE, 'sounds')));   // Yoo Sung's sound files, one for each cue (sounds/README.md)
const MOUNTS = [['/sounds/', SOUNDS], ['/page/', path.join(HERE, 'page')], ['/models/', path.join(HERE, 'models')], ['/baked/', path.join(HERE, 'baked')], ['/ink/dist/', path.join(INK, 'dist')], ['/ink/src/', path.join(INK, 'src')]];
const FILES = { '/': path.join(HERE, 'page', 'index.html'), '/cave': path.join(HERE, 'page', 'cave.html'), '/side': path.join(HERE, 'page', 'side.html'), '/ink/webgl.mjs': path.join(INK, 'webgl.mjs'), '/ink/webgpu.mjs': path.join(INK, 'webgpu.mjs'), '/ink/show-control.mjs': path.join(INK, 'show-control.mjs') };
const HEARD = { '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.aac': 'audio/aac', '.flac': 'audio/flac' };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.cjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.bin': 'application/octet-stream', '.ttf': 'font/ttf', '.json': 'application/json; charset=utf-8', ...HEARD };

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

// ---- the save: one game, kept in files next to this folder ----
// save.json is the game as it is, log.jsonl is what happened, one line each, and archive/ has every game before this one. Nothing here is ever deleted.
// The file is read again for every question, so two servers on the same folder, or somebody putting an old save back, can't confuse it.
const SAVES = path.resolve(option('--save', path.join(HERE, '..', 'saves'))), SAVE = path.join(SAVES, 'save.json'), LOG = path.join(SAVES, 'log.jsonl');
const plain = (v) => typeof v === 'object' && v !== null && !Array.isArray(v), isSave = (v) => plain(v) && v.version === 1;
const note = (what) => { const time = new Date().toISOString(); fs.mkdirSync(SAVES, { recursive: true }); fs.appendFileSync(LOG, JSON.stringify(Object.assign({ time }, what, { time })) + '\n'); };   // the time is always ours
function archive(name) {   // moves the save away under a name with the time in it, and never over another one
  const now = new Date(), two = (n) => String(n).padStart(2, '0'), dir = path.join(SAVES, 'archive'), as = `${name}-${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}-${two(now.getHours())}${two(now.getMinutes())}${two(now.getSeconds())}`;
  fs.mkdirSync(dir, { recursive: true }); let to = `${as}.json`; for (let i = 2; fs.existsSync(path.join(dir, to)); i++) to = `${as}-${i}.json`;
  fs.renameSync(SAVE, path.join(dir, to)); return to;
}
const NONE = { save: null, rev: 0 };
function kept() {   // what's in save.json: { rev, saved, page, n, save }
  let text; try { text = fs.readFileSync(SAVE, 'utf8'); } catch (err) { if (err.code === 'ENOENT') return NONE; text = ''; }
  try { const got = JSON.parse(text); if (isSave(got.save) && Number.isSafeInteger(got.rev) && got.rev > 0) return got; } catch { /* broken */ }
  const to = archive('broken'); note({ kind: 'broken save', archived: to }); console.error(`save.json couldn't be read. It's in ${path.join(SAVES, 'archive', to)} now, and the game goes on without a save.`); return NONE;
}
// page and n: which page wrote it, and its how manieth. A page that leaves can't wait to hear the new rev, so whoever wrote last may write on without it
function keep({ save, rev, page, n }) {
  const now = kept(), own = typeof page === 'string' && page === now.page && n > now.n; if (rev !== now.rev && !own) return { code: 409, rev: now.rev };
  // a rev is never used twice, not even in the next game, so a page that was left open can't write its old game over a new one
  const next = Math.max(Date.now(), now.rev + 1), fresh = path.join(SAVES, `save-${process.pid}.new`); fs.mkdirSync(SAVES, { recursive: true });
  fs.writeFileSync(fresh, JSON.stringify({ rev: next, saved: new Date().toISOString(), ...(typeof page === 'string' && Number.isFinite(n) && { page: page.slice(0, 40), n }), save }, null, 1) + '\n', { flush: true }); fs.renameSync(fresh, SAVE); return { code: 200, rev: next };
}
function startOver() { const had = kept().save && archive('save'); note({ kind: 'started over', archived: had }); return { ...NONE, archived: had }; }

// who may write: only somebody at this computer, and only our own pages. Other websites open in the same browser can send things here too, but not with these
// own: this computer's own addresses. Whoever opens its Tailscale address on this computer itself comes from that one
export function isHere(address, own = Object.values(os.networkInterfaces()).flat().map((a) => a.address)) { const from = String(address ?? '').replace(/^::ffff:/i, ''); return /^127\.\d+\.\d+\.\d+$/.test(from) || from === '::1' || own.includes(from); }
export function refused({ address, host, origin, type }, hosts, own) {   // why something may not be written, or null
  if (!isHere(address, own)) return [403, 'only the computer the game runs on can write to the save'];
  if (!hosts.includes(host) || (origin !== undefined && origin !== `http://${host}`)) return [403, 'only the game itself can write to the save'];
  return /^application\/json *(;|$)/i.test(type || '') ? null : [415, 'it has to be JSON'];
}
const HOSTS = ['localhost', '127.0.0.1'];   // and the Tailscale addresses, further down
const asks = (req) => ({ address: req.socket.remoteAddress, host: req.headers.host, origin: req.headers.origin, type: req.headers['content-type'] }), hosts = () => HOSTS.map((h) => `${h}:${PORT}`);
const WRITES = {
  '/save': [200000, (got) => { if (!isSave(got.save) || !Number.isFinite(got.rev)) return { code: 400, error: "that isn't a save" }; const { code, rev } = keep(got); return code === 409 ? { code, error: 'another page has written to the save', rev } : { code, rev }; }],
  '/save/new': [2000, () => ({ code: 200, ...startOver() })],
  '/log': [2000, (got) => { if (typeof got.kind !== 'string' || !got.kind) return { code: 400, error: 'it needs a kind' }; note(got); return { code: 200 }; }],
};
function sendJson(res, { code, ...what }, body = true) { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' }); res.end(body ? JSON.stringify(what) : undefined); }
function takeWrite(req, res, [limit, act]) {
  const no = refused(asks(req), hosts()); if (no) return sendJson(res, { code: no[0], error: no[1] });
  const parts = []; let size = 0, over = false; const tooMuch = () => { over = true; parts.length = 0; sendJson(res, { code: 413, error: 'too much' }); };
  if (Number(req.headers['content-length']) > limit) return tooMuch();
  req.on('data', (d) => { if (over) return; size += d.length; if (size > limit) tooMuch(); else parts.push(d); });
  req.on('end', () => {
    if (over) return; let got; try { got = JSON.parse(Buffer.concat(parts).toString('utf8')); if (!plain(got)) throw 0; } catch { return sendJson(res, { code: 400, error: 'bad request' }); }
    let done; try { done = act(got); } catch (err) { console.error(`the save couldn't be written: ${err.message}`); done = { code: 500, error: "it couldn't be written" }; } sendJson(res, done);
  });
}
function tellSave(req, res) {
  let now; try { now = kept(); } catch (err) { console.error(`the save couldn't be read: ${err.message}`); return sendJson(res, { code: 500, error: "it couldn't be read" }, req.method !== 'HEAD'); }
  sendJson(res, { code: 200, save: now.save, rev: now.rev, mine: !refused({ ...asks(req), type: 'application/json' }, hosts()) }, req.method !== 'HEAD');
}

const zipped = new Map();   // a file is zipped once, and again when it has changed
function handle(req, res) {
  const say = (code, text) => { res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end(text); };
  if (req.method === 'POST' && req.url === '/numbers' && req.headers['content-type'] === 'application/json') return takeNumbers(req, res, say);
  if (req.method === 'POST' && Object.hasOwn(WRITES, req.url)) return takeWrite(req, res, WRITES[req.url]);
  if (req.method !== 'GET' && req.method !== 'HEAD') return say(405, 'not allowed');
  let url; try { url = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return say(400, 'bad request'); }
  if (url === '/save') return tellSave(req, res);
  if (url === '/sounds') { let files = []; try { files = fs.readdirSync(SOUNDS).filter((f) => !f.startsWith('.') && path.extname(f).toLowerCase() in HEARD).sort(); } catch { /* there are none */ } return sendJson(res, { code: 200, files }, req.method !== 'HEAD'); }
  const file = find(url), type = file && TYPES[path.extname(file).toLowerCase()];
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

if (import.meta.main) start();   // a test that imports this file only wants what's above
function start() {
  // the land and its houses are baked here once, and again when a model or the baking has changed
  const age = (f) => { try { return fs.statSync(f).mtimeMs; } catch { return 0; } };
  const PIECES = ['houses', 'home', 'decaying', 'caves', 'closed', 'spring', 'props', 'layout', 'garden'].map((f) => `models/assets/${f}.cjs`);
  if (!process.argv.includes('--no-bake') && age(path.join(HERE, 'baked', 'index.json')) < Math.max(...[...PIECES, 'models/plate.cjs', 'models/palette.cjs', 'models/town.cjs', 'page/geo.mjs', 'page/land.mjs', 'page/pieces.mjs', 'page/rooms.mjs', 'page/slots.mjs', 'page/bake.mjs', 'prebake.mjs'].map((f) => age(path.join(HERE, f))))) spawn(process.execPath, [path.join(HERE, 'prebake.mjs')], { stdio: 'inherit', env: { ...process.env, INK_STUDIO: INK } });

  const isTailscale = (a) => { const p = a.split('.').map(Number); return p.length === 4 && p[0] === 100 && p[1] >= 64 && p[1] <= 127; };
  const tailscale = Object.values(os.networkInterfaces()).flat().filter((a) => a?.family === 'IPv4' && !a.internal && isTailscale(a.address)).map((a) => a.address);
  HOSTS.push(...tailscale); try { kept(); } catch (err) { console.error(`the save couldn't be read: ${err.message}`); }   // a broken save is told about right away
  for (const host of ['127.0.0.1', ...tailscale]) {
    const server = http.createServer(handle);
    server.on('error', (err) => console.error(`couldn't listen on ${host}:${PORT} (${err.code})`));
    server.listen(PORT, host, () => console.log(`the town: http://${host}:${PORT}`));
  }
  // so that ../start.command stop finds it: closing the window it runs in doesn't stop it
  const PID = path.join(HERE, `running-${PORT}.pid`); fs.writeFileSync(PID, String(process.pid));
  for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(s, () => { try { if (fs.readFileSync(PID, 'utf8') === String(process.pid)) fs.unlinkSync(PID); } catch {} process.exit(0); });
}
