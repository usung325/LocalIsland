// Checks what Hornet does with an idea, on a pretend clock: people's own words are read as they said them and never turned
// into something else, a plan is carried out to its end however long it takes, piles hold, what he throws over the gap
// comes back, a model's answers are only taken when every step can be done, and he comes up with things himself.
//
// Run from v2/: ../tools/node/bin/node test/plans.js [part]   (about a minute, or one part: read, do, piles, model, own, came, save)

import { World, STEP } from '../server/world.js';
import * as Hands from '../server/hands.js';
import { Brain } from '../brain/brain.js';
import * as Plans from '../brain/plans.js';
import * as Meant from '../brain/meant.js';
import * as Ask from '../brain/ask-plan.js';
import { StandIn } from '../brain/model.js';
import { mulberry32 } from '../shared/rng.js';
import * as I from '../shared/island.js';
import { SHAPES } from './shapes.js';

const only = process.argv[2] || '', MIN = 60, HOUR = 3600;
let clock = 0, failures = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failures++; };
const t0 = performance.now();

async function island(n = 1, { model = null, saved = null } = {}) {
  if (!saved) clock = new Date(2026, 11, 22, 10, 0).getTime() + n * 7 * MIN * 1000;
  const lines = [], events = [], archived = [];
  const world = await World.create({ saved, now: () => clock, random: mulberry32(n), record: (e) => events.push(e), say: (text, who = 'world') => lines.push(`${new Date(clock).toTimeString().slice(0, 8)}  ${who}: ${text}`) });
  const brain = new Brain(world.hornet, { model, saved: world.hornet.savedBrain, archive: (what, item) => { archived.push([what, item]); return true; } });
  return { world, brain, h: world.hornet, lines, events, archived };
}
async function run(x, secs, until = null) {
  for (let i = 0, n = Math.round(secs / STEP); i < n; i++) {
    clock += STEP * 1000;
    x.world.step();
    if (x.brain.jobs.model && i % 30 === 0) await new Promise((r) => setImmediate(r));
    if (until && i % 6 === 0 && until()) return true;
  }
  return !until;
}
const at = (x, id) => { const t = x.world.bodies.get(id)?.translation(); return t && [t.x, t.y, t.z]; };
const put = (x, id, px, y, z) => { const b = x.world.bodies.get(id); b.setTranslation({ x: px, y, z }, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true); };
const onTop = (x, id, px, z) => put(x, id, px, x.world.topAt(px, z)[0] + 0.1, z);
const place = (id) => I.startingThings().find((t) => t.id === id);
const idle = (x) => { x.brain.freeUntil = Infinity; x.brain.own.at = Infinity; };   // he starts on nothing by himself
// someone says something, and he does it right away. Returns the idea and the thread it became
async function told(x, text) {
  const got = x.brain.people.suggest('Tester', { text }, clock), idea = x.brain.people.find(got.idea);
  await run(x, 90, () => idea.state !== 'waiting');
  const c = x.brain.people.onMenu(clock);
  if (!c) return { idea };
  x.brain.startThread(c, 'code', '', clock);
  x.brain.thread.idea = idea.n;
  x.brain.people.settle(idea, 'doing');
  x.h.interrupt(clock);
  return { idea, th: x.brain.thread, line: c.line };
}
const toItsEnd = (x, th) => run(x, 30 * MIN, () => { idle(x); return x.brain.thread !== th; });

