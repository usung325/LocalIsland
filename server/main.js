// Island v2: starts everything. One program on the mini: the world and its physics, the web server and the
// live link, Hornet, and (from milestone 4) its mind, which asks the local model. The world runs whether or
// not anyone is watching; pages only draw what it sends them.
//
//   ../tools/node/bin/node server/main.js
//
// Settings, all optional, as --port 7171 or as PORT=7171 in the environment:
//   port   the port to listen on (7171)
//   hosts  comma-separated addresses to listen on, instead of this computer (127.0.0.1) plus Tailscale
//   save   the folder for the island's save and log (v2/hornet). Tests point it at a scratch folder. A .txt put in
//          the books folder inside it turns up on the island as a book for Hornet to read
//   debug  --debug alone: lets pages nudge things, start a drop, and bring lost things back, for testing
//   model  what Hornet thinks with: qwen3.5:9b by default, through Ollama on this computer. "stand-in" is a
//          quick pretend model for trying things, "none" leaves code to choose everything
//   wake   --wake alone: Hornet gets up now if it's asleep for the night. From 4 in the morning it stays up for
//          the day, until its usual bedtime; earlier in the night it's up for two hours
//   stop   --stop alone: asks the island running on this save to save and stop, and starts nothing
//   key    --key "Name": makes a key for a person, prints the link that opens the island for them, and starts nothing.
//          With --no-edit too, they can watch, leave things and suggest, but not change the island. The island can be
//          running meanwhile
//   keys   --keys alone: shows everyone's links again
//
// Only one island runs on a save. Starting another asks the one that's running to save and stop, and takes over.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startWeb, tailscaleAddresses } from './web.js';
import { Keys, nameFor } from './keys.js';
import { World } from './world.js';
import { openSaveFolder, claimFolder, loadWorld, keepOld, saveWorld, logLine, recordEvent, archive } from './save.js';
import { Shelf } from './books.js';
import { God } from './god.js';
import { Brain } from '../brain/brain.js';
import { Ollama, StandIn, MODEL } from '../brain/model.js';

const VERSION = '0.6.1';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SEND_EVERY = 100;      // ms between updates to pages
const SAVE_EVERY = 60_000;   // ms between saves

