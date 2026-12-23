// How the close-up looks at each thing, and at each of its written details (shared/details.js), so tapping a line shows
// the very thing it says. When you add a detail there, add a look for it here; without one it shows the whole thing.
//
//   at:    the middle of the view, in metres from the thing (a still thing's foot, or the middle of one that moves)
//   from:  [x, z], the side it's seen from. Without one, a detail is seen from outside, looking at the thing, and a whole
//          thing from wherever the camera is now
//   pitch: how far from above, in radians: 0 is level, 1.5 straight down
//   size:  how many metres fit across the view's shorter side
//   turns: at and from go by the thing's own axes, so they turn with it (a plank's end is its end, wherever it lies)
//   long:  a plank: seen from its long side, with all of its length in view
//   facing: a side of the thing, in its own axes, that should be seen, wherever that is now. both: or the opposite one,
//          when that's the one that isn't underneath
//   fits:  for what has no size of its own (clay, a blanket): how many times as wide as it is fits across the view's shorter side
//   lies:  a cord: all of it, from its long side
//   on:    for what bends: places on it, as if it lay flat ([m across, m along] from its middle), and the one that's seen best is
//          looked at, from the side it faces
//   'torn': the end of a plank, or the sides of a piece of clay, where it broke
//   hanging: when apples hang on the tree, the biggest one is in the middle of the view instead, and this is its size

import * as I from '../shared/island.js';
import { STAR } from './gifts.js';
import { PATCH } from './cloth.js';

const seed = I.startingThings().find((t) => t.id === 'seed');
const end = I.PATH[I.PATH.length - 1];   // where the worn path stops, at the edge facing the glowing thing
const toEnd = [end[0] - seed.x, end[1] - seed.z], P = I.POND.r;
const water = [I.POND.x - I.CLAY.x, I.POND.z - I.CLAY.z];   // the clay bank is seen from over the water
const W = I.KINDS.blanket.wide / 2, C = I.KINDS.cord.long / 2;

export const WHOLE = {
  tree: { at: [0, 1.55, 0], pitch: 0.42, size: 3.9 },
  stump: { at: [0, 0.2, 0], pitch: 0.72, size: 1.15 },
  lantern: { at: [0.12, 0.68, 0], pitch: 0.3, size: 1.65 },
  bigrock: { at: [0, 0.2, 0], pitch: 0.5, size: 1.5 },
  pond: { at: [0, 0, 0], pitch: 0.75, size: 2.9 },
  seed: { at: [0, 0, 0], pitch: 0.4, size: 1.1 },
  island: { at: [0, 0.2, 0], pitch: 0.58, size: 3 },
  plank: { at: [0, 0, 0], pitch: 0.7, long: true },
  rock: { at: [0, 0, 0], pitch: 0.55, size: 0.85 },
  pebble: { at: [0, 0, 0], pitch: 0.55, size: 0.36 },
  apple: { at: [0, 0.02, 0], pitch: 0.4, size: 0.42 },
  book: { at: [0, 0, 0], pitch: 0.85, size: 0.5 },
  shell: { at: [0, 0, 0], pitch: 0.95, size: 0.32 },
  ball: { at: [0, 0, 0], pitch: 0.5, size: 0.36 },
  gift: { at: [0, 0.03, 0], pitch: 0.62, size: 0.48 },
  note: { at: [0, 0, 0], pitch: 1.0, size: 0.3 },
  clay: { at: [0, 0, 0], pitch: 0.55, fits: 1.75, turns: true },
  claybank: { at: [0, 0, 0], from: water, pitch: 0.75, size: 1.5 },
  cord: { at: [0, 0.02, 0], pitch: 0.95, size: 0.42, lies: true },   // (or as big as that when it's tied round something)
  blanket: { at: [0, 0, 0], pitch: 0.75, fits: 1.1 },
  hornet: { at: [0, 0.5, 0], pitch: 0.3, size: 1.5 },
};

