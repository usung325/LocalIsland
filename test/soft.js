// Joining, breaking, shaping, and soft and flowing things, on a pretend clock: does clay dent, stick, dry and break, do
// planks snap only where they should, do cords and blankets hang, drape and come to rest, and does water run downhill?
//
//   ../tools/node/bin/node test/soft.js                 everything
//   ../tools/node/bin/node test/soft.js clay            one part: clay, planks, bends, water, save or moves

import { World, STEP } from '../server/world.js';
import * as I from '../shared/island.js';
import * as C from '../shared/clay.js';
import { POINTS, laidOut } from '../shared/cloth.js';
import { mulberry32 } from '../shared/rng.js';
import { yawTiltQuat } from '../shared/shapes.js';
import { CLAY_RULES } from '../server/clay.js';

const parts = process.argv.slice(2), wants = (p) => !parts.length || parts.includes(p);
let failed = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failed++; };
const MIN = 60e3, HOUR = 60 * MIN, r2 = (v) => Math.round(v * 100) / 100;

// an island whose clock only goes when it's told to. Hornet stands still unless a part wants him to move
async function island({ saved = null, still = true, at = [2026, 11, 22, 11, 0] } = {}) {
  const t = { now: new Date(...at).getTime() }, said = [], events = [];
  const w = await World.create({ saved, say: (line) => said.push(line), record: (e) => events.push(e), now: () => t.now, random: mulberry32(7) });
  if (still) w.hornet.nextDecide = Infinity;
  const run = (secs, each) => { for (let i = 0; i < secs / STEP; i++) { t.now += STEP * 1000; w.step(); if (each) each(i * STEP); } };
  // hours go by with the physics left out, where nothing moves
  const wait = (ms) => { for (let i = 0; i < ms / 1000; i++) { t.now += 1000; w.lastRules = t.now; w.rules(t.now); } run(0.1); };
  return { w, t, said, events, run, wait, over: (x, z, h) => [x, I.heightAt(x, z) + h, z] };
}
const lump = (w, id, p, more = {}) => { const rec = { id, kind: 'clay', props: C.freshLump(5), state: 'loose', dryAt: w.now() + CLAY_RULES.dries, p, q: [0, 0, 0, 1], ...more }; return rec; };
const size = (rec) => C.sizeOf(C.metres(rec.props.pts)).size;
const sound = (w) => [...w.bodies].every(([, b]) => { const p = b.translation(); return [p.x, p.y, p.z].every(Number.isFinite); });

