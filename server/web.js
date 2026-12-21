// The web side of the island: serves the page, the shared code and three.js, and carries the live link.
// It listens only on this computer (127.0.0.1) and on Tailscale addresses (100.64.0.0/10), never on the
// home network. Tailscale can come up after the island starts, so new Tailscale addresses are picked up
// every 30 seconds.
//
// The files are only the drawing: anyone who can reach the address can have them. Everything about the real island
// comes over the live link, and that opens with a key (main.js, keys.js). Only the island's own page may open it: a
// link asked for by any other site is refused.

import crypto from 'node:crypto';
import http from 'node:http';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

// what can be fetched, and from where. Nothing else on the computer is reachable
const MOUNTS = [
  ['/page/', path.join(ROOT, 'page')],
  ['/shared/', path.join(ROOT, 'shared')],
  ['/lib/three/', path.join(ROOT, 'node_modules', 'three', 'build')],
  ['/lib/three-addons/', path.join(ROOT, 'node_modules', 'three', 'examples', 'jsm')],
];

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
};

function isTailscale(addr) {
  const p = addr.split('.').map(Number);
  return p.length === 4 && p[0] === 100 && p[1] >= 64 && p[1] <= 127;
}

export function tailscaleAddresses() {
  const found = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal && isTailscale(a.address)) found.push(a.address);
  }
  return found;
}

// what the page may do: run and load only what comes from here, talk only to here, and never sit inside another site
const inlineMap = () => {   // the import map in index.html is the one script written into the page itself
  const html = fs.readFileSync(path.join(ROOT, 'page', 'index.html'), 'utf8'), map = html.match(/<script type="importmap">([\s\S]*?)<\/script>/);
  return map ? `'sha256-${crypto.createHash('sha256').update(map[1]).digest('base64')}'` : '';
};
const POLICY = `default-src 'self'; script-src 'self' ${inlineMap()}; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`;
function headers(res) {
  const host = res.req.headers.host || '', here = /^[\w.:[\]-]+$/.test(host) ? ` ws://${host} wss://${host}` : '';
  return {
    'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': `${POLICY}; connect-src 'self'${here}`,
  };
}

function send(res, code, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(code, { ...headers(res), 'Content-Type': type });
  res.end(body);
}

function serveFile(res, file) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'not found');
    res.writeHead(200, { ...headers(res), 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Content-Length': st.size });
    fs.createReadStream(file).pipe(res);
  });
}

function handle(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'not allowed');
  let url;
  try { url = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return send(res, 400, 'bad request'); }
  if (url === '/' || url === '/index.html') return serveFile(res, path.join(ROOT, 'page', 'index.html'));
  if (url === '/favicon.ico') return send(res, 204, '');
  for (const [prefix, dir] of MOUNTS) {
    if (!url.startsWith(prefix)) continue;
    const file = path.resolve(dir, '.' + url.slice(prefix.length - 1));
    if (file !== dir && !file.startsWith(dir + path.sep)) return send(res, 403, 'no');
    return serveFile(res, file);
  }
  send(res, 404, 'not found');
}

// a browser says which site a page came from. Anything but this very address isn't the island's page
function ownPage(req) {
  const from = req.headers.origin;
  if (!from) return true;   // not a browser (a test)
  try { return new URL(from).host === req.headers.host; } catch { return false; }
}

// Starts listening. onLink(socket, request) is called for each live connection to /live.
export function startWeb({ port, hosts, onLink, log }) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 });   // a page only ever sends a few words
  wss.on('connection', (ws, req) => onLink(ws, req));
  const bound = new Map();

  function listen(host) {
    if (bound.has(host)) return;
    const server = http.createServer(handle);
    server.on('upgrade', (req, socket, head) => {
      if (new URL(req.url, 'http://x').pathname !== '/live' || !ownPage(req)) return socket.destroy();
      wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
    });
    server.on('error', (err) => {
      bound.delete(host);
      log(`couldn't listen on ${host}:${port} (${err.code || err.message})`);
    });
    server.listen(port, host, () => log(`open the island at http://${host}:${port}`));
    bound.set(host, server);
  }

  const fixed = hosts && hosts.length;
  const wanted = () => (fixed ? hosts : ['127.0.0.1', ...tailscaleAddresses()]);
  wanted().forEach(listen);
  if (!fixed) {
    const timer = setInterval(() => wanted().forEach(listen), 30_000);
    timer.unref();
  }
  return {
    wss,
    close: () => { for (const s of bound.values()) s.close(); wss.close(); },
  };
}