export const LOOKS = {
  'tree.earth': { at: [0, 0.1, 0], pitch: 0.6, size: 1.9 },
  'tree.bark': { at: [0, 0.75, 0.2], from: [0, 1], pitch: 0.1, size: 0.75 },
  'tree.roots': { at: [0, 0.05, 0.1], from: [0.3, 1], pitch: 0.6, size: 1.5 },
  'tree.mushrooms': { at: [0.05, 0.02, 0.5], from: [0.1, 1], pitch: 0.55, size: 0.95 },
  'tree.lights': { at: [0, 1.2, 0], pitch: 0.3, size: 4.4 },
  'tree.leaves': { at: [0.5, 2.1, 0.9], from: [0.5, 1], pitch: 0.3, size: 1.3 },
  'tree.apples': { at: [0, 1.75, 0], pitch: 0.08, size: 2.6, hanging: 1.5 },
  'stump.rings': { at: [0.215, I.KINDS.stump.height, 0], from: [0, 1], pitch: 1.5, size: 0.4 },
  'stump.fungus': { at: [-0.29, 0.13, 0.4], pitch: 0.35, size: 0.42 },
  'stump.mushrooms': { at: [-0.6, 0.04, 0.3], from: [0.2, 1], pitch: 0.5, size: 0.4 },
  'stump.rim': { at: [0, I.KINDS.stump.height, 0], pitch: 1.05, size: 1.0 },
  'stump.roots': { at: [0, 0.03, 0], from: [0.4, 1], pitch: 0.6, size: 1.5 },
  'lantern.roof': { at: [0.3, 1.2, 0], from: [0.5, 1], pitch: 0.5, size: 0.36 },
  'lantern.arm': { at: [0.17, 1.24, 0], from: [0, 1], pitch: 0.12, size: 0.6 },
  'lantern.foot': { at: [0, 0.07, 0], from: [0.2, 1], pitch: 0.45, size: 0.5 },
  'lantern.flicker': { at: [0.3, 1.13, 0], from: [0.35, 1], pitch: 0.15, size: 0.5 },
  'lantern.circle': { at: [0.2, 0, 0], pitch: 1.0, size: 3.6 },
  'bigrock.moss': { at: [0, 0.42, 0], pitch: 1.0, size: 1.1 },
  'bigrock.sides': { at: [0, 0.2, 0], pitch: 0.18, size: 1.2 },
  'bigrock.deep': { at: [0, 0.02, 0.35], from: [0.2, 1], pitch: 0.3, size: 0.9 },
  'bigrock.rise': { at: [0, 0.1, 0], from: [1, 0.3], pitch: 0.12, size: 2.8 },
  'pond.flower': { at: [0.42 * P, 0.03, -0.28 * P], from: [0.3, 1], pitch: 0.7, size: 0.42 },
  'pond.pads': { at: [-0.02, 0, 0.35], pitch: 1.15, size: 2.3 },
  'pond.reeds': { at: [Math.cos(2.4) * P * 0.97, 0.3, Math.sin(2.4) * P * 0.97], from: [0.4, 1], pitch: 0.3, size: 1.2 },
  'pond.stones': { at: [0, 0, 0], pitch: 1.25, size: 3.7 },
  'pond.lights': { at: [0, 0.5, 0], pitch: 0.35, size: 3 },
  'pond.glints': { at: [0.1, 0, 0.1], pitch: 0.6, size: 1.6 },
  'pond.rings': { at: [0, 0, 0], pitch: 0.9, size: 2.6 },
  'pond.level': { at: [0, 0, 0], pitch: 0.28, size: 3 },
  'seed.shape': { at: [0, 0, 0], pitch: 0.2, size: 0.42 },
  'seed.breath': { at: [0, 0, 0], pitch: 0.25, size: 0.6 },
  'seed.motes': { at: [0, 0.03, 0], pitch: 0.3, size: 0.8 },
  'seed.ledge': { at: [0, -0.2, 0], pitch: 0.85, size: 2.9 },
  'seed.path': { at: [toEnd[0] + 0.4, -0.2, toEnd[1]], from: [1, 0.35], pitch: 0.6, size: 2.6 },
  'seed.gap': { at: [toEnd[0] / 2, -0.4, toEnd[1] / 2], from: [0.2, 1], pitch: 0.55, size: 4.2 },
  'plank.length': { at: [0, 0, 0], pitch: 1.0, long: true },
  'plank.nails': { at: ['end', 0.03, 0], from: [0.25, 1], pitch: 1.05, size: 0.42, turns: true },
  'plank.lines': { at: [0.15, 0.03, 0], from: [0, 1], pitch: 1.2, size: 0.42, turns: true },
  'plank.match': { at: [0, 0, 0], pitch: 0.8, long: true },
  'plank.splinters': { at: ['torn', 0, 0], from: [0.45, 1], pitch: 0.75, size: 0.44, turns: true },
  'rock.corner': { at: [0, 0, 0], pitch: 0.35, size: 0.7 },
  'rock.round': { at: [0, 0, 0], pitch: 0.35, size: 0.7 },
  'rock.bare': { at: [0, 0.05, 0], pitch: 0.9, size: 0.75 },
  'pebble.pale': { at: [0, 0, 0], pitch: 0.7, size: 0.28 },
  'pebble.flat': { at: [0, 0, 0], pitch: 0.1, size: 0.28 },
  'pebble.faces': { at: [0, 0, 0], pitch: 0.8, size: 0.26 },
  'pebble.dark': { at: [0, 0, 0], pitch: 0.6, size: 0.4 },
  'apple.leaf': { at: [0.02, 0.1, 0], from: [0.3, 1], pitch: 0.55, size: 0.24, turns: true },
  'apple.shine': { at: [0, 0, 0], facing: [-0.45, 0.6, 0.55], size: 0.3 },
  'shell.spiral': { at: [0, 0, 0], facing: [0.2, 1, 0.12], size: 0.23 },
  'shell.pink': { at: [0, 0, 0], facing: [0.9, 0.45, -0.3], size: 0.21 },
  'shell.lines': { at: [0, 0, 0], facing: [-0.45, 0.8, 0.5], size: 0.13 },
  'ball.stripes': { at: [0, 0, 0], facing: [0.25, 1, 0.2], both: true, size: 0.28 },
  'ball.star': { at: [0, 0, 0], facing: STAR, size: 0.26 },
  'claybank.bank': { at: [0, -0.02, 0], from: water, pitch: 0.95, size: 1.0 },
  'clay.shine': { at: [0, 0, 0], pitch: 0.75, fits: 1.2, turns: true },
  'clay.cracks': { at: [0, 0, 0], pitch: 0.45, fits: 0.8, turns: true },
  'clay.hollow': { at: [0, 0, 0], facing: [0.3, 1, 0.35], fits: 1.25, turns: true },
  'clay.rough': { at: [0, 0, 0], facing: 'torn', fits: 1.2, turns: true },
  'cord.twist': { at: [0, 0.02, 0], pitch: 0.95, size: 0.17, on: [[0]] },
  'cord.knots': { at: [0, 0, 0], pitch: 0.95, size: 0.17, on: [[C - 0.07], [0.07 - C]] },
  'cord.tips': { at: [0, 0, 0], pitch: 0.95, size: 0.14, on: [[C - 0.02], [0.02 - C]] },
  'blanket.stripes': { at: [0, 0, 0], size: 0.42, on: [[0, W - 0.17], [0, 0.17 - W]] },
  'blanket.patch': { at: [0, 0, 0], size: 0.3, on: [[PATCH[0], PATCH[1]]] },
  'blanket.fringe': { at: [0, 0, 0], size: 0.26, on: [[0, W - 0.005], [0, 0.005 - W]] },
  'blanket.threads': { at: [0, 0, 0], size: 0.15, on: [[-0.12, 0.05]] },
};

// what the island's own details are about. They're nowhere near each other, so each has a place of its own: the first
// flower, bush and floating rock that build.js put there (plan)
export function islandLooks(plan) {
  const at = (p, up = 0) => [p.x - I.MAIN.x, p.y + up, p.z - I.MAIN.z];
  const [flower] = plan.flowers, bush = plan.bushes[2], rock = plan.rubble[3];
  return {
    'island.flowers': { at: at(flower), pitch: 0.7, size: 0.24 },
    'island.bushes': { at: at(bush, 0.2), pitch: 0.4, size: 1.2 },
    'island.path': { at: [3.6, -0.1, -0.6], from: [0.2, 1], pitch: 0.85, size: 5 },
    'island.rubble': { at: at(rock), from: [rock.z, -rock.x], pitch: 0.3, size: 1.1 },   // from the side, with the sky behind it
    'island.clouds': { at: [0, -5, 0], pitch: 0.5, size: 30 },
    'island.vines': { at: [-1.5, -1.4, 7.2], from: [-0.2, 1], pitch: 0.22, size: 2.6 },
  };
}
