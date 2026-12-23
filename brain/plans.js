// Plans: what Hornet sets out to do when it isn't one of its usual things (threads.js). Drag the long plank to the edge,
// stack four pebbles on the stump and knock them over, throw a pebble at the glowing thing. A plan is a list of steps
// built from the words below: what to do, with what, where, and how many. Someone's idea becomes one (meant.js), and
// Hornet makes up its own (own.js). So there are more plans than anyone wrote down.
//
// A step isn't one move. It goes on until it's done, or until it clearly won't work: a plank is dragged, let go of, walked
// around and pushed, and a pebble that rolls off is picked up and tried again. Code only says what a step takes next.
// Its body does it, and physics says how it went.
//
// { do, it, to, n }. it and to are a thing's or a place's id, or '*pebble' for any pebble. to can also be somewhere to go
// (server/hands.js): edge, over, gap, across, ledge, middle, and here, bank (beside the pond). as: { it, to } are the words
// "it" or "them", for the very things the steps before used ("put a pebble on the stump, then throw it into the pond").
// The steps that make, join, break and pour are in crafts.js. Those can have a form, too: what the clay is to be.

import * as Hands from '../server/hands.js';
import * as Crafts from './crafts.js';
import { called } from './perceive.js';
import { ofTopic, topicOf } from './finds.js';
import * as I from '../shared/island.js';
import { SMALL, BIG, SOFT } from '../shared/island.js';
import { nameOf, the } from '../server/places.js';
import { several } from '../shared/names.js';

export const LIMITS = { steps: 8, moves: 40, mins: 20, high: 6 };   // in one plan: steps, moves of its body, minutes, and things on top of each other
const KEEP_BACK = 3;        // by itself it only throws things over the gap while there are this many of them on its side: it can't get them back, and the wind takes hours. (New apples grow. And when someone asks for it, it does)
const FIXED = new Set(['tree', 'stump', 'lantern', 'bigrock']);
const PLACES = new Set([...FIXED, 'pond', 'seed']);
const TOPS = new Set(['stump', 'bigrock']);                      // places something can stand on
export const SOMEWHERE = new Set(['edge', 'over', 'gap', 'across', 'ledge', 'middle', 'here', 'bank', 'ashore']);
const FAR_OFF = new Set(['ledge', 'across', 'seed']);
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const TIMES = ['', '', 'twice', 'three times', 'four times', 'five times', 'six times'];
export const many = (n) => COUNT[n] || String(n);

// ---- names ----
// any of a kind: "a pebble". Clay has names for what it looks like, and any of it is "a piece of clay"
const anyOf = (kind) => (kind === 'clay' ? 'a piece of clay' : nameOf({ id: '', kind })), noun = (kind) => anyOf(kind).replace(/^an? /, ''), nouns = (kind) => several(anyOf(kind));
export const kindOf = (b, ref) => (!ref ? null : ref[0] === '*' ? ref.slice(1) : b.world.things.get(ref)?.kind || null);
export const isSmall = (b, ref) => SMALL.has(kindOf(b, ref)) || SOFT.has(kindOf(b, ref)) || kindOf(b, ref) === 'book';   // what he can hold
export const isBig = (b, ref) => BIG.has(kindOf(b, ref));

// the pile a small thing is in, from the bottom (only itself, when it's alone), and what that stands on: "on the stump", or
// nothing on the ground
const pileWith = (b, ref) => { const rec = b.world.things.get(ref); return rec?.state === 'loose' && SMALL.has(rec.kind) && b.world.bodies.has(ref) ? Hands.pileOf(b.world, ref) : null; };
const placeOn = (b, [low]) => { const { on } = Hands.pileUnder(b.world, low); return on && on !== 'ground' && on !== 'ledge' ? `on ${the(nameOf(b.world.things.get(on) || { id: on, kind: on }))}` : ''; };

const onlyOne = (b, kind, own = null) => { let n = 0; for (const t of b.world.things.values()) if (t.kind === kind && (!own || nameOf(t) === own)) n++; return n === 1; };   // own: that's called that

// what a thing or a place is called: "a pebble", "the pebble by the pond", "the long plank". after: something just named, so
// a second pebble is "another pebble"
export function name(b, ref, after = null) {
  if (!ref) return '';
  if (ref === 'seed') return 'the glowing thing';
  if (ref === 'grass') return 'the grass';
  if (ref === '*pile') return 'the pile';
  const kind = kindOf(b, ref), again = after && kind && kindOf(b, after) === kind && !/^plank-/.test(ref);
  if (ref[0] === '*') return anyOf(kind).replace(/^an? /, (a) => (again ? 'another ' : onlyOne(b, kind) ? 'the ' : a));
  const rec = b.world.things.get(ref), pile = pileWith(b, ref), on = pile && placeOn(b, pile);
  if (pile?.length > 1) return `the ${pile[pile.length - 1] === ref ? 'top' : pile[0] === ref ? 'bottom' : 'middle'} ${noun(kind)} ${on || 'of the pile'}`;
  if (on) return `${kind === 'clay' ? the(nameOf(rec)) : `the ${kind}`} ${on}`;
  const own = !rec ? nameOf({ id: ref, kind: ref }) : (SOFT.has(kind) && onlyOne(b, kind)) || (kind === 'clay' && onlyOne(b, kind, nameOf(rec))) ? the(nameOf(rec)) : called(rec, b.seen[ref]?.where);
  return again && after !== ref && after[0] !== '*' && own === name(b, after) ? `the other ${(rec ? nameOf(rec) : own).replace(/^(?:the|an?) /, '')}` : own;   // both pieces of a plank, in the grass
}

const TO = { edge: 'to the edge of the island', gap: 'to the edge that faces the ledge', over: 'off the island', across: 'across the gap', ledge: 'over to the ledge',
  middle: 'to the middle of the island', pond: 'into the pond', bank: 'to the side of the pond', ashore: 'out of the pond' };
const AT = { ...TO, middle: 'towards the middle of the island', edge: 'off the island', gap: 'off the island' };   // for what's thrown or rolled
const VERB = {   // to do it, doing it, did it
  take: ['take', 'taking', 'took'], drag: ['drag', 'dragging', 'dragged'], push: ['push', 'pushing', 'pushed'], pull: ['pull', 'pulling', 'pulled'], throw: ['throw', 'throwing', 'threw'],
  roll: ['roll', 'rolling', 'rolled'], stack: ['stack', 'stacking', 'stacked'], put: ['put', 'putting', 'put'], topple: ['knock over', 'knocking over', 'knocked over'],
  pickup: ['pick up', 'picking up', 'picked up'], putdown: ['put down', 'putting down', 'put down'], look: ['look at', 'looking at', 'looked at'], touch: ['touch', 'touching', 'touched'],
  go: ['go', 'going', 'went'], sit: ['sit', 'sitting', 'sat'], wait: ['stand still for a while', 'standing still', 'stood still for a while'], drink: ['drink from the pond', 'drinking from the pond', 'drank from the pond'],
  sleep: ['have a nap', 'having a nap', 'had a nap'], eat: ['have something to eat', 'having something to eat', 'had something to eat'], shake: ['shake the tree', 'shaking the tree', 'shook the tree'],
  wander: ['wander around', 'wandering around', 'wandered around'], ...Crafts.VERB,
};
export const DOES = Object.keys(VERB).filter((v) => !['put', 'drag', 'water', 'break'].includes(v));   // everything a step can do