// the first ones are Yoo Sung's own, from the first day. null: code isn't sure, so the model is asked. no: it can't be done
const SAID = {
  'Throw something off the ledge': 'throw a pebble off the island', 'Do u want to get over the ledge?': null, 'Try throwing a big object into the pond': 'push the short plank into the pond', 'Push lantern': 'push the lantern',
  'Throw rock at lantern': 'throw a pebble at the lantern', 'Go touch some grass': 'touch the grass', 'Throw rocks at the shining thing': 'throw two pebbles at the glowing thing', 'Throw a pebble at the shining thing': 'throw a pebble at the glowing thing',
  'Pick up the pebble': 'pick up a pebble', 'Stack pebbles': 'stack three pebbles on top of each other', 'Stack multiple pebbles': 'stack four pebbles on top of each other', 'Stack pebbles small one on top of another small pebble': 'put a pebble on top of another pebble',
  'Throw a pebble at the glowing thing': 'throw a pebble at the glowing thing', 'Stack a new pebble on that pebble on the big rock': 'put a pebble on top of the pebble on the big rock',
  'pull a log to the edge of the cliff': 'drag the short plank to the edge of the island', 'pull a log to the edge of the world': 'drag the short plank to the edge of the island',

  'push the long plank into the pond': 'push the long plank into the pond', 'push the short plank off the island': 'push the short plank off the island', 'drag the medium plank to the stump': 'drag the medium plank over to the stump',
  'move the short plank next to the big rock': 'drag the short plank over to the big rock', 'push the long plank across the gap': 'push the long plank across the gap', 'why not push the long plank over the edge?': 'push the long plank off the island',
  'stack three pebbles on the stump': 'stack three pebbles on top of the stump', 'build a really tall tower of pebbles': 'stack six pebbles on top of each other', 'make a pebble tower on the big rock': 'stack three pebbles on top of the big rock',
  'pick up a pebble and throw it at the lantern': 'throw a pebble at the lantern', 'stack two pebbles on the stump and knock them over': 'stack two pebbles on top of the stump, then knock over the pile',
  'drag the long plank to the stump and stack three pebbles on it': 'drag the long plank over to the stump, then stack three pebbles on top of the long plank', 'bring a pebble to the tree, then sit under the tree': 'take a pebble over to the tree, then sit under the tree',
  'put an apple on the stump': 'shake the tree, then put an apple on top of the stump', 'throw the pebble on the big rock at the tree': 'throw the pebble on the big rock at the tree', 'throw a stone across the gap': 'throw a pebble over to the ledge',
  'roll a pebble at the stump': 'roll a pebble at the stump', 'carry a pebble to the edge of the island': 'take a pebble to the edge of the island', 'walk to the edge': 'go to the edge of the island', 'hug the tree': 'touch the tree',
  'pull a log to the pond': 'drag the short plank to the side of the pond', 'carry a pebble over to the pond': 'take a pebble to the side of the pond', 'put a stone into the pond': 'put a pebble in the pond',
  // "it" and "them" stay what they were
  'put a pebble on the stump, then throw it into the pond': 'put a pebble on top of the stump, then throw it into the pond', 'stack two pebbles on the stump, then throw them into the pond': 'stack two pebbles on top of the stump, then throw them into the pond',
  'stack two pebbles on the stump, then throw a pebble at them': 'stack two pebbles on top of the stump, then throw a pebble at the pile', 'put a pebble on the big rock and knock it over': 'put a pebble on top of the big rock, then knock it over',
  'pick up a pebble, look at it, then put it on the stump': 'pick up a pebble, then look at it, then put it on top of the stump', 'stack three pebbles on the stump, then throw two of them at the lantern': 'stack three pebbles on top of the stump, then throw two of them at the lantern',
  'take two pebbles to the edge and throw them off the island': 'take two pebbles to the edge of the island, then throw them off the island', 'drag the long plank to the stump, then push it into the pond': 'drag the long plank over to the stump, then push the long plank into the pond',
  'take a pebble and throw it at the lantern': 'throw a pebble at the lantern', 'knock the pebbles into the pond': null, 'take a pebble off the stump': 'no', 'drag the long plank to the stump and knock it over': null,
  'take the plank out of the pond': 'no', 'throw a pebble into the pond, then fish it out': 'throw a pebble into the pond, then take it out of the pond', 'push the short plank into the pond, then pull it out': 'push the short plank into the pond, then drag the short plank out of the pond',
  'take a pebble to the tree, then put it on another pebble': 'take a pebble over to the tree, then put it on top of another pebble', 'pull a log to the edge of the world, then push it off': 'drag the short plank to the edge of the island, then push the short plank off the island',
  'put two pebbles on the stump and knock them off': 'stack two pebbles on top of the stump, then knock over the pile', 'throw two pebbles into the pond, then stack them': 'throw two pebbles into the pond, then take them out of the pond, then stack them on top of each other',
  'take three pebbles to the pond and drop them in': 'take three pebbles to the side of the pond, then put them in the pond', 'put a pebble in the middle of the long plank': 'put a pebble on top of the long plank',
  // each of them is all of them
  'put a pebble on each plank': 'put a pebble on top of the short plank, then put a pebble on top of the medium plank, then put a pebble on top of the long plank', 'push both logs into the pond': 'push the short plank into the pond, then push the medium plank into the pond',
  'move the pebbles to the tree': 'take six pebbles over to the tree', 'throw a pebble at every rock': 'throw a pebble at the rock in the grass, then throw a pebble at the other rock in the grass', 'put a pebble on each plank and knock them all down': null, 'throw the pebbles on the big rock into the pond': null,
  'throw the ball into the pond': 'throw the ball into the pond', 'could you please throw a pebble at the big rock': 'throw a pebble at the big rock',

  'balance a pebble on the lantern': 'no', 'put the short plank on the stump': 'lift one end of the short plank onto the stump', 'throw a shell at the tree': 'no',
  "don't eat the apple": null, 'I dreamed about you last night': null, 'build a bridge with the planks': null, 'what do you think the stars are?': null, '연못은 어때?': null, 'a small pile of apples by the tree': null,
};

