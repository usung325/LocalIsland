// Joining, breaking, shaping, and soft and flowing things, on a pretend clock: does clay dent, stick, dry and break, do
// planks snap only where they should, do cords and blankets hang, drape and come to rest, and does water run downhill?
//
//   ../tools/node/bin/node test/soft.js                 everything
//   ../tools/node/bin/node test/soft.js clay            one part: clay, planks, rest, bends, water, save, moves, haul or ghost

import { World, STEP } from '../server/world.js';
import * as I from '../shared/island.js';
import * as C from '../shared/clay.js';
import { POINTS, laidOut } from '../shared/cloth.js';
import { mulberry32 } from '../shared/rng.js';
import { yawTiltQuat } from '../shared/shapes.js';
import { CLAY_RULES } from '../server/clay.js';
import { meeting } from '../server/doings.js';
import { sits } from '../brain/perceive.js';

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
  for (let k = 0; k < 40; k++) { const t2 = v.bodies.get('plank-medium').translation(); v.shove('plank-medium', [t2.x - 0.9, t2.y, t2.z], [0, 0.001, 0.004]); i2.run(0.05); }
  i2.run(3);
  check(!!j && Math.abs(far() - d0) < 0.01 && Math.hypot(v.bodies.get('plank-medium').translation().z - pm.z) > 0.1, `two planks tied with a cord move as one (pushed ${r2(v.bodies.get('plank-medium').translation().z - pm.z)} m, still ${r2(far())} m apart)`);
  check(v.view(v.things.get('cord-1')).tie?.a === 'plank-medium' && ['plank-medium', 'plank-short'].every((id) => v.bodies.get(id).isSleeping()), 'they rest together, and pages hear where the cord is');
  v.joins.end(j); i2.run(3);
  check(v.things.get('cord-1').state === 'loose' && v.soft.of('cord-1')?.laid === null && v.bodies.get('cord-1').isSleeping(), 'untied, the cord falls down there');
}

// what's tied together goes to rest together, or not at all: the ground doesn't hold up a plank that's asleep, so one that slept
// while another one still moved sank in, and was thrown out again, for hours
if (wants('rest')) {
  console.log('\nat rest');
  const { w, t, run, over } = await island(), planks = ['plank-short', 'plank-medium', 'plank-long'];
  const put = (id, p, q) => { const rec = w.things.get(id); w.removeBody(id); Object.assign(rec, { p, q, state: 'loose' }); w.makeBody(rec); };
  let apart = 0, sunk = 0, shook = [], n = 0;
  for (let k = 0; k < 10; k++) {
    for (const j of [...w.joins.list]) w.joins.end(j);
    if (planks.some((id) => w.things.get(id)?.state !== 'loose')) break;
    const wet = k % 2, a = w.random() * 6.28, d = wet ? 1.3 + w.random() * 0.4 : 2.4 + w.random() * 2, [x, z] = wet ? [I.POND.x + Math.cos(a) * d, I.POND.z + Math.sin(a) * d] : [0.3 + Math.cos(a) * d, 1.2 + Math.sin(a) * d];
    planks.forEach((id, i) => put(id, over(x + (w.random() - 0.5) * 0.7, z + (w.random() - 0.5) * 0.7, 0.1 + i * 0.09), yawTiltQuat(w.random() * 6.28, 0)));
    run(3);
    for (const id of planks) { const m = meeting(w, id); if (m && w.joins.add(id, m.with, m.at, 'tied')) n++; }
    w.bodies.get(planks[2])?.applyImpulse({ x: 0.004, y: 0.006, z: 0.003 }, true);   // a knock
    let fast = 0;
    for (let s = 0; s < 80; s++) {
      run(0.25);
      for (const j of w.joins.list) if (w.bodies.get(j.a)?.isSleeping() !== w.bodies.get(j.b)?.isSleeping()) apart++;
      for (const id of planks) { const b = w.bodies.get(id); if (!b) continue; const p = b.translation(), v = b.linvel(); if (p.y < I.heightAt(p.x, p.z) - 0.02) sunk++; if (s > 60 && !b.isSleeping()) fast = Math.max(fast, Math.hypot(v.x, v.y, v.z)); }
    }
    if (fast > 0.5) shook.push(`${k}: ${r2(fast)} m/s`);
  }
  check(n > 9 && !apart, `planks tied together sleep together and wake together (${n} knots, ${apart} times not)`);
  check(!sunk, `none of them sinks into the ground (${sunk} times)`);
  check(!shook.length, `and 15 seconds after a knock, nothing shakes any more${shook.map((x) => ` (${x})`)}`);
  // a flat cake of clay, a broken piece that rocks on it, and pebbles against it
  let up = 0, many = 0;
  for (let k = 0; k < 6; k++) {
    const x = -0.5 + w.random() * 1.6, z = 4 + w.random() * 0.8, add = (form, wet, h) => w.add({ id: w.edits.newId('clay'), kind: 'clay', props: { ...C.readyMade(form, k + 3), wet }, state: 'loose', dryAt: t.now + wet * HOUR, p: over(x + (w.random() - 0.5) * 0.1, z, h), q: [0, 0, 0, 1] });
    add('flat', 0, 0.1); run(1); add(['ball', 'tall', 'bowl'][k % 3], 0, 1.3); run(17);
    const all = w.clay.all().map((rec) => rec.id); many += all.length; up += all.filter((id) => w.bodies.get(id) && !w.bodies.get(id).isSleeping()).length;
    for (const id of all) { w.removeBody(id); w.things.delete(id); }
  }
  check(many > 15 && !up, `clay that broke on other clay comes to rest too (${many} pieces, ${up} still moving)`);
}

