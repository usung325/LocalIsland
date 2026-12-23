// What there is to find out about each thing on the island by looking closely. Every line here is something
// the drawing really shows (page/build.js), so when Hornet finds it, you can go and see it too. Hornet finds
// them one at a time, over days (brain/finds.js). What it finds goes in its facts, and it has hunches about it.
//
// Yoo Sung: change, add or take out any line, then restart the island. Keep each one short and plain: what
// you'd see up close, with nothing in front ("a rim of dark bark..."). For the pebbles, rocks and apples, say it
// about the one you're looking at ("it's darker than all the others"). They deepen a mystery, and never answer
// it. The word before the colon is the line's name in Hornet's save: keep it when you reword a line, and give
// a new line a new one. {rings}, {length} and {gap} are filled in from the numbers the drawing uses.

import * as I from './island.js';

export const DETAILS = {
  tree: {
    earth: 'a ring of bare earth around the trunk, where no grass grows',
    bark: 'dark grooves running all the way up its bark',
    roots: 'roots that go into the ground a little way out from the trunk',
    mushrooms: 'tiny red mushrooms with white spots at its foot, three on one side and two on the other',
    lights: 'little yellow lights that drift around it and blink',
    leaves: 'leaves that shiver a little even when the air is still',
    apples: 'apples that always grow back in the same few places',
  },
  stump: {
    rings: '{rings} rings on its flat top, if you count every one',
    fungus: 'two pale shelves of fungus on its side, one just above the other',
    mushrooms: 'two little red mushrooms down by its roots',
    rim: 'a rim of dark bark all around the top',
    roots: 'thick roots that still hold on to the ground',
  },
  lantern: {
    arm: 'a thin arm out to one side, and the light hangs from it',
    foot: 'a round foot of grey stone',
    roof: 'a tiny roof over the light, made of four steps, each smaller than the one below',   // from afar its glow hides it: see the close-up
    flicker: 'a light that flickers, and never goes out',
    circle: 'a circle of warm light on the grass around it',
  },
  bigrock: {
    moss: 'soft moss on top, and none on its sides',
    sides: 'flat sides, as if something cut it a long time ago',
    deep: "it goes down into the ground, and there's no telling how far",
    rise: 'it sits on a small rise, a little higher than the grass around it',
  },
  pond: {
    flower: 'a tiny flower on one lily pad, white and pink with a yellow middle',
    pads: 'three lily pads that never drift away',
    reeds: 'reeds along one side, a few with brown tips',
    stones: 'small grey stones all the way around the water',
    lights: 'little yellow lights that drift over the water and blink',
    glints: 'glints of light on the water that come and go',
    rings: 'two rings spreading out from where a drop lands, one inside the other',
    level: 'the water never gets any higher, however many drops fall in',
  },
  seed: {   // the glowing thing on the ledge, seen from the edge across the gap
    shape: "it's small and round, a little taller than it is wide",
    breath: 'its light grows and fades, slowly, like breathing',
    motes: 'tiny lights that circle around it',
    ledge: "there's grass over there too, with bare stone showing through",
    path: 'the worn path runs right up to the edge here, facing it, and stops',
    gap: 'the gap in between is about {gap} wide',
  },
  plank: {   // each plank has its own: it can find the nails on all three
    length: "it's about {length} long, end to end",
    nails: 'two little nails at each end, holding nothing',
    lines: 'wavy lines in the wood, running all the way along it',
    match: 'the same nails, and just the same width, as the other planks',
    splinters: 'pale splinters at the broken end, some long and some short',   // only once it broke
  },
  rock: {
    corner: 'it has flat sides that meet in a sharp corner',
    round: "it's round all over, with no sharp corners",
    bare: 'no moss on it at all, not like the big rock',
  },
  pebble: {
    dark: "it's darker than all the others",
    pale: 'it has a pale side that catches the light',
    flat: "it's a little flat, not quite round",
    faces: 'small flat faces all over it, each a different grey',
  },
  apple: {
    leaf: 'a tiny green leaf still on its stem',
    shine: 'a shiny spot on one side',
  },
  shell: {   // shells and balls are only here when someone leaves one
    spiral: 'a spiral that turns five times, smaller and smaller',
    pink: "it's pink inside, and very smooth",
    lines: 'thin brown lines that follow the spiral all the way in',
  },
  ball: {
    stripes: 'two white stripes that go all the way around it, and cross on top',
    star: 'a small yellow star on one side',
  },
  // for clay and cords, leave out "it": what he finds on one goes for all of them ("a lump of clay", "a clay bowl")
  clay: {
    bank: 'a bare brown patch by the water, where the clay comes from',
    shine: 'a dark, wet shine that goes away as the clay dries',
    cracks: 'fine cracks all over, where the clay dried',
    hollow: 'a round hollow in the middle, big enough for a pebble or two',
    rough: 'rough, pale edges where the clay broke',
  },
  cord: {
    twist: 'three reeds twisted round each other, all the way along',
    knots: 'a small knot near each end, to keep the reeds together',
    tips: 'loose reed tips beyond the knots, like two tiny brooms',
  },
  blanket: {   // only here when someone leaves one
    stripes: 'two stripes at each end, a wide one and a thin one',
    patch: 'a square patch near one corner, sewn on with big stitches',
    fringe: 'a fringe along two of its sides',
    threads: 'threads that go over and under each other, all the way across',
  },
  island: {   // found by wandering about
    flowers: 'tiny flowers here and there in the grass, some pink and some white',
    bushes: 'round bushes near the edge, with a few red berries on them',
    path: 'a worn path that goes from the stump, past the pond, all the way to the edge',
    rubble: 'small rocks floating in the air beside the island, with grass on top',
    clouds: 'clouds far below, drifting slowly',
    vines: 'roots and vines hanging down over the edge',
  },
};

