// What things are called, in chat-log.txt, in Hornet's facts and on the page: "the long plank", "a pebble". A thing with
// "a" or "an" is like any other of its kind, and Hornet can't tell it from them once it has lost track of it.

export const NAMES = {
  'plank-short': 'the short plank',
  'plank-medium': 'the medium plank',
  'plank-long': 'the long plank',
  hornet: 'Hornet',
  tree: 'the tree',
  stump: 'the stump',
  lantern: 'the lantern',
  bigrock: 'the big rock',
  pond: 'the pond',
  claybank: 'the clay bank',
  seed: 'the glowing thing',
  island: 'the island',
  ground: 'the ground',
  ledge: 'the ledge',
  // somewhere to go, or to take a thing (server/hands.js)
  edge: 'the edge of the island',
  over: 'the edge of the island',
  gap: 'the edge that faces the ledge',
  across: 'the other side of the gap',
  middle: 'the middle of the island',
  bank: 'the side of the pond',
  ashore: 'the side of the pond',
};
const KIND_NAMES = { cord: 'a cord', blanket: 'a blanket', apple: 'an apple', rock: 'a rock', pebble: 'a pebble', plank: 'a plank', book: 'a book', shell: 'a shell', ball: 'a ball', gift: 'a gift', note: 'a note' };

// clay goes by what it looks like now (clay.js), and a plank that broke isn't the long plank any more
const CLAY = { lump: 'a lump of clay', ball: 'a ball of clay', flat: 'a flat cake of clay', tall: 'a tall piece of clay', bowl: 'a clay bowl', piece: 'a piece of broken clay' };

export function nameOf(thing) {
  if (thing.kind === 'clay' && thing.id !== 'claybank') return CLAY[thing.props?.form] || CLAY.lump;
  if (thing.kind === 'plank' && thing.props?.broken) return NAMES[thing.props.of] ? `a piece of ${NAMES[thing.props.of]}` : 'a broken plank';
  return NAMES[thing.id] || KIND_NAMES[thing.kind] || `a ${thing.kind}`;
}

// "a pebble" once it's clear which one: "the pebble"
export const the = (name) => name.replace(/^an? /, 'the ');

// and more than one of them: "pebbles", "lumps of clay"
export function several(name) {
  const [, one, of = ''] = name.replace(/^an? /, '').match(/^(.*?)((?: full)? of .*)?$/);
  return `${one}${/(ch|sh)$/.test(one) ? 'es' : 's'}${of}`;
}