// two planks tied together, and clay that's stuck on them and taken off, again and again: they stay turned as they were, and
// a blanket over them comes to rest
if (wants('rest')) {
  const { w, t, run, over } = await island(), [a, b] = ['plank-short', 'plank-medium'];
  const put = (id, p, q) => { const rec = w.things.get(id); w.removeBody(id); Object.assign(rec, { p, q, state: 'loose' }); w.makeBody(rec); };
  put(b, over(0.6, 4.5, 0.05), yawTiltQuat(0.1)); put(a, over(0.6, 4.5, 0.14), yawTiltQuat(1.2)); run(3);
  const tied = w.joins.add(a, b, meeting(w, a).at, 'tied'); run(2);
  w.add({ ...lump(w, 'clay-1', over(-0.6, 4.4, 0.14)), props: { ...C.readyMade('ball', 5), wet: 2 } }); run(2);
  const was = w.bodies.get(b).rotation(), at = w.bodies.get(b).translation();
  for (let k = 0; k < 30; k++) { const j = w.joins.add('clay-1', b, [at.x, at.y, at.z], 'stuck'); run(STEP * 2); w.joins.end(j); run(STEP * 2); }
  const q = w.bodies.get(b).rotation(), long = Math.hypot(q.x, q.y, q.z, q.w), same = Math.abs(q.x * was.x + q.y * was.y + q.z * was.z + q.w * was.w);
  check(tied && Math.abs(long - 1) < 1e-5 && same > 0.99, `two tied planks stay turned as they were, however often something sticks to them (length ${long.toFixed(6)}, ${same.toFixed(5)} the same)`);
  w.add({ id: 'blanket-1', kind: 'blanket', props: {}, state: 'loose', p: over(0.6, 4.5, 0.5), q: [0, 0, 0, 1] });
  let laid = 0; run(12); run(10, () => { if (w.soft.of('blanket-1').laid) laid++; });
  check(laid > 590 && w.bodies.get(a).isSleeping(), `and a blanket over them lies still, and so do they (${Math.round(laid / 6)}% of the time)`);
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

// what's said about where something soft lies: a corner on a pebble isn't "on top of the pebble"
if (wants('bends')) {
  const { w, run, over } = await island(), stump = I.startingThings().find((x) => x.id === 'stump'), peb = w.things.get('pebble-1'), said = {};
  w.removeBody('pebble-1'); Object.assign(peb, { p: over(0.5, 4.9, 0.1), q: [0, 0, 0, 1], state: 'loose' }); w.makeBody(peb);
  w.add({ id: 'blanket-1', kind: 'blanket', props: {}, state: 'loose', p: over(0, 4.4, 0.4), q: [0, 0, 0, 1] });
  w.add({ id: 'cord-1', kind: 'cord', props: {}, state: 'loose', p: [stump.x, stump.y + 0.7, stump.z], q: [0, 0, 0, 1] });
  w.add({ id: 'cord-2', kind: 'cord', props: {}, state: 'loose', p: over(-1.2, 4.6, 0.2), q: [0, 0, 0, 1] }); run(10);
  for (const id of ['blanket-1', 'cord-1', 'cord-2']) said[id] = sits(w, id);
  check(!/on top/.test(said['blanket-1']) && said['cord-1'] === 'on top of the stump' && said['cord-2'] === 'in the grass', `it's said where they lie: a blanket with a corner on a pebble ${said['blanket-1']}, a cord ${said['cord-1']}, another ${said['cord-2']}`);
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

// an island where Hornet does what he's told: does() sets out to do one thing, and does it to the end. It returns what the log
// says about it, or null when he couldn't
async function handy() {
  const all = await island(), { w, t, said, events, run } = all, h = w.hornet;
  const does = (move, target = null, how = null, secs = 90) => {
    const from = said.length;
    h.move = null; h.then = null; h.watch = null;
    if (!h.start(move, target, t.now, how)) return null;
    for (let k = 0; k < secs * 4 && (h.move || h.then || h.watch); k++) { h.nextDecide = h.then ? 0 : Infinity; run(0.25); }
    h.nextDecide = Infinity;
    return said.slice(from).join(' / ') || '(nothing)';
  };
  const put = (x, p, q = [0, 0, 0, 1]) => { const rec = w.things.get(x); w.removeBody(x); Object.assign(rec, { p, q, state: 'loose' }); w.makeBody(rec); };
  return { ...all, h, does, put, last: (did) => events.findLast((e) => e.did === did) || {} };
}

// what Hornet does with his own hands and feet: every move in doings.js, one after another
if (wants('moves')) {
  console.log("\nHornet's moves");
  const { w, h, t, said, run, over, does, put, last } = await handy();

  let line = does('dig', 'claybank');
  const c1 = h.holding;
  check(w.things.get(c1)?.kind === 'clay' && w.things.get(c1).props.wet === 2 && /dug a lump of clay out of the bank/.test(line), `he digs a lump of clay: "${line}"`);
  does('putdown'); run(1.5);
  line = does('shape', c1, { form: 'bowl' });
  check(w.things.get(c1).props.form === 'bowl' && /made a clay bowl out of a lump of clay/.test(line), `puts it down, and makes something of it: "${line}"`);
  does('dig', 'claybank'); const c2 = h.holding; does('putdown'); run(1.5);
  line = does('shape', c2, { form: 'tall' });
  check(w.things.get(c2).props.form === 'tall' && /tall piece of clay out of .*, (and it stands|but it fell over)/.test(line), `something tall stands or falls over: "${line}"`);
  line = does('jump', c2);
  check(/jumped on a tall piece of clay, and squashed it/.test(line) && w.things.get(c2).props.form !== 'tall', `and he can jump on it: "${line}"`);
  // two pieces, one on the other
  does('shape', c2, { form: 'ball' }); does('dig', 'claybank'); const c3 = h.holding;
  line = does('stack', c2); run(1);
  check(w.joins.between(c2, c3) && /and it stayed/.test(line), `one put on another sticks to it: "${line}"`);
  // a bowl, dry, with something in it, and then water
  const bowl = w.things.get(c1); bowl.dryAt = t.now - 1; w.lastRules = -Infinity; run(0.1);
  does('pickup', 'pebble-1'); line = does('stack', c1); run(1);
  check(w.clay.inside(c1).includes('pebble-1') && h.start('pickup', c1, t.now) === false, `a pebble goes in the bowl, and then he leaves the bowl where it is: "${line}"`);
  h.move = null; does('pickup', 'pebble-1'); does('putdown');
  does('pickup', c1); line = does('fill', 'pond');
  check(h.held()?.water === 1 && /filled a clay bowl with water from the pond/.test(line), `he fills it at the pond: "${line}"`);
  let drops = 0; const pour = () => { drops = Math.max(drops, w.water.drops.length); };
  { const from = said.length; h.start('pour', 'tree', t.now); for (let k = 0; k < 200 && h.move; k++) { h.nextDecide = Infinity; run(0.25, pour); } line = said.slice(from).join(' / '); }
  check(!h.held()?.water && drops > 8 && /watered the tree/.test(line), `and waters the tree with it (${drops} drops at once): "${line}"`);
  does('putdown');
  line = does('splash', 'pond');
  check(/splashed about in the pond/.test(line), `he splashes in the pond: "${line}"`);
  // dry clay breaks under him
  put(c1, over(-0.2, 2.1, 0.12)); run(1.5);
  line = does('jump', c1);
  check(!w.things.has(c1) && /jumped on a clay bowl, and it broke to pieces/.test(line) && last('jump').broke?.length >= 3, `dry clay breaks when he jumps on it: "${line}"`);

  check(sound(w), 'and everything is somewhere');
}

// clay on the stump: low and wide, it doesn't roll, and wet, it sticks. His hand sweeps it off all the same
if (wants('moves')) {
  const left = [], lines = new Set();
  for (const form of ['bowl', 'flat', 'ball']) for (const wet of [2, 1, 0]) {
    const { w, t, run, does } = await handy(), at = [0.4, w.topAt(0.4, -2.9, 2)[0] + 0.12, -2.9];
    w.add({ id: 'clay-1', kind: 'clay', props: { ...C.readyMade(form, 5), wet }, state: 'loose', dryAt: t.now + [0, 0.2, 0.9][wet] * CLAY_RULES.dries, p: at, q: [0, 0, 0, 1] }); run(3);
    const up = w.touching('clay-1', true).includes('stump'), line = does('topple', 'clay-1'); run(1);
    lines.add(`${line}`.replace(/.*Hornet/, 'Hornet').replace(/a (?:clay bowl|flat piece of clay|ball of clay|lump of clay)/, 'it'));
    if (!up || w.touching('clay-1', true).includes('stump')) left.push(`${form} ${['dry', 'firm', 'wet'][wet]}`);
  }
  check(!left.length, `he sweeps a bowl, a flat cake and a ball off the stump, wet, firm and dry${left.length ? `, but not: ${left.join(', ')}` : ''}: "${[...lines].join('", "')}"`);
}

// a cord, and two planks
if (wants('moves')) {
  const { w, h, run, over, does, put } = await handy();
  let line = does('twist');
  const cord = h.holding;
  check(w.things.get(cord)?.kind === 'cord' && w.soft.of(cord)?.grip && /twisted a cord out of reeds/.test(line), `he twists a cord: "${line}"`);
  put('plank-medium', over(-0.4, 1.9, 0.06), yawTiltQuat(0.2)); run(1.5);
  const pm = w.bodies.get('plank-medium').translation(); put('plank-short', [pm.x + 1.15, pm.y + 0.12, pm.z - 0.2], yawTiltQuat(0.2)); run(2.5);
  line = does('tie', 'plank-medium', { with: 'plank-short' });
  check(w.joins.between('plank-medium', 'plank-short')?.how === 'tied' && w.things.get(cord).state === 'tied' && !h.holding && /tied the medium plank to the short plank with a cord/.test(line), `and ties two planks together with it: "${line}"`);
  line = does('pull', 'plank-medium');
  check(w.joins.between('plank-medium', 'plank-short') && /pulled the medium plank/.test(line), `they stay together when he pulls: "${line}"`);
  line = does('untie', 'plank-medium');
  check(!w.joins.of('plank-medium').length && w.things.get(cord).state === 'loose' && /untied the medium plank from the short plank/.test(line), `and he can untie them: "${line}"`);
  check(sound(w), 'and everything is somewhere');
}

// lifting one end of a plank, from all sorts of places onto all sorts of things
if (wants('haul')) {
  console.log('\nplanks and their ends');
  const all = [];
  for (const [plank, at, yaw, on] of [['plank-short', [1.9, -3.9], 0.4, 'stump'], ['plank-medium', [1.5, -4.6], 0.2, 'stump'], ['plank-long', [-1.6, -4.4], -0.2, 'stump'], ['plank-short', [-0.6, 1.9], 1.2, 'bigrock'], ['plank-medium', [0.2, 4.4], 0.1, 'bigrock'], ['plank-long', [-3.9, 1.3], -0.25, 'bigrock'],
    ['plank-short', [3.4, -3.4], 0.8, 'rock-1'], ['plank-medium', [3.6, -1.4], 0.1, 'rock-1'], ['plank-long', [2.6, -3.6], 0.3, 'rock-1'], ['plank-short', [-2.6, 2.6], 0.3, 'plank-long'], ['plank-medium', [-1.2, 1.2], 0.6, 'plank-long']]) {
    const { w, t, said, run, over } = await island(), h = w.hornet, rec = w.things.get(plank);
    w.removeBody(plank); Object.assign(rec, { p: over(...at, 0.16), q: yawTiltQuat(yaw) }); w.makeBody(rec); for (let k = 0; k < 48 && !w.bodies.get(plank).isSleeping(); k++) run(0.25);   // (it takes a plank a while to lie still)
    const from = said.length, ok = h.start('haul', plank, t.now, { on }), t0 = t.now;
    for (let k = 0; k < 400 && ok && (h.move || h.watch); k++) { h.nextDecide = Infinity; run(0.25); }
    all.push([plank, on, ok ? said.slice(from).join(' / ') : "couldn't start", Math.round((t.now - t0) / 1000), w.touching(plank).includes(on), sound(w) && Math.abs(w.bodies.get('hornet').translation().y - I.heightAt(w.bodies.get('hornet').translation().x, w.bodies.get('hornet').translation().z)) < 0.01]);
  }
  for (const [plank, on, line, secs, up, ok] of all) console.log(`     ${plank} on ${on}: ${line} (${secs} s)${up ? '' : ' -- NOT UP'}${ok ? '' : ' -- UNSOUND'}`);
  const stayed = all.filter((x) => x[4]).length, tried = all.filter((x) => x[2] !== "couldn't start").length;
  check(tried >= 9 && stayed >= 8 && all.every((x) => x[5]), `${stayed} of ${all.length} ends stay up where he put them (${tried} tried)`);
}

// what bends, and Hornet: under a blanket, over things, and at night
if (wants('ghost')) {
  console.log('\nHornet and blankets');
  const { w, t, said, events, run, over } = await island();
  const h = w.hornet, p = w.bodies.get('hornet').translation();
  w.add({ id: 'blanket-1', kind: 'blanket', props: {}, state: 'loose', p: [p.x, p.y + 1.3, p.z], q: [0, 0, 0, 1] });
  run(3);
  check(h.under === 'blanket-1' && h.state().under === 'blanket-1' && events.some((e) => e.what === 'covered'), 'a blanket that comes down on him is over his head');
  h.nextDecide = 0; let secs = 0; for (; secs < 90 && h.under; secs++) run(1);
  run(4);
  check(secs > 15 && !h.under && said.some((l) => /pulled the blanket off his head/.test(l)), `he goes about like that for ${secs} s, and takes it off`);
  h.stop(); h.setAct('stand', t.now); h.nextDecide = Infinity; run(4);
  h.start('pickup', 'blanket-1', t.now); for (let k = 0; k < 160 && h.move; k++) { h.nextDecide = Infinity; run(0.25); }
  check(h.holding === 'blanket-1' && w.soft.of('blanket-1').grip, 'he picks it up by a corner');
  h.start('spread', 'stump', t.now); for (let k = 0; k < 200 && h.move; k++) { h.nextDecide = Infinity; run(0.25); } run(3);
  check(!h.holding && w.soft.of('blanket-1').laid && Math.max(...w.soft.of('blanket-1').pts.filter((_, i) => i % 3 === 1)) > I.startingThings().find((x) => x.id === 'stump').y + 0.4 && said.some((l) => /spread the blanket over the stump/.test(l)), 'and spreads it over the stump');
  // bedtime
  t.now = new Date(2026, 11, 22, 23, 30).getTime(); h.last = t.now; h.nextDecide = 0; h.bedAt = 0;
  for (let k = 0; k < 400 && !(h.doing.act === 'sleep'); k++) run(0.25);
  run(7);
  const s = w.soft.of('blanket-1'), me = w.bodies.get('hornet').translation(), row = s.pts.slice(0, 30);
  check(h.tucked === 'blanket-1' && s.laid && said.some((l) => /fell asleep under the tree, with a blanket/.test(l)), 'at bedtime he fetches it, and sleeps under it, under the tree');
  check(row.every((v, i) => i % 3 !== 1 || (v > me.y + 0.2 && v < me.y + 0.34)) && Math.max(...s.pts.filter((_, i) => i % 3 === 1)) < me.y + 0.45, 'pulled up to his chin, and not over his face');
  const saved = JSON.parse(JSON.stringify(w.toSave()));
  h.wake(t.now); h.nextDecide = Infinity; run(5);
  check(!h.tucked && !s.tucked && s.laid, 'when he gets up it falls down there');
  const two = await island({ saved, at: [2026, 11, 22, 23, 31] }); two.run(2);
  check(two.w.soft.of('blanket-1') && sound(two.w), 'and a save from the night opens again');
  // a blanket that lay over a rock near his bed: the rock doesn't come along, and lies still again soon (it was dragged onto
  // him once, and shot off the island)
  const i5 = await island({ at: [2026, 11, 22, 23, 40] }), rock = i5.w.things.get('rock-1');
  i5.w.removeBody('rock-1'); Object.assign(rock, { p: i5.over(-3.2, -0.2, 0.3), q: [0, 0, 0, 1] }); i5.w.makeBody(rock); i5.run(1.5);
  i5.w.add({ id: 'blanket-1', kind: 'blanket', props: {}, state: 'loose', p: i5.over(-3.2, -0.2, 0.8) }); i5.run(5);
  const lay = i5.w.bodies.get('rock-1').translation(), over1 = i5.w.soft.covers('blanket-1').includes('rock-1');
  i5.w.hornet.nextDecide = 0; i5.w.hornet.bedAt = 0; i5.w.hornet.start('sleep', null, i5.t.now);
  let fastest = 0, last = 0;   // last: when either of them was still moving
  for (let k = 0; k < 120 && !i5.w.hornet.tucked; k++) i5.run(0.25);
  i5.run(20, (secs2) => { const b = i5.w.bodies.get('rock-1'), v = b.linvel(); fastest = Math.max(fastest, Math.hypot(v.x, v.y, v.z)); if (!b.isSleeping() || !i5.w.soft.of('blanket-1').laid) last = secs2; });
  const lies = i5.w.bodies.get('rock-1').translation();
  check(over1 && i5.w.hornet.tucked === 'blanket-1' && Math.hypot(lies.x - lay.x, lies.y - lay.y, lies.z - lay.z) < 0.4 && fastest < 1 && last < 12, `a rock that was under it stays where it is (${r2(Math.hypot(lies.x - lay.x, lies.z - lay.z))} m away, at most ${r2(fastest)} m/s), and both lie still after ${r2(last)} s`);
  // a save with a cord in his hand
  const i3 = await island(); i3.w.hornet.start('twist', null, i3.t.now); for (let k = 0; k < 200 && i3.w.hornet.move; k++) { i3.w.hornet.nextDecide = Infinity; i3.run(0.25); }
  const i4 = await island({ saved: JSON.parse(JSON.stringify(i3.w.toSave())), at: [2026, 11, 22, 11, 3] }); i4.run(1.5);
  const cord = i4.w.hornet.holding;
  check(cord && i4.w.soft.of(cord)?.grip && i4.w.things.get(cord).state === 'held', 'and a cord he held still hangs from his hand');
}

console.log(failed ? `\n${failed} FAILED` : '\nall passed');
process.exitCode = failed ? 1 : 0;
