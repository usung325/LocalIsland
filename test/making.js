// What Hornet sets out to make and do with clay, water, cords, planks and blankets. Each of the fourteen is on his menu when
// it can be, he goes through all its steps, and what's written down afterwards is what happened. Then what he learns from
// them, his wish to make things, and what people can ask for in an idea.
// Nothing is written anywhere: this only uses memory.
//
// Run from v2/: ../tools/node/bin/node test/making.js [part of a story's name, or wish, middle, words]

import { World, STEP } from '../server/world.js';
import { Brain } from '../brain/brain.js';
import { intentions, isWant, offer } from '../brain/threads.js';
import * as I from '../shared/island.js';
import * as C from '../shared/clay.js';
import { leansOn } from '../server/doings.js';
import { sits } from '../brain/perceive.js';
import { placeName } from '../server/places.js';
import { mulberry32 } from '../shared/rng.js';
import { yawTiltQuat } from '../shared/shapes.js';

const HOUR = 3600e3;
let failures = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failures++; };

// an island at eleven in the morning, with Hornet's mind on it and no model: he does what he's told, or what code picks
async function island(seed = 5, saved = null) {
  const o = { now: new Date(2026, 11, 22, 11, 0).getTime(), lines: [], events: [] };
  const world = await World.create({ saved, say: (text, who = 'world') => o.lines.push(`${who}: ${text}`), record: (e) => o.events.push(e), now: () => o.now, random: mulberry32(seed) });
  const brain = new Brain(world.hornet, { model: null, saved: world.hornet.savedBrain });
  const over = (x, z, y) => [x, I.heightAt(x, z) + y, z];
  Object.assign(o, { world, brain, h: world.hornet, over });
  o.run = (seconds, until = null) => { for (let i = 0; i < seconds / STEP; i++) { o.now += STEP * 1000; world.step(); if (until && i % 15 === 0 && until()) return true; } return false; };
  o.put = (id, x, z, y = 0.05, yaw = 0) => { const rec = world.things.get(id); world.removeBody(id); Object.assign(rec, { p: over(x, z, y), q: yawTiltQuat(yaw, 0), state: 'loose' }); world.makeBody(rec); return id; };
  o.clay = (form, wet, x, z, more = {}) => { const id = world.edits.newId('clay'); world.add({ id, kind: 'clay', props: { ...C.readyMade(form, 5), wet, ...more }, dryAt: o.now + [0, 1, 2.4][wet] * HOUR, state: 'loose', p: over(x, z, 0.15), q: [0, 0, 0, 1] }); return id; };
  o.cloth = (kind, x, z) => { const id = world.edits.newId(kind); world.add({ id, kind, props: {}, state: 'loose', p: over(x, z, 0.1), q: [0, 0, 0, 1] }); return id; };
  o.lie = () => o.run(12, () => [...world.bodies].every(([id, b]) => world.things.get(id).kind !== 'plank' || b.isSleeping() || world.wet(id)));   // planks take a while to lie still
  o.know = () => { o.run(3); o.lie(); for (const id of [...world.bodies.keys(), 'tree', 'stump', 'bigrock', 'pond', 'lantern']) if (id !== 'hornet') { const at = world.poseOf(id)?.p; if (at) brain.seen[id] = { at: [at[0], at[2]], where: placeName(...at), t: o.now }; brain.finds.handled(id, o.now); } brain.mind = []; };
  // everything he could set out to do now, and one of them, started right away and followed to its end
  o.menu = (all = true) => intentions(brain, o.now, { all });
  o.start = (c) => { o.h.move = o.h.then = null; o.from = o.lines.length; brain.startThread(c, 'test', '', o.now); o.h.nextDecide = 0; };
  o.finish = (seconds = 420) => { const th = brain.thread, ended = o.run(seconds, () => brain.thread !== th); return { ended, th, told: o.lines.slice(o.from).map((l) => l.replace(/^island: Hornet,? ?/, '')) }; };
  o.run(3);
  return o;
}

