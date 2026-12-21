// Runs the world on a pretend clock, much faster than real time, and checks its rules: things settle where
// island.js puts them, a thing pushed off the edge drops into the pond about 30 minutes later, the pond's
// drops fall, apples fall and grow back, and a save brings everything back where it was.
// Nothing is written to Hornet's save: this only uses memory (and the scratchpad folder, if given).
//
// Run from v2/: ../tools/node/bin/node test/world.js [hours, default 10] [scratch folder for a save test]

import fs from 'node:fs';
import path from 'node:path';
import { World, STEP } from '../server/world.js';
import { saveWorld, loadWorld } from '../server/save.js';
import { mulberry32 } from '../shared/rng.js';
import * as I from '../shared/island.js';

const HOURS = Number(process.argv[2]) || 10;
const SCRATCH = process.argv[3] || '';
let clock = Date.UTC(2026, 11, 21, 21, 0);
const lines = [];
const say = (text) => lines.push(`${new Date(clock).toISOString().slice(11, 19)}  ${text}`);
let failures = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failures++; };

function run(world, seconds) {
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i++) { clock += STEP * 1000; world.step(); }
}
const where = (w, id) => w.snapshot().find((t) => t.id === id);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const t0 = performance.now();
const world = await World.create({ say, now: () => clock, random: mulberry32(7) });
console.log(`a fresh world, settled, in ${Math.round(performance.now() - t0)} ms`);

// 1. everything rests about where island.js puts it
const start = Object.fromEntries(I.startingThings().map((t) => [t.id, [t.x, t.y, t.z]]));
let moved = [];
for (const t of world.snapshot()) {
  if (t.state === 'tree') continue;
  const d = dist(t.p, start[t.id]);
  if (d > 0.15) moved.push(`${t.id} ${d.toFixed(2)}`);
}
check(moved.length === 0, `after settling, nothing moved more than 0.15 from its place${moved.length ? ': ' + moved.join(', ') : ''}`);
check(world.awake() <= 1, `everything is still (${world.awake()} awake)`);

// 2. a pebble pushed over the edge is gone, and drops into the pond about 30 minutes later
const p6 = where(world, 'pebble-6').p;
const out = [p6[0] - I.MAIN.x, p6[2] - I.MAIN.z], ol = Math.hypot(...out);
world.push('pebble-6', [(out[0] / ol) * 6, 2.5, (out[1] / ol) * 6]);
run(world, 6);
check(where(world, 'pebble-6').state === 'away', 'a pebble pushed hard toward the edge fell off');
run(world, 26 * 60);
check(where(world, 'pebble-6').state === 'away', 'it is still away after 26 minutes');
run(world, 9 * 60);
const back = where(world, 'pebble-6');
check(back.state === 'loose' && Math.hypot(back.p[0] - I.POND.x, back.p[2] - I.POND.z) < I.POND.r + 0.3,
  `after 35 minutes it's back, in or by the pond (${back.p.map((v) => v.toFixed(2)).join(', ')})`);

// 3. a save brings everything back as it was
const resting = new Set([...world.bodies].filter(([, b]) => b.isSleeping()).map(([id]) => id));
const saved = JSON.parse(JSON.stringify(world.toSave()));
const again = new World({ saved, say: () => {}, now: () => clock, random: mulberry32(8) });
let worst = 0;
for (const t of world.snapshot()) {
  const u = where(again, t.id);
  if (!u || u.state !== t.state) { worst = Infinity; break; }
  if (t.p && u.p) worst = Math.max(worst, dist(t.p, u.p));
}
check(worst < 0.002, `a saved and reopened world has everything where it was (worst ${worst.toFixed(4)})`);
run(again, 10);
let drift = 0;
let drifter = "";
for (const t of world.snapshot()) { const u = where(again, t.id); if (resting.has(t.id) && u.p && dist(t.p, u.p) > drift) { drift = dist(t.p, u.p); drifter = t.id; } }
check(drift < 0.03, `and 10 seconds after reopening, nothing that was resting has shifted (most ${drift.toFixed(3)}${drifter ? `, ${drifter}` : ""})`);

if (SCRATCH) {   // the file side: write, read back, and a broken file is kept, not deleted
  fs.mkdirSync(SCRATCH, { recursive: true });
  saveWorld(SCRATCH, world.toSave());
  saveWorld(SCRATCH, world.toSave());
  const read = loadWorld(SCRATCH, () => {});
  check(read && read.data.things.length === world.toSave().things.length, 'world.json written safely and read back');
  check(fs.existsSync(path.join(SCRATCH, 'world-previous.json')), 'the one before is kept as world-previous.json');
  fs.writeFileSync(path.join(SCRATCH, 'world.json'), '{ not json');
  const notes = [];
  const fallback = loadWorld(SCRATCH, (t) => notes.push(t));
  check(fallback && fallback.file.endsWith('world-previous.json') && fs.readdirSync(SCRATCH).some((f) => f.startsWith('world-broken-')),
    `a broken world.json is kept aside and the previous one opens (${notes[0] || 'no note'})`);
}

// 4. hours go by: drops, apples falling and growing, the wind
const t1 = performance.now();
let mostAwake = 0, nan = false;
for (let h = 0; h < HOURS * 60; h++) {
  run(world, 60);
  mostAwake = Math.max(mostAwake, world.awake());
  for (const t of world.snapshot()) if (t.p && t.p.some((v) => !Number.isFinite(v))) nan = true;
  world.takeMoves(); world.takeChanges(); world.takeEvents();
}
const ms = performance.now() - t1;
check(!nan, 'no position ever went wrong (NaN)');
const count = (re) => lines.filter((l) => re.test(l)).length;
check(count(/drop fell into the pond/) > HOURS * 2, `the pond's drops fell (${count(/drop fell into the pond/)} in ${HOURS + 0.6} hours)`);
check(count(/apple fell|shook an apple/) >= 1, `apples fell from the tree (${count(/apple fell|shook an apple/)})`);
check(count(/started growing/) >= 1, `new apples started growing (${count(/started growing/)})`);
const apples = world.snapshot().filter((t) => t.kind === 'apple');
check(apples.length <= 6, `never more than 6 apples (${apples.length}: ${apples.map((a) => `${a.id} ${a.state}${a.grown ? ' ' + a.grown : ''}`).join(', ')})`);
console.log(`${HOURS} hours of world in ${(ms / 1000).toFixed(1)} s (${((ms / (HOURS * 3600 * 60)) * 1000).toFixed(1)} µs a step), at most ${mostAwake} awake at once`);

console.log('\nthe log, without the drops:');
for (const l of lines.filter((l) => !/drop fell/.test(l))) console.log('  ' + l);
console.log(failures ? `\n${failures} failed` : '\nall passed');
process.exit(failures ? 1 : 0);