// a step in words: [to do it, doing it, did it]
export function say(b, s) {
  const it = s.as?.it || (s.to === 'pond' ? name(b, s.it).replace(/ in the pond$/, '') : name(b, s.it)), n = s.n || 1, kind = kindOf(b, s.it), some = n > 1 && s.it?.[0] === '*' && !s.as?.it ? `${many(n)} ${nouns(kind)}` : it, goal = s.as?.to || name(b, s.to, s.it);
  const words = (verb, rest = '') => VERB[verb].map((v) => `${v} ${rest}`.trim());
  const to = s.to && (TO[s.to] || `over to ${goal}`), at = s.to && (AT[s.to] || `at ${goal}`);
  if (Crafts.VERB[s.do]) return Crafts.say(b, s, { it, to: goal, many, words });
  switch (s.do) {
    case 'take': return isBig(b, s.it) ? words(Hands.PAST.has(s.to) || kind === 'rock' ? 'push' : 'drag', `${it} ${to}`) : s.to === 'pond' ? words('put', `${some} in the pond`) : words('take', `${some} ${to}`);
    case 'push': case 'pull': return words(s.do === 'pull' && s.to ? (kind === 'rock' ? 'push' : 'drag') : s.do, [it, to].filter(Boolean).join(' '));
    case 'throw': case 'roll': return words(s.do, [some, at].filter(Boolean).join(' '));
    case 'stack': {
      const same = s.to?.[0] === '*' && kindOf(b, s.to) === kind && !s.as?.to;
      const on = s.form === 'bowl' || b.world.clay.bowl(b.world.things.get(s.to)) ? 'in' : 'on top of';
      const pile = !s.as?.to && pileWith(b, s.to), top = pile?.length > 1 && pile[pile.length - 1] === s.to ? `the pile ${placeOn(b, pile)}`.trim() : goal, them = /them$/.test(s.as?.it);
      if (s.as?.it) return words(them ? 'stack' : 'put', `${it} ${on} ${!same ? top : them ? 'each other' : `another ${noun(kind)}`}`);
      if (n > 1) return words(on === 'in' ? 'put' : 'stack', same ? `${many(n + 1)} ${nouns(kind)} on top of each other` : `${many(n)} ${nouns(kind)} ${on} ${top}`);
      return words('put', `${it} ${on} ${top}`);
    }
    case 'topple': return s.as?.it ? ['knock it over', 'knocking it over', 'knocked it over'] : words('topple', PLACES.has(s.it) || isBig(b, s.it) ? `what's on top of ${it}` : 'the pile');
    case 'go': return words('go', to || 'for a walk');
    case 'sit': return words('sit', s.it === 'tree' ? 'under the tree' : s.it === 'seed' ? 'facing the glowing thing' : it ? `${kind === 'blanket' ? 'on' : 'by'} ${it}` : 'down for a while');
    case 'pickup': return s.as?.it ? ['pick', 'picking', 'picked'].map((v) => `${v} ${it} up`) : words(s.do, it);
    case 'look': case 'touch': return words(s.do, it);
    case 'putdown': return ['put it down again', 'putting it down again', 'put it down again'];
    default: return words(s.do);
  }
}

// a whole plan in words, the same three ways. What only leads up to the next step (picking up what it throws) isn't said
export function sayAll(b, steps, most = 4) {
  const all = steps.filter((s, i) => !(s.do === 'pickup' && steps[i + 1]?.it === s.it && steps[i + 1].do !== 'pickup' && !steps[i + 1].as?.it)).map((s) => say(b, s));
  const join = (list) => (list.length > most ? [...list.slice(0, most - 1), `${many(list.length - most + 1)} more things`] : list).join(', then ');
  return [0, 1, 2].map((k) => join(all.map((w) => w[k])));
}

// what a plan is, for telling whether it's one it has done before: which pebble doesn't matter
export const signature = (b, steps) => steps.map((s) => [s.do, ...(s.form ? [s.form] : []), ...[s.it, s.to].map((r) => (/^(pebble|apple|rock|shell|ball|clay)$/.test(kindOf(b, r)) ? kindOf(b, r) : r || '')), s.n > 1 ? 'more' : ''].join(' ').trim()).join(' + ');

// how many small things a step leaves behind: what "them" are after it. A tower has one more, at the bottom
export const left = (s) => (s.n || 1) + (s.do === 'stack' && s.to?.[0] === '*' && s.to !== '*pile' && !s.as?.to ? 1 : 0);

// how many apples some steps take, when any will do: in a pile of them, the one at the bottom too
const applesFor = (steps = []) => steps.reduce((n, s) => n + (s.it === '*apple' && ['take', 'throw', 'roll', 'stack', 'pickup'].includes(s.do) && !BACK.test(s.as?.it) ? (s.n || 1) + (s.do === 'stack' && s.to === '*apple' && !BACK.test(s.as?.to) ? 1 : 0) : s.do === 'stack' && s.to === '*apple' && !BACK.test(s.as?.to) ? 1 : 0), 0);
const BACK = /\b(?:it|them)$/;   // the words for the very ones the steps before used. Other words in "as" are only names

