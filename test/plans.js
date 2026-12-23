// Checks what Hornet does with an idea, on a pretend clock: people's own words are read as they said them and never turned
// into something else, a plan is carried out to its end however long it takes, piles hold, what he throws over the gap
// comes back, a model's answers are only taken when every step can be done, and he comes up with things himself.
//
// Run from v2/: ../tools/node/bin/node test/plans.js [part]   (about a minute, or one part: read, do, crafts, nothing, piles, model, own, came, save)

import { World, STEP } from '../server/world.js';
import * as Hands from '../server/hands.js';
import { Brain } from '../brain/brain.js';
import * as Plans from '../brain/plans.js';
import * as Meant from '../brain/meant.js';
import * as Ask from '../brain/ask-plan.js';
import * as T from '../brain/threads.js';
import { StandIn } from '../brain/model.js';
import { mulberry32 } from '../shared/rng.js';
import * as I from '../shared/island.js';
import * as C from '../shared/clay.js';
import * as Crafts from '../brain/crafts.js';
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
  'Throw something off the ledge': 'throw a pebble off the island', 'Do u want to get over the ledge?': 'push the long plank across the gap', 'Try throwing a big object into the pond': 'push the short plank into the pond', 'Push lantern': 'push the lantern',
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
  'take a pebble and throw it at the lantern': 'throw a pebble at the lantern', 'knock the pebbles into the pond': 'roll six pebbles into the pond', 'take a pebble off the stump': 'no', 'drag the long plank to the stump and knock it over': null,
  'take the plank out of the pond': 'no', 'throw a pebble into the pond, then fish it out': 'throw a pebble into the pond, then take it out of the pond', 'push the short plank into the pond, then pull it out': 'push the short plank into the pond, then drag the short plank out of the pond',
  'take a pebble to the tree, then put it on another pebble': 'take a pebble over to the tree, then put it on top of another pebble', 'pull a log to the edge of the world, then push it off': 'drag the short plank to the edge of the island, then push the short plank off the island',
  'put two pebbles on the stump and knock them off': 'stack two pebbles on top of the stump, then knock over the pile', 'throw two pebbles into the pond, then stack them': 'throw two pebbles into the pond, then take them out of the pond, then stack them on top of each other',
  'take three pebbles to the pond and drop them in': 'take three pebbles to the side of the pond, then put them in the pond', 'put a pebble in the middle of the long plank': 'put a pebble on top of the long plank',
  // each of them is all of them
  'put a pebble on each plank': 'put a pebble on top of the short plank, then put a pebble on top of the medium plank, then put a pebble on top of the long plank', 'push both logs into the pond': 'push the short plank into the pond, then push the medium plank into the pond',
  'move the pebbles to the tree': 'take six pebbles over to the tree', 'throw a pebble at every rock': 'throw a pebble at the rock in the grass, then throw a pebble at the other rock in the grass', 'put a pebble on each plank and knock them all down': 'put a pebble on top of the short plank, then put a pebble on top of the medium plank, then put a pebble on top of the long plank, then three more things', 'throw the pebbles on the big rock into the pond': 'throw the pebble on the big rock into the pond', 'throw the pebbles on the stump into the pond': 'no',
  'throw the ball into the pond': 'throw the ball into the pond', 'could you please throw a pebble at the big rock': 'throw a pebble at the big rock',

  'balance a pebble on the lantern': 'no', 'put the short plank on the stump': 'lift one end of the short plank onto the stump', 'throw a shell at the tree': 'no',
  "don't eat the apple": null, 'I dreamed about you last night': null, 'what do you think the stars are?': null, '연못은 어때?': null, 'stack pebbles in a circle': null, 'use the planks to make a house': null,

  // the ways the real 9B says things, and a few more
  'build a bridge with the planks': 'push the long plank across the gap', 'make a bridge over the gap': 'push the long plank across the gap', 'cross the gap': 'push the long plank across the gap', 'push the long plank across the gap like a bridge': 'push the long plank across the gap',
  'a small pile of apples by the tree': 'shake the tree, then take three apples over to the tree, then stack them on top of each other', 'build a tower by the lantern': 'take three pebbles over to the lantern, then stack them on top of each other', 'stack four pebbles at the edge of the island': 'take four pebbles to the edge of the island, then stack them on top of each other',
  'put a pebble on the stump, then put another on top of it': 'put a pebble on top of the stump, then put a pebble on top of it', 'stack two pebbles on the stump, then put the ball on top': 'stack two pebbles on top of the stump, then put the ball on top of the pile', 'put a pebble on the stump, then throw the pebble at the lantern': 'put a pebble on top of the stump, then throw it at the lantern',
  'put the dark pebble on the stump': 'put the dark pebble on top of the stump', 'throw the dark pebble at the pale one': 'throw the dark pebble at the pale pebble', 'stack two pebbles on the stump, then stack the dark pebble on top of the two': 'stack two pebbles on top of the stump, then put the dark pebble on top of the pile',
  'drag the short plank to the long one': 'drag the short plank over to the long plank', 'drag the medium plank to the edge, stack two pebbles on it, then push it off': 'drag the medium plank to the edge of the island, then stack two pebbles on top of the medium plank, then push the medium plank off the island',
  'knock the lantern over': 'push the lantern', 'knock an apple off the tree and throw it across': 'shake the tree, then throw an apple over to the ledge', 'stack three pebbles, then knock them down with the ball': 'stack three pebbles on top of each other, then throw the ball at the pile', 'throw two pebbles at the lantern, then throw both into the pond': 'throw two pebbles at the lantern, then throw them into the pond',
  'move a log to where the big rock is': 'drag the short plank over to the big rock', 'drag the planks together to make a house': 'drag the short plank over to the medium plank, then drag the long plank over to the medium plank', 'carry the pebble from the big rock to the tree': 'take the pebble on the big rock over to the tree', 'take a walk': 'wander around',
  // why he'd do it is no step of its own, and nothing they named gets lost in it
  'drag the medium plank to the pond and see if it floats': 'drag the medium plank into the pond', 'see how many pebbles fit on the short plank': 'stack six pebbles on top of the short plank', 'see if a pebble will stay on top of the short plank': 'put a pebble on top of the short plank', 'stack two pebbles to see if they hold, then knock them over': 'put a pebble on top of another pebble, then knock over the pile',
  'build a tower so tall it touches the moon': 'stack six pebbles on top of each other', "I bet you can't hit the glowing thing": 'throw a pebble at the glowing thing', 'hit the lantern with an apple': 'shake the tree, then throw an apple at the lantern', 'move the long plank aside': 'push the long plank', 'can you move that rock?': 'push the rock in the grass',
  'put three stones on the long log and shove the log off the edge': 'stack three pebbles on top of the long plank, then push the long plank off the island', 'take a log, put it by the tree, stack two stones on it and sit next to it': 'drag the short plank over to the tree, then stack two pebbles on top of the short plank, then sit by it',
  'push a plank into the pond and push the other plank off the island': 'push the short plank into the pond, then push the medium plank off the island', 'build a bridge with a long log and cross over': 'push the long plank across the gap, then go to the edge that faces the ledge',
  'put the dark pebble on the medium plank, then roll the apple towards me': 'put the dark pebble on top of the medium plank, then shake the tree, then roll an apple', 'pull the short plank closer to me': 'pull the short plank',
  'stack the two dark pebbles together by the big rock to see if they stand tall': 'take two pebbles over to the big rock, then stack them on top of each other', 'stack two dark pebbles on the stump': 'stack two pebbles on top of the stump',
  // what he says himself, on the real 9B
  'push the long plank close to the big rock so I can try stacking the dark pebble on its moss': 'push the long plank over to the big rock, then put the dark pebble on top of the big rock', 'pull the short plank over to the stump again to see if the apple stays': 'drag the short plank over to the stump',
  'push the medium plank back and try stacking on it again': 'push the medium plank, then stack three pebbles on top of the medium plank', 'pull the short plank up to the stump, then let an apple fall from the tree onto it': 'drag the short plank over to the stump, then shake the tree, then put an apple on top of the short plank',
  'push the short plank until it reaches the tree': 'push the short plank over to the tree', 'push the log until it falls off': 'push the short plank off the island', 'stack two pebbles on the stump, then add the dark pebble on top of the others': 'stack two pebbles on top of the stump, then put the dark pebble on top of the pile',
  'put a pebble on the stump, then take the dark pebble and stack it on top of the first one': 'put a pebble on top of the stump, then put the dark pebble on top of it', 'put a pebble on the stump, then stack another on top of the one already there': 'put a pebble on top of the stump, then put a pebble on top of it',
  'stack pebbles on each other as high as you can': 'stack six pebbles on top of each other', 'pile up as many pebbles as you can': 'stack six pebbles on top of each other',
  'push the medium plank until its far end leans against the dark pebble': 'push the medium plank over to the dark pebble', 'drag the short plank to lean against the dark pebble': 'drag the short plank over to the dark pebble',
  'push the medium plank closer to the gap and see if the apples can reach': 'push the medium plank to the edge that faces the ledge', 'push the log to the gap': 'push the short plank to the edge that faces the ledge', 'push the log into the gap': 'push the short plank off the island',
  'push the medium plank over and see if it can hold a pebble too': 'push the medium plank, then put a pebble on top of the medium plank', 'drag the short plank back and try stacking again': 'pull the short plank, then stack three pebbles on top of the short plank',
  'push the long plank back over to the big rock and try stacking again': 'push the long plank over to the big rock, then stack three pebbles on top of the long plank', 'put another apple on top of the stump to make a tall pile': 'shake the tree, then put an apple on top of the stump',
  'push the long plank across the gap and then throw a pebble over': 'push the long plank across the gap, then throw a pebble over to the ledge', 'put a pebble on top of the fallen pile and watch it stand': 'put a pebble on top of the pile',
  'carry the dark pebble over and place it beside the glowing thing across the gap': 'throw the dark pebble at the glowing thing', 'push the long plank closer to the stump': 'push the long plank over to the stump',
  'push the long plank over to the big rock now that I have space': 'push the long plank over to the big rock', 'see if the long plank can reach the lantern now': 'push the long plank over to the lantern',
  'push the long plank over to the lantern with the apple on top': 'push the long plank over to the lantern', 'push the long plank with the apple over to the lantern and see if it stays there': 'push the long plank over to the lantern',
  'drag the short plank to the stump with both hands': 'drag the short plank over to the stump',
  // a part of a thing is that thing
  'roll another pebble onto the soft moss': 'put a pebble on top of the big rock', "throw a pebble at the lantern's arm": 'throw a pebble at the lantern', 'put a pebble at the foot of the tree': 'take a pebble over to the tree', 'count the rings on the stump': 'look at the stump', 'put a pebble on the edge of the stump': 'put a pebble on top of the stump',
  'drag the short plank to the edge of the pond': 'drag the short plank to the side of the pond',
  'throw an apple to see if it floats in the pond': null, 'drag the log like a sled to the tree': null,
};

