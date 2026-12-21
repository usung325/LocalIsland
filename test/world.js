// Runs the world on a pretend clock, much faster than real time, and checks its rules: things settle where
// island.js puts them, a thing pushed off the edge drops into the pond about 30 minutes later, the pond's
// drops fall, apples fall and grow back, a save brings everything back where it was, and Hornet goes about
// its day without going near the edge or into the pond (only wading in to fish something out), uses its
// hands without losing things over the edge (picks up, carries, throws, eats, stacks, rolls, pushes, pulls,
// shakes the tree), nothing sinks into the ground, and it sleeps at night.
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
const lines = [], events = [];
const say = (text) => lines.push(`${new Date(clock).toISOString().slice(11, 19)}  ${text}`);
const record = (e) => events.push(e);
let failures = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failures++; };

function run(world, seconds) {
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i++) { clock += STEP * 1000; world.step(); }
}
const where = (w, id) => w.snapshot().find((t) => t.id === id);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const t0 = performance.now();
const world = await World.create({ say, record, now: () => clock, random: mulberry32(7) });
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
const resting = new Set([...world.bodies].filter(([id, b]) => b.isSleeping() && id !== 'hornet').map(([id]) => id));
const saved = JSON.parse(JSON.stringify(world.toSave()));
const again = new World({ saved, say: () => {}, now: () => clock, random: mulberry32(8) });
let worst = 0;
for (const t of world.snapshot()) {
  const u = where(again, t.id);
  if (!u || u.state !== t.state) { worst = Infinity; break; }
  if (t.p && u.p) worst = Math.max(worst, dist(t.p, u.p));
}
check(worst < 0.002, `a saved and reopened world has everything where it was (worst ${worst.toFixed(4)})`);
check(JSON.stringify(again.hornet.toSave()) === JSON.stringify(world.hornet.toSave()), 'and Hornet comes back with the same needs and the same things known');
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