// ---- 1. each of them, from the menu to the end, in little stories ----
// A thread here is [kind, { pick: which one of that kind, did: the moves it takes, told: how it ends in the log, after: what's
// true on the island then, set: what's put there before }]
const props = (o, id) => o.world.things.get(id)?.props || {}, bowl = (o) => { o.dish = o.clay('bowl', 0, 1.6, 4.5); }, of = (...ids) => (c) => ids.includes(c.thing) && (!c.which || c.which === true || ids.includes(c.which));
const broke = (o, kind) => o.events.filter((e) => e.what === 'broke' && e.kind === kind);
const STORIES = {
  'a bowl': [null,
    ['clay', { pick: (c) => c.thing === 'claybank' && c.which === 'bowl', did: ['dig', 'shape', 'look'], told: /^made a bowl out of clay\b/, after: (o, th) => props(o, th.how.made).form === 'bowl' }],
    ['clay', { pick: (c) => c.thing !== 'claybank' && c.which === 'flat', did: ['shape', 'look'], told: /^made a flat cake out of the clay bowl\b/, after: (o, th) => props(o, th.thing).form === 'flat' }]],
  'something tall': [(o) => { o.clay('ball', 2, 1.4, 4.5); },
    ['clay', { pick: (c) => c.thing !== 'claybank' && c.which === 'tall', did: ['shape', 'look'], told: /^made something tall out of the ball of clay, and found it (stands by itself|fell over)/, after: (o) => o.brain.finds.tried.clay['stood up tall'] }]],
  'a little figure': [null,
    ['figure', { did: ['dig', 'shape', 'pickup', 'stack', 'look'], told: /^(made a little clay figure.*the top one stuck|tried to make a little clay figure.*rolled off)/, after: (o, th) => th.stood === false || (o.world.joins.of(th.how.first).some((j) => j.how === 'stuck') && o.world.joins.others(th.how.first).some((id) => sits(o.world, id) === 'stuck on top of another ball of clay')) }]],
  'a bowl of water': [bowl,
    ['bowl', { did: ['pickup', 'fill', 'carry', 'look'], told: /^took a bowl of water to the \w+/, after: (o) => o.world.things.get(o.dish).water > 0 }],
    ['water', { set: (o) => { o.bud = o.world.tree.nextBudAt; }, pick: of('tree'), did: ['pickup', 'pour', 'look'], told: /^watered the tree/, after: (o) => !o.world.things.get(o.dish).water && o.world.tree.nextBudAt < o.bud }],
    ['water', { set: (o) => { o.hard = o.clay('ball', 0, 0.4, 4.7); }, pick: (c, o) => c.thing === o.hard, did: ['fill', 'pour', 'look'], told: /^poured water over the ball of clay.*went dark and soft again/, after: (o) => props(o, o.hard).wet > 0 }]],
  'a cord': [(o) => { o.put('plank-medium', 1.2, 4.8); o.put('plank-short', 1.2, 4.3, 0.05, 0.3); },
    ['twist', { did: ['twist', 'putdown'], told: /^twisted a cord out of reeds/, after: (o, th) => o.world.things.get(th.how.made)?.kind === 'cord' }],
    ['tie', { pick: of('plank-short', 'plank-medium'), did: ['haul', 'pickup', 'tie', 'look'], told: /^tied the (short|medium) plank to the (short|medium) plank, and found the cord holds them together/, after: (o) => o.world.joins.between('plank-short', 'plank-medium')?.how === 'tied' }],
    ['untie', { pick: of('plank-short', 'plank-medium'), did: ['untie', 'look'], told: /^untied the (short|medium) plank from the (short|medium) plank/, after: (o) => !o.world.joins.list.length && [...o.world.things.values()].some((t) => t.kind === 'cord' && t.state === 'loose') }]],
  'a plank up and down': [(o) => { o.put('plank-medium', 1.2, 4.9); o.put('rock-1', 0.9, 4.2, 0.25); },
    ['prop', { pick: of('plank-medium', 'rock-1'), did: ['haul', 'look'], told: /^tried lifting one end of the medium plank onto the rock, and found it stayed up there/, after: (o) => leansOn(o.world, 'plank-medium') === 'rock-1' }],
    ['down', { pick: of('plank-medium'), did: ['pull', 'look'], told: /^(pulled|tried to pull) the medium plank down off the rock/, after: (o, th) => /^tried/.test(th.past) || !leansOn(o.world, 'plank-medium') }]],
  'a plank snaps': [(o) => { o.put('rock-1', 0.35, 4.5, 0.25); o.put('rock-2', 1.95, 4.5, 0.25); o.run(3); o.put('plank-long', 1.15, 4.5, 0.55); },
    ['jump', { pick: of('plank-long'), did: ['look', 'jump'], told: /^jumped on the long plank, and found it (snapped in two|held)/, after: (o) => broke(o, 'plank').length === 1 && o.world.planks.whole['plank-long'] }],
    ['tie', { set: (o) => { o.put('rock-1', -1.6, 4.4, 0.25); o.put('rock-2', 3.1, 3.9, 0.25); o.world.planks.whole['plank-long'].into.forEach((id, i) => o.put(id, 1.0 + i * 0.2, 4.9 - i * 0.6, 0.05, i * 0.3)); }, pick: (c) => /two pieces of the long plank together again/.test(c.line), did: ['haul', 'twist', 'tie', 'look'], told: /^tied two pieces of the long plank together, and found the cord holds them together/, after: (o) => o.world.joins.list.some((j) => j.how === 'tied') }]],
  'under his feet': [(o) => { o.soft = o.clay('ball', 2, 1.5, 4.6); },
    ['jump', { pick: (c, o) => c.thing === o.soft, did: ['look', 'jump'], told: /^jumped on the ball of clay, and found it (went flat|got squashed)/, after: (o) => props(o, o.soft).form !== 'ball' }],
    ['jump', { set: (o) => { o.dry = o.clay('tall', 0, 0.2, 4.7); }, pick: (c, o) => c.thing === o.dry, did: ['jump'], told: /^jumped on the tall piece of clay, and found it broke to pieces/, after: (o) => !o.world.things.has(o.dry) && broke(o, 'clay').length === 1 }],
    ['sink', { did: ['pickup', 'sink'], told: /^put (two|three|four) pieces of broken clay back in the pond/, after: (o, th) => th.how.pieces.every((id) => o.world.wet(id) || !o.world.things.has(id)) }]],
  'in the pond': [null,
    ['splash', { did: ['splash', 'look'], told: /^splashed about in the pond/, after: (o) => o.h.wants.play < 1 }]],
  'a blanket': [(o) => { o.wool = o.cloth('blanket', 0.6, 4.6); },
    ['blanket', { pick: (c) => c.which === 'grass', did: ['pickup', 'spread', 'sit'], told: /^spread the blanket out on the grass and sat on it/, after: (o) => o.h.body().translation().y > -1 }],
    ['blanket', { pick: (c) => c.which === 'bigrock', did: ['pickup', 'spread', 'look'], told: /^spread the blanket over the big rock/, after: (o) => o.world.soft.lieson(o.wool).includes('bigrock') }],
    ['picnic', { set: (o) => { const id = 'apple-9'; o.world.add({ id, kind: 'apple', props: {}, state: 'loose', p: o.over(1.9, 4.5, 0.15), q: [0, 0, 0, 1] }); o.h.needs.full = 0.4; }, did: ['pickup', 'spread', 'sit', 'eat'], told: /^had a picnic on the blanket/, after: (o) => !o.world.things.has('apple-9') && o.h.needs.full > 0.45 }]],
};
const only = process.argv[2];   // part of a story's name, or wish, middle, words
for (const [name, [set, ...threads]] of Object.entries(STORIES)) {
  if (only && !name.includes(only)) continue;
  const o = await island();
  if (set) set(o);
  console.log(`\n${name}`);
  for (const [kind, t] of threads) {
    if (t.set) t.set(o);
    o.know();
    const c = o.menu().find((x) => x.kind === kind && (!t.pick || t.pick(x, o)));
if (!c) { check(false, `${kind} isn't on his menu, or not the one it should be: ${o.menu().filter((x) => x.kind === kind).map((x) => x.line).join(' / ') || 'nothing of that kind'}`); break; }
    o.start(c);
    const { ended, th, told } = o.finish(), end = (told.find((l) => /^finished a thread/.test(l)) || '').replace(/^finished a thread \([^)]*\): /, ''), after = !!t.after(o, th), did = t.did.filter((m) => !(th.did || []).includes(m));
    const good = ended && t.told.test(end) && !did.length && after;
    check(good, `${c.line}: ${end}${good ? '' : ` | ended: ${ended}, left out: ${did.join(' ') || 'nothing'}, true afterwards: ${after}\n     ${told.join('\n     ')}`}`);
    if (!good) break;
  }
}

