// Plain words for things and places, for the log ("the long plank came to rest by the pond"). Hornet's
// own perception (milestone 3) will grow from these.

import * as I from '../shared/island.js';

const NAMES = {
  'plank-short': 'the short plank',
  'plank-medium': 'the medium plank',
  'plank-long': 'the long plank',
  hornet: 'Hornet',
  tree: 'the tree',
  stump: 'the stump',
  lantern: 'the lantern',
  bigrock: 'the big rock',
  ground: 'the ground',
  ledge: 'the ledge',
};
const KIND_NAMES = { apple: 'an apple', rock: 'a rock', pebble: 'a pebble', plank: 'a plank', book: 'a book' };

export function nameOf(thing) {
  return NAMES[thing.id] || KIND_NAMES[thing.kind] || `a ${thing.kind}`;
}

const things = I.startingThings();
const at = (id) => things.find((t) => t.id === id);
const LANDMARKS = [
  { words: 'under the tree', x: I.TREE.x, z: I.TREE.z, r: 1.9 },
  { words: 'by the stump', ...pick(at('stump')), r: 1.0 },
  { words: 'by the lantern', ...pick(at('lantern')), r: 0.8 },
  { words: 'by the big rock', ...pick(at('bigrock')), r: 1.2 },
];
function pick(t) { return { x: t.x, z: t.z }; }

export function placeName(x, y, z) {
  const land = I.landAt(x, z);
  if (!land) return 'past the edge';
  if (land === I.LEDGE) return 'on the ledge';
  const toPond = Math.hypot(x - I.POND.x, z - I.POND.z);
  if (toPond < I.POND.r && y < I.POND.level + 0.25) return 'in the pond';
  if (toPond < I.POND.r + 0.5) return 'by the pond';
  let best = null, bestD = Infinity;
  for (const l of LANDMARKS) {
    const d = Math.hypot(x - l.x, z - l.z) / l.r;
    if (d < 1 && d < bestD) { best = l; bestD = d; }
  }
  if (best) return best.words;
  if (I.landEdge(I.MAIN, x, z) > 0.86) return 'near the edge';
  if (I.pathDistance(x, z) < I.PATH_WIDTH) return 'on the path';
  return 'in the grass';
}