// ---- can it be done? ----
// puts a plan in order: { steps }, with what was missing or said another way, or { no: why it can't be done }. Nothing is
// ever swapped for something else to do
export const AWAY = "fell off the island, and isn't back yet";
export const isAway = (b, id) => { const rec = b.world.things.get(id); return !!rec && (rec.state === 'away' || !!rec.returning); };
export function check(b, list) {
  const steps = [], gone = new Set(), { world, hornet: h } = b;
  const isMade = (kind) => steps.some((x) => Crafts.NEW[x.do] === kind);   // by the steps before
  const here = (ref) => !ref || ref === '*pile' || PLACES.has(ref) || ref === 'grass' || SOMEWHERE.has(ref) || (ref[0] === '*' ? isHere(b, ref.slice(1)) || isMade(ref.slice(1)) : world.things.has(ref));
  for (const raw of list.slice(0, LIMITS.steps)) {
    const s = { do: raw.do, it: raw.it || null, to: raw.to || null, ...(raw.n > 1 ? { n: Math.min(Math.round(raw.n), LIMITS.high) } : {}), ...(raw.form ? { form: raw.form } : {}), ...(raw.as ? { as: { ...raw.as } } : {}) };
    if (s.as?.it && s.it?.[0] === '*' && !BACK.test(s.as.it)) delete s.as.it;   // any pebble isn't "the dark pebble"
    if (SOFT.has(kindOf(b, s.it)) && !Crafts.VERB[s.do]) { const no = Crafts.light(s, name(b, s.it), kindOf(b, s.to)); if (no) return { no }; }   // a cord or a blanket isn't thrown or stacked
    const small = isSmall(b, s.it), big = isBig(b, s.it), it = s.it && name(b, s.it), one = (ref) => (ref[0] === '*' ? `there is no ${ref.slice(1)} here` : world.planks.whole[ref] ? `${name(b, ref)} broke in two` : 'one of the things in it is not here');
    if (!DOES.includes(s.do)) return { no: `"${s.do}" isn't something it can do` };
    for (const ref of [s.it, s.to]) if (isAway(b, ref)) return { no: `${name(b, ref)} ${AWAY}`, away: ref };   // it will be back
    if (['take', 'throw', 'roll', 'stack', 'pickup', 'jump'].includes(s.do) && !s.as?.it) for (const [kind, first] of [['clay', 'dig'], ['cord', 'twist']]) if (s.it === `*${kind}` && !here(s.it)) { steps.push({ do: first, it: s.it, to: null }); if (!(s.n > 1)) s.as = { ...s.as, it: 'it' }; }   // there is none yet: that first
    if (!Crafts.NEW[s.do]) for (const ref of [s.it, s.to]) if (!here(ref)) return { no: one(ref) };
    if (s.to && s.to === s.it && s.to[0] !== '*') return { no: `${it} can't go on itself` };
    for (const ref of [s.it, s.to]) if (gone.has(ref)) return { no: `${name(b, ref)} is gone by then` };
    if (s.it === 'seed' && !['look', 'sit', 'go'].includes(s.do)) return { no: 'the glowing thing is out of reach' };
    if (s.it === '*pile') s.it = null;
    if (s.do === 'topple' && kindOf(b, s.it) === 'clay' && Crafts.tall(b, s, steps)) s.do = 'tip';   // not a pile, but it can be knocked over all the same
    if (s.do === 'topple' && s.as?.it && Crafts.NEW[steps[steps.length - 1]?.do]) return { no: `${it} can't be knocked over` };
    if (Crafts.VERB[s.do]) {
      const got = Crafts.check(b, s, steps, (ref) => name(b, ref), (ref) => kindOf(b, ref));
      if (got.no) return got;
      steps.push(...got.add);
    }
    if (s.do === 'pull' && big && !s.to && kindOf(b, s.it) === 'plank' && Hands.wet(h, s.it)) s.to = 'ashore';   // pulling one that's in the pond is getting it out
    if (s.to === 'ashore' && !small && !big) s.to = 'bank';
    if (s.to === 'ashore') {   // what's in the pond by then
      const kind = kindOf(b, s.it), all = s.it[0] === '*' ? h.spots().filter((x) => x.loose && x.kind === kind && Hands.wet(h, x.id)).length : +Hands.wet(h, s.it), put = steps.some((x) => x.to === 'pond' && kindOf(b, x.it) === kind);
      if (!all && !put) return { no: s.it[0] === '*' ? `there is no ${kind} in the pond` : `${it} isn't in the pond` };
      if (!put && s.n > all) s.n = all;   // as many as there are
      s.do = 'take';
    }
    if (s.do === 'push' || s.do === 'pull') {
      if (FIXED.has(s.it)) Object.assign(s, { do: 'push', to: null });   // it can always push as hard as it can
      else if (small) Object.assign(s, s.to && s.do === 'pull' ? { do: 'take' } : { do: 'roll' });
      else if (!big) return { no: `there is nothing to ${s.do}` };
      if (s.to === 'here') s.to = null;
    }
    if (s.do === 'take') {
      if (FIXED.has(s.it)) return { no: `${it} is part of the island, and can't be moved` };
      if (!small && !big) return { no: 'there is nothing to take' };
      if (!s.to) { if (big) s.do = 'push'; else s.do = 'pickup'; }
      else if (small && (s.to === 'over' || FAR_OFF.has(s.to))) { s.do = 'throw'; if (s.to === 'across') s.to = 'ledge'; }
      else if (small && s.to === 'here') Object.assign(s, { do: 'putdown', it: null, to: null });
      if (big && FAR_OFF.has(s.to)) s.to = 'across';
      if (big && s.to === 'here') return { no: `${it} is on the ground already` };
    }
    if ((s.do === 'throw' || s.do === 'roll') && big) {   // too heavy to throw: into the pond or over the edge it can push it
      if (s.do === 'roll' && !s.to) s.do = 'push';
      else if (Hands.PAST.has(s.to) || FAR_OFF.has(s.to) || s.do === 'roll') Object.assign(s, { do: 'push', to: FAR_OFF.has(s.to) ? 'across' : s.to });
      else return { no: `${it} is too heavy to throw` };
    }
    if (s.do === 'throw' || s.do === 'roll') {
      if (!small) return { no: FIXED.has(s.it) ? `${it} is part of the island, and can't be moved` : `there is nothing to ${s.do}` };
      if (s.to === 'across') s.to = 'ledge';
      if (s.to === 'edge' || s.to === 'gap') s.to = 'over';
      if (s.to === 'here' || s.to === 'bank') s.to = null;
      if (s.do === 'roll' && FAR_OFF.has(s.to)) s.do = 'throw';   // nothing rolls over the gap
    }
    if (s.do === 'stack') {
      if (!small) return { no: FIXED.has(s.it) ? `${it} is part of the island, and can't be moved` : `${it || 'that'} is too heavy to lift` };
      if (s.to === '*pile' && !piles(b).length && !steps.some((x) => x.do === 'stack')) s.to = `*${kindOf(b, s.it)}`;
      const k = kindOf(b, s.to);
      if (s.to === 'pond') s.do = 'take';
      else if (!TOPS.has(s.to) && k !== 'rock' && k !== 'plank' && k !== 'pile' && !SMALL.has(k)) return { no: `nothing would stay on top of ${s.to ? name(b, s.to) : 'that'}` };
      else if (Crafts.covered(b, s.to, steps)) return { no: `the blanket lies over ${name(b, s.to)}` };
      if (s.it[0] !== '*' && s.n > 1) s.it = `*${kindOf(b, s.it)}`;
      if (s.to === `*${kindOf(b, s.it)}` && !BACK.test(s.as?.to) && ['pebble', 'shell', 'ball', 'rock'].includes(k) && lying(b, k).length + (h.held()?.kind === k ? 1 : 0) < 2) return { no: `there is only one ${k} here` };   // nothing to put it on
    }
    if (s.to === 'pond' && small && s.do === 'take' && s.it[0] !== '*' && Hands.wet(h, s.it) && h.holding !== s.it && !steps.some((x) => x.it === s.it)) return { no: `${the(nameOf(world.things.get(s.it)))} is in the pond already` };
    if ((s.do === 'stack' || s.do === 'take') && small && s.it[0] !== '*' && h.holding !== s.it && !steps.some((x) => x.it === s.it || (x.it && x.it === s.to))) {
      const { on, pile } = Hands.pileUnder(world, s.it);
      if (on && on === s.to && (s.do === 'take' || pile.length === 1)) return { no: `${it} is there already` };
    }
    if (s.do === 'pickup' && !small) return { no: `${it || 'that'} is too heavy to pick up` };
    if (s.do === 'putdown') { s.it = null; if (!steps.some((x) => x.do === 'pickup') && !h.holding) continue; }
    if (s.do === 'go' && !s.to) { s.to = s.it; s.it = null; if (!s.to) s.do = 'wander'; }
    if ((s.do === 'look' || s.do === 'touch' || s.do === 'sit') && !s.it && s.to) { s.it = s.to; s.to = null; }
    if ((s.do === 'look' || s.do === 'sit' || s.do === 'touch') && SOMEWHERE.has(s.it)) { s.to = s.it; s.it = null; s.do = 'go'; }
    if (s.do === 'go' && (s.to === 'over' || FAR_OFF.has(s.to))) s.to = s.to === 'over' ? 'edge' : 'gap';   // as far as it can go
    if ((s.do === 'look' || s.do === 'touch') && !s.it) return { no: `there is nothing to ${s.do === 'look' ? 'look at' : 'touch'}` };
    if (s.do === 'topple' && s.it && (s.it[0] === '*' || s.it === 'grass' || !(TOPS.has(s.it) || big || small))) s.it = null;
    const apples = applesFor([s]) && applesFor(list.slice(list.indexOf(raw))), have = apples && mainland(b, 'apple');
    if (apples && !steps.some((x) => x.do === 'shake') && (!have || (have < apples && world.ripeApples()))) steps.push({ do: 'shake', it: null, to: null });   // off the tree first
    if (s.it && s.it[0] !== '*' && (s.to === 'over' || FAR_OFF.has(s.to))) gone.add(s.it);
    const last = steps[steps.length - 1];
    if (last && s.do !== 'stack' && s.it?.[0] !== '*' && last.do === s.do && last.it === s.it && last.to === s.to && last.form === s.form) continue;   // the very same twice
    // two steps that are one: a pile is one step, more of the same is too, and so is picking up what comes next
    const was = steps[steps.length - 1], alike = was && was.do === s.do && s.it?.[0] === '*' && !s.as?.it && !was.as?.it && kindOf(b, was.it) === kindOf(b, s.it);
    if (alike && was.it === s.it && was.to === s.to && was.form === s.form && !s.as?.to && !was.as?.to && (s.do === 'stack' ? s.to[0] !== '*' : ['throw', 'roll', 'take', 'make', 'dig', 'twist'].includes(s.do))) {
      Object.assign(was, { it: `*${kindOf(b, s.it)}`, n: Math.min((was.n || 1) + (s.n || 1), LIMITS.high) });
      continue;
    }
    if (was?.do === 'pickup' && s.do !== 'pickup' && kindOf(b, was.it) === kindOf(b, s.it) && ['take', 'throw', 'roll', 'stack'].includes(s.do)) {
      if (was.it[0] !== '*' && !(s.n > 1)) s.it = was.it;
      s.as = { ...s.as, it: was.as?.it };
      if (!s.as.it && !s.as.to) delete s.as;
      steps.pop();
    }
    if (s.do === 'take' && BACK.test(s.as?.it) && was?.do === 'take' && was.to === s.to && isSmall(b, was.it)) continue;   // that's where it just took them
    const them = s.as?.it === 'them' && steps.findLast((x) => !BACK.test(x.as?.it) && isSmall(b, x.it));
    if (them) Object.assign(s, { n: Math.max(1, left(them) - (s.do === 'stack' ? left({ ...s, n: 1 }) - 1 : 0)), as: { ...s.as, it: left(them) > 1 ? 'them' : 'it' } });   // all of them
    for (const k of ['it', 'to']) {   // one it has moved by then isn't "the pebble on the short plank" any more
      const again = s[k] && s[k][0] !== '*' && SMALL.has(kindOf(b, s[k])) && !s.as?.[k] && steps.some((x) => x.it === s[k] && !['look', 'touch', 'sit', 'go'].includes(x.do));
      if (again) s.as = { ...s.as, [k]: steps.findLast((x) => isSmall(b, x.it)).it === s[k] ? 'it' : `that ${noun(kindOf(b, s[k]))}` };
      const called = s[k] && s[k][0] !== '*' && !s.as?.[k] && b.world.things.has(s[k]) && name(b, s[k]), same = called && new Set(steps.flatMap((x) => [x.it, x.to]).filter((r) => r && r !== s[k] && r[0] !== '*' && b.world.things.has(r) && name(b, r) === called)).size;
      if (!same) continue;
      s.as = { ...s.as, [k]: called.replace(/^(the|an?) /, same > 1 ? 'another ' : 'the other ') };   // two rocks in the grass
      const led = steps[steps.length - 1];
      if (k === 'it' && led?.it === s.it && !led.as?.it) led.as = { ...led.as, it: s.as.it };   // (the same one it brought there first)
    }
    const wet = s.do === 'stack' && /them$/.test(s.as?.it) && s.to[0] === '*' && !s.as.to && steps.findLast((x) => isSmall(b, x.it));
    if (wet?.to === 'pond') steps.push({ do: 'take', it: s.it, to: 'ashore', n: left(wet), as: { it: 'them' } });   // out of the water first
    if (s.to === '*pile' && s.do !== 'stack' && !steps.some((x) => x.do === 'stack') && !piles(b).length) steps.push({ do: 'stack', it: '*pebble', to: '*pebble', n: 2 });
    if (s.do === 'topple' && !steps.some((x) => x.do === 'stack') && !piles(b).some((x) => !s.it || x.base === s.it || x.up.includes(s.it))) {   // there's no pile yet: it makes one first
      if (s.it) return { no: small ? "it isn't on top of anything" : `there is nothing on top of ${it}` };
      steps.push({ do: 'stack', it: '*pebble', to: '*pebble', n: 2 });
    }
    steps.push(s);
  }
  if (!steps.length) return { no: 'there is nothing in it to do' };
  return { steps: steps.slice(0, LIMITS.steps) };
}