// ---- 2. his wish to make things ----
const MAKES = ['clay', 'figure', 'water', 'bowl', 'twist', 'tie', 'untie', 'prop'];
if (!only || 'wish'.includes(only)) {
  console.log('\nhis wish to make things');
  const o = await island(6), { h, brain } = o;
  o.know();
  h.wants.make = h.wants.play = h.wants.tidy = 0;
  check(!o.menu(false).some((c) => MAKES.includes(c.kind)), 'when he doesn\'t feel like it, nothing of the kind is on his menu');
  h.nextDecide = Infinity; h.move = null; o.run(600);
  check(h.wants.make > 0.12 && h.wants.make < 0.35, `it grows: ten minutes later it's at ${h.wants.make.toFixed(2)}`);
  h.wants.make = 0.8; brain.lastOf = {};
  const menus = Array.from({ length: 30 }, () => { brain.threadN++; return offer(brain, o.now); });
  check(menus.every((m) => m.length === 3 && m.some((c) => isWant(c, 'make'))), 'when it\'s strong, one of the three things to choose from always is something to make');
  const forms = new Set(Array.from({ length: 8 }, () => { brain.threadN++; return o.menu(false).find((c) => c.kind === 'clay')?.which; }));
  check(forms.size >= 3, `and with clay it isn't the same thing each time: ${[...forms].join(', ')}`);
  o.start(o.menu(false).find((c) => c.kind === 'clay')); o.finish();
  check(h.wants.make < 0.65, `making something is what he wanted: it's at ${h.wants.make.toFixed(2)} afterwards`);
  h.wants.make = 0.8;
  check(!o.menu(false).some((c) => c.kind === 'clay') && o.menu(true).some((c) => c.kind === 'clay'), 'he has had enough of clay for now, but someone could still ask for it');
}