// the same, with the short plank and two pebbles in the pond. "Out of" it is the other way round from "into" it
const WET = {
  'pull the short plank out of the pond': 'drag the short plank out of the pond', 'get the plank out of the water': 'drag the short plank out of the pond', 'pull the short plank': 'drag the short plank out of the pond', 'take the long plank out of the pond': 'no',
  'take the pebbles out of the pond': 'take two pebbles out of the pond', 'fish a pebble out of the pond, then throw it at the lantern': 'take a pebble out of the pond, then throw it at the lantern', 'take everything out of the pond': 'drag the short plank out of the pond, then take two pebbles out of the pond, then take the ball out of the pond',
  'take the plank out of the pond to the edge': 'drag the short plank to the edge of the island', 'throw a pebble from the pond at the lantern': 'throw the pebble in the pond at the lantern', 'push the long plank into the pond': 'push the long plank into the pond', 'scoop an apple out of the pond': 'no',
};
const soak = async (x) => { put(x, 'plank-short', 2.6, 0.1, 1.6); put(x, 'pebble-2', 1.9, 0.1, 1.4); put(x, 'pebble-5', 2.9, 0.1, 2.2); await run(x, 5); x.brain.seen = x.brain.home(); };
const misread = (x, said) => Object.entries(said).filter(([text, line]) => {
  const got = Meant.parse(x.brain, text);
  return line === null ? got : line === 'no' ? !got?.no : !got?.steps || Plans.sayAll(x.brain, got.steps)[0] !== line;
}).map(([text]) => { const got = Meant.parse(x.brain, text); return `"${text}" → ${got?.steps ? Plans.sayAll(x.brain, got.steps)[0] : got?.no || 'nothing'}`; });

// ---- what people mean ----
async function read() {
  const x = await island(1), rock = place('bigrock');
  x.world.edits.add({ kind: 'ball', props: {} }, [2.2, 2.6], 0, 'Tester');
  await run(x, 6);
  onTop(x, 'pebble-3', rock.x, rock.z);
  await run(x, 4);
  x.brain.seen = x.brain.home();
  const wrong = misread(x, SAID);
  check(!wrong.length, `${Object.keys(SAID).length} ideas are read just as people said them, or left to the model${wrong.length ? `: not ${wrong.join('; ')}` : ''}`);
  // and read again from its own words, a plan stays the same
  const lines = Object.values(SAID).filter((l) => l && l !== 'no' && !/^shake|glowing|on the big rock at|the other rock/.test(l)), again = lines.filter((l) => { const got = Meant.parse(x.brain, l); return !got?.steps || Plans.sayAll(x.brain, got.steps)[0] !== l; });
  check(!again.length, `and his own words for them mean the same thing${again.length ? `: not "${again.join('", "')}"` : ''}`);
  await soak(x);
  const wet = misread(x, WET);
  check(!wet.length, `"out of the pond" is out of it, and only what's in it (${Object.keys(WET).length} ideas)${wet.length ? `: not ${wet.join('; ')}` : ''}`);
}

