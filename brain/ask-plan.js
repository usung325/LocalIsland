// How the model writes a plan (plans.js). It gets a short list of what Hornet can do, and of the things and places here,
// each with a name of its own ("pebble 2"), and answers in a fixed shape with those words only. So it can put together
// something nobody thought of, and still say nothing that isn't a step code knows. Code checks every step after that.

import * as P from './perceive.js';
import * as Plans from './plans.js';
import * as Crafts from './crafts.js';
import * as Hands from '../server/hands.js';
import * as I from '../shared/island.js';
import { SMALL, SOFT } from '../shared/island.js';
import { nameOf } from '../server/places.js';

const DO = { take: 'take', push: 'push', pull: 'pull', throw: 'throw', roll: 'roll', stack: 'stack', 'knock over': 'topple', 'pick up': 'pickup', 'put down': 'putdown', 'look at': 'look', touch: 'touch',
  'go to': 'go', 'sit by': 'sit', 'stand still': 'wait', 'wander around': 'wander', drink: 'drink', eat: 'eat', nap: 'sleep', 'shake the tree': 'shake' };
const MADE = 'the new clay';   // what a step before made, or dug up
const PLACES = { 'the tree': 'tree', 'the stump': 'stump', 'the lantern': 'lantern', 'the big rock': 'bigrock', 'the pond': 'pond', 'the glowing thing': 'seed' };
const SOMEWHERE = { 'the edge of the island': 'edge', 'off the island': 'over', 'across the gap': 'across', 'the middle of the island': 'middle', 'beside the pond': 'bank', 'the ground': 'here' };
const NOTHING = 'nothing', NOWHERE = 'nowhere';
const ALONE = new Set(['eat', 'drink', 'sleep', 'wait', 'wander', 'shake']);   // what it does with nothing in particular: a thing named with one isn't "it" after that
const MOST = 15, ALIKE = 4;   // things on the list: the nearest ones, and of one kind this many before anything else that's here

// the words to write a plan with, now: { text, what, where, does }: a name → what it's the name of. does: what he can do, in the
// words of DO and of Crafts.words(), → { do, form }
export function words(b) {
  const p = b.hornet.body().translation(), what = new Map(), small = [], big = [], count = {}, nth = {};
  const all = Object.keys(b.seen).map((id) => ({ id, rec: b.world.things.get(id), at: b.world.poseOf(id)?.p, s: b.seen[id] }))
    .filter(({ id, rec, s, at }) => rec && at && !s.missing && ['loose', 'held'].includes(rec.state) && !rec.returning && (rec.state === 'held' || I.landAt(at[0], at[2]) === I.MAIN) && (SMALL.has(rec.kind) || SOFT.has(rec.kind) || rec.kind === 'plank' || rec.kind === 'rock') && !b.world.clay.dear(id))   // (a clay figure stays whole, and broken clay he only clears away)
    .map((x) => ({ ...x, d: x.rec.state === 'held' ? -1 : Math.hypot(x.at[0] - p.x, x.at[2] - p.z) - (x.rec.kind === 'plank' ? 9 : 0) })).sort((x, y) => x.d - y.d)
    .map((x) => ({ ...x, d: x.d + ((nth[x.rec.kind] = (nth[x.rec.kind] || 0) + 1) > ALIKE ? 20 : 0) })).sort((x, y) => x.d - y.d).slice(0, MOST);
  for (const { id, rec } of all) {
    const own = nameOf(rec), n = /^an? /.test(own) ? `${rec.kind} ${(count[rec.kind] = (count[rec.kind] || 0) + 1)}` : own;
    what.set(n, id);
    (SMALL.has(rec.kind) || SOFT.has(rec.kind) ? small : big).push(`${n} (${rec.kind === 'clay' ? `${own}, ` : ''}${P.sits(b.world, id) || b.seen[id].where})`);   // (clay can be anything: a ball, a bowl)
  }
  for (const [n, id] of Object.entries(PLACES)) what.set(n, id);
  const crafts = Crafts.words(b, all.map(({ rec }) => rec)), does = new Map([...Object.entries(DO).map(([k, v]) => [k, { do: v }]), ...crafts.does]);
  if (crafts.makes) what.set(MADE, '*made');
  const some = all.some(({ id }) => Hands.wet(b.hornet, id)) ? { ...SOMEWHERE, 'out of the pond': 'ashore' } : SOMEWHERE, where = new Map([...what, ...Object.entries(some)]);
  const text = `What it can do ("do"), with what ("what"), and where ("where"):
- take: carry a small thing, or drag a plank, to something or somewhere
- push, pull: a plank or a rock, to something or somewhere, or nowhere, only to see if it moves
- throw, roll: a small thing, at something, into the pond or off the island
- stack: put one small thing on top of something. A tower is one step for each: pebble 2 on pebble 1, then pebble 3 on pebble 2
- knock over: a pile that's there, or that was stacked
- pick up, put down, look at, touch, go to, sit by, stand still, wander around, drink, eat, nap, shake the tree
${crafts.lines.map((l) => `- ${l}\n`).join('')}Small things, to hold: ${small.join(', ') || 'none'}
Big things, only to drag or push: ${big.join(', ') || 'none'}
Places: ${Object.keys(PLACES).join(', ')}
Somewhere: ${Object.keys(some).join(', ')}
Use "${NOTHING}" and "${NOWHERE}" when a step needs no thing or no place.`;
  return { text, what, where, does };
}