if (wants('clay')) {
  console.log('\nclay');
  const { w, t, said, run, wait, over } = await island();
  w.add(lump(w, 'clay-1', over(0.2, 1.4, 0.14)));
  run(2);
  const c1 = w.things.get('clay-1'), before = size(c1);
  check(c1.props.form === 'lump' && w.bodies.get('clay-1').isSleeping(), `a fresh lump lies still in the grass (${c1.props.form}, ${before.map(r2)})`);
  w.removeBody('clay-1');
  Object.assign(c1, { p: over(0.2, 1.4, 1.2), q: [0, 0, 0, 1] });
  w.makeBody(c1);
  run(2);
  const after = size(c1), vol = (r) => C.volumeOf(C.metres(r.props.pts), r.props.segs);
  check(after[1] < before[1] * 0.93 && after[0] > before[0], `dropped from over a metre, it's flatter and wider (${after.map(r2)})`);
  check(Math.abs(vol(c1) / ((4 / 3) * Math.PI * C.LUMP ** 3) - 1) < 0.08, 'and there is as much clay in it as before');

  for (const form of ['ball', 'flat', 'tall', 'bowl']) {
    const work = w.clay.begin('clay-1', form, t.now);
    for (let k = 1; k <= 8; k++) { run(0.4); w.clay.press(work, k / 8); }
    const got = w.clay.done(work);
    run(3);
    const b = w.bodies.get('clay-1'), up = b.rotation();
    check(got === form && w.things.get('clay-1').props.form === form && b.isSleeping(), `shaped into a ${form}, it stays one, and comes to rest (${size(w.things.get('clay-1')).map(r2)}${Math.abs(up.x) + Math.abs(up.z) > 0.3 ? ', on its side' : ''})`);
  }
  // wet clay sticks to what it's thrown at
  const stump = I.startingThings().find((s) => s.id === 'stump');
  w.add(lump(w, 'clay-2', [stump.x, stump.y + 0.25, stump.z + 1.1]), [0, 0.6, -4.5]);
  run(2);
  const p2 = w.bodies.get('clay-2').translation();
  check(w.joins.between('clay-2', 'stump') && p2.y > stump.y + 0.05, `a wet lump thrown at the stump sticks to its side (${r2(p2.y - stump.y)} m up)`);
  check(said.some((l) => l.includes('stuck to the stump')), 'and the log says so');
  run(2);
  check(w.bodies.get('clay-2').isSleeping(), 'and it goes to rest up there');
  wait(CLAY_RULES.dries + MIN);
  run(2.5);
  check(!w.joins.of('clay-2').length && w.things.get('clay-2').props.wet === 0 && w.bodies.get('clay-2').translation().y < p2.y - 0.05, 'when it has dried it lets go, and falls');
  check(w.things.get('clay-1').props.wet === 0 && w.things.get('clay-1').props.form === 'bowl', 'the bowl dried as it was');

  // a dry bowl breaks when it falls far enough, and not when it's set down
  const bowl = w.things.get('clay-1');
  w.removeBody('clay-1'); Object.assign(bowl, { p: over(0.2, 1.4, 0.2), q: [0, 0, 0, 1] }); w.makeBody(bowl); run(1.5);
  check(w.things.has('clay-1') && w.bodies.get('clay-1').isSleeping(), 'a dry bowl can be put down');
  // it holds something
  const peb = w.things.get('pebble-1'); w.removeBody('pebble-1'); const at = w.bodies.get('clay-1').translation();
  Object.assign(peb, { p: [at.x, at.y + 0.2, at.z], q: [0, 0, 0, 1] }); w.makeBody(peb); run(3);
  const pp = w.bodies.get('pebble-1').translation();
  check(Math.hypot(pp.x - at.x, pp.z - at.z) < 0.1 && w.touching('pebble-1').includes('clay-1') && !w.touching('pebble-1').includes('ground'), `a pebble put in it stays in it (${r2(Math.hypot(pp.x - at.x, pp.z - at.z))} m from the middle)`);
  w.removeBody('clay-1'); Object.assign(bowl, { p: over(-0.6, 2.2, 1.3), q: yawTiltQuat(0.3, 0.5) }); w.makeBody(bowl, [2, -1, 0]); run(3);
  const bits = [...w.things.values()].filter((r) => r.props.open);
  check(!w.things.has('clay-1') && bits.length >= 3 && sound(w), `thrown down, it breaks into ${bits.length} pieces`);
  check(bits.every((r) => w.bodies.get(r.id).isSleeping()), 'which come to rest');
  // soft again in the pond
  const c2 = w.things.get('clay-2'); w.removeBody('clay-2'); Object.assign(c2, { p: [I.POND.x, I.POND.level + 0.2, I.POND.z], q: [0, 0, 0, 1] }); w.makeBody(c2); run(3); wait(CLAY_RULES.soaks + 5e3);
  check(c2.props.wet === 2 && said.some((l) => l.includes('went soft again in the pond')), 'dry clay in the pond goes soft again');
  // the bank only has so much
  let n = 0; while (w.clay.dig(t.now) && n < 20) n++;
  check(w.clay.amount() <= CLAY_RULES.most && n < 6, `the bank gives ${n} more lumps, and then no more`);
}