// ---- doing it ----
async function does() {
  const mine = Object.entries(SAID).slice(0, 16).filter(([, line]) => line), long = ['drag the long plank to the stump and stack two pebbles on it, then knock them over', 'stack three pebbles on the stump and throw a pebble at the tower'].map((t) => [t]);
  let ended = 0, asked = 0, all = 0, worked = 0, moves = 0, most = 0;
  const not = [], failed = [];
  let seed = 0;
  for (const [text, line] of [...mine, ...long]) for (let twice = 0; twice < 2; twice++) {
    const x = await island(++seed);
    idle(x);
    await run(x, 8);
    if (/on that pebble/.test(text)) for (const [move, what] of [['pickup', 'pebble-3'], ['stack', 'bigrock']]) {   // he puts it there himself first
      x.h.start(move, what, clock);
      await run(x, 90, () => { idle(x); return !x.h.move && !x.h.watch; });
    }
    x.brain.seen = x.brain.home();
    const { idea, th } = await told(x, text);
    all++;
    if (!th) { not.push(`"${text}": ${idea.no || idea.state}`); continue; }
    const first = JSON.stringify(th.plan.steps.map((s) => [s.do, s.it, s.to, s.n]));
    if (await toItsEnd(x, th)) ended++;
    if (JSON.stringify(th.plan.steps.filter((s) => !s.led).map((s) => [s.do, s.it, s.to, s.n])) === first && (!line || th.line === line)) asked++;
    else not.push(`"${text}": ${th.line}`);
    const how = Plans.result(x.brain, { ...th, plan: { ...th.plan, steps: th.plan.steps.filter((s) => !s.led) } }).worked;
    if (how !== 'none') worked++; else failed.push(text);
    moves += th.plan.moves; most = Math.max(most, th.plan.moves);
  }
  check(asked === all, `what people asked for is what he does, every time (${asked} of ${all})${not.length ? `: not ${not.join('; ')}` : ''}`);
  check(ended === all && most <= Plans.LIMITS.moves + 2, `and he keeps at it until it's done (${(moves / all).toFixed(1)} moves on average, ${most} at most)`);
  // "it" is the very same pebble, and "them" are the same ones
  const others = [];
  for (const [k, text] of ['put a pebble on the stump, then throw it into the pond', 'stack two pebbles on the stump, then throw them into the pond', 'take a pebble to the tree, then put it on the big rock', 'roll a pebble at the lantern, then pick it up', 'take a pebble to the tree, then put it on another pebble', 'put a pebble on another pebble, then put it on the big rock'].entries()) {
    const x = await island(60 + k);
    idle(x);
    await run(x, 4);
    x.brain.seen = x.brain.home();
    const { th } = await told(x, text);
    await toItsEnd(x, th);
    const [one, two] = th.plan.steps.map((s) => [...new Set([...(s.t?.placed || []), ...(s.t?.set || []), ...(s.t?.in || []), s.t?.thrown, s.t?.id].filter(Boolean))].sort().join(' '));
    if (one !== two || !th.plan.steps[1].out.ok) others.push(`"${text}": ${one}, then ${two} (${th.plan.steps[1].out.why})`);
  }
  check(!others.length, `"it" is the very one he had, and so are "them"${others.length ? `: not ${others.join('; ')}` : ''}`);

  // into the pond is in it, and next to it is beside it
  const ends = [];
  for (const [text, wet] of [['put a pebble in the pond', true], ['put a pebble next to the pond', false], ['push the long plank into the pond', true], ['drag the medium plank into the pond', true], ['drag the short plank next to the pond', false]]) {
    const x = await island(++seed);
    idle(x);
    await run(x, 8);
    x.brain.seen = x.brain.home();
    const { th } = await told(x, text);
    await toItsEnd(x, th);
    await run(x, 5);
    const s = th.plan.steps[0], p = at(x, s.t.set?.[0] || s.it), far = p && Math.hypot(p[0] - I.POND.x, p[2] - I.POND.z) - I.POND.r;
    if (!p || (far < 0) !== wet || far > 1.6) ends.push(`"${text}": ${p ? `${far.toFixed(1)} m from its edge` : 'gone'}`);
  }
  check(!ends.length, `what goes into the pond is in it, and what goes next to it is beside it${ends.length ? `: not ${ends.join('; ')}` : ''}`);

  // whatever way a plank lies at the edge, he gets it over
  const kept = [];
  for (const [k, id] of ['short', 'short', 'medium', 'long'].entries()) {
    const x = await island(100 + k);
    idle(x);
    await run(x, 4);
    x.brain.seen = x.brain.home();
    const { th } = await told(x, `drag the ${id} plank to the edge, then push it off`);
    await toItsEnd(x, th);
    if (th.plan.steps.some((s) => !s.led && !s.out.ok && s.out.ok !== '')) kept.push(`the ${id} one: ${Plans.result(x.brain, th).text}`);
  }
  check(!kept.length, `a plank he dragged to the edge he can push off it${kept.length ? `: not ${kept.join('; ')}` : ''}`);
  // up the mound to the tree: it leaves his hand on top of the grass, however steep it is, and stays there
  const y = await island(4), { x: tx, z: tz } = I.TREE, sunk = [];
  let rolls = 0;
  idle(y);
  for (let k = 0; k < 48; k++) {
    const a = (k / 48) * Math.PI * 2, r = k % 2 ? 1.5 : 1.9, px = tx + Math.cos(a) * r, pz = tz + Math.sin(a) * r, id = `pebble-${1 + (k % 6)}`;
    if (I.landAt(px, pz) !== I.MAIN || !y.h.walk.openAt(px, pz)) continue;
    y.h.body().setTranslation({ x: px, y: I.heightAt(px, pz), z: pz }, true);
    y.h.yaw = Math.atan2(tx - px, tz - pz);
    await run(y, 0.05);
    y.world.hold(id);
    y.h.holding = id;
    y.h.release({ move: 'bowl', to: 'tree', at: [tx, 0, tz] });
    let least = 9;
    await run(y, 1, () => { const p = at(y, id); least = Math.min(least, p[1] - I.heightAt(p[0], p[2])); });
    rolls++;
    if (least < 0.03) sunk.push(least.toFixed(2));
  }
  check(rolls > 20 && !sunk.length, `what he rolls up a slope stays on top of the grass (${rolls} rolls${sunk.length ? `, but ${sunk.length} went under it: ${sunk.slice(0, 5).join(', ')}` : ''})`);

  // a plank that fell off the island comes back over the pond. He wades in for it, and takes it where they said
  const stuck = [];
  for (const [k, text] of ['pull the short plank out of the pond, then stack two pebbles on it', 'drag the short plank to the stump', 'pull the medium plank out of the pond', 'push the short plank off the island', 'drag the long plank to the middle of the island', 'take the pebbles out of the pond'].entries()) {
    const x = await island(80 + k), id = /medium/.test(text) ? 'plank-medium' : /long/.test(text) ? 'plank-long' : 'plank-short', rec = x.world.things.get(id);
    idle(x);
    await run(x, 4);
    if (/pebbles out/.test(text)) await soak(x);
    else { x.world.lose(rec, clock); x.world.comeBack(rec, clock); await run(x, 5 * MIN, () => !rec.returning && x.world.bodies.get(id).isSleeping()); }
    x.brain.seen = x.brain.home();
    const was = Hands.wet(x.h, id), { th, idea } = await told(x, text);
    if (th) await toItsEnd(x, th);
    if (!was || !th || th.plan.steps.some((s) => !s.led && !s.out?.ok && s.out?.ok !== '')) stuck.push(`"${text}": ${th ? Plans.result(x.brain, th).text : idea.no || idea.state}`);
  }
  check(!stuck.length, `what's in the pond he can get out again, planks too${stuck.length ? `: not ${stuck.join('; ')}` : ''}`);
  check(failed.filter((t) => t !== 'Push lantern').length <= 2 && worked >= all * 0.85, `most of it works, and the rest is physics: ${worked} of ${all}${failed.length ? ` (not "${[...new Set(failed)].join('", "')}")` : ''}`);
}