// making, tying, breaking, covering and pouring. On an island with nothing on it but what's there from the start
const CRAFTS = {
  'make a clay ball and throw it at the tree': 'make a ball of clay, then throw it at the tree', 'make two balls of clay and stack them on the stump': 'make two balls of clay, then stack them on top of the stump', 'make a bowl': 'make a clay bowl', 'sculpt a cup out of clay': 'make a clay bowl', 'make me a bowl': 'make a clay bowl',
  'flatten the clay': 'make a flat cake of clay', 'make a clay pancake': 'make a flat cake of clay', 'build a tower out of clay': 'make something tall out of clay', 'make a clay tower and knock it over': 'make something tall out of clay, then knock it over', 'knock over the clay tower': 'make something tall out of clay, then knock it over',
  'dig up some clay and put it on the stump': 'dig up a lump of clay, then put it on top of the stump', 'dig up some clay and make a bowl out of it': 'dig up a lump of clay, then make a bowl out of it', 'dig up some clay to make a bowl': 'dig up a lump of clay, then make a clay bowl', 'squash the clay': 'dig up a lump of clay, then jump on it', 'make a ball of clay and squash it': 'make a ball of clay, then jump on it',
  'make a bowl and put two pebbles in it': 'make a clay bowl, then put two pebbles in it', 'make a clay bowl, then put an apple in it': 'make a clay bowl, then shake the tree, then put an apple in it', 'make three clay balls and stack them': 'make three balls of clay, then stack them on top of each other', 'make a ball of clay and throw the ball into the pond': 'make a ball of clay, then throw it into the pond',
  'twist a cord out of reeds': 'twist a cord out of reeds', 'twist a rope from the reeds by the pond': 'twist a cord out of reeds', 'make a rope': 'twist a cord out of reeds', 'weave two cords': 'twist two cords out of reeds', 'carry the cord to the stump': 'twist a cord out of reeds, then take it over to the stump',
  'tie the short plank to the long plank': 'tie the short plank to the long plank', 'tie two planks together': 'drag the short plank over to the medium plank, then tie the short plank to the medium plank', 'tie the short plank and the long plank together, then drag them to the stump': 'tie the short plank to the long plank, then drag the short plank over to the stump', 'untie the planks': 'no', 'tie the lantern to the tree': 'no',
  'put the short plank on the stump': 'lift one end of the short plank onto the stump', 'lean the short plank against the big rock': 'drag the short plank over to the big rock, then lift one end of the short plank onto the big rock', 'put one end of the long plank on the big rock and jump on it': 'lift one end of the long plank onto the big rock, then jump on the long plank', 'drag the long plank up so it leans on the big rock': 'lift one end of the long plank onto the big rock',
  'make a ramp with the short plank onto the stump': 'lift one end of the short plank onto the stump', 'build a ramp': 'lift one end of the short plank onto the stump', 'make a little ramp out of wood': 'lift one end of the short plank onto the stump', 'build a ramp with the long plank': 'lift one end of the long plank onto the big rock', 'make a ramp for the pebbles': null, 'lift one end of the long plank': 'lift one end of the long plank onto the big rock', 'stack two logs': 'drag the medium plank over to the short plank, then lift one end of the medium plank onto the short plank', 'stack the planks': 'lift one end of the short plank onto the long plank, then drag the medium plank over to the long plank, then lift one end of the medium plank onto the long plank', 'make a bowl with a pebble in it': 'make a clay bowl, then put a pebble in it', 'lean a plank against the tree': 'no', 'jump on the long plank three times': 'jump on the long plank three times', 'break the long plank': 'break the long plank', 'break the medium plank': 'drag the medium plank over to the big rock, then break the medium plank',
  'jump in the pond': 'splash about in the pond', 'splash in the water twice': 'splash about in the pond twice', 'cover the stump with the blanket': 'no', 'fill the bowl with water': 'no', 'water the tree': 'no',
  'make something out of clay': null, 'dig a hole': null, 'make a snowman': null, 'jump on the stump': null, 'put a rope around the tree': null, 'make a wish': null, 'jump for joy': null, 'cover your eyes': null, 'tie your shoes': null, 'make it rain': null, "don't jump on the plank": null, 'I made a bowl yesterday': null,
};
// the same, with a clay bowl, a ball of clay, something tall made of clay, a blanket and a cord on the grass
const ABOUT = {
  'jump on the ball': 'jump on the ball of clay', 'throw the ball at the lantern': 'throw the ball of clay at the lantern', 'knock down the tower': 'knock over the tall piece of clay', 'push over the tall piece of clay': 'knock over the tall piece of clay', 'throw a pebble at the clay tower': 'throw a pebble at the tall piece of clay',
  'put a pebble in the bowl and take it to the tree': 'put a pebble in the clay bowl, then take it over to the tree', 'put the bowl on the stump': 'put the clay bowl on top of the stump', 'throw some clay into the pond': 'throw a piece of clay into the pond', 'fill the bowl with water and pour it over the big rock': 'fill the clay bowl with water, then pour water over the big rock',
  'fill the bowl and take it to the lantern': 'fill the clay bowl with water, then take it over to the lantern', 'water the tree': 'water the tree', 'give the tree some water': 'water the tree', 'give the tree something to drink': 'water the tree', 'the tree is thirsty': 'water the tree', 'get some water from the pond': 'fill the clay bowl with water', 'pour the water out': 'pour the water out on the grass', 'pour water over the ball of clay': 'pour water over the ball of clay',
  'cover the stump with the blanket': 'spread the blanket over the stump', 'hide the stump under the blanket': 'spread the blanket over the stump', 'spread the blanket on the grass and sit on it': 'spread the blanket out on the grass, then sit on the blanket', 'take the blanket to the tree and spread it out there': 'take the blanket over to the tree, then spread it out on the grass', 'throw the blanket over the short plank': 'spread the blanket over the short plank',
  'throw the blanket': 'no', 'put the blanket on the lantern': 'no', 'take the cord to the stump': 'take the cord over to the stump',
};
// and when the long plank has snapped: it's called what's left of it, and people can ask for its pieces
const SNAPPED = {
  'put a pebble on the long plank': 'put a pebble on top of the piece of the long plank in the grass', 'drag the broken plank to the tree': 'drag the piece of the long plank in the grass over to the tree', 'mend the long plank': 'tie the two pieces of the long plank together', 'tie the pieces together': 'tie the two pieces of the long plank together',
  'drag the pieces of the long plank to the tree': 'drag the piece of the long plank in the grass over to the tree, then drag the other piece of the long plank in the grass over to the tree', 'put a pebble on a piece of wood': 'put a pebble on top of the short plank', 'build a bridge': 'no', 'mend the short plank': 'no', 'tie the broken plank to the tree': 'no',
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
  const lines = Object.values(SAID).filter((l) => l && l !== 'no' && !/shake the tree|glowing|the pebble on the big rock (at|into|over)|the other rock|more things/.test(l)), again = lines.filter((l) => { const got = Meant.parse(x.brain, l); return !got?.steps || Plans.sayAll(x.brain, got.steps)[0] !== l; });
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
    if (JSON.stringify(th.plan.steps.filter((s) => !s.led).map((s) => [s.do, s.it, s.to, s.n])) === first && (!line || th.line === line || (/\ba big object\b/.test(text) && /^push the medium plank into the pond$/.test(th.line)))) asked++;   // (whichever plank is the nearest from where he is by then)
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

// ---- making, tying, breaking, covering and pouring ----
// things to do that with, on the open grass at the front
const DRESS = { bowl: ['bowl', 0, 1.8, 4.2], ball: ['ball', 2, 0.6, 4.9], 'dry ball': ['ball', 0, 0.6, 4.9], tall: ['tall', 2, 0.1, 5.3], 'dry tall': ['tall', 0, 0.1, 5.3], blanket: [-0.6, 4.4], cord: [-1, 3.9] };
async function dress(x, ...what) {
  for (const k of what) {
    const [form, wet, px, z] = DRESS[k];
    if (typeof form === 'number') x.world.edits.add({ kind: k, props: {} }, [form, wet], 0, 'Tester');
    else x.world.add({ id: x.world.edits.newId('clay'), kind: 'clay', props: { ...C.readyMade(form, 5), wet }, state: 'loose', dryAt: clock + wet * 90 * MIN * 1000, p: [px, 0.1 + x.world.topAt(px, z)[0], z], q: [0, 0, 0, 1] });
  }
  await run(x, what.length ? 16 : 4);   // (what people leave floats down)
  x.brain.seen = x.brain.home();
  for (const rec of x.world.things.values()) if (rec.state === 'loose') x.brain.people.points(rec.id, clock);
}
async function crafts() {
  const x = await island(3), y = await island(3), z = await island(3), all = [[x, CRAFTS, 'with nothing about'], [y, ABOUT, 'with clay and a blanket about'], [z, SNAPPED, 'with a plank that broke']];
  for (const [v] of all) idle(v);
  await dress(x);
  await dress(y, 'bowl', 'ball', 'tall', 'blanket', 'cord');
  await run(z, 4);
  z.world.planks.snap('plank-long', 0.2, clock, null);
  await dress(z);
  for (const [v, said, when] of all) {
    const wrong = misread(v, said), again = Object.values(said).filter((l) => l && l !== 'no' && !/in the grass|shake the tree/.test(l) && ![l].every((t) => Plans.sayAll(v.brain, Meant.parse(v.brain, t)?.steps || [])[0] === t));
    check(!wrong.length && !again.length, `${Object.keys(said).length} more ideas ${when} are read as people said them, and again from his own words${wrong.length || again.length ? `: not ${[...wrong, ...again].join('; ')}` : ''}`);
  }

  // what a model says with these moves, and every example it's shown can be done
  const line = (v, list) => { const got = Ask.read(v.brain, list); return got.steps ? Plans.sayAll(v.brain, got.steps)[0] : `no: ${got.no || got.at}`; };
  const good = [
    [['Make a ball of clay.', 'Throw it at the tree.'], 'make a ball of clay, then throw it at the tree'], [['make a clay bowl', 'put a pebble in it', 'carry it to the lantern'], 'make a clay bowl, then put a pebble in it, then take it over to the lantern'],
    [['make something tall out of clay', 'knock it over'], 'make something tall out of clay, then knock it over'], [['twist a cord out of reeds', 'tie the short plank to the long plank'], 'twist a cord out of reeds, then tie the short plank to the long plank'],
    [['lift one end of the long plank onto the big rock', 'jump on the long plank'], 'lift one end of the long plank onto the big rock, then jump on the long plank'], [['splash about in the pond', 'sit by the pond'], 'splash about in the pond, then sit by the pond'],
  ].filter(([list, want]) => line(x, list) !== want).map(([list]) => `${list.join(', ')} as "${line(x, list)}"`);
  const bad = [['throw it at the tree'], ['make a clay bowl', 'knock it over'], ['tie the lantern to the tree'], ['fill the clay bowl with water'], ['spread the blanket over the stump'], ['untie the planks'], ['lift the tree']].filter((list) => !line(x, list).startsWith('no: '));
  const shown = [x, y, z].flatMap((v) => Crafts.examples(v.brain).filter(([, , , ...steps]) => line(v, steps).startsWith('no: ')).map(([text]) => text));
  check(!good.length && !bad.length && !shown.length, `a model can say them too, and what can't be done stays undone${good.length || bad.length || shown.length ? `: not ${[...good, ...bad.map(String), ...shown].join('; ')}` : ''}`);
  const can = [x, y, z].map((v) => Ask.hands(v.brain));
  check(!/blanket|fill|untie/.test(can[0]) && /spread the blanket/.test(can[1]) && /fill the clay bowl/.test(can[1]) && can.every((t) => /out of clay/.test(t) && !ODD.test(t)), "it's told what he can do as things are now, and no more");

  // and he does them. Each with what has to be so afterwards
  const tied = (v) => v.world.joins.list.filter((j) => j.how === 'tied').length, clay = (v, form) => [...v.world.things.values()].filter((r) => r.kind === 'clay' && r.props.form === form), up = (v, id, on) => Hands.pileUnder(v.world, id).on === on;
  const DOES = [
    ['make a ball of clay, then put it on the stump', [], (v) => clay(v, 'ball').some((r) => up(v, r.id, 'stump'))], ['make a clay bowl, then put a pebble in it', [], (v) => clay(v, 'bowl').some((r) => v.world.clay.inside(r.id).length)],
    ['twist a cord and tie the short plank to the medium plank with it', [], (v) => tied(v) === 1], ['tie the short plank to the medium plank, then untie them', ['cord'], (v) => !tied(v)],
    ['put one end of the long plank on the big rock and jump on it', [], (v) => !v.world.things.has('plank-long')], ['stack the planks', [], (v) => ['plank-short', 'plank-medium'].every((id) => v.world.touching(id, true).includes('plank-long'))],
    ['splash about in the pond twice', [], () => true], ['cover the stump with the blanket', ['blanket'], (v) => v.world.soft.hides('stump')], ['spread the blanket on the grass and sit on it', ['blanket'], () => true],
    ['fill the bowl with water and pour it over the big rock', ['bowl'], () => true], ['water the tree', ['bowl'], () => true], ['knock down the tower', ['dry tall'], (v) => { const id = clay(v, 'tall')[0]?.id, q = id && v.world.bodies.get(id).rotation(); return !id || 1 - 2 * (q.x * q.x + q.z * q.z) < 0.6; }], ['dig up some clay and jump on it', [], (v) => clay(v, 'flat').length || clay(v, 'piece').length || clay(v, 'lump').some((r) => r.props.pts)],
  ];
  const off = [];
  for (const [k, [text, what, so]] of DOES.entries()) {
    const v = await island(30 + k);
    idle(v);
    await dress(v, ...what);
    const { idea, th } = await told(v, text);
    if (th) await toItsEnd(v, th);
    const how = th?.plan ? Plans.result(v.brain, th) : { worked: th ? 'all' : 'none', text: th?.line || idea.no || idea.state };
    if (how.worked !== 'all' || !so(v)) off.push(`"${text}": ${how.text}${how.worked === 'all' ? ", but it isn't so" : ''}`);
  }
  check(!off.length, `he makes, ties, breaks, covers and pours when he's asked to (${DOES.length} ideas)${off.length ? `: not ${off.join('; ')}` : ''}`);

  // a pebble in his only bowl doesn't keep the tree from its water: he takes it out first
  const f = await island(48), story = [];
  idle(f);
  await dress(f, 'bowl');
  for (const text of ['put a pebble in the bowl', 'give the tree something to drink']) {
    const { idea, th } = await told(f, text);
    if (th) await toItsEnd(f, th);
    story.push(th?.plan ? Plans.result(f.brain, th).text : th?.line || idea.no || idea.state);
  }
  const bowl = clay(f, 'bowl')[0]?.id;
  check(/^put a pebble in the clay bowl/.test(story[0]) && story[1] === 'watered the tree' && bowl && !f.world.clay.inside(bowl).length, `with a pebble in the bowl he takes that out before he fetches water (${story.join('; ')})`);

  // dry clay doesn't take being thrown at something hard
  let thrown = 0, broke = 0;
  for (let k = 0; k < 4; k++) {
    const v = await island(50 + k);
    idle(v);
    await dress(v, 'dry ball');
    const { th } = await told(v, 'throw the ball at the big rock');
    await toItsEnd(v, th);
    if (v.events.some((e) => e.saw === 'it hit')) { thrown++; if (v.events.some((e) => e.what === 'broke' && e.hit === 'bigrock') && /, and it broke to pieces/.test(Plans.result(v.brain, th).text)) broke++; }
  }
  check(thrown && broke === thrown, `a dry ball of clay breaks on the big rock (${broke} of the ${thrown} that hit it)`);

  // one of his own activities, and then what he says he wants: "it" is what he made
  const w = await island(60, { model: { name: 'script', ask: async (q) => ({ secs: 1, answer: q.shape?.properties?.next ? { thought: '', next: 'I want to throw it into the pond.' } : null }) } });
  idle(w);
  await dress(w);
  const c = T.intentions(w.brain, clock, { all: true }).find((i) => i.kind === 'clay' && i.which === 'ball');
  w.brain.startThread(c, 'code', '', clock);
  const own = w.brain.thread;
  await run(w, 15 * MIN, () => { idle(w); return own.plan?.steps[0]?.out || w.brain.thread !== own; });
  const s = own.plan?.steps[0];
  check(s?.do === 'throw' && s.out?.ok && w.world.things.get(s.t.thrown || s.it)?.kind === 'clay' && s.it === own.how.made, `what he just made he can go on with: ${own.plan ? Plans.result(w.brain, own).text : 'nothing came of it'}`);
}
// when what he set out to make never came about, what he wanted to do with it is passed over. What's gone is said to be gone, and
// what can't be is known before he sets out
async function nothing() {
  const n = await island(5), steps = (list) => Plans.check(n.brain, list).steps;
  idle(n); await dress(n, 'ball');
  n.world.add({ id: 'ball-1', kind: 'ball', props: {}, state: 'loose', p: [0.2, n.world.topAt(0.2, 4.3)[0] + 0.15, 4.3], q: [0, 0, 0, 1] });
  await run(n, 3);
  n.brain.people.points('ball-1', clock);
  const after = async (list, out, t = {}) => {   // its first step has been done, and that's how it went. What does the whole of it come to?
    n.brain.startThread(Plans.intention(n.brain, list), 'code', '', clock);
    const th = n.brain.thread;
    Object.assign(th.plan.steps[0], { t, out }); th.plan.i = 1;
    n.h.interrupt(clock);
    await toItsEnd(n, th);
    return n.lines.findLast((l) => l.includes('finished a thread'))?.split('): ')[1];
  };
  const none = await after(steps([{ do: 'make', it: '*clay', form: 'bowl' }, { do: 'stack', it: '*pebble', to: '*clay', form: 'bowl', n: 2, as: { to: 'it' } }, { do: 'take', it: '*clay', to: 'tree', as: { it: 'it' } }, { do: 'go', to: 'lantern' }]), { ok: false, why: "it wouldn't lie still" });
  check(none === "tried to make a clay bowl, but it wouldn't lie still, then went over to the lantern.", `without the bowl, nothing is put in it: ${none}`);
  const thrown = steps([{ do: 'throw', it: '*ball', to: 'stump' }, { do: 'stack', it: '*ball', to: 'stump', as: { it: 'it' } }, { do: 'go', to: 'lantern' }]), lone = Plans.check(n.brain, [{ do: 'stack', it: '*ball', to: '*ball' }]).no;
  let odd = 0;
  for (let k = 0; k < 400; k++) { const s = n.brain.own.invent()?.[0]; if (/\b(it|them)$/.test(s?.as?.it || s?.as?.to || '')) odd++; }
  put(n, 'ball-1', I.POND.x, I.POND.level + 0.1, I.POND.z);
  await run(n, 4);
  const wet = Plans.check(n.brain, [{ do: 'take', it: 'ball-1', to: 'pond' }]).no, again = Plans.sayAll(n.brain, steps([{ do: 'roll', it: 'ball-1', to: 'pond' }]))[2];
  check(lone === 'there is only one ball here' && wet === 'the ball is in the pond already' && again === 'rolled the ball into the pond' && !odd, `what can't be he knows before he sets out (${lone}; ${wet}), what's in the pond he can fish out and roll in again (${again}), and none of 400 ideas of his own begins with "it"${odd ? `: ${odd} do` : ''}`);
  put(n, 'ball-1', 9.5, 3, 5);
  await run(n, 6);   // over the edge
  const off = await after(thrown, { ok: true, why: '' }, { thrown: 'ball-1', goes: 1, hits: 1 });
  check(/, then tried to put it on top of the stump, but it had fallen off the island, then went over/.test(off), `and what fell off is said to have fallen off: ${off}`);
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

// ---- a model says it again, in plain words ----
async function model() {
  const x = await island(5);
  idle(x);
  await run(x, 4);
  x.brain.seen = x.brain.home();
  const b = x.brain, line = (list, after) => { const got = Ask.read(b, list, after); return got.steps ? Plans.sayAll(b, got.steps)[0] : `no: ${got.no || got.at}`; };
  const good = [
    [['Drag the long plank to the stump.', 'Stack two pebbles on it.', 'Knock over the pile.'], 'drag the long plank over to the stump, then stack two pebbles on top of the long plank, then knock over the pile'],
    [['1. push the medium plank across the gap'], 'push the medium plank across the gap'], [['carry four pebbles to the lantern', 'stack them on top of each other'], 'take four pebbles over to the lantern, then stack them on top of each other'],
    [['have a nap', 'look at the pond'], 'have a nap, then look at the pond'], [['put a pebble on the stump', 'throw the pebble into the pond'], 'put a pebble on top of the stump, then throw it into the pond'],
    [['take a rest', 'have a look at the lantern', 'take a sip of water'], 'sit down for a while, then look at the lantern, then drink from the pond'],
  ];
  const off = good.filter(([list, want]) => line(list) !== want).map(([list]) => line(list));
  check(!off.length, `what a model says in plain words becomes a plan${off.length ? `: not ${off.join('; ')}` : ''}`);
  const bad = [[], ['fly to the lantern'], ['throw a dragon into the pond'], ['take the stump to the pond'], ['stack the long plank on the lantern'], ['put a pebble on the lantern'], ['throw the glowing thing into the pond'], ['throw the long plank at the lantern'],
    ['push the short plank off the island', 'put a pebble on the short plank'], ['take the short plank out of the pond'], ['put it on the stump'], ['stack them in a circle'], ['pick up a pebble from the tree', 'put it on the stump']];
  const taken = bad.filter((list) => !line(list).startsWith('no: ')).map((list) => `${JSON.stringify(list)} as "${line(list)}"`);
  check(!taken.length, `and what can't be done is no plan, never another one${taken.length ? `: took ${taken.join('; ')}` : ''}`);
  const part = (...list) => { const { some } = Ask.read(b, list); return some && Plans.sayAll(b, some)[0]; };
  check(part('push the short plank off the island', 'sit by the tree', 'put a pebble on the short plank') === 'push the short plank off the island, then sit under the tree' && part('put an apple on the lantern', 'knock it over', 'sit by the lantern') === 'sit by the lantern' && ['What if I roll it into the pond?', 'I want to roll it into the pond.', 'Maybe I could try to roll it into the pond', "Next, I'd like to roll it into the pond!"].every((t) => Ask.bare(t) === 'roll it into the pond'),
    'a sentence of his own is something to do, and of an idea of his own he does what can be done');
  const before = Ask.read(b, ['put a pebble on the stump']).steps;
  check(line(['throw it into the pond'], before) === 'throw it into the pond' && line(['put another on top of it'], before) === 'put a pebble on top of it' && line(['push it into the pond'], Ask.read(b, ['drag the long plank to the stump']).steps) === 'push the long plank into the pond', '"it" can be what he did something with just before');
  const y = await island(5);
  idle(y);
  await soak(y);
  const about = (id) => Plans.suggestions(y.brain, id).map((s) => s.line).join(' | ');
  check(/drag the short plank out of the pond/.test(about('plank-short')) && !/into the pond/.test(about('plank-short')) && /push the long plank into the pond/.test(about('plank-long')) && /out of the pond/.test(about('pond')) && /out of the pond/.test(about('pebble-2')),
    `what's in the pond, people can have him get out, not push in (${about('plank-short')})`);
  const none = { ask: async () => ({ wish: '', can: 'only talk', steps: [] }) }, mine = (text) => Ask.plan(none, y.brain, text, { own: true }), done = await mine('What if I push the short plank into the pond, then put a pebble on the stump?'), nothing = await mine('What if I push the short plank into the pond?');
  check(done.steps && Plans.sayAll(y.brain, done.steps)[0] === 'put a pebble on top of the stump' && !nothing.steps, "and an idea of his own leaves out what's done already");

  // someone's words that code isn't sure of. The answers are what a model might say, one after another
  const says = async (text, answers) => {
    const asked = [], v = await island(6, { model: { name: 'script', ask: async (q) => { if (!q.shape?.properties?.can && !/translate/.test(q.system)) return { answer: null, secs: 0.5 }; asked.push(q); return { answer: answers.shift() ?? null, secs: 1 }; } } });
    idle(v);
    await run(v, 4);
    v.brain.seen = v.brain.home();
    const { idea, line: got } = await told(v, text);
    return { idea, line: got, asked };
  };
  const yes = (...steps) => ({ wish: '', can: 'just so', steps }), no = { wish: '', can: 'only talk', steps: [] };
  const hint = await says('that poor lantern looks so lonely', [yes('carry a pebble to the lantern', 'sit by the lantern')]);
  check(hint.line === 'take a pebble over to the lantern, then sit by the lantern' && hint.idea.state === 'doing' && hint.idea.means, 'the model can find what someone only hints at');
  const left = await says('make a wall of logs next to the tree', [yes('go to the tree'), yes('sit by the tree')]);
  check(!left.line && left.idea.state === 'thought' && left.asked.length === 2 && /you left out a plank/.test(left.asked[1].text), 'when it leaves out something they named it is asked once more, and after that he only thinks about it');
  const extra = await says('make a snowman out of pebbles', [yes('carry three pebbles to the stump', 'stack them on top of each other'), yes('stack three pebbles on top of each other')]), needs = await says('make a ramp for a pebble', [yes('drag the short plank to the stump', 'roll a pebble at the short plank'), no]);
  check(extra.line === 'stack three pebbles on top of each other' && /didn't say anything about the stump/.test(extra.asked[1].text) && /^drag the short plank over to the stump/.test(needs.line), "when it brings in a place they didn't name it is asked once more, and keeps it when it can't do without");
  const boat = await says('make a boat out of a log', [{ wish: 'a boat', can: 'no way', steps: [] }, { wish: 'a boat', can: 'something like it', steps: ['push a plank into the pond'] }]), dragon = await says('turn into a dragon', [{ wish: 'a dragon', can: 'no way', steps: [] }]);
  check(boat.line === 'push the short plank into the pond' && boat.asked[1].shape.properties.can.enum.length === 1 && !dragon.line && dragon.asked.length === 1, "when it can't make something of the things there just so, it's asked for something like it, and turning into a dragon is only a thought");
  const ring = await says('lay the pebbles around the stump in a big circle', [{ wish: 'a circle of pebbles', can: 'something like it', steps: ['carry six pebbles to the stump', 'put them down in a circle'] }]), friend = await says('the lantern wants a friend', [yes('put an apple on the lantern', 'sit by the lantern'), yes('put an apple on the lantern', 'sit by the lantern')]);
  check(ring.line === 'take six pebbles over to the stump' && friend.line === 'sit by the lantern for a while', "of what's only something like it, how things would lie doesn't matter, and what can be done of it is enough when all they named is in that");
  const korean = await says('통나무를 세상 끝까지 끌고 가', ['Drag the log to the end of the world.']);
  check(korean.line === 'drag the short plank to the edge of the island' && korean.asked.length === 1 && korean.idea.text === '통나무를 세상 끝까지 끌고 가', 'what someone says in Korean is put in English first, and then code reads it');
  const nothing2 = await says('I dreamed about you last night', [no]), silent = await says('a hat for the lantern', []), hat = await says('a hat for the lantern', [yes('put a pebble on top of the lantern'), yes('put a pebble on the lantern')]);
  check([nothing2, silent, hat].every((s) => !s.line && s.idea.state === 'thought') && !hat.idea.what, "and he only thinks about it when it's nothing to do, or can't be done, or when the model says nothing. He gives no reason that's only the model's");
  const look = await says('look how pretty the light falls on the stump', [no]), forbid = await says("please don't push the lantern over", [yes('push the lantern')]);
  check(!look.line && look.asked.length === 1 && !forbid.line && !forbid.asked.length, 'more than a look at the stump is not just a look at the stump, and what they tell him not to do he never does');

  // what he says himself is what he does
  const talk = (idea, next) => ({ name: 'script', ask: async (q) => ({ secs: 1, answer: /What if I/.test(q.text) && !q.shape ? idea : q.shape?.properties?.next ? { thought: '', next } : q.shape?.properties?.can ? no : null }) });
  const z = await island(12, { model: talk('What if I drag the short plank to the stump, stack two pebbles on it and knock them over?', 'nothing') });
  z.brain.freeUntil = Infinity;
  await run(z, 12 * MIN, () => { z.brain.freeUntil = Infinity; return z.brain.own.idea; });
  check(z.brain.own.idea?.line === 'drag the short plank over to the stump, then stack two pebbles on top of the short plank, then knock over the pile' && /^What if I drag/.test(z.brain.own.idea.text), `an idea of his own is just what he says ("${z.brain.own.idea?.text}")`);
  const v = await island(13, { model: talk(null, 'I want to throw it into the pond.') });
  idle(v);
  await run(v, 4);
  v.brain.seen = v.brain.home();
  const { th } = await told(v, 'put a pebble on the big rock');
  await run(v, 12 * MIN, () => { idle(v); return th.plan.steps[1]?.out; });
  const [one, two] = th.plan.steps;
  check(two?.led && two.out.ok && one.t.placed.at(-1) === two.t.thrown, `and what he wants to do next too, with the very same pebble (${Plans.result(v.brain, th).text})`);
}

// ---- what he comes up with ----
const ODD = /undefined|\bnull\b|NaN|\[object|\*(pebble|apple|ball|pile|clay|cord|blanket)|\bbigrock\b|\bclaybank\b|\b(plank|pebble|rock|apple|clay|cord|blanket)-\w/;   // code's own words don't belong in what he says or reads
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
  for (const [n, how, steps] of [[8, "can't be done", true], [9, "don't come", false]]) {
    const z = await island(n, { model: { name: 'no use', ask: async (q) => ({ answer: !steps ? null : q.shape?.properties?.next ? { thought: '', next: 'I want to fly to the moon.' } : q.shape?.properties?.can ? { wish: 'the moon', can: 'just so', steps: ['fly to the moon'] } : /What if I/.test(q.text) ? 'What if I fly to the moon?' : null, secs: 1 }) } });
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

  // what they name has fallen off the island: he keeps the idea until it's back
  for (const [text, id, line, ai] of [['put a pebble on the short plank', 'plank-short', 'put a pebble on top of the short plank'], ['throw the dark pebble into the pond', 'pebble-6', 'throw the dark pebble into the pond'], ['a hat for the short plank', 'plank-short', 'put a pebble on top of the short plank', ['put a pebble on the short plank']]]) {
    let asked = 0;
    const z = await island(41, { model: ai ? { name: 'script', ask: async (q) => ({ secs: 1, answer: q.shape?.properties?.can ? (asked++, { wish: '', can: 'just so', steps: ai }) : null }) } : null });
    const rests = () => { idle(z); return false; };
    idle(z);
    await run(z, 4);
    z.brain.seen = z.brain.home();
    z.world.lose(z.world.things.get(id), clock);
    const kept = z.brain.people.find(z.brain.people.suggest('Tester', { text }, clock).idea);
    await run(z, 90, () => rests() || kept.state !== 'waiting');
    await run(z, 5, rests);
    const first = `${kept.state}: ${kept.what}`, then = z.brain.people.onMenu(clock);
    await run(z, 26 * MIN, rests);
    const still = kept.state;
    await run(z, 12 * MIN, () => rests() || kept.state === 'heard');
    const now = z.brain.people.onMenu(clock)?.line, odd = z.lines.filter((l) => !SHAPES.some((re) => re.test(l)));
    check(/^later: the (short plank|dark pebble) fell off the island, and isn't back yet$/.test(first) && !then && still === 'later' && now === line && z.lines.some((l) => /thought of Tester's idea again, now that .* is back\. It sounds like/.test(l)) && !odd.length && (!ai || asked === 2),
      `what isn't back on the island yet he waits for, and then he thinks of it again ("${text}", ${first}; then ${now})${odd.length ? ` ${odd[0]}` : ''}`);
  }
  // and an idea of his own that he tries first isn't a no
  const w = await island(42);
  idle(w);
  await run(w, 4);
  w.brain.seen = w.brain.home();
  const his = w.brain.people.find(w.brain.people.suggest('Tester', { text: 'throw a pebble into the pond' }, clock).idea);
  await run(w, 90, () => his.state === 'heard');
  const pass = (c) => { w.brain.people.chose({ kind: 'menu', menu: [w.brain.people.onMenu(clock), c] }, c, ''); return his.state; }, mine = pass({ own: true, line: 'x' });
  check(mine === 'later' && pass({ line: 'sit by the pond for a while' }) === 'no', 'when he tries an idea of his own first, theirs is still there afterwards');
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

for (const [name, part] of Object.entries({ read, do: does, crafts, nothing, piles, model, own, came, save })) if (!only || only === name) await part();
console.log(`\n${failures ? `${failures} failed` : 'all passed'} (${((performance.now() - t0) / 1000).toFixed(0)} s)`);
process.exit(failures ? 1 : 0);