if (wants('planks')) {
  console.log('\nplanks');
  const { w, t, said, run, over } = await island();
  const put = (id, p, q = [0, 0, 0, 1]) => { const rec = w.things.get(id); w.removeBody(id); Object.assign(rec, { p, q }); w.makeBody(rec); };
  run(1);
  const flat = w.bodies.get('plank-medium').translation(), top = [flat.x, flat.y + 0.035, flat.z];
  const r = w.planks.stomp('plank-medium', top, t.now);
  run(1);
  check(!r.snapped && w.things.has('plank-medium'), `jumping on a plank that lies in the grass doesn't break it (arm ${r.arm} m)`);
  // propped up at both ends, on two rocks
  const rock = (id, x, z) => { w.add({ id, kind: 'rock', props: {}, state: 'loose', p: over(x, z, 0.25), q: [0, 0, 0, 1] }); };
  rock('rock-47', -1.6, 1.6); rock('rock-45', 0.1, 1.6); run(2);
  const [a, b] = ['rock-47', 'rock-45'].map((id) => w.bodies.get(id).translation());
  put('plank-medium', [(a.x + b.x) / 2, Math.max(a.y, b.y) + 0.33, (a.z + b.z) / 2], yawTiltQuat(-Math.atan2(b.z - a.z, b.x - a.x))); run(2.5);
  const mid = w.bodies.get('plank-medium').translation(), held = w.planks.weakest('plank-medium');
  check(w.touching('plank-medium').filter((x) => x.startsWith('rock')).length === 2 && held.arm > 0.3, `laid across two rocks, it's weakest in the middle (${r2(held.u)} m from it, arm ${r2(held.arm)} m)`);
  put('pebble-1', [mid.x, mid.y + 0.2, mid.z]); run(2);
  check(w.things.has('plank-medium'), "a pebble on it doesn't break it");
  const s = w.planks.stomp('plank-medium', [mid.x, mid.y + 0.035, mid.z], t.now);
  run(3);
  const pieces = (s.into || []).map((id) => w.things.get(id));
  check(s.snapped && pieces.length === 2 && !w.things.has('plank-medium'), 'jumping on it there snaps it in two');
  check(Math.abs(pieces.reduce((n2, x) => n2 + x.props.length, 0) - 1.9) < 0.02 && pieces.every((x) => x.props.broken && x.props.of === 'plank-medium'), `into pieces of ${pieces.map((x) => x.props.length).join(' and ')} m`);
  check(pieces.every((x) => w.bodies.get(x.id).isSleeping()) && sound(w), 'which come to rest');
  // a rock is too heavy for a long one (Hornet stands out of the way)
  w.bodies.get('hornet').setTranslation({ x: -3.5, y: I.heightAt(-3.5, -2.6), z: -2.6 }, true);
  rock('rock-37', -1.9, 0.3); rock('rock-39', 0.4, 0.3); run(2);
  const [e, f] = ['rock-37', 'rock-39'].map((id) => w.bodies.get(id).translation()), m = [(e.x + f.x) / 2, Math.max(e.y, f.y) + 0.33, (e.z + f.z) / 2];
  put('plank-long', m, yawTiltQuat(-Math.atan2(f.z - e.z, f.x - e.x))); run(2.5);
  const lies = w.things.has('plank-long');
  w.add({ id: 'rock-35', kind: 'rock', props: {}, state: 'loose', p: [m[0], m[1] + 0.35, m[2]], q: [0, 0, 0, 1] }); run(3);
  check(lies && !w.things.has('plank-long') && said.some((l) => l === 'the long plank broke in two under the rock'), `a rock put on the middle of the long one breaks it: "${said.findLast((l) => l.includes('broke in two'))}"`);

  // two tied together move as one
  const i2 = await island(), v = i2.w;
  const lay = (id, p, q) => { const rec = v.things.get(id); v.removeBody(id); Object.assign(rec, { p, q }); v.makeBody(rec); };
  lay('plank-medium', over(-0.6, 1.9, 0.06), yawTiltQuat(0)); i2.run(1.5);
  const pm = v.bodies.get('plank-medium').translation();
  lay('plank-short', [pm.x + 1.25, pm.y + 0.12, pm.z], yawTiltQuat(0)); i2.run(2);
  v.add({ id: 'cord-1', kind: 'cord', props: {}, state: 'loose', p: over(0.2, 1.3, 0.1), q: [0, 0, 0, 1] }); i2.run(1);
  const at = [pm.x + 0.82, pm.y + 0.04, pm.z];
  v.soft.tie(v.things.get('cord-1'));
  const j = v.joins.add('plank-medium', 'plank-short', at, 'tied', 'cord-1');
  i2.run(1);
  const far = () => { const x = v.bodies.get('plank-medium').translation(), y = v.bodies.get('plank-short').translation(); return Math.hypot(x.x - y.x, x.y - y.y, x.z - y.z); }, d0 = far();
  for (let k = 0; k < 40; k++) { const t2 = v.bodies.get('plank-medium').translation(); v.shove('plank-medium', [t2.x - 0.9, t2.y, t2.z], [0, 0.004, 0.012]); i2.run(0.05); }
  i2.run(3);
  check(!!j && Math.abs(far() - d0) < 0.01 && Math.hypot(v.bodies.get('plank-medium').translation().z - pm.z) > 0.1, `two planks tied with a cord move as one (pushed ${r2(v.bodies.get('plank-medium').translation().z - pm.z)} m, still ${r2(far())} m apart)`);
  check(v.view(v.things.get('cord-1')).tie?.a === 'plank-medium' && ['plank-medium', 'plank-short'].every((id) => v.bodies.get(id).isSleeping()), 'they rest together, and pages hear where the cord is');
  v.joins.end(j); i2.run(3);
  check(v.things.get('cord-1').state === 'loose' && v.soft.of('cord-1')?.laid === null && v.bodies.get('cord-1').isSleeping(), 'untied, the cord falls down there');
}