// ---- piles ----
async function piles() {
  // something that lands on a pile at rest wakes all of it. When only the one that was hit woke, the lowest fell through the ground
  const x = await island(3), s = place('stump'), sank = () => x.events.filter((e) => e.what === 'lifted out of the ground').length;
  idle(x);
  let fell = 0;
  for (const [px, z] of [[s.x, s.z], [1.4, -0.6], [-3, 1.5]]) {
    const ids = ['pebble-1', 'pebble-2', 'pebble-3', 'pebble-4'];
    for (const id of ids.slice(0, 3)) { put(x, id, px, x.world.topAt(px, z)[0] + 0.045, z); await run(x, 2.5); }
    const order = () => ids.slice(0, 3).sort((a, b) => at(x, a)[1] - at(x, b)[1]).join(), was = order(), up = ids.slice(0, 3).filter((id, i) => !i || Hands.isUpOn(x.world, id, ids[0])).length;
    put(x, ids[3], px, x.world.topAt(px, z)[0] + 0.12, z);
    await run(x, 3);
    if (up === 3 && order() !== was) fell++;
    for (const [i, id] of ids.entries()) put(x, id, 4 - i * 0.4, 1, -1.5);
    await run(x, 2);
  }
  check(!sank() && !fell, `a pile wakes up together when something lands on it, and nothing sinks into the ground (${sank()} did)`);

  const high = [];
  for (let n = 1; n <= 12; n++) {
    const y = await island(n + 20);
    idle(y);
    await run(y, 4);
    y.brain.seen = y.brain.home();
    const { th } = await told(y, 'stack six pebbles on top of each other');
    await toItsEnd(y, th);
    high.push(Math.max(1, ...y.events.filter((e) => e.saw === 'it stayed').map((e) => e.high || 1)));
  }
  const mean = high.reduce((a, b) => a + b, 0) / high.length;
  check(mean >= 4.5, `towers hold: ${mean.toFixed(1)} pebbles high on average (${high.join(' ')})`);

  // what he throws onto the ledge comes back in the end. What people put there stays
  const z = await island(4), [mine, theirs] = ['pebble-1', 'pebble-2'], L = I.LEDGE;
  idle(z);
  for (const [id, dx, v] of [[mine, 0.6, [0, 0, 0]], [theirs, -0.6, null]]) { z.world.hold(id); z.world.letGo(id, [L.x + dx, L.top + 0.3, L.z], 0, v); }
  await run(z, 110 * MIN);
  const both = [mine, theirs].every((id) => { const p = at(z, id); return p && I.landAt(p[0], p[2]) === L; });
  await run(z, 4 * HOUR, () => !z.world.bodies.has(mine));
  const gone = z.world.things.get(mine).state === 'away', p = at(z, theirs);
  await run(z, 40 * MIN, () => z.world.bodies.has(mine));
  check(both && gone && z.world.bodies.has(mine) && p && I.landAt(p[0], p[2]) === L, 'the wind takes what he threw onto the ledge, hours later, and it comes back. What people put there stays');
}