// what someone's idea or its own becomes on a menu: { kind: 'plan', line, doing, past, thing, about, plan }
export function intention(b, steps, score = 0.6) {
  const [line, doing, past] = sayAll(b, steps), main = steps.find((s) => s.it && !['look', 'go'].includes(s.do)) || steps[0];
  const ids = [main.it, main.to].filter((r) => r && r[0] !== '*' && (PLACES.has(r) || b.world.things.has(r)));
  return { kind: 'plan', line, doing, past, thing: ids[0] || null, about: line, score, plan: steps.map((s) => ({ do: s.do, it: s.it, to: s.to, ...(s.n > 1 ? { n: s.n } : {}), ...(s.form ? { form: s.form } : {}), ...(s.as?.it || s.as?.to ? { as: s.as } : {}), says: say(b, s) })) };
}

// steps without what's done already: a plank or a rock that's to go where it already is
export const undone = (b, steps) => steps.filter((s, i) => !(s.to && ['take', 'push', 'pull'].includes(s.do) && isBig(b, s.it) && b.world.bodies.has(s.it) && !steps.slice(0, i).some((x) => x.it === s.it) && Hands.isThere(b.hornet, s.it, s.to)));

// a few plans people could suggest about a thing, or about nothing in particular (one it would make up itself): [{ line, thing }]
export function suggestions(b, id) {
  const wet = (x) => Hands.wet(b.hornet, x), out = (x) => [{ do: 'take', it: x, to: 'ashore' }], lies = id === 'pond' && b.hornet.spots().find((s) => s.loose && SMALL.has(s.kind) && knows(b, s.id) && wet(s.id));
  const kind = kindOf(b, id), it = SMALL.has(kind) ? `*${kind}` : id, plank = b.hornet.spots().filter((s) => s.kind === 'plank' && s.id !== id && knows(b, s.id))[0]?.id;
  const all = !id ? [b.own.invent()].filter(Boolean) : {
    plank: [[{ do: 'take', it, to: 'edge' }], wet(id) ? out(it) : [{ do: 'push', it, to: 'pond' }], [{ do: 'take', it, to: 'stump' }, { do: 'stack', it: '*pebble', to: it, n: 2 }]],
    rock: [[{ do: 'push', it, to: 'pond' }], [{ do: 'stack', it: '*pebble', to: it }]],
    small: [wet(id) && out(it), [{ do: 'stack', it, to: it, n: 2 }], [{ do: 'throw', it, to: 'seed' }], [{ do: 'roll', it, to: 'stump' }]],
    stump: [[{ do: 'stack', it: '*pebble', to: it, n: 3 }, { do: 'topple', it }], [{ do: 'throw', it: '*pebble', to: it }]], bigrock: [[{ do: 'stack', it: '*pebble', to: it, n: 3 }], [{ do: 'throw', it: '*pebble', to: it }]],
    lantern: [[{ do: 'throw', it: '*pebble', to: it }], [{ do: 'push', it }]], tree: [[{ do: 'throw', it: '*pebble', to: it }], [{ do: 'touch', it }]],
    pond: [[{ do: 'throw', it: '*pebble', to: it }], lies && out(`*${lies.kind}`), plank && (wet(plank) ? out(plank) : [{ do: 'push', it: plank, to: it }])], seed: [[{ do: 'throw', it: '*pebble', to: it }], plank && [{ do: 'push', it: plank, to: 'across' }]],
  }[kind === 'clay' ? '' : SMALL.has(kind) ? 'small' : kind || id] || [];
  if (id) all.push(...Crafts.ideas(b, id, kind, plank));
  return all.filter(Boolean).map((steps) => check(b, undone(b, steps)).steps).filter((steps) => steps?.length && !unseen(b, steps).length).map((steps) => ({ line: sayAll(b, steps)[0], thing: id || null }));
}

// ---- what's where ----
// the piles there are: small things on top of something, the highest first: { base, up: [ids from the bottom] }
export function piles(b) {
  const out = [], { world } = b, done = new Set();
  for (const [id, body] of world.bodies) {
    if (done.has(id) || !SMALL.has(world.things.get(id)?.kind) || I.landAt(body.translation().x, body.translation().z) !== I.MAIN) continue;
    const all = Hands.pileOf(world, id), { on } = Hands.pileUnder(world, all[0]);
    for (const x of all) done.add(x);
    if (on && on !== 'ground') out.push({ base: on, up: all });
    else if (all.length > 1) out.push({ base: all[0], up: all.slice(1) });
  }
  return out.sort((x, y) => y.up.length - x.up.length);
}