if (wants('bends')) {
  console.log('\ncords and blankets');
  const { w, t, run, over } = await island();
  const stump = I.startingThings().find((x) => x.id === 'stump'), high = (id) => { const p = w.soft.of(id).pts; let hi = -Infinity, lo = Infinity; for (let i = 1; i < p.length; i += 3) { hi = Math.max(hi, p[i]); lo = Math.min(lo, p[i]); } return [lo, hi]; };
  w.add({ id: 'blanket-1', kind: 'blanket', props: {}, state: 'loose', p: [stump.x, stump.y + 0.6, stump.z], q: yawTiltQuat(0.4) });
  run(5);
  const [lo, hi] = high('blanket-1'), s = w.soft.of('blanket-1');
  check(s.laid && hi > stump.y + 0.4 && lo < stump.y + 0.2, `a blanket over the stump hangs down its sides, and comes to rest (from ${r2(lo - stump.y)} to ${r2(hi - stump.y)} m up)`);
  const peb = w.things.get('pebble-1'); w.removeBody('pebble-1'); Object.assign(peb, { p: [stump.x, stump.y + 0.7, stump.z], q: [0, 0, 0, 1] }); w.makeBody(peb);
  run(5);
  const pp = w.bodies.get('pebble-1').translation();
  check(w.bodies.get('pebble-1').isSleeping() && s.laid && pp.y > stump.y + 0.42 && w.touching('pebble-1').includes('blanket-1'), `a pebble dropped on it lies on it, and both rest (${r2(pp.y - stump.y)} m up)`);
  // over a rock that then moves
  const rock = w.bodies.get('rock-1').translation();
  w.add({ id: 'blanket-2', kind: 'blanket', props: {}, state: 'loose', p: [rock.x, rock.y + 0.5, rock.z], q: [0, 0, 0, 1] });
  run(5);
  const b2 = w.soft.of('blanket-2'), rested = !!b2.laid && w.soft.covers('blanket-2').includes('rock-1');
  w.push('rock-1', [2.2, 0.4, 0]); run(0.5);
  const woke = !b2.laid; run(7);
  check(rested && woke && b2.laid, 'one over a rock moves when the rock does, and settles again');
  // over Hornet
  const h = w.bodies.get('hornet').translation();
  w.add({ id: 'blanket-3', kind: 'blanket', props: {}, state: 'loose', p: [h.x, h.y + 1.2, h.z], q: [0, 0, 0, 1] });
  run(4);
  check(w.soft.coverOf('hornet') === 'blanket-3', 'one dropped over Hornet lies over him');
  w.hornet.start('wander', null, t.now); run(6);
  const h2 = w.bodies.get('hornet').translation(), c3 = w.bodies.get('blanket-3').translation();
  check(Math.hypot(h2.x - h.x, h2.z - h.z) > 0.8 && Math.hypot(c3.x - h2.x, c3.z - h2.z) < 0.5, `and goes along when he walks (he went ${r2(Math.hypot(h2.x - h.x, h2.z - h.z))} m)`);
  // a cord, and Hornet carrying it
  w.hornet.move = null; w.hornet.nextDecide = Infinity; w.removeBody('blanket-3'); w.things.delete('blanket-3');
  const h3 = w.bodies.get('hornet').translation();
  w.add({ id: 'cord-1', kind: 'cord', props: {}, state: 'loose', p: [h3.x + 0.5, h3.y + 0.3, h3.z + 0.4], q: [0, 0, 0, 1] }); run(3);
  check(w.bodies.get('cord-1').isSleeping(), 'a cord lies still in the grass');
  w.hold('cord-1'); w.hornet.holding = 'cord-1'; run(1.5);
  const hand = w.hornet.gripAt('cord'), g = w.soft.of('cord-1').pts, mid = [g[21], g[22], g[23]], [clo] = high('cord-1');
  check(Math.hypot(...mid.map((x, k) => x - hand[k])) < 0.06 && clo < h3.y + 0.25, `held, it hangs from his hand (its ends ${r2(clo - h3.y)} m over the ground)`);
  const bends = w.takeBends().find((b) => b[0] === 'cord-1');
  check(bends?.length === 4 + POINTS.cord * 3 && bends.slice(1).every(Number.isFinite), 'and pages hear where all of it is');
  w.letGo('cord-1', null, 0); w.hornet.holding = null; run(3);
  check(w.things.get('cord-1').state === 'loose' && w.bodies.get('cord-1').isSleeping(), 'let go, it falls and lies still');
  // off the island, and back
  const c = w.soft.of('cord-1'); c.pts = laidOut('cord', 0, [14, 0, 0]); w.soft.free('cord-1'); w.soft.unbuild(c); w.soft.build(c); run(3);
  const lost = w.things.get('cord-1').state === 'away'; w.things.get('cord-1').returnsAt = t.now; w.lastReturn = -Infinity; run(12);
  check(lost && w.things.get('cord-1').state === 'loose' && I.inPond(...['x', 'z'].map((k) => w.bodies.get('cord-1').translation()[k])), 'one that falls off comes back into the pond');
  check(high('cord-1')[0] > I.POND.level - 0.08, 'and floats there');
}