// ---- a model writes the steps ----
async function model() {
  const x = await island(5);
  idle(x);
  await run(x, 4);
  x.brain.seen = x.brain.home();
  const b = x.brain, w = Ask.words(b), step = (d, what = 'nothing', where = 'nowhere') => ({ do: d, what, where }), line = (list) => { const got = Ask.read(b, w, list); return got.steps ? Plans.sayAll(b, got.steps)[0] : `no: ${got.no}`; };
  const good = [
    [[step('take', 'the long plank', 'the stump'), step('stack', 'pebble 1', 'the long plank'), step('stack', 'pebble 2', 'pebble 1'), step('knock over', 'pebble 2')], 'drag the long plank over to the stump, then stack two pebbles on top of the long plank, then knock over the pile'],
    [[step('push', 'the medium plank', 'across the gap')], 'push the medium plank across the gap'], [[step('throw', 'pebble 1', 'the glowing thing')], 'throw a pebble at the glowing thing'],
    [[step('nap'), step('look at', 'the pond')], 'have a nap, then look at the pond'], [[step('stack', 'pebble 1', 'the stump'), step('throw', 'pebble 1', 'the pond')], 'put a pebble on top of the stump, then throw it into the pond'],
    [[step('stack', 'pebble 1', 'the stump'), step('stack', 'pebble 2', 'pebble 1'), step('throw', 'pebble 2', 'the pond'), step('throw', 'pebble 1', 'the pond')], 'stack two pebbles on top of the stump, then throw them into the pond'],
    [[step('nap', 'pebble 1'), step('stack', 'pebble 1', 'the stump')], 'have a nap, then put a pebble on top of the stump'],
  ];
  const off = good.filter(([list, want]) => line(list) !== want).map(([list]) => line(list));
  check(!off.length, `a model's steps become a plan${off.length ? `: not ${off.join('; ')}` : ''}`);
  const bad = [[], null, 'push it', [step('fly', 'the lantern')], [step('throw', 'pebble 99', 'the pond')], [step('take', 'the stump', 'the pond')], [step('stack', 'the long plank', 'the stump')], [step('stack', 'pebble 1', 'the lantern')], [step('throw', 'the glowing thing', 'the pond')],
    [step('throw', 'the long plank', 'the lantern')], [{ do: 'push' }], [step('push', 'the short plank', 'off the island'), step('stack', 'pebble 1', 'the short plank')]];
  bad.push([step('take', 'the short plank', 'out of the pond')]);   // (nothing's in it)
  const taken = bad.filter((list) => !line(list).startsWith('no: ')).map((list) => `${JSON.stringify(list)} as "${line(list)}"`);
  check(!taken.length, `and an answer with a step that can't be done is no plan, never another one${taken.length ? `: took ${taken.join('; ')}` : ''}`);
  const part = Ask.readSome(b, w, [step('push', 'the short plank', 'off the island'), step('sit by', 'the tree'), step('stack', 'pebble 1', 'the short plank')]);
  check(part.steps?.length === 2, 'of an idea of his own he does what can be done');
  // one that's named again after he moved it isn't "the pebble on the stump" any more
  const z = await island(5), top = place('stump');
  idle(z);
  onTop(z, 'pebble-4', top.x, top.z);
  await run(z, 4);
  z.brain.seen = z.brain.home();
  const zw = Ask.words(z.brain), that = [...zw.what].find(([, id]) => id === 'pebble-4')[0], other = [...zw.what].find(([n, id]) => /^pebble/.test(n) && id !== 'pebble-4')[0];
  const names = [[step('take', that, 'the tree'), step('stack', that, other)], [step('take', that, 'the tree'), step('roll', other, 'the lantern'), step('stack', that, 'the big rock')]].map((list) => { const got = Ask.read(z.brain, zw, list); return got.steps ? Plans.sayAll(z.brain, got.steps)[0] : got.no; });
  check(names[0] === 'take the pebble on the stump over to the tree, then put it on top of another pebble' && names[1] === 'take the pebble on the stump over to the tree, then roll a pebble at the lantern, then put that pebble on top of the big rock', `and it says which pebble it means (${names.join('; ')})`);
  const y = await island(5);
  idle(y);
  await soak(y);
  const wet = Ask.read(y.brain, Ask.words(y.brain), [step('take', 'the short plank', 'out of the pond'), step('stack', 'pebble 1', 'the short plank')]);
  check(!w.where.has('out of the pond') && wet.steps && Plans.sayAll(y.brain, wet.steps)[0] === 'drag the short plank out of the pond, then put a pebble on top of the short plank', 'and what is in the pond, a model can have him get out');

  // what's done already: nobody needs to think of that
  const about = (id) => Plans.suggestions(y.brain, id).map((s) => s.line).join(' | '), done = Ask.readSome(y.brain, Ask.words(y.brain), [step('push', 'the short plank', 'the pond'), step('stack', 'pebble 1', 'the stump')]);
  check(/drag the short plank out of the pond/.test(about('plank-short')) && !/into the pond/.test(about('plank-short')) && /push the long plank into the pond/.test(about('plank-long')) && /out of the pond/.test(about('pond')) && /out of the pond/.test(about('pebble-2')),
    `what's in the pond, people can have him get out, not push in (${about('plank-short')})`);
  check(done.steps && Plans.sayAll(y.brain, done.steps)[0] === 'put a pebble on top of the stump' && Ask.readSome(y.brain, Ask.words(y.brain), [step('push', 'the short plank', 'the pond')]).no === 'that is done already', "and an idea of his own leaves out what's done already");

  // someone's words that code isn't sure of. The answers are what a model might say, one after another
  const says = async (text, answers) => {
    const asked = [], v = await island(6, { model: { name: 'script', ask: async (q) => { if (!q.shape?.properties?.means) return { answer: null, secs: 0.5 }; asked.push(q); return { answer: answers.shift() ?? null, secs: 1 }; } } });
    idle(v);
    await run(v, 4);
    v.brain.seen = v.brain.home();
    const { idea, line: got } = await told(v, text);
    return { idea, line: got, asked };
  };
  const pile = 'a small pile of apples by the tree', apples = [step('take', 'the long plank', 'the tree')];
  const over = await says('do u want to get over the ledge?', [{ means: 'get over to the ledge', steps: [step('push', 'the long plank', 'across the gap')] }]);
  check(over.line === 'push the long plank across the gap' && over.idea.state === 'doing' && over.idea.means, 'the model can find a way to do what someone only hints at');
  const left = await says(pile, [{ means: 'go to the tree', steps: apples }, { means: 'take a plank to the tree', steps: apples }]);
  check(!left.line && left.idea.state === 'thought' && left.asked.length === 2 && /you left out/.test(left.asked[1].text), 'when it leaves out something they named it is asked once more, and after that he only thinks about it');
  const none = await says('I dreamed about you last night', [{ means: 'nothing', steps: [] }]), silent = await says(pile, []);
  check(!none.line && none.idea.state === 'thought' && !silent.line && silent.idea.state === 'thought', "and so he does when it's nothing to do, or when the model says nothing");
}