const there = (b, id) => ['loose', 'held'].includes(b.world.things.get(id)?.state);
// where the loose things of a kind are, on its side of the gap
const lying = (b, kind) => [...b.world.bodies].filter(([id, body]) => { const rec = b.world.things.get(id), t = body.translation(); return rec.kind === kind && !rec.returning && I.landAt(t.x, t.z) === I.MAIN; }).map(([id]) => id);
export const isHere = (b, kind) => lying(b, kind).length > 0 || b.hornet.held()?.kind === kind || (kind === 'apple' && [...b.world.things.values()].some((t) => t.kind === 'apple' && t.state === 'tree'));
// whether it knows where a thing is: it's still about where it last saw it
export function knows(b, id) {
  const s = b.seen[id], at = b.world.poseOf(id)?.p;
  return b.hornet.holding === id || (!!s && !s.missing && !!at && Math.hypot(at[0] - s.at[0], at[2] - s.at[1]) < 1.2);
}
// the things in a plan it doesn't know the place of yet: someone who names them tells it where they are (people.js)
export function unseen(b, steps) {
  return [...new Set(steps.flatMap((s) => [s.it, s.to]).filter(Boolean))].flatMap((ref) => {
    if (ref[0] !== '*') return b.world.bodies.has(ref) && !knows(b, ref) ? [ref] : [];
    const all = lying(b, ref.slice(1)), p = b.hornet.body().translation(), far = (id) => { const t = b.world.bodies.get(id).translation(); return Math.hypot(t.x - p.x, t.z - p.z); };
    return all.length && !all.some((id) => knows(b, id)) ? [all.sort((x, y) => far(x) - far(y))[0]] : [];
  });
}
export const howMany = (b, kind) => Math.max(1, lying(b, kind).filter((id) => knows(b, id)).length + (b.hornet.held()?.kind === kind ? 1 : 0));   // as many as it knows of
const mainland = (b, kind) => lying(b, kind).length + (b.hornet.held()?.kind === kind ? 1 : 0);

// the small things a step did something with
const used = (b, s) => [...new Set([...(s.t?.made || []), ...(s.t?.placed || []), ...(s.do === 'topple' ? s.t?.pile || [] : []), ...(s.t?.set || []), ...(s.t?.in || []), s.t?.thrown, s.t?.id, s.t?.base, s.it])].filter((id) => SMALL.has(b.world.things.get(id)?.kind) || SOFT.has(b.world.things.get(id)?.kind));
// what "it" or "them" is: what the last step before this one used, the highest first
function before(b) {
  const p = b.thread?.plan, high = (id) => b.world.bodies.get(id)?.translation().y ?? -Infinity;
  return (p?.steps.slice(0, p.i).reverse().filter((s) => !BACK.test(s.as?.it)).map((s) => used(b, s)).find((x) => x.length) || []).sort((x, y) => high(y) - high(x));
}
// the piles there are, the ones this plan made first
function pilesNow(b) {
  const p = b.thread?.plan, mine = p ? p.steps.slice(0, p.i).flatMap((s) => used(b, s)) : [], its = (x) => x.up.some((id) => mine.includes(id));
  return piles(b).sort((x, y) => its(y) - its(x));
}

// which one it takes, when any will do: the one in its hands, or the nearest to where it's needed that isn't part of a pile.
// It stays with the one it chose
function pick(b, s, t, now, not = [], near = null) {
  const h = b.hornet;
  if (s.it[0] !== '*') return there(b, s.it) && !not.includes(s.it) ? s.it : null;
  if (BACK.test(s.as?.it)) return (t.id = before(b).sort((x, y) => (y === h.holding) - (x === h.holding)).find((id) => there(b, id) && !not.includes(id) && (h.unreachable.get(id) || 0) <= now) || null);
  const kind = s.it.slice(1);
  if (h.held()?.kind === kind && !not.includes(h.holding) && (s.to !== 'ashore' || t.id === h.holding)) return (t.id = h.holding);
  if (t.id && there(b, t.id) && !not.includes(t.id) && (h.unreachable.get(t.id) || 0) <= now) return t.id;
  const p = near && b.world.bodies.get(near)?.translation() || h.places.find((x) => x.id === near) || h.body().translation(), busy = piles(b).flatMap((x) => [x.base, ...x.up]);
  const all = h.spots().filter((x) => x.loose && x.kind === kind && knows(b, x.id) && !not.includes(x.id) && x.id !== s.to && (h.unreachable.get(x.id) || 0) <= now && (s.to !== 'ashore' || I.inPond(x.x, x.z)))
    .map((x) => [x.id, Math.hypot(x.x - p.x, x.z - p.z) + (busy.includes(x.id) || b.world.clay.dear(x.id) ? 20 : b.world.clay.bowl(b.world.things.get(x.id)) ? 10 : 0) + (I.inPond(x.x, x.z) ? 6 : 0)]);
  return (t.id = all.sort((x, y) => x[1] - y[1])[0]?.[0] || null);
}

// what a pile stands on, when any pebble will do: the best pile there is, or a pebble with room around it on level ground
function baseFor(b, s, now) {
  if (s.to[0] !== '*') return whatsLeft(b, s.to);
  if (s.to === '*pile') { const top = pilesNow(b)[0]; return top ? top.up[s.do === 'stack' ? top.up.length - 1 : 0] : null; }   // onto the top of it, and thrown at the lowest one that's up there
  const mine = s.as ? before(b).filter((id) => there(b, id)) : [];
  if (mine.length && (s.as.to || /them$/.test(s.as.it))) return mine[mine.length - 1];   // the lowest of them. ("It", on top of another one, needs another one)
  const kind = s.to.slice(1), pile = piles(b).find((x) => !mine.some((id) => x.base === id || x.up.includes(id)) && x.up.length < LIMITS.high - 1 && kindOf(b, x.up[x.up.length - 1]) === kind && (x.up.length > 1 || SMALL.has(kindOf(b, x.base))));
  if (pile) return pile.up[pile.up.length - 1];
  const p = b.hornet.body().translation();
  const good = b.hornet.spots().filter((x) => x.kind === kind && x.bare && x.id !== s.it && !mine.includes(x.id) && knows(b, x.id) && (b.hornet.unreachable.get(x.id) || 0) <= now).map((x) => {
    const g = (dx, dz) => I.heightAt(x.x + dx, x.z + dz) ?? -1, slope = Math.hypot(g(0.2, 0) - g(-0.2, 0), g(0, 0.2) - g(0, -0.2)), out = I.landEdge(I.MAIN, x.x, x.z);
    return [x.id, Math.hypot(x.x - p.x, x.z - p.z) * 0.5 + slope * 20 + (out > 0.82 ? 3 : 0) + (Math.hypot(x.x - I.POND.x, x.z - I.POND.z) < I.BANK ? 5 : 0)];
  });
  return good.sort((x, y) => x[1] - y[1])[0]?.[0] || null;
}

// the small things that are up on what it's piling them on, the lowest first. In a tower of any pebbles those that were there
// already count too (all), and otherwise only the ones it put there
function stillUp(b, t) {
  const { world } = b, high = (id) => world.bodies.get(id).translation().y;
  return [...world.bodies.keys()].filter((id) => SMALL.has(world.things.get(id)?.kind) && b.hornet.holding !== id && (t.all || t.placed?.includes(id)) && Hands.isUpOn(world, id, t.base)).sort((x, y) => high(x) - high(y));
}

// ---- doing it: what a step takes next ----
// Each says { move, target, to, secs } for its body, or { ok } when it's done, or { fail: why }. some: only a part of it
// worked. t: how it's gone so far
const wait = (secs = 1.2) => ({ move: 'wait', target: null, secs, quiet: true });
const got = (b, id, t, then) => {   // it needs this in its hands first
  if (b.hornet.holding === id) return then();
  if (t.no?.pickup || (t.grabs = (t.grabs || 0) + 1) > 4) return { fail: 'there was no getting hold of it' };
  return { move: 'pickup', target: id };
};

const lost = (b, s, t) => {   // "it" can't be had
  if (!s.as?.it) return null;
  const them = /them$/.test(s.as.it);
  return t.why || (before(b).some((id) => isAway(b, id)) ? `${them ? 'they' : 'it'} had fallen off the island` : them ? "they weren't there any more" : "it wasn't there any more");
};