if (wants('water')) {
  console.log('\nwater');
  const { w, t, said, run, over } = await island();
  let splashes = 0;
  const count = () => { splashes += w.takeEvents().filter((e) => e.type === 'splash').length; };
  let most = 0;
  w.water.pour(over(1.2, 0.35, 0.5), [0.2, 0, 0.2], 24, t.now); run(11, () => { count(); most = Math.max(most, w.water.drops.length); });
  check(most > 8 && splashes >= 12, `water poured by the pond runs down into it (${splashes} of 24 drops, ${most} at once)`);
  check(!w.water.drops.length && w.water.take() !== undefined, 'and after a while all of it has gone');
  w.water.pour(over(-1.5, 0.3, 0.5), [0, 0, 0], 20, t.now); run(3);
  const n = w.water.drops.length, spread = w.water.drops.map((d) => d.body.translation()); run(9);
  check(n > 12 && !w.water.drops.length && Math.max(...spread.map((p) => Math.hypot(p.x + 1.5, p.z - 0.3))) > 0.25, 'on the grass it spreads, and soaks in');
  w.add({ id: 'clay-1', kind: 'clay', props: C.readyMade('bowl', 3), state: 'loose', dryAt: t.now, p: over(0.2, 1.6, 0.12), q: [0, 0, 0, 1] }); run(1.5);
  const b = w.bodies.get('clay-1').translation();
  w.water.pour([b.x, b.y + 0.35, b.z], [0, 0, 0], 16, t.now, { spread: 0.03 }); run(3);
  check(w.things.get('clay-1').water === 1 && said.some((l) => l === 'a clay bowl is full of water'), 'poured into a bowl, it fills it');
  w.push('clay-1', [1.6, 2.2, 0]); run(3);
  w.add({ id: 'clay-2', kind: 'clay', props: C.readyMade('ball', 4), state: 'loose', dryAt: t.now, p: over(-0.6, 1.9, 0.12), q: [0, 0, 0, 1] }); run(1.5);
  const c = w.bodies.get('clay-2').translation();
  w.water.pour([c.x, c.y + 0.4, c.z], [0, 0, 0], 20, t.now, { spread: 0.05, by: 'hornet' }); run(4);
  check(w.things.get('clay-2').props.wet > 0 && said.some((l) => l === 'the water made the ball of clay soft again'), `poured on dry clay, it makes it soft again (${r2(w.clay.wetness(w.things.get('clay-2')))} of the way)`);
}

