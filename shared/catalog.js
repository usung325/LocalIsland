// What people can leave on the island, and what about a thing can be changed (god mode). The page makes its buttons from
// this, and the island on the mini checks everything a page asks for against it.

import { KINDS } from './island.js';
import { freshLump, readyMade } from './clay.js';

// the things there are to put down. what: how a page asks for one, when its kind doesn't say it. inside: it goes in a gift
export const CATALOG = [
  { kind: 'shell', inside: true },
  { kind: 'ball', inside: true },
  { kind: 'apple', inside: true },
  { kind: 'pebble', inside: true },
  { kind: 'rock' },
  { kind: 'plank', props: { length: 1.4 } },
  { kind: 'blanket', inside: true, props: { stripes: 'red' } },
  { kind: 'cord', inside: true },
  { what: 'lump', kind: 'clay', props: freshLump(11) },   // soft, for him to make something of
  { what: 'bowl', kind: 'clay', props: readyMade('bowl', 5) },
].map((c) => ({ what: c.kind, ...c }));
export const catalog = (what) => CATALOG.find((c) => c.what === what) || null;

export const LIMITS = {
  added: 12,     // things people have left that are still on the island, gifts and notes too
  note: 300,     // letters in a note
  idea: 160,     // and in a suggestion
  edge: 0.93,    // how far out on the island something can go (its edge is 1)
};

// what a thing is like, in words, and what each word does to it. usual: as its kind is (server/world.js).
//   weight: how many times as heavy as usual. A light rock floats, and a heavy plank sinks
//   bounce: how much of its speed it keeps when it lands
//   grip:   how hard it is to slide
export const PROPS = {
  weight: { cork: 0.15, light: 0.35, usual: 1, heavy: 2.5, lead: 6 },
  bounce: { usual: null, bouncy: 0.6, 'very bouncy': 0.85 },
  grip: { ice: 0.03, usual: null, sticky: 2.5 },
};
export const SAYS = {   // the same, in a sentence: "Yoo Sung made the long plank as light as cork"
  weight: { cork: 'as light as cork', light: 'light', usual: 'its usual weight', heavy: 'heavy', lead: 'as heavy as lead' },
  bounce: { usual: 'no bouncier than usual', bouncy: 'bouncy', 'very bouncy': 'very bouncy' },
  grip: { ice: 'as slippery as ice', usual: 'no more slippery than usual', sticky: 'sticky' },
};
// how long a plank someone added can be, in m. The three that were always here keep their length: it's in their names
export const LENGTHS = [0.6, 1, 1.4, 1.9, 2.5, 3.2];
// and what colour a blanket's wide stripes can be
export const WOOL = ['red', 'blue', 'pink'];

export const has = (props, name) => (Object.hasOwn(PROPS[name], props?.[name]) ? props[name] : 'usual');
export const density = (rec) => (KINDS[rec.kind].density || 1) * PROPS.weight[has(rec.props, 'weight')];

// which of these a thing can have changed. Not for what it opens, reads or shapes, and not for what bends
export const changes = (kind) => ['plank', 'rock', 'pebble', 'apple', 'shell', 'ball'].includes(kind);