// in what it says itself, the names on that list are only "a pebble"
export const plainly = (text) => text.replace(/\b(?:the |a |an )?(pebble|apple|shell|rock|ball|plank|clay|cord|blanket) \d+\b/gi, (_, kind) => (/^clay$/i.test(kind) ? 'the clay' : nameOf({ id: '', kind: kind.toLowerCase() })));

// the shape of the answer: more: what else it says, first
export function shape(w, more = {}, most = Plans.LIMITS.steps) {
  const step = { type: 'object', properties: { do: { type: 'string', enum: [...w.does.keys()] }, what: { type: 'string', enum: [NOTHING, ...w.what.keys()] }, where: { type: 'string', enum: [NOWHERE, ...w.where.keys()] } }, required: ['do', 'what', 'where'] };
  return { type: 'object', properties: { ...more, steps: { type: 'array', items: step, maxItems: most } }, required: [...Object.keys(more), 'steps'] };
}

// as much of an idea of its own as can be done: the steps up to the first one that can't
export function readSome(b, w, list) {
  const all = read(b, w, list, true);
  for (let n = (list?.length || 0) - 1; !all.steps && n > 0; n--) { const some = read(b, w, list.slice(0, n), true); if (some.steps) return some; }
  return all;
}

// its answer as steps for a plan: { steps }, or { no: why it can't be done }. Any pebble will do, unless it's on top of
// something, or named again: that's the very same one. (Clay always is the very one: a ball of it isn't a bowl.) A pebble it has stacked is the pile, to throw at or knock over
export function read(b, w, list, own = false) {   // own: an idea of its own, that leaves out what's done already
  if (!Array.isArray(list)) return { no: 'there was no answer' };
  const any = (ref) => { const rec = ref && b.world.things.get(ref); return rec && /^an? /.test(nameOf(rec)) && SMALL.has(rec.kind) && rec.kind !== 'clay' && !/on top of/.test(P.sits(b.world, ref) || '') ? `*${rec.kind}` : ref; };
  const steps = [], piled = new Set();
  let made = null;   // what the last steps made: { form, n }
  let them = null;   // the small things in the last step that had new ones, by name
  for (const s of list) {
    if (!s || !w.does.has(s.do) || (s.what !== NOTHING && !w.what.has(s.what)) || (s.where !== NOWHERE && !w.where.has(s.where))) return { no: 'it named something that is not here' };
    const { do: does, form } = w.does.get(s.do), makes = Crafts.NEW[does] === 'clay', first = (ref) => (ref === '*made' && !made && makes ? null : ref);   // ("make a clay bowl, the new clay": that's what it will be)
    const what = first(w.what.get(s.what)), at = makes || does === 'splash' ? null : w.where.get(s.where), new1 = what === '*made', new2 = at === '*made';
    if (new1 || new2 || Crafts.VERB[does]) {   // the steps in crafts.js, and what's done with the clay that came of them
      if ((new1 || new2) && !made) return { no: 'it has not made anything yet' };
      const bowl = (does === 'fill' || does === 'pour') && !new1 && Crafts.bowlFor(b, what), over = does === 'pour' && !at && what !== bowl ? what : at;   // ("pour water over, the tree": that's where)
      const it = new1 ? '*clay' : (bowl === false ? what : bowl) || null, to = new2 ? '*clay' : over === 'here' ? null : over || null, word = made?.n > 1 ? 'them' : 'it', as = { ...(new1 ? { it: word } : {}), ...(new2 && !new1 ? { to: word } : {}) };
      steps.push({ do: does, it: Crafts.NEW[does] && !new1 && b.world.things.get(it)?.kind !== 'clay' ? `*${Crafts.NEW[does]}` : new1 ? it : any(it), to, ...(form || (new2 && made.form === 'bowl') ? { form: form || 'bowl' } : {}), ...(new1 || new2 ? { as } : {}) });
      if (makes) made = made && !new1 && made.form === (form || null) ? { form: made.form, n: made.n + 1 } : { form: form || null, n: 1 };
      them = null;
      continue;
    }
    const had = steps.length, it = s.what === NOTHING ? null : w.what.get(s.what), to = s.where === NOWHERE ? null : w.where.get(s.where), small = SMALL.has(b.world.things.get(to)?.kind);
    if (does === 'stack') {
      steps.push({ do: does, it: any(it), to: small ? any(to) : to, ...(small && !piled.has(to) ? { apart: true } : {}) });
      piled.add(it);
      if (small) piled.add(to);
    } else if (does === 'topple') steps.push({ do: does, it: piled.has(it) ? null : it || to, to: null, ...(piled.has(it) && them?.names.size === 1 ? { as: { it: 'it' } } : {}) });
    else steps.push({ do: does, it: does === 'look' || does === 'touch' ? it : any(it), to: piled.has(to) && (does === 'throw' || does === 'roll') ? '*pile' : to && small ? any(to) : to });
    if (does === 'topple' || ALONE.has(does) || !SMALL.has(b.world.things.get(it)?.kind)) continue;
    const step = steps[had], last = steps[had - 1], as = (n) => (n === them.names.size ? (n > 1 ? 'them' : 'it') : `${Plans.many(n)} of them`);
    if (small && them?.names.has(to) && step.to === `*${b.world.things.get(to).kind}` && does !== 'stack') step.as = { to: as(them.names.size) };
    if (!them?.names.has(it)) {   // a new one, or one more of the same
      if (them?.do === does && (them.to === to || them.names.has(to))) them.names.add(it);
      else them = { do: does, to, names: new Set(small && does === 'stack' ? [it, to] : [it]) };
    } else if (step.it?.[0] === '*') {
      if (last.as?.it && last.do === does && last.to === step.to && !last.names.has(it)) {
        steps.pop();
        last.names.add(it);
        last.as.it = as(last.n = last.names.size);
      } else Object.assign(step, { as: { ...step.as, it: as(1) }, names: new Set([it]) });
    }
  }
  const left = own ? Plans.undone(b, steps) : steps;
  return steps.length && !left.length ? { no: 'that is done already' } : Plans.check(b, left);
}

export const PLANNER = 'You turn what someone suggests into steps for a small creature. You are exact: you never swap what they asked for something else.';

// someone's own words, as a question. again: why the last answer wouldn't do
export function whatTheyMean(text, w, again = '') {
  return `Someone whispered this to the creature: "${text}"\n\nFirst say in the plainest English what they want it to do ("means"), starting with a verb, in under 15 words. Then give the steps for exactly that, in order: `
    + 'every part of it, with the things and places they named, and nothing they didn\'t ask for. '
    + '"Put two pebbles on the stump and knock them off" would be: stack, pebble 1, the stump. stack, pebble 2, pebble 1. knock over, pebble 2, nowhere. When they name something to reach or to make, give steps that could work. When they don\'t ask for anything, or it can\'t be done with these steps, give no steps.'
    + `${again ? `\n\nThe last try wasn't right: ${again}. Try again.` : ''}\n\n${w.text}`;
}