if (wants('save')) {
  console.log('\nsaved and opened again');
  const { w, t, run, over } = await island();
  const stump = I.startingThings().find((x) => x.id === 'stump');
  w.add({ id: 'blanket-1', kind: 'blanket', props: {}, state: 'loose', p: [stump.x, stump.y + 0.6, stump.z], q: [0, 0, 0, 1] });
  w.add({ id: 'cord-1', kind: 'cord', props: {}, state: 'loose', p: over(0.2, 1.3, 0.1), q: [0, 0, 0, 1] });
  w.add({ id: 'clay-1', kind: 'clay', props: C.readyMade('bowl', 3), state: 'loose', dryAt: t.now, p: over(0.2, 1.9, 0.12), q: [0, 0, 0, 1] });
  w.add(lump(w, 'clay-2', [I.TREE.x + 1, I.heightAt(I.TREE.x, I.TREE.z) + 0.8, I.TREE.z]), [-4, 0.5, 0]);
  run(5);
  const stuck = w.joins.between('clay-2', 'tree');
  const m = w.bodies.get('plank-medium').translation(), body = w.bodies.get('plank-medium');
  w.planks.snap('plank-medium', 0.1, t.now, 'hornet'); run(9);
  const pieces = [...w.things.values()].filter((r) => r.props.of === 'plank-medium').map((r) => r.id);
  const saved = JSON.parse(JSON.stringify(w.toSave())), size2 = JSON.stringify(saved).length;
  const two = await island({ saved, at: [2026, 11, 22, 11, 1] }), v = two.w;
  two.run(3);
  const same = [...w.things.keys()].every((id) => v.things.has(id)) && v.things.size === w.things.size;
  check(same && !v.things.has('plank-medium') && pieces.length === 2, `the same things are there, and the plank that broke doesn't come back whole (${v.things.size} things, a save of ${Math.round(size2 / 1024)} KB)`);
  let most = 0, which = null;
  const gone = [...w.bodies.keys()].filter((id) => !v.bodies.has(id));
  check(!gone.length, `everything that lay about still does${gone.length ? `, but not ${gone.map((id) => `${id} (${v.things.get(id)?.state})`)}` : ''}`);
  for (const [id, b] of w.bodies) { if (!v.bodies.has(id)) continue; const p = b.translation(), q = v.bodies.get(id).translation(), d = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z); if (d > most) { most = d; which = id; } }
  check(most < 0.004, `nothing moved more than ${(most * 1000).toFixed(1)} mm (${which})`);
  const pa = w.soft.of('blanket-1').pts, pb = v.soft.of('blanket-1').pts;
  check(v.soft.of('blanket-1').laid && pa.every((x, i) => Math.abs(x - pb[i]) < 0.002), 'the blanket hangs just as it did');
  check(stuck && v.joins.between('clay-2', 'tree') && v.bodies.get('clay-2').isSleeping(), 'and the clay still sticks to the tree');
  check([...v.bodies].filter(([, b]) => !b.isSleeping()).length <= 1, 'and everything rests');
}

console.log(failed ? `\n${failed} FAILED` : '\nall passed');
process.exitCode = failed ? 1 : 0;