function haul(b, s, t) {   // something big, to somewhere: dragged by one end, and pushed the last bit
  const h = b.hornet, id = s.it, word = Hands.EDGES.has(s.to) || s.to === 'pond';
  if (!there(b, id)) return !t.goes ? { fail: "it wasn't there any more" } : s.to === 'across' ? { fail: 'it fell into the gap' } : Hands.PAST.has(s.to) ? { ok: '' } : { fail: 'it fell off the island' };
  if (Hands.isThere(h, id, s.to)) return { ok: t.goes ? '' : 'it was there already' };
  const at = b.world.bodies.get(id).translation(), rock = kindOf(b, id) === 'rock';
  t.from ||= [at.x, at.z];
  if (t.goes >= 14 || t.poor >= 3) return { fail: rock && !(t.on > 0.5) ? 'it was so heavy that it only rocked a little' : t.far1 ? "it wouldn't go any further" : "it wouldn't move" };
  const near = word && Hands.isThere(h, id, s.to === 'pond' ? 'bank' : Hands.PAST.has(s.to) ? 'edge' : s.to);   // it's right beside where it's to go: one push will do
  const order = rock ? ['push'] : (near && !t.poor) || (t.far && word) ? ['push', 'drag'] : ['drag', 'push'], move = order.find((m) => !t.no?.[m]);   // (a push that got nowhere: the other way, then)
  if (!move) return { fail: t.far1 ? "it wouldn't go any further" : t.why || 'there was no way there' };
  return { move, target: id, to: s.to };
}

function carry(b, s, t, now) {
  const set = t.set || [];
  if (set.length >= (s.n || 1)) return { ok: '' };
  const id = pick(b, s, t, now, set, null);
  if (!id) return set.length ? { ok: set.length === 1 ? 'there was only one' : `there were only ${many(set.length)}`, some: true } : { fail: lost(b, s, t) || `there was no ${kindOf(b, s.it)} to take` };
  if (t.no?.carry) return { fail: t.why || 'there was no way there' };
  const spot = SOMEWHERE.has(s.to) ? null : s.to[0] === '*' ? (t.to ||= baseFor(b, { ...s, to: s.to }, now)) : s.to;
  return got(b, id, t, () => ({ move: 'carry', target: spot, to: spot || s.to }));
}

function toss(b, s, t, now) {   // thrown or rolled, at something or just for the fun of it. A miss is tried again
  const h = b.hornet, n = s.n || 1, kind = kindOf(b, s.it), at = s.to?.[0] === '*' ? (t.at ||= baseFor(b, s, now)) : s.to && whatsLeft(b, s.to);
  if (h.flying) return wait();
  if (s.to ? (t.hits || 0) >= n : (t.goes || 0) >= n) return { ok: '' };
  if ((t.goes || 0) >= n + (s.to ? 2 : 0)) return t.hits ? { ok: '', some: true } : { fail: t.goes > 1 ? 'it missed every time' : 'it missed' };
  if (s.to && !at) return { fail: `there was no ${kindOf(b, s.to)} to aim at` };
  const one = pick(b, s, t, now, [at, ...(t.in || [])]), p = one && b.world.bodies.get(one)?.translation(), id = t.goes && p && h.holding !== one && I.landAt(p.x, p.z) !== I.MAIN ? null : one;   // that very one, when it missed and lies over there: he can't get it back
  if (!id) return t.goes ? (t.hits ? { ok: '', some: true } : { fail: t.goes > 1 ? 'it missed every time' : 'it missed' }) : { fail: lost(b, s, t) || `there was no ${kind} to ${s.do}` };
  if (FAR_OFF.has(at) && kind !== 'apple' && !b.thread?.idea && mainland(b, kind) < KEEP_BACK) return t.hits ? { ok: '', some: true } : { fail: `there were only a few ${nouns(kind)} left` };
  if (s.do === 'roll' && !s.to) return t.no?.roll ? { fail: t.why || 'there was no room' } : { move: 'roll', target: id };
  const move = s.do === 'roll' ? 'bowl' : 'throw';
  if (t.no?.[move]) return { fail: t.why || 'there was nowhere to do it from' };
  return got(b, id, t, () => ({ move, target: null, to: at }));
}

const best = (t) => (t.tall > t.high + 1 ? `got ${many(t.tall)} high before it came down` : `got ${many(t.high + 1)} high${t.no?.stack > 2 && t.why ? `, but then ${t.why}` : ''}`);
function pileUp(b, s, t, now) {   // one on top of another. What rolls off is tried again, a few times
  const h = b.hornet, n = s.n || 1, kind = kindOf(b, s.it), tall = (id) => Hands.pileUnder(b.world, id).pile.length;
  if (h.watch) return wait();
  t.base ||= baseFor(b, s, now);
  if (!t.base || !(PLACES.has(t.base) || there(b, t.base))) return { fail: `there was no ${kindOf(b, s.to) || 'place'} to put it on` };
  const tower = SMALL.has(kindOf(b, t.base));
  if (tower && s.to[0] === '*' && s.to !== '*pile') {   // any pebbles, on top of each other: how high is it, from the lowest one up?
    const { pile } = Hands.pileUnder(b.world, t.base);
    Object.assign(t, { base: pile[pile.length - 1], all: true });
  }
  // on each other they have to be a tower: a heap beside it doesn't count. On the stump, all of them do
  const up = stillUp(b, t), top = up[up.length - 1] || t.base;
  t.high = !up.length ? 0 : tower ? tall(top) - tall(t.base) : up.length;
  t.goal ||= t.all && !BACK.test(s.as?.it) ? Math.max(n, t.high + 1) : n;   // a tower that's there already gets one higher, at least
  if (s.as?.it && s.it[0] === '*' && !t.placed && t.high >= n) return { ok: `${/them$/.test(s.as.it) ? 'they were' : 'it was'} there already` };
  if (t.high >= t.goal) return { ok: t.goal > n ? `it was ${many(t.high + 1)} high then` : '' };
  if (tower && t.fell > 1 && t.high > 1 && t.high + 1 >= n + 3 - t.fell) return { ok: t.tall > t.high + 1 ? `got ${many(t.tall)} high once, and left it at ${many(t.high + 1)}` : `got ${many(t.high + 1)} high, and left it at that`, some: true };   // the more often it fell, the sooner it's happy with it. Then it's still there to look at
  if ((t.fell || 0) > 2 + Math.floor(n / 2) || (t.no?.stack || 0) > 2 || (t.placed?.length || 0) > 2 * n + 2) return t.high ? { ok: /too high/.test(t.why) ? `after ${many(tower ? t.high + 1 : t.high)} it was too high to reach` : tower ? best(t) : `${many(t.high)} of them stayed`, some: true } : t.tall > 2 ? { ok: best(t), some: true } : { fail: t.fell ? 'it kept rolling off' : t.why || 'it was out of reach' };
  const id = pick(b, s, t, now, [...up, t.base], t.base);
  if (!id) return up.length ? { ok: up.length === 1 ? 'there was only one' : `there were only ${many(up.length)}`, some: true } : { fail: lost(b, s, t) || `there was no other ${kind}` };
  return got(b, id, t, () => { t.grabs = 0; return { move: 'stack', target: top }; });
}

function knock(b, s, t) {
  if (b.hornet.watch) return wait();
  if (t.fell) return { ok: '' };
  const pile = pilesNow(b).find((x) => !s.it || s.it[0] === '*' || x.base === s.it || x.up.includes(s.it));
  if (!pile) return { fail: 'there was nothing to knock over' };
  if ((t.goes || 0) >= 2 || t.no?.topple) return { fail: t.why || "it wouldn't come down" };
  t.pile = [pile.base, ...pile.up];
  return { move: 'topple', target: pile.up[0] };
}

// something in the air, or rolling
const moving = (b, id) => { const v = b.world.bodies.get(id)?.linvel(); return !!v && Math.hypot(v.x, v.y, v.z) > 0.3; };

// a plank that snapped in two in a step before this one is one of its pieces now
const whatsLeft = (b, id) => (b.world.bodies.has(id) ? id : b.thread?.plan?.steps.find((x) => x.it === id && x.t?.broke)?.t.broke[0] || id);

