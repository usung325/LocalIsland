// Checks the door: only someone with a key gets in, only through the island's own page, and only as far as their key
// goes. It runs a real island on a scratch folder, in about 20 seconds:
//   ../tools/node/bin/node test/door.js <scratch folder>
// It never prints a key.

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { WebSocket } from 'ws';

const MAIN = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'server', 'main.js'), PORT = 7192;
if (!process.argv[2]) { console.log('say which scratch folder to use'); process.exit(2); }
const DIR = path.join(path.resolve(process.argv[2]), `door-${process.pid}`), FILE = path.join(DIR, 'keys.json');
fs.mkdirSync(DIR, { recursive: true });

let failed = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failed++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(test, secs = 15) { for (let i = 0; i < secs * 20; i++) { if (test()) return true; await sleep(50); } return false; }
const ARGS = [MAIN, '--save', DIR, '--port', String(PORT), '--hosts', '127.0.0.1', '--model', 'none'];
const run = (...more) => spawnSync(process.execPath, [...ARGS, ...more], { encoding: 'utf8' });

// ---- keys are made on the mini ----
const made = run('--key', 'Yoo Sung'), KEY = made.stdout.match(/#([a-z-]+)/)?.[1] || '';
const made2 = run('--key', 'Watcher', '--no-edit'), WATCH = made2.stdout.match(/#([a-z-]+)/)?.[1] || '';
check(made.status === 0 && /^[a-z]+(-[a-z]+){3}$/.test(KEY) && WATCH && WATCH !== KEY, '--key makes a key of four words for each person, and prints their link');
check((fs.statSync(FILE).mode & 0o777) === 0o600, "keys.json can only be read by this computer's user");
const both = run('--keys').stdout;
check(both.includes(KEY) && both.includes(WATCH) && run('--key', '!?').status === 1, '--keys shows the links again, and a key needs a name');

const island = spawn(process.execPath, ARGS);
let out = '';
island.stdout.on('data', (d) => { out += d; });
island.stderr.on('data', (d) => { out += d; });
if (!await until(() => out.includes('open the island at'))) { console.log(out); process.exit(1); }

// a page's live link. key: null says nothing
function link(key, { origin = `http://127.0.0.1:${PORT}` } = {}) {
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/live`, { origin }), s = { ws, got: [], open: false, closed: false, n: 0 };
  ws.on('open', () => { s.open = true; if (key !== null) ws.send(JSON.stringify({ type: 'key', key })); });
  ws.on('message', (d) => s.got.push(JSON.parse(d)));
  ws.on('close', () => { s.closed = true; });
  ws.on('error', () => { s.closed = true; });
  s.first = (type) => s.got.find((m) => m.type === type);
  s.ask = async (type, what = {}) => { const n = ++s.n; ws.send(JSON.stringify({ type, n, ...what })); await until(() => s.closed || s.got.some((m) => m.n === n), 3); return s.got.find((m) => m.n === n) || null; };
  return s;
}

const started = Date.now(), quiet = link(null);   // this one never shows a key
const wrong = link('acorn-acorn-acorn-acorn');
await until(() => wrong.closed);
check(wrong.first('no')?.why === 'wrong' && !wrong.first('hello'), 'a wrong key gets nothing but a no');
const foreign = link(KEY, { origin: 'http://somewhere.example' });
await until(() => foreign.closed);
check(!foreign.open && !foreign.got.length, "another site's page can't open the live link, even with the right key");
const sneaky = link(null);
await until(() => sneaky.open);
check(await sneaky.ask('take', { id: 'plank-long' }) === null, 'nobody can ask or do anything before they show a key');
sneaky.ws.close();

const me = link(` ${KEY.toUpperCase().replaceAll('-', ' ')} `), watcher = link(WATCH);   // typed by hand: capitals and spaces are fine
await until(() => me.first('tick') && watcher.first('tick'));
check(me.first('hello')?.you.name === 'Yoo Sung' && me.first('hello').you.edit === true && watcher.first('hello')?.you.edit === false, 'the right key opens the island, and the page knows who it is');
check(![...me.got, ...watcher.got].some((m) => JSON.stringify(m).includes(KEY) || JSON.stringify(m).includes(WATCH)), 'and no key is ever sent back');

// ---- how far each key goes ----
const NOT = /your key is only for/;
const tries = [await watcher.ask('move', { id: 'plank-long', at: [0, 1], yaw: 0 }), await watcher.ask('take', { id: 'plank-long' }), await watcher.ask('change', { id: 'plank-long', props: { weight: 'cork' } })];
check(tries.every((a) => NOT.test(a?.no)), "a key made with --no-edit can't move, take away or change things");
// does something with a thing, and waits until the island says that thing is so
const then = async (ask, id, state) => { const from = watcher.got.length, got = await ask; await until(() => watcher.got.slice(from).some((m) => m.things?.some((t) => t.id === (id || got?.id) && t.state === state)), 8); return got; };
const left = await then(watcher.ask('leave', { what: 'shell', at: [-1, 1.2], yaw: 0 }), null, 'loose');
check(left?.id && (await then(watcher.ask('move', { id: left.id, at: [-0.6, 1.4], yaw: 0 }), left.id, 'loose'))?.id === left.id, 'but it can leave things, and move what it left');
const taken = await then(watcher.ask('take', { id: left.id }), left.id, 'gone'), list = await watcher.ask('taken');
const again1 = await watcher.ask('back', { which: taken?.which });
check(taken?.which && list?.taken[0]?.which === taken.which && list.taken[0].name === 'a shell' && again1?.id === left.id, 'and take it away, and put it back');
const secret = 'for nobody but Hornet';
const gift = await me.ask('leave', { what: 'gift', inside: 'ball', text: secret, at: [-1.6, 0.6], yaw: 0 });
await sleep(400);
const about = { me: await me.ask('about', { id: gift?.id }), watcher: await watcher.ask('about', { id: gift?.id }) };
check(gift?.id && about.me?.inside === 'a ball' && about.me.text === secret && !about.watcher.inside && !about.watcher.text
  && !watcher.got.some((m) => JSON.stringify(m).includes(secret)), 'what is in a gift is only told to the one who gave it');

// ---- nothing a page sends can break it ----
const odd = [{ type: 'leave' }, { type: 'leave', what: ['gift'], at: 'here' }, { type: 'move', id: '__proto__', at: [0, 0] }, { type: 'change', id: 'rock-1', props: { __proto__: { weight: 'cork' }, weight: { a: 1 } } }, { type: 'back', which: 'x' },
  { type: 'suggest', text: 5 }, { type: 'suggest', kind: 'constructor', thing: 'toString' }, { type: 'could', id: ['a'] }, { type: 'mind', part: 'constructor' }, { type: 'about', id: null }, { type: 'leave', what: 'pebble', at: [1e999, 0] }, { type: 'leave', what: 'pebble', at: [NaN, 0] }];
const answers = [];
for (const { type, ...more } of odd) answers.push(await me.ask(type, more));
check(answers.every((a) => a && (a.no || a.lines)) && !/god mode:|physics error/.test(out), `${odd.length} odd messages all get a plain answer`);
me.ws.send('not json'); me.ws.send('null'); me.ws.send('[1]'); me.ws.send(JSON.stringify({ type: 'push', id: 'plank-long', dv: [0, 9, 0] }));
check((await me.ask('about', { id: 'plank-long' }))?.now && !/debug: pushed/.test(out), "messages that aren't for it change nothing, and pages can't nudge things without --debug");
const flood = await Promise.all(Array.from({ length: 140 }, () => watcher.ask('about', { id: 'stump' })));
check(flood.some((a) => /a lot at once/.test(a?.no)) && !(await me.ask('about', { id: 'stump' })).no, 'too many messages at once have to wait, and only for the one who sent them');
watcher.ws.send(JSON.stringify({ type: 'suggest', n: 1e6, text: 'x'.repeat(20_000) }));
check(await until(() => watcher.closed, 5), 'a message that is far too long closes the link');

// ---- only the page's own files can be fetched ----
const get = (p) => new Promise((ok) => http.get({ host: '127.0.0.1', port: PORT, path: p }, (res) => { let body = ''; res.on('data', (d) => { body += d; }); res.on('end', () => ok({ code: res.statusCode, body, headers: res.headers })); }).on('error', () => ok({ code: 0, body: '' })));
const outside = await Promise.all(['/keys.json', '/hornet/keys.json', '/server/main.js', '/page/../server/main.js', '/page/%2e%2e/server/main.js', '/page/..%2f..%2fserver/main.js', '/page/%2e%2e%2fserver%2fmain.js', '/shared/../brain/brain.js', '/.git/config', '/page/', '/page'].map(get));
const page = await get('/');
check(outside.every((r) => r.code >= 400 && !/import/.test(r.body)), 'nothing outside the page can be fetched');
check(page.code === 200 && /script-src 'self'/.test(page.headers['content-security-policy']) && /frame-ancestors 'none'/.test(page.headers['content-security-policy']), 'the page may only run its own scripts, and never inside another site');

// ---- a key that is taken away ----
const again = link(WATCH);
await until(() => again.first('hello'));
const people = JSON.parse(fs.readFileSync(FILE, 'utf8')).people;
fs.writeFileSync(FILE, JSON.stringify({ people: people.filter((p) => p.name !== 'Watcher') }));
check(await until(() => again.closed, 8) && !me.closed, 'taking someone out of keys.json closes their pages within seconds, and nobody else’s');
const back = link(WATCH);
await until(() => back.closed);
check(back.first('no')?.why === 'wrong', 'and their key no longer opens it');
fs.writeFileSync(FILE, '{ broken');
await until(() => /keys\.json has changed, but/.test(out), 8);
const still = link(KEY);
check(await until(() => still.first('hello'), 5) && !me.closed, "a keys.json that can't be read changes nothing");

// ---- trying again and again ----
for (let i = 0; i < 7; i++) { const s = link(`acorn-acorn-acorn-acor${i}`); await until(() => s.closed); }
const waits = link(KEY);
await until(() => waits.closed || waits.first('hello'), 5);
check(waits.first('no')?.why === 'wait' && !me.closed, 'after eight wrong keys in a minute an address has to wait, and pages that are open stay open');

await until(() => quiet.closed, 16);
check(quiet.closed && Date.now() - started > 10_000 && quiet.first('hello')?.old && !quiet.first('hello').things.length && !quiet.first('tick'), "a page that never shows a key is told to load itself again, and then it's closed");
const log = fs.readFileSync(path.join(DIR, 'chat-log.txt'), 'utf8') + out;
check(!log.includes(KEY) && !log.includes(WATCH) && !log.includes(secret), 'no key is in the logs, and neither are the words in a gift');

island.kill('SIGTERM');
await until(() => island.exitCode !== null, 5);
console.log(failed ? `\n${failed} failed` : '\nall passed');
process.exit(failed ? 1 : 0);