// ---- what he comes up with ----
const ODD = /undefined|\bnull\b|NaN|\[object|\*(pebble|apple|ball|pile)|\bbigrock\b|\b(plank|pebble|rock|apple)-\w/;   // code's own words don't belong in what he says or reads
async function own() {
  for (const [n, kind, hours] of [[1, 'code', 3], [2, 'code', 3], [3, 'the stand-in', 3]]) {
    const asked = [], ai = kind === 'code' ? null : new StandIn(mulberry32(n + 70)), ask = ai?.ask.bind(ai);
    if (ai) ai.ask = (q) => { asked.push(q); return ask(q); };
    const x = await island(n, { model: ai }), sizes = [], threads = [];
    let last = null;
    await run(x, hours * HOUR, () => {
      const th = x.brain.thread;
      if (th && th !== last) threads.push(last = th);
      if (Math.round(clock / 100) % 600 === 0) sizes.push(x.brain.facts(clock).length);
      return false;
    });
    const ideas = x.events.filter((e) => e.mind === 'idea of its own').map((e) => e.line), on = x.events.filter((e) => e.mind === 'went on').length, mine = x.brain.own.done;
    const steps = threads.map((t) => t.plan?.steps.length || 0), plans = threads.filter((t) => t.kind === 'plan'), mins = Math.max(...x.brain.threads.map((t) => t.mins));
    check(ideas.length >= hours * 3 && new Set(ideas).size >= ideas.length * 0.9, `with ${kind}, he has ideas of his own (${ideas.length} in ${hours} hours, ${new Set(ideas).size} of them different)`);
    check(plans.length >= hours && on >= hours * 2, `and does them (${plans.length}), and one thing leads to another (${on} times, up to ${Math.max(...steps)} steps in one go)`);
    const lost = x.archived.filter(([what]) => what === 'an idea of its own').length, left = ideas.length - plans.filter((t) => t.own).length - lost - (x.brain.own.idea ? 1 : 0);
    check(left <= 0 && mine.every((d) => d.sig && d.text), `an idea he doesn't get round to is in the archive (${lost})`);
    check(mins <= Plans.LIMITS.mins + 12, `nothing goes on for ever (${mins} minutes at most)`);
    const odd = x.lines.filter((l) => !SHAPES.some((re) => re.test(l)) || ODD.test(l)), told = x.brain.facts(clock);
    check(!odd.length && !ODD.test(told), `every line can be read, and has a shape we know${odd.length ? `: ${odd[0]}` : ''}`);
    const most = Math.max(...sizes), longest = Math.max(0, ...asked.map((q) => q.text.length + q.system.length));
    check(most < 5200 && longest < 9500, `what the model reads stays short enough (facts up to ${most} letters${longest ? `, questions up to ${longest}` : ''})`);
  }

  // in the middle of a plan he only stops for someone
  const y = await island(7);
  idle(y);
  await run(y, 4);
  y.brain.seen = y.brain.home();
  await told(y, 'drag the long plank to the stump and stack two pebbles on it');
  await run(y, 20);
  y.brain.attend('new', 'you just noticed a pebble nearby', clock, { thing: 'pebble-2' });
  const pebble = y.brain.fork;
  y.brain.attend('friend', 'you just heard a whisper', clock, { idea: 99 });
  check(y.brain.thread?.plan && !pebble && y.brain.fork?.kind === 'friend', "a pebble he passes doesn't stop him in the middle of a plan, and someone's gift or idea can");

  // a model whose answers are no use, or that gives none: code does it, the way it chooses from a menu then
  for (const [n, how, steps] of [[8, "can't be done", [{ do: 'stack', what: 'the stump', where: 'the pond' }]], [9, "don't come", null]]) {
    const z = await island(n, { model: { name: 'no use', ask: async (q) => ({ answer: steps && q.shape?.properties?.steps ? { idea: '', thought: '', steps } : null, secs: 1 }) } });
    await run(z, 2 * HOUR);
    const has = z.lines.filter((l) => /has an idea\) \[code/.test(l)).length, on = z.lines.filter((l) => /goes on\) \[code/.test(l)).length, did = z.brain.threads.filter((t) => t.kind === 'plan').length;
    check(has >= 6 && did >= 3 && (on >= 3 || !steps), `when the model's plans ${how}, code puts his ideas together (${has} in 2 hours, and he did ${did})${steps ? `, and finds how to go on (${on} times)` : ''}`);
  }
}

// ---- what came of someone's idea ----
async function came() {
  const off = [], WANT = { 'throw a pebble into the pond': /^(threw|tried to throw) a pebble into the pond/, 'look at the stump': /^took a closer look at the stump/, 'stack two pebbles on the stump': /^(stacked|tried to stack) two pebbles on top of the stump/ };
  let more = 0, n = 20;
  for (const [text, want] of Object.entries(WANT)) for (let k = 0; k < 4; k++) {
    const x = await island(++n);
    idle(x);
    await run(x, 4);
    x.brain.seen = x.brain.home();
    const { idea, th } = await told(x, text);
    await toItsEnd(x, th);
    if (th.more) more++;
    if (idea.state !== 'done' || !want.test(idea.what) || / then /.test(idea.what)) off.push(`"${text}" ${idea.state}: ${idea.what}`);
  }
  check(!off.length && more > 2, `what came of someone's idea is about their idea, also when he goes on to more (${more} of ${n - 20} times)${off.length ? `: ${off.join('; ')}` : ''}`);

  // and when he's stopped in the middle, what he did of it is told as well
  const y = await island(40);
  idle(y);
  await run(y, 4);
  y.brain.seen = y.brain.home();
  const { idea, th } = await told(y, 'drag the long plank to the stump and stack three pebbles on it');
  await run(y, 10 * MIN, () => th.plan.i > 0);
  await run(y, 3);
  y.brain.endThread(clock, 'stopped');
  check(/^dragged the long plank over to the stump, then was stacking three pebbles/.test(idea.what), `and so is what he did of it when he's stopped in the middle ("${idea.what}")`);
}

// ---- the island stops in the middle of it ----
async function save() {
  const x = await island(8);
  idle(x);
  await run(x, 4);
  x.brain.seen = x.brain.home();
  const { th, line } = await told(x, 'drag the long plank to the stump and stack two pebbles on it, then knock them over');
  await run(x, 10 * MIN, () => th.plan.i > 0);
  x.brain.own.have([{ do: 'throw', it: '*pebble', to: 'pond' }, { do: 'look', it: 'pond' }], 'What if I make a splash?', 'code', 0, clock);
  const data = JSON.parse(JSON.stringify(x.world.toSave())), y = await island(8, { saved: data });
  const again = y.brain.thread;
  check(again?.line === line && again.plan.i === th.plan.i && y.brain.own.idea?.text === 'What if I make a splash?', 'when the island stops in the middle of a plan, he still knows it afterwards, and his own idea too');
  await run(y, 25 * MIN, () => y.brain.thread !== again);
  check(y.lines.some((l) => /finished a thread .*dragged the long plank over to the stump, .*knock/.test(l)), 'and carries it out to its end');
}

for (const [name, part] of Object.entries({ read, do: does, piles, model, own, came, save })) if (!only || only === name) await part();
console.log(`\n${failures ? `${failures} failed` : 'all passed'} (${((performance.now() - t0) / 1000).toFixed(0)} s)`);
process.exit(failures ? 1 : 0);