const once = (move, more = {}) => (b, s, t) => (t.goes ? { ok: '' } : t.no?.[move] ? { fail: t.why || 'there was no way there' } : { move, target: s.it, ...more });
const shove = (move) => (b, s, t) => (t.goes >= 2 || (t.goes && t.no?.[move]) ? (t.best < 0.05 ? { fail: "it wouldn't move" } : { ok: '' }) : t.no?.[move] ? { fail: t.why || 'there was no way there' } : { move, target: s.it });   // as hard as it can, twice
const secs = (b, a, z) => Math.round(a + b.random() * (z - a)), down = { move: 'putdown', target: null, quiet: true };   // (what's in its hands it puts down first, to look at it)
const RUN = {
  take: (b, s, t, now) => (isBig(b, s.it) ? haul(b, s, t) : carry(b, s, t, now)),
  push: (b, s, t) => (s.to ? haul(b, s, t) : shove('push')(b, s, t)),
  pull: (b, s, t) => (s.to ? haul(b, s, t) : shove('pull')(b, s, t)),
  throw: toss, roll: toss, stack: pileUp, topple: knock,
  pickup: (b, s, t, now) => { const id = pick(b, s, t, now); return !id ? { fail: `there was no ${kindOf(b, s.it)}` } : b.hornet.holding === id ? { ok: '' } : got(b, id, t, () => ({ ok: '' })); },
  putdown: (b, s, t) => (b.hornet.holding && !t.no?.putdown ? { move: 'putdown', target: null } : { ok: '' }),
  look: (b, s, t, now) => { const id = s.it[0] === '*' ? pick(b, s, t, now) : whatsLeft(b, s.it); return id && b.hornet.holding === id ? down : id ? once('look', { target: id, secs: secs(b, 12, 24) })(b, s, t) : { fail: lost(b, s, t) || 'there was none to be found' }; },
  touch: (b, s, t, now) => { const id = s.it === 'grass' ? null : s.it[0] === '*' ? pick(b, s, t, now) : whatsLeft(b, s.it); return id && b.hornet.holding === id ? down : once('touch', { target: id })(b, s, t); },
  go: (b, s, t, now) => { const id = SOMEWHERE.has(s.to) ? null : s.to[0] === '*' ? pick(b, { it: s.to, as: s.as && { it: s.as.to } }, t, now) : s.to; return once('go', { target: s.to === 'bank' ? 'pond' : id, to: id ? null : s.to, secs: secs(b, 5, 10) })(b, s, t); },
  sit: (b, s, t, now) => { const id = !s.it ? b.hornet.favourite().id : s.it[0] === '*' ? pick(b, s, t, now) : whatsLeft(b, s.it); return id && b.hornet.holding === id ? down : id ? once('sit', { target: id, secs: secs(b, 40, 80) })(b, s, t) : { fail: lost(b, s, t) || 'there was none to be found' }; },
  wait: (b, s, t) => once('wait', { target: null, secs: secs(b, 8, 15) })(b, s, t),
  drink: (b, s, t) => once('drink', { target: 'pond' })(b, s, t),
  sleep: (b, s, t) => once('sleep', { target: null })(b, s, t),
  shake: (b, s, t, now) => {   // until there are as many apples as the next step takes, or no more come down
    const p = b.thread?.plan, need = applesFor(p?.steps.slice(p.i + 1));
    if (need && t.goes && t.saw !== t.goes) { t.saw = t.goes; return wait(3); }   // they fall a moment later
    return t.goes && t.goes < 5 && mainland(b, 'apple') < need && b.world.ripeApples(now) ? { move: 'shake', target: 'tree' } : once('shake', { target: 'tree' })(b, s, t);
  },
  wander: (b, s, t) => once('wander', { target: null })(b, s, t),
  ...Object.fromEntries(Object.keys(Crafts.VERB).map((v) => [v, (b, s, t, now) => Crafts.run(b, s, t, now, { wait, got, down, pick, there, knows, many })])),
  eat: (b, s, t, now) => { if (t.ate) return { ok: '' }; const next = (t.meals = (t.meals || 0) + 1) < 7 && b.food(now)?.[0]; return next ? { target: null, ...next } : { fail: 'there was nothing to eat' }; },
};

// whether "it" is something a step before this one should have made, and didn't ("make a bowl, then put a pebble in it"). Then
// there's nothing to do it with, and it's passed over
export const cameToNothing = (s) => !!s?.out && (!!s.out.passed || (!!Crafts.NEW[s.do] && !s.out.ok));
const fromNothing = (p, i) => (BACK.test(p.steps[i].as?.it) || BACK.test(p.steps[i].as?.to)) && cameToNothing(p.steps.slice(0, i).findLast((x) => !BACK.test(x.as?.it)));

// what its plan takes next: a move for its body, or null when it's all done. Each step that ends has s.out: { ok, why }
export function next(b, th, now) {
  const p = th.plan;
  while (p.i < p.steps.length) {
    if (fromNothing(p, p.i)) { p.steps[p.i++].out = { ok: false, why: 'there was nothing to do it with', passed: true }; continue; }
    const s = p.steps[p.i], spent = (now - th.started - (th.away || 0)) / 60e3, over = p.moves >= LIMITS.moves || spent > LIMITS.mins;
    const go = over ? { fail: 'that was enough for now' } : RUN[s.do](b, s, (s.t ||= {}), now);
    if (go.move && moving(b, go.target) && (s.t.waits = (s.t.waits || 0) + 1) < 9) return { ...wait(1.5), plan: true };   // still rolling: it waits a moment
    if (go.move) return { ...go, plan: true, step: !go.quiet };
    s.out = { ok: go.fail === undefined, why: go.fail ?? go.ok, ...(go.some ? { some: true } : {}) };
    learned(b, s, now);
    b.stepOver(th, s, now);
    p.i++;
  }
  return null;
}

// whether this is the end of it: its last step is as good as done
export function over(b, th, now) {
  const p = th.plan, s = p.steps[p.i];
  return p.i >= p.steps.length || (p.i === p.steps.length - 1 && (fromNothing(p, p.i) || !RUN[s.do](b, s, structuredClone(s.t || {}), now).move));
}

// its body did a move of the plan. e: what happened (server/hornet.js)
export function moved(b, th, m, e) {
  const p = th.plan, s = p.steps[p.i];
  if (!s || (m.move === 'wait' && s.do !== 'wait')) return;   // it only waited to see
  p.moves++;
  const t = (s.t ||= {});
  if (m.move === 'pickup') { if (!e.missed) t.grabs = 0; return; }
  if (Crafts.moved(b, s, t, m, e)) return;
  if (m.move === 'drag' || ((m.move === 'push' || m.move === 'pull') && s.to)) {
    const word = Hands.EDGES.has(s.to) || s.to === 'pond', at = b.world.bodies.get(s.it)?.translation(), on = at && t.from ? Math.hypot(at.x - t.from[0], at.z - t.from[1]) : 0;
    const got = kindOf(b, s.it) !== 'rock' ? e.moved : on - (t.on || 0);   // (a rock that rocks to and fro gets nowhere)
    t.on = Math.max(t.on || 0, on);
    t.goes = (t.goes || 0) + 1;
    if (got > 0.08) { t.poor = 0; t.no = {}; t.far1 = true; } else t.poor = (t.poor || 0) + 1;
    t.far = m.move === 'drag' ? !!(e.asFar || (word && e.there)) : t.far && e.moved > 0.1;
    return;
  }
  if (m.move === 'carry') { (t.set ||= []).push(e.thing); t.grabs = 0; t.id = null; return; }
  if (m.move === 'stack') { (t.placed ||= []).push(e.thing); return; }
  if (m.move === 'eat') { t.ate = true; return; }
  if (m.move === 'putdown' && s.do !== 'putdown') return;
  if (s.do === 'eat') return;
  if (m.move === 'throw' || m.move === 'bowl') Object.assign(t, { thrown: e.thing, grabs: 0, id: null });
  t.goes = (t.goes || 0) + 1;
  if (m.move === 'push' || m.move === 'pull') t.best = Math.max(t.best || 0, e.moved);
}