// the ones that only one of its kind has: that's the one to look at (its shape and shade come from its id)
export const ONLY = { 'rock.corner': 'rock-1', 'rock.round': 'rock-2', 'pebble.dark': 'pebble-6', 'pebble.pale': 'pebble-3', 'clay.bank': 'claybank' };

// and the ones that show only while a thing is like that. t: what the island knows about it
export const WHILE = {
  'clay.shine': (t) => t.props?.wet === 2, 'clay.cracks': (t) => t.props?.wet === 0, 'clay.hollow': (t) => t.props?.form === 'bowl', 'clay.rough': (t) => t.props?.form === 'piece',
  'cord.knots': (t) => t.state !== 'tied', 'cord.tips': (t) => t.state !== 'tied',
  'plank.nails': (t) => !t.props?.broken, 'plank.splinters': (t) => !!t.props?.broken,
};

// what it may come to wonder about, once it has found out a little about a thing. Nobody ever tells it the
// answer: the pond's and the glowing thing's it never stops wondering about
export const WONDERS = {
  tree: 'how the apples know when to grow back',
  stump: 'who cut down the tree that was here',
  lantern: 'who lit the lantern',
  bigrock: 'how far down the big rock goes',
  pond: 'where the drops come from',
  seed: 'what is glowing across the gap',
  plank: 'what the planks were for',
  clay: 'whether clay remembers the shapes it has been',
  cord: 'how much one cord can hold',
  blanket: 'who sewed the patch on the blanket',
  island: 'who walked here before, to wear down the path',
};
export const MYSTERIES = new Set(['pond', 'seed']);

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen',
  'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = [, , 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
export function inWords(n) {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '');
  return String(n);
}

// lengths in Hornets, the only measure it has: it's about 1 tall
const hornets = (m) => { const n = Math.max(1, Math.round(m / I.KINDS.hornet.height)); return `${inWords(n)} Hornet${n === 1 ? '' : 's'}`; };
const stump = I.startingThings().find((t) => t.id === 'stump');

// a detail in words, with its numbers filled in. kind: tree, plank...; props: the thing's own (a plank's length)
export function detailText(kind, key, props = {}) {
  const text = DETAILS[kind]?.[key];
  if (!text) return null;   // a line that was taken out: what it found stays in its save, unused
  return text.replace('{rings}', inWords(stump.props.rings)).replace('{length}', hornets(props.length || 1)).replace('{gap}', hornets(I.LEDGE.gap));
}