function setting(name) {
  const i = process.argv.indexOf(`--${name}`);
  if (i > 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--')) return process.argv[i + 1];
  return process.env[name.toUpperCase()] || '';
}
const PORT = Number(setting('port')) || 7171;
const HOSTS = setting('hosts').split(',').map((s) => s.trim()).filter(Boolean);
const SAVE_DIR = path.resolve(setting('save') || path.join(ROOT, 'hornet'));
const DEBUG = process.argv.includes('--debug');
const MODEL_NAME = setting('model') || MODEL;

function log(line) {
  const t = new Date().toLocaleTimeString('en-GB', { hour12: false });
  console.log(`[${t}] ${line}`);
}

// a line for the screen and for chat-log.txt
function note(who, text) {
  log(`${who}: ${text}`);
  logLine(SAVE_DIR, who, text);
}

function duration(ms) {
  const m = Math.round(ms / 60_000);
  if (m < 1) return 'less than a minute';
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
  const part = (n, word) => (n ? `${n} ${word}${n === 1 ? '' : 's'}` : '');
  return [part(d, 'day'), part(h, 'hour'), d ? '' : part(mm, 'minute')].filter(Boolean).join(' ');
}

// ---- only stopping ----
if (process.argv.includes('--stop')) {
  const { ours, asked } = fs.existsSync(SAVE_DIR) ? await claimFolder(SAVE_DIR) : { ours: true, asked: null };
  log(!ours ? "the island is running, but it didn't stop" : asked ? 'the island has saved and stopped' : "the island wasn't running");
  process.exit(ours ? 0 : 1);
}

// ---- only keys ----
if (process.argv.includes('--key') || process.argv.includes('--keys')) {
  openSaveFolder(SAVE_DIR);
  const keys = new Keys(SAVE_DIR), name = nameFor(setting('key'));
  const on = (HOSTS.length ? HOSTS : [...tailscaleAddresses(), '127.0.0.1']).map((host) => `http://${host}:${PORT}/`);
  const show = (p) => console.log(`\n${p.name}${p.edit ? '' : " (can't change the island)"}: ${p.key}\n${on.map((x) => `  ${x}#${p.key}`).join('\n')}`);
  if (process.argv.includes('--keys')) {
    if (keys.trouble) console.log(`keys.json can't be read (${keys.trouble})`);
    if (!keys.people.length) console.log('nobody has a key yet. To make one: --key "Name"');
    keys.people.forEach(show);
  } else if (!name) console.log('say whose key it is: --key "Name"');
  else {
    try {
      const had = keys.people.some((p) => p.name === name);
      show(keys.make(name, { edit: !process.argv.includes('--no-edit') }));
      logLine(SAVE_DIR, 'island', `made ${had ? 'a new' : 'a'} key for ${name}`);
      console.log(`\nOpen the link once on each phone or computer ${name} uses, and it's remembered there.${had ? ' The old key no longer works.' : ''}`);
    } catch (err) { console.log(`couldn't make a key: ${err.message}`); process.exit(1); }
  }
  process.exit(name || process.argv.includes('--keys') ? 0 : 1);
}

// ---- the world, as it was saved, once no other island has the save open ----
log(`Island v2 ${VERSION} starting`);
openSaveFolder(SAVE_DIR);
log(`saving to ${SAVE_DIR}`);
const claim = await claimFolder(SAVE_DIR);
if (!claim.ours) {
  note('island', "didn't start: the island is already running, and it didn't stop when asked");
  process.exit(1);
}
if (claim.asked) log('the island was already running: it has saved and stopped, and this one takes over');
const loaded = loadWorld(SAVE_DIR, (text) => note('island', text)), kept = loaded && keepOld(SAVE_DIR, loaded, VERSION);
if (loaded && loaded.data.savedAt) note('island', `started (${VERSION}), after being off for ${duration(Date.now() - Date.parse(loaded.data.savedAt))}`);
else note('island', `started (${VERSION}) with a fresh island`);
if (kept) note('island', `the save is from an older version: a copy of it is kept in ${kept}`);
const books = path.join(SAVE_DIR, 'books');
fs.mkdirSync(books, { recursive: true });
const world = await World.create({ saved: loaded ? loaded.data : null, say: (text, who = 'world') => note(who, text), record: (e) => recordEvent(SAVE_DIR, e), books: new Shelf(books) });

// ---- Hornet's mind, and the model it asks. If the model isn't there, code chooses, and every 5 minutes it
// looks again ----
const model = MODEL_NAME === 'none' ? null : MODEL_NAME === 'stand-in' ? new StandIn(Math.random) : new Ollama({ model: MODEL_NAME });
const brain = new Brain(world.hornet, { saved: world.hornet.savedBrain, archive: (what, item) => archive(SAVE_DIR, what, item) });
world.edits.archive = brain.archive;
async function findModel(first) {
  if (!model || brain.jobs.model) return;
  if (await model.up()) {
    brain.jobs.model = model;
    note('island', `${first ? '' : 'the AI is back: '}Hornet thinks with ${model.name}`);
  } else if (first) note('island', `the AI (${model.name}) isn't answering, so code chooses for Hornet for now`);
}
if (model) await findModel(true);
else note('island', 'no AI: code chooses for Hornet');
const lookForModel = setInterval(() => findModel(false), 5 * 60_000);
const trimModel = setInterval(async () => {   // v1's rule, for when v1 isn't there to do it
  const gb = await brain.jobs.model?.trim?.(() => brain.jobs.busy);
  if (gb) note('island', `the AI's memory reached ${gb.toFixed(1)} GB, so it was unloaded to start fresh`);
}, 30_000);

function save() {
  try {
    saveWorld(SAVE_DIR, { ...world.toSave(), version: VERSION });
  } catch (err) {
    log(`couldn't save: ${err.message}`);
  }
}
if (process.argv.includes('--wake') && !world.hornet.wake()) log('Hornet is up already');
if (!loaded) save();

// ---- physics, 60 steps a second, by the real clock ----
let lastStep = performance.now(), lastError = 0;
const physics = setInterval(() => {
  const now = performance.now();
  try {
    world.advance((now - lastStep) / 1000);
  } catch (err) {
    if (now - lastError > 60_000) { lastError = now; log(`physics error: ${err.stack || err.message}`); }
  }
  lastStep = now;
}, 1000 / 60);

// ---- pages: a key first. Then a hello with everything, and what moved and changed, ten times a second ----
const keys = new Keys(SAVE_DIR);
if (keys.trouble) note('island', `keys.json can't be read (${keys.trouble}), so nobody can open the island`);
else if (!keys.people.length) log('nobody has a key yet, so no page can open the island. To make one: --key "Name"');
const links = new Map();   // a page's socket → whose key it came with

function onLink(ws, req) {
  const address = req.socket.remoteAddress || '';
  // a page that shows no key gets nothing, and isn't kept. One that was left open from before there were keys (0.5 and
  // older) says nothing at all: this hello makes it load the page again, and the new one asks for the key
  const quiet = setTimeout(() => ws.send(JSON.stringify({ type: 'hello', version: VERSION, t: Date.now(), things: [], old: true })), 3000);
  const late = setTimeout(() => ws.close(), 15_000);
  const heard = () => { clearTimeout(quiet); clearTimeout(late); };
  ws.on('close', () => { heard(); links.delete(ws); });
  ws.on('error', () => { heard(); links.delete(ws); });
  ws.on('message', (data) => {
    let msg;
    try { msg = JSON.parse(data); } catch { return; }
    if (!msg || typeof msg !== 'object') return;
    if (links.has(ws)) return onMessage(ws, links.get(ws), msg);
    if (msg.type !== 'key') return;
    heard();
    freshKeys();
    const may = keys.mayTry(address), person = may ? keys.who(msg.key) : null;
    if (!person) {
      if (may) keys.missed(address);
      ws.send(JSON.stringify({ type: 'no', why: !keys.people.length ? 'none' : may ? 'wrong' : 'wait' }));
      return ws.close();
    }
    links.set(ws, person);
    const zone = -new Date().getTimezoneOffset();   // so pages show the island's time, wherever they are
    ws.send(JSON.stringify({ type: 'hello', version: VERSION, t: Date.now(), zone, things: world.snapshot(), you: { name: person.name, edit: person.edit }, debug: DEBUG }));
  });
}

// what a page sends once it's in: something it asks or does (god.js), which gets an answer
const god = new God({ world, brain });
function onMessage(ws, person, msg) {
  let answer = null;
  try { answer = god.handle(person, msg); } catch (err) {
    log(`god mode: ${err.stack || err.message}`);
    answer = { no: "that didn't work" };
  }
  if (answer) ws.send(JSON.stringify({ ...answer, type: 'answer', n: msg.n, t: Date.now() }));   // n last: it's how the page knows which question this answers
  else if (DEBUG) debugMessage(msg);
}

function debugMessage(msg) {
  if (msg.type === 'push' && typeof msg.id === 'string' && Array.isArray(msg.dv) && msg.dv.length === 3 && msg.dv.every(Number.isFinite)) {
    if (world.push(msg.id, msg.dv)) log(`debug: pushed ${msg.id}`);
  }
  if (msg.type === 'drop') { world.dropStarts(world.now()); log('debug: a drop'); }
  if (msg.type === 'return' && typeof msg.id === 'string') {   // a lost thing comes back now
    const rec = world.things.get(msg.id);
    if (rec && rec.state === 'away') { rec.returnsAt = world.now(); world.lastReturn = -Infinity; log(`debug: ${msg.id} comes back`); }
  }
  if (msg.type === 'do' && typeof msg.move === 'string') {   // Hornet drops what it's doing and does this
    const ok = world.hornet.force(msg.move, typeof msg.target === 'string' ? msg.target : null, msg.how && typeof msg.how === 'object' ? msg.how : null);
    log(`debug: Hornet, ${msg.move}${msg.target ? ' ' + msg.target : ''}: ${ok ? 'doing it' : "can't"}`);
  }
}

// reads keys.json again when it has changed. A key that was taken away or made again closes the pages open with it
function freshKeys() {
  if (!keys.read()) return;
  if (keys.trouble) return note('island', `keys.json has changed, but it can't be read (${keys.trouble}), so the keys stay as they were`);
  for (const [ws, person] of links) if (!keys.still(person)) ws.close();
}
const lookAtKeys = setInterval(freshKeys, 5000);

const sender = setInterval(() => {
  const msg = { type: 'tick', t: Date.now(), moves: world.takeMoves() };
  const things = world.takeChanges(), events = world.takeEvents(), bends = world.takeBends(), drops = world.water.take();
  if (things.length) msg.things = things;
  if (events.length) msg.events = events;
  if (bends.length) msg.bends = bends;   // cords and blankets on the move: where every point of them is
  if (drops) msg.drops = drops;          // and water that runs
  if (!links.size) return;
  const text = JSON.stringify(msg);
  for (const ws of links.keys()) if (ws.readyState === 1 && ws.bufferedAmount < 1 << 20) ws.send(text);
}, SEND_EVERY);

const saver = setInterval(save, SAVE_EVERY);
const web = startWeb({ port: PORT, hosts: HOSTS, onLink, log });

function stop(why) {
  for (const timer of [physics, sender, saver, lookForModel, trimModel, lookAtKeys]) clearInterval(timer);
  save();
  note('island', `stopped (${why})`);
  web.close();
  process.exit(0);
}
process.on('SIGINT', () => stop('Ctrl-C'));
process.on('SIGTERM', () => stop('asked to stop'));
process.on('SIGHUP', () => stop('its window closed'));
process.on('uncaughtException', (err) => {
  log(`stopped by an error: ${err.stack || err.message}`);
  logLine(SAVE_DIR, 'island', `stopped by an error: ${err.message}`);
  save();
  process.exit(1);
});