// it saw how something went: whether it stayed up, hit, or came down. Returns whether that was a part of its plan
export function saw(b, th, e) {
  const p = th.plan, s = p.steps[p.i];
  if (!s?.t || !handles(th, e.thing)) return false;   // (from close by, it's there before its hand is down again)
  if (Crafts.VERB[s.do]) { Crafts.saw(s, e); return true; }
  if (e.saw === 'it hit') { s.t.hits = (s.t.hits || 0) + 1; (s.t.in ||= []).push(e.thing); }
  if (e.saw === 'it fell off') { s.t.fell = (s.t.fell || 0) + 1; s.t.id = null; }
  if (e.saw === 'it stayed' && e.high) s.t.tall = Math.max(s.t.tall || 0, e.high);   // how many on top of each other
  if (e.saw === 'it came down') s.t.fell = s.do === 'stack' ? (s.t.fell || 0) + 1 : e.fell;
  if (e.saw === 'it fell over' && e.knocked && s.do === 'topple') s.t.fell = 1;   // something tall made of clay
  return true;
}

// a move of the plan couldn't start: there may be another way to do the step
export function couldnt(b, th, next, why) {
  const s = th.plan.steps[th.plan.i];
  if (!s) return;
  const t = (s.t ||= {});
  t.why = why || t.why;
  (t.no ||= {})[next.move] = (t.no[next.move] || 0) + 1;
  const full = next.move === 'stack' && t.base === next.target && piles(b).find((x) => x.base === t.base);
  if (full) t.base = full.up[full.up.length - 1];   // there's no room beside what's on it already: on top of that, then
  if (next.move === 'pickup' && s.it?.[0] === '*' && t.no.pickup < 3) { b.hornet.unreachable.set(next.target, b.world.now() + 5 * 60e3); t.id = null; delete t.no.pickup; }   // another one, then
  th.plan.moves += 0.5;
}

// ---- how it went ----
// a step that's over, in words that follow "it": "dragged the long plank to the edge of the island", "tried to push the
// lantern, but it wouldn't move"
export function went(b, s) {
  const [line, , past] = s.says || say(b, s), { ok, why } = s.out || { ok: false, why: '' }, t = s.t || {}, craft = s.out && Crafts.VERB[s.do] && Crafts.went(b, s, [line, '', past], s.out);
  if (craft) return craft;
  if (s.do === 'throw' || s.do === 'roll') t.smashed ??= /^clay-/.test(t.thrown || '') && !b.world.things.has(t.thrown);   // dry clay doesn't take that
  if (!ok) return /^it missed/.test(why) ? `${past}${t.goes > 1 ? ` ${TIMES[t.goes] || `${t.goes} times`}` : ''}, but ${why.slice(3)}${t.smashed ? ', and it broke to pieces' : ''}` : `tried to ${line}, but ${why || "it didn't work"}`;
  if ((s.do === 'throw' || s.do === 'roll') && s.to) {
    const n = s.n || 1, hit = Math.min(t.hits || 0, n), some = n > 1 ? (hit < n ? `${many(hit)} of them` : n === 2 ? 'both of them' : 'all of them') : '';
    if (AT[s.to]) return some && hit < n ? `${past}, and ${some} got there` : past;
    if (t.smashed && n === 1) return `${past}, and it broke to pieces`;
    return `${past}, and ${some ? `${some} hit it` : t.goes > 1 ? `hit it on try ${many(t.goes)}` : 'hit it'}`;
  }
  if (s.do === 'stack') return why && !s.out.some ? `${past}: ${why}` : why ? `tried to ${line}, ${/^(there|after)/.test(why) ? 'but' : 'and'} ${why}` : `${past}${t.fell ? `, after ${t.fell === 1 ? 'one' : many(t.fell)} rolled off` : ''}`;
  return why ? `${past}: ${why}` : past;
}

// whether any of it could have gone wrong: sitting by the pond can't
export const isTrial = (steps) => steps.some((s) => Crafts.isTrial(s) || ['stack', 'topple', 'take', 'push', 'pull'].includes(s.do) || ((s.do === 'throw' || s.do === 'roll') && s.to));
// whether a thing is one it's doing something with, in the step it's on: what it threw, what it put somewhere, what it's moving
export const handles = (th, id) => { const s = th?.plan?.steps[th.plan.i]; return !!s && (s.it === id || s.t?.id === id || s.t?.thrown === id || s.t?.hauled === id || !!s.t?.made?.includes(id) || !!s.t?.placed?.includes(id) || !!s.t?.pile?.includes(id)); };

// a plan that's over: how it went, in words, and how much of it worked (all, some or none). Only the steps it got to. What
// it set out to do (set) is said in full, and what that led on to (led) shorter. short: for its memory, only how it began
export function result(b, th) {
  const over = th.plan.steps.filter((s) => s.out && !s.out.passed), all = over.map((s) => went(b, s)), few = (all, n) => (all.length > n ? [...all.slice(0, n - 2), `${many(all.length - n + 1)} more thing${all.length > n ? 's' : ''}`, all[all.length - 1]] : all);
  const told = (led, n) => few(over.filter((s) => !!s.led === led).map((s) => went(b, s)), n), set = told(false, 6);
  const short = all.length > 3 ? [...all.slice(0, 2), `${many(all.length - 2)} more things`] : all;
  return { text: [...set, ...told(true, set.length > 2 ? 2 : 3)].join(', then '), set: set.join(', then '), short: short.join(', then '), worked: over.every((s) => s.out.ok && !s.out.some) ? 'all' : over.some((s) => s.out.ok) ? 'some' : 'none' };
}

// what it knows now that it tried: "a pebble stayed on top of another pebble". It goes with what it has found out about the
// thing, and may be news
function learned(b, s, now) {
  const t = s.t || {}, f = b.finds, { ok } = s.out, kind = kindOf(b, s.it), a = kind && nameOf(b.world.things.get(s.it) || { id: '', kind }), it = topicOf(b.world, s.it) || kind;
  const news = (topic, text) => { s.news = { topic, text, all: ofTopic(topic, text), trial: true }; };
  if (s.do === 'stack' && t.placed?.length) {
    const high = t.tall || 0;
    if (high > 1 && high > f.tallest) {
      f.tallest = high;
      if (f.learn(it, 'tower', String(high), `the tallest pile so far was ${many(high)} high`, now) && high > 2) news(it, `${many(high)} of them can stay on top of each other`);
    }
  } else if ((s.do === 'throw' || s.do === 'roll') && s.to && t.goes) {
    const did = s.do === 'throw' ? 'thrown' : 'rolled', topic = topicOf(b.world, s.to) || kindOf(b, s.to) || (FAR_OFF.has(s.to) ? 'seed' : null), into = s.to === 'pond' ? 'into' : 'at';
    if (topic && !SOMEWHERE.has(topic) && f.learn(topic, `${a} ${did} ${into} it`, ok ? 'hit' : 'missed', s.to === 'pond' ? `${a} ${did} into {it} went in` : FAR_OFF.has(s.to) && s.to !== 'seed' ? `${a} ${did} over to the ledge ${ok ? 'landed there' : 'missed'}` : `${a} ${did} at {it} ${ok ? 'hit it' : 'missed'}`, now) && ok) {
      news(topic, s.to === 'pond' ? `${a} ${did} into it goes in with a splash` : `${a} ${did} at it can hit it`);
    }
  } else if (['take', 'push', 'pull'].includes(s.do) && isBig(b, s.it) && s.to && t.goes) {
    const how = say(b, s)[2].replace(`${name(b, s.it)} `, '');   // "dragged to the edge of the island"
    if (f.learn(it, `to ${s.to}`, ok ? 'there' : 'no', `{it} ${ok ? 'could' : "couldn't"} be ${how}`, now) && ok) news(it, `it can be ${how}`);
  }
}
