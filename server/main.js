// Island v2: starts everything. One program on the mini: the web server and the live link now,
// the world, physics and Hornet's brain as the milestones add them (see PLAN.md).
//
//   ../tools/node/bin/node server/main.js
//
// Settings, all optional, as --port 7171 --hosts 127.0.0.1 or as PORT and HOSTS in the environment:
//   port   the port to listen on (7171)
//   hosts  comma-separated addresses to listen on, instead of this computer (127.0.0.1) plus Tailscale

import { startWeb } from './web.js';

const VERSION = '0.1.0';

function setting(name) {
  const i = process.argv.indexOf(`--${name}`);
  if (i > 0 && process.argv[i + 1]) return process.argv[i + 1];
  return process.env[name.toUpperCase()] || '';
}
const PORT = Number(setting('port')) || 7171;
const HOSTS = setting('hosts').split(',').map((s) => s.trim()).filter(Boolean);

function log(line) {
  const t = new Date().toLocaleTimeString('en-GB', { hour12: false });
  console.log(`[${t}] ${line}`);
}

const links = new Set();

function onLink(ws) {
  links.add(ws);
  ws.send(JSON.stringify({ type: 'hello', version: VERSION, time: Date.now() }));
  ws.on('close', () => links.delete(ws));
  ws.on('error', () => links.delete(ws));
}

log(`Island v2 ${VERSION} starting`);
const web = startWeb({ port: PORT, hosts: HOSTS, onLink, log });

function stop(signal) {
  log(`stopping (${signal})`);
  web.close();
  process.exit(0);
}
process.on('SIGINT', () => stop('SIGINT'));
process.on('SIGTERM', () => stop('SIGTERM'));