// ---- 3. in the middle of it ----
if (!only || 'middle'.includes(only)) {
  console.log('\nin the middle of it');
  const plank = (o) => { o.put('plank-medium', 1.2, 4.8); o.put('plank-short', 1.2, 4.3, 0.05, 0.3); o.know(); o.start(o.menu().find((c) => c.kind === 'tie' && of('plank-short', 'plank-medium')(c))); };
  let o = await island(8);
  plank(o);
  o.run(200, () => (o.brain.thread?.did || []).includes('twist'));
  const saved = JSON.parse(JSON.stringify({ ...o.world.toSave(), savedAt: new Date(o.now).toISOString() })), was = o.brain.thread;
  o = await island(9, saved);
  const th = o.brain.thread;
  o.from = 0;
  check(was && th?.kind === 'tie' && th.how.with === was.how.with && th.how.cord === was.how.cord, `the island stops and starts again while he's ${was?.doing}: he still knows with what`);
  o.h.nextDecide = 0; o.finish();
  check(o.world.joins.list.some((j) => j.how === 'tied'), 'and he ties them');
  o = await island(8);
  plank(o);
  const gone = o.brain.thread.how.with;
  check(o.run(200, () => (o.brain.thread?.did || []).includes('haul') && !o.world.edits.take(gone, 'Mina').no), 'the plank he wants to tie to can be taken while he isn\'t busy with it');
  const { ended, told } = o.finish();
  check(ended && !o.world.joins.list.length && !told.some((l) => /finished a thread.*: tied/.test(l)), `someone takes the other plank away: ${(told.filter((l) => /finished a thread|didn't get/.test(l)).pop() || '').replace(/^finished a thread \([^)]*\): /, '')}`);
}

