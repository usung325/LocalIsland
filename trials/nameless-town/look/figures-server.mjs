// Serves the pages for looking at the two figures (/) and at everything else that's made for the town (/assets). It listens on this computer and on Tailscale only, never on the home network, and it
// has nothing private on it, so it needs no key.   INK_STUDIO=<folder> node figures-server.mjs [--port 7181]
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), INK = process.env.INK_STUDIO && path.resolve(process.env.INK_STUDIO), require = createRequire(import.meta.url);
if (!INK || !fs.existsSync(path.join(INK, 'dist', 'ink-studio.bake.js'))) { console.error('Set INK_STUDIO to the folder Ink Studio was fetched into and built in (RESULTS.md says how).'); process.exit(1); }
const at = process.argv.indexOf('--port'), PORT = at > 0 ? Number(process.argv[at + 1]) : 7181;

// what can be fetched, and from where. Nothing else can be reached
const MOUNTS = [['/page/', path.join(HERE, 'page')], ['/models/', path.join(HERE, 'models')], ['/ink/dist/', path.join(INK, 'dist')], ['/ink/src/', path.join(INK, 'src')]];
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.cjs': 'text/javascript; charset=utf-8' };
function find(url) {
  if (url === '/') return path.join(HERE, 'page', 'figures.html');
  if (url === '/assets') return path.join(HERE, 'page', 'assets.html');
  for (const [prefix, dir] of MOUNTS) if (url.startsWith(prefix)) { const file = path.resolve(dir, url.slice(prefix.length)); return file.startsWith(dir + path.sep) ? file : null; }
  return null;
}

// ---- keeping the sizes that were chosen with the sliders: they go into the model's own file, in its line `const SIZES = ...` ----
const WHO = ['candela', 'brim'];
function keep(who, sizes) {
  const file = path.join(HERE, 'models', `${who}.cjs`); delete require.cache[require.resolve(file)];
  const { SLIDERS } = require(file), text = fs.readFileSync(file, 'utf8'), line = /^const SIZES = \{[^\n]*\};$/m;
  const all = Object.entries(SLIDERS).map(([key, [, from, to]]) => { const v = Math.round(Number(sizes?.[key]) * 100) / 100; if (!(v >= from && v <= to)) throw new Error(`${key} has to be between ${from} and ${to}`); return `${key}: ${v}`; });
  if (!line.test(text)) throw new Error('no line with SIZES in the model');
  fs.writeFileSync(`${file}.new`, text.replace(line, `const SIZES = { ${all.join(', ')} };`)); fs.renameSync(`${file}.new`, file);
  console.log(`${new Date().toISOString()} ${who}: ${all.join(', ')}`);
}
function takeSizes(req, say) {
  const parts = []; let size = 0;
  req.on('data', (d) => { size += d.length; if (size > 2000) { say(413, 'too much'); req.destroy(); } else parts.push(d); });
  req.on('end', () => { if (size > 2000) return; try { const got = JSON.parse(Buffer.concat(parts).toString('utf8')); if (!WHO.includes(got?.who)) throw new Error('nobody by that name'); keep(got.who, got.sizes); say(200, 'kept'); } catch (err) { say(400, String(err.message).slice(0, 200)); } });
}

const zipped = new Map();   // a file is zipped once, and again when it has changed
function handle(req, res) {
  const say = (code, text) => { res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end(text); };
  if (!HOSTS.some((h) => req.headers.host === `${h}:${PORT}`)) return say(403, 'not from here');
  if (req.method === 'POST' && req.url === '/sizes' && req.headers['content-type'] === 'application/json') return takeSizes(req, say);
  if (req.method !== 'GET' && req.method !== 'HEAD') return say(405, 'not allowed');
  let url; try { url = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return say(400, 'bad request'); }
  if (url === '/assets.json') { res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' }); return res.end(JSON.stringify(fs.readdirSync(path.join(HERE, 'models', 'assets')).filter((n) => /^[a-z_]+\.cjs$/.test(n)).sort())); }
  const file = find(url), type = file && TYPES[path.extname(file)];
  if (!type) return say(404, 'not found');
  let st; try { st = fs.statSync(file); } catch { return say(404, 'not found'); }
  const key = `${file} ${st.mtimeMs}`;
  if (!zipped.has(key)) {
    let body = fs.readFileSync(file);
    // the models are written for Node, where the picture tool reads them. A page gets the same file as a module
    if (path.extname(file) === '.cjs') {   // what it requires becomes an import
      const wants = []; const text = String(body).replace(/(?<!typeof )\brequire\((['"])(\.[^'"]+)\1\)/g, (all, _, from) => (wants.push(from), `required${wants.length}`));
      body = Buffer.from(`${wants.map((from, i) => `import required${i + 1} from '${from}';`).join('')}const module = { exports: {} };\n${text}\nexport default module.exports;\n`);
    }
    zipped.set(key, zlib.gzipSync(body, { level: 6 }));
  }
  const body = zipped.get(key);
  res.writeHead(200, { 'Content-Type': type, 'Content-Encoding': 'gzip', 'Content-Length': body.length, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" });
  res.end(req.method === 'HEAD' ? undefined : body);
}

const isTailscale = (a) => { const p = a.split('.').map(Number); return p.length === 4 && p[0] === 100 && p[1] >= 64 && p[1] <= 127; };
const tailscale = Object.values(os.networkInterfaces()).flat().filter((a) => a?.family === 'IPv4' && !a.internal && isTailscale(a.address)).map((a) => a.address);
const HOSTS = ['127.0.0.1', 'localhost', ...tailscale];
for (const host of ['127.0.0.1', ...tailscale]) {
  const server = http.createServer(handle);
  server.on('error', (err) => console.error(`couldn't listen on ${host}:${PORT} (${err.code})`));
  server.listen(PORT, host, () => console.log(`the figures: http://${host}:${PORT}/`));
}
