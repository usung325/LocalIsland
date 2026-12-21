// Checks that a save never has two islands on it: a new start asks the running one to save and stop, and takes
// over; --stop only stops it; a frozen one is never joined; one that crashed doesn't block the next. It runs real
// servers on a scratch folder, in about 10 seconds:
//   ../tools/node/bin/node test/one-island.js <scratch folder>
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { claimFolder } from '../server/save.js';

const MAIN = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'server', 'main.js');
if (!process.argv[2]) { console.log('say which scratch folder to use'); process.exit(1); }
const DIR = path.join(path.resolve(process.argv[2]), `one-island-${process.pid}`);
fs.mkdirSync(DIR, { recursive: true });

let failed = 0;
function check(ok, what) { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failed++; }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(test, secs = 15) { for (let i = 0; i < secs * 20; i++) { if (test()) return true; await sleep(50); } return false; }

const all = [];
function start(...more) {
  const p = spawn(process.execPath, [MAIN, '--save', DIR, '--port', '7191', '--hosts', '127.0.0.1', '--model', 'none', ...more]);
  const s = { p, out: '', code: null, alive: true };
  p.stdout.on('data', (d) => { s.out += d; });
  p.stderr.on('data', (d) => { s.out += d; });
  p.on('exit', (code, signal) => { s.alive = false; s.code = code ?? signal; });
  all.push(s);
  return s;
}
const open = (s) => s.out.includes('open the island at');
const log = () => fs.readFileSync(path.join(DIR, 'chat-log.txt'), 'utf8').trim().split('\n').map((l) => l.slice(21));
const running = () => JSON.parse(fs.readFileSync(path.join(DIR, 'running.json'), 'utf8')).pid;

const a = start();
await until(() => open(a));
const b = start();
check(await until(() => open(b) && !a.alive), 'a second start takes over from the first');
check(a.code === 0 && log().filter((l) => /stopped \(asked to stop\)/.test(l)).length === 1, 'the first one saved and stopped by itself');
check(running() === b.p.pid, 'running.json says which one is running');
const order = log().filter((l) => /started|stopped/.test(l)).map((l) => l.match(/started|stopped/)[0]).join(' ');
check(order === 'started stopped started', `the second opened the save only after the first had left it (${order})`);

const three = [start(), start(), start()];
await until(() => !b.alive && three.filter((s) => s.alive).length === 1 && three.some((s) => s.alive && open(s)));
await sleep(500);
const left = all.filter((s) => s.alive);
check(left.length === 1 && running() === left[0].p.pid, 'three starts at once leave one island running');

const one = left[0];
one.p.kill('SIGSTOP');   // frozen: it can't save or stop
const t0 = Date.now(), tried = await claimFolder(DIR, 1);
check(tried.ours === false && tried.asked === one.p.pid && Date.now() - t0 < 3000, "a frozen island keeps its save: a new start gives up instead of joining it");
one.p.kill('SIGCONT');
check(await until(() => !one.alive), 'once it thaws, it saves and stops as it was asked');

const c = start();
await until(() => open(c));
const stop = start('--stop');
check(await until(() => !stop.alive && !c.alive) && stop.code === 0 && /has saved and stopped/.test(stop.out), '--stop stops it and starts nothing');
const again = start('--stop');
check(await until(() => !again.alive) && /wasn't running/.test(again.out), '--stop with nothing running says so');

const d = start();
await until(() => open(d));
d.p.kill('SIGKILL');
await until(() => !d.alive);
const e = start();
check(await until(() => open(e)) && !/already running/.test(e.out), "one that crashed doesn't keep the save from the next");
e.p.kill('SIGTERM');
await until(() => !e.alive);

for (const s of all) if (s.alive) s.p.kill('SIGKILL');
console.log(failed ? `\n${failed} failed` : '\nall passed');
process.exit(failed ? 1 : 0);