// ---- 4. what people can ask for, in their own words ----
if (!only || 'words'.includes(only)) {
  console.log('\nin their own words');
  const o = await island(7), { world, brain } = o, T = world.things;
  const dish = o.clay('bowl', 0, 0.4, 4.1), bit = o.clay('ball', 0, 2.2, 3.6);
  o.cloth('blanket', -0.5, 4.8); o.cloth('cord', 1.2, 3.7);
  world.add({ id: 'apple-9', kind: 'apple', props: {}, state: 'loose', p: o.over(-0.6, 4.1, 0.15), q: [0, 0, 0, 1] });
  o.put('rock-1', 1.2, 5.2, 0.25); o.put('plank-medium', 1.4, 4.7); o.run(4);
  for (const id of world.clay.trodden(bit, o.now).into.slice(1)) { world.removeBody(id); T.delete(id); }   // one piece is enough, or there'd be too much clay about for a figure
  const hard = o.clay('ball', 0, 1.9, 4.0); o.know();
  const up = o.menu().filter((c) => c.kind === 'prop' && c.thing === 'plank-medium');
  o.start(up[0]); brain.thread.over = true; o.finish(); o.know();   // (just this, and nothing it leads to)
  const is = (id) => (x) => x.thing === id, kind = (id) => T.get(id)?.kind;
  for (const [text, want, more = () => true] of [
    ['make a snowman!', 'figure'], ["why don't you make a bowl?", 'clay', (x) => x.which === 'bowl'], ['Build a tower out of clay', 'clay', (x) => x.which === 'tall'], ['could you make a pancake', 'clay', (x) => x.which === 'flat'], ['dig up some clay', 'plan', (x) => x.plan[0].do === 'dig'],
    ['twist a rope', 'twist'], ['tie the long plank to the short plank', 'tie', (x) => ['plank-long', 'plank-short'].includes(x.thing) && ['plank-long', 'plank-short'].includes(x.which)], ['jump on the long plank', 'jump', is('plank-long')], ['squash the clay', 'jump', is(hard)], ['jump on the bowl', 'jump', is(dish)],
    ['go splash in the pond', 'splash'], ['fill the bowl with water', 'plan', (x) => x.plan[0].do === 'fill'], ['water the tree', 'water', is('tree')], ['pour some water on the clay', 'water', is(hard)],
    ['cover the big rock with the blanket', 'blanket', (x) => x.which === 'bigrock'], ['Sit on the blanket for a bit', 'rest', (x) => kind(x.thing) === 'blanket'], ['have a picnic', 'picnic'], ['lean the short plank on the stump', 'prop', (x) => x.thing === 'plank-short' && x.which === 'stump'],
    ['pull the medium plank down', 'down', is('plank-medium')], ['put the broken bits back in the pond', 'sink'], ['put a pebble in the bowl', 'plan', (x) => x.plan[0].do === 'stack' && x.plan[0].to === dish],
    // and what he could be asked before still means the same
    ['sit by the pond', 'pond'], ['watch the pond', 'look', is('pond')], ['eat an apple', 'eat'], ['have a nap', 'nap'], ['look at the tree', 'look', is('tree')], ['push the big rock', 'plan'], ['push the rock', 'plan', (x) => kind(x.plan[0].it) === 'rock'], ['balance a pebble on the stump', 'plan', (x) => x.plan[0].to === 'stump'], ["don't jump on the plank", null],
  ]) {
    brain.people.ideas.length = 0;
    brain.people.suggest('Mina', { text }, o.now);
    const [x] = brain.people.ideas;
    brain.people.match(x, o.now);
    const c = x.kind && brain.people.intent(x, o.now);
    check(want ? x.kind === want && more(x) && c : !x.kind, `"${text}": ${c ? c.line : 'nothing he could do'}${x.kind && !c ? ` (${x.kind} ${x.thing} ${x.which}, but it isn't on the menu)` : ''}`);
  }
}

console.log(failures ? `\n${failures} failed` : '\nall fine');
process.exit(failures ? 1 : 0);