// 4. hours go by: drops, apples falling and growing, the wind, and Hornet going about its day
const t1 = performance.now();
let mostAwake = 0, nan = false, furthest = 0, wet = 0, nightHours = 0, lastWade = -Infinity, badHold = '', sunk = '';
const before = events.length;
for (let h = 0; h < HOURS * 60; h++) {
  for (let s = 0; s < 60; s++) {
    run(world, 1);
    const p = world.bodies.get('hornet').translation();
    furthest = Math.max(furthest, I.landEdge(I.MAIN, p.x, p.z));
    if (world.hornet.move?.wade) lastWade = clock;
    if (Math.hypot(p.x - I.POND.x, p.z - I.POND.z) < I.POND.r - 0.1 && clock - lastWade > 20e3) wet++;   // in the water, not wading or just out
  }
  // whatever is held is in Hornet's hands, and what Hornet holds is held
  const held = [...world.things.values()].filter((r) => r.state === 'held').map((r) => r.id);
  const h0 = world.hornet.holding;
  if (held.length > 1 || (held[0] || null) !== (h0 || null)) badHold ||= `held ${held.join(', ') || 'nothing'}, Hornet holding ${h0 || 'nothing'}`;
  // nothing resting on the land is ever below its surface
  for (const [id, body] of world.bodies) {
    if (id === 'hornet' || !body.isSleeping()) continue;
    const p = body.translation(), g = I.heightAt(p.x, p.z);
    if (g !== null && !I.inPond(p.x, p.z) && p.y < g - 0.01) {
      sunk ||= `${id} ${(g - p.y).toFixed(2)} under, at ${p.x.toFixed(2)}, ${p.z.toFixed(2)} (${I.landEdge(I.MAIN, p.x, p.z).toFixed(2)} out, ${Math.hypot(p.x - I.POND.x, p.z - I.POND.z).toFixed(2)} from the pond's middle), touching ${world.touching(id).join(', ')}`;
    }
  }
  if (world.hornet.isNight(clock)) nightHours += 1 / 60;
  mostAwake = Math.max(mostAwake, world.awake());
  for (const t of world.snapshot()) if (t.p && t.p.some((v) => !Number.isFinite(v))) nan = true;
  world.takeMoves(); world.takeChanges(); world.takeEvents();
}
const ms = performance.now() - t1;
check(!nan, 'no position ever went wrong (NaN)');
const count = (re) => lines.filter((l) => re.test(l)).length;
const drops = events.filter((e) => e.what === 'drop').length;
check(drops > HOURS * 2, `the pond's drops fell (${drops} in ${HOURS + 0.6} hours)`);
check(count(/apple fell|shook an apple/) >= 1, `apples fell from the tree (${count(/apple fell|shook an apple/)})`);
check(count(/started growing/) >= 1, `new apples started growing (${count(/started growing/)})`);
const apples = world.snapshot().filter((t) => t.kind === 'apple');
check(apples.length <= 6, `never more than 6 apples (${apples.length}: ${apples.map((a) => `${a.id} ${a.state}${a.grown ? ' ' + a.grown : ''}`).join(', ')})`);
const moves = events.filter((e) => e.who === 'hornet'), did = (d) => moves.filter((e) => e.did === d).length;
check(furthest < 0.93, `Hornet never went near the edge (furthest out ${furthest.toFixed(3)}, the edge is 1)`);
check(wet === 0, `Hornet only went into the pond to fish things out (${moves.filter((e) => e.waded).length} times)${wet ? `, but was in the water ${wet} s otherwise` : ''}`);
const lost = events.slice(before).filter((e) => e.what === 'fell off');
check(did('pickup') > 0 && did('throw') + did('carry') > 0, `Hornet used its hands (${did('pickup')} picked up, ${did('throw')} thrown, ${did('carry')} carried, ${did('eat')} eaten)`);
check(lost.length <= 1, `what it threw stayed on the island (${lost.length} went over the edge${lost.length ? ': ' + lost.map((e) => e.thing).join(', ') : ''})`);
check(!badHold, `what it holds is in its hands and nowhere else${badHold ? ` (${badHold})` : ''}`);
check(did('push') + did('pull') + did('roll') + did('stack') + did('shake') > 0,
  `and moved things for real (${did('push')} pushed, ${did('pull')} pulled, ${did('roll')} rolled, ${did('stack')} stacked, ${did('shake')} shakes of the tree)`);
const verdicts = events.filter((e) => e.saw).length;
check(verdicts >= did('stack') - 1, `it saw how each stack went (${verdicts} of ${did('stack')}: ${events.filter((e) => e.saw === 'it stayed').length} stayed up)`);
check(!sunk, `nothing resting sank into the ground${sunk ? ` (${sunk})` : ''}`);
const lifted = events.slice(before).filter((e) => e.what === 'lifted out of the ground');
check(lifted.length <= 2, `the ground hardly ever had to push something back up (${lifted.length}${lifted.length ? ': ' + lifted.map((e) => e.thing).join(', ') : ''})`);
check(moves.length > HOURS * 20, `Hornet kept busy (${moves.length} moves: ${did('look')} looks, ${did('sit')} sits, ${did('wander')} wanders, ${did('drink')} drinks)`);
check(nightHours < 1 || did('fell asleep') >= 1, `Hornet slept at night (${nightHours.toFixed(1)} hours of night, ${did('fell asleep')} times asleep)`);
check(Object.values(world.hornet.needs).every((v) => v >= 0 && v <= 1), `its needs stayed between 0 and 1 (${Object.entries(world.hornet.needs).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', ')})`);
check(events.every((e) => typeof e.t === 'string' && e.t.length === 19), `every event has its time (${events.length} events)`);
console.log(`${HOURS} hours of world in ${(ms / 1000).toFixed(1)} s (${((ms / (HOURS * 3600 * 60)) * 1000).toFixed(1)} µs a step), at most ${mostAwake} awake at once`);

console.log('\nthe log:');
for (const l of lines) console.log('  ' + l);
console.log(failures ? `\n${failures} failed` : '\nall passed');
process.exit(failures ? 1 : 0);
