// The steps of a plan that make, join, break and pour. plans.js has all the others, and runs these too, so they go together:
// "make a ball of clay and throw it at the tree", "lift one end of the long plank onto the big rock, then jump on it".
//
//   make   { form, n }   a ball, a bowl, a flat cake or something tall (form) out of clay: a soft piece he knows of, or he digs
//   dig    { n }         a lump of clay out of the bank         twist  { n }   a cord out of reeds
//   tie    { it, to }    two planks. He lays one on the other first and twists a cord, when that's what it takes
//   untie  { it, to }    from that one, or from all it's tied to
//   prop   { it, to }    one end of a plank, up on something
//   tip    { it }        knock over something tall that's made of clay. (Piles are plans.js's)
//   jump   { it, n }     on a plank or a piece of clay. form 'broken': to break it. A plank's end he lays on something first
//   spread { it, to }    the blanket, over something or out on the grass
//   fill   { it }        a clay bowl, with water from the pond   pour   { to }  that over something: he fills it first
//   splash { n }         about in the pond
//
// A step only says what it takes next. server/doings.js does it, and physics says how it went. k is what these borrow from
// plans.js: wait, got (picks it up first), down (puts down what's in his hands), pick, there, knows, many (a number as a word).

import * as I from '../shared/island.js';
import { wet } from '../server/hands.js';
import { DOING_RULES, canDig, canHaul, canShape, cordsAbout, leansOn, liftable, meeting, restsFor, weakSpot } from '../server/doings.js';
import { finding, KEY, MOVES } from './making.js';
import { nameOf } from '../server/places.js';
import { several } from '../shared/names.js';

export const VERB = {   // to do it, doing it, did it
  make: ['make', 'making', 'made'], dig: ['dig up', 'digging up', 'dug up'], twist: ['twist', 'twisting', 'twisted'], tie: ['tie', 'tying', 'tied'], untie: ['untie', 'untying', 'untied'], prop: ['lift', 'lifting', 'lifted'], tip: ['knock over', 'knocking over', 'knocked over'],
  jump: ['jump', 'jumping', 'jumped'], break: ['break', 'breaking', 'broke'], spread: ['spread', 'spreading', 'spread'], fill: ['fill', 'filling', 'filled'], pour: ['pour', 'pouring', 'poured'], water: ['water', 'watering', 'watered'], splash: ['splash', 'splashing', 'splashed'],
};
export const FORMS = {   // one of them, more of them, and what it is when the clay has been named already
  ball: ['a ball of clay', 'balls of clay', 'a ball'], bowl: ['a clay bowl', 'clay bowls', 'a bowl'], flat: ['a flat cake of clay', 'flat cakes of clay', 'a flat cake'], tall: ['something tall out of clay', 'tall pieces of clay', 'something tall'],
};
export const NEW = { make: 'clay', dig: 'clay', twist: 'cord' };   // steps that have something new at the end, and what kind
const TIMES = ['', '', ' twice', ' three times', ' four times', ' five times', ' six times'];
const RESTS = new Set(['stump', 'bigrock']);   // places an end of a plank can lie on. Rocks and other planks will do, too
const DRAPED = new Set(['stump', 'bigrock', 'rock', 'plank', 'clay']);   // what a blanket stays on
const TOWS = 0.045;    // t: two planks tied together, and heavier than this, hardly move when he drags them. He doesn't come up with that himself
const TRIES = 3, BENDS = 0.15;   // m: how long an arm his weight needs on a plank before that means anything (planks.js)

const usable = (b, r) => !!r && b.world.clay.bowl(r) && r.props.wet < 2 && !b.world.clay.inside(r.id).length && !b.world.joins.of(r.id).length;   // a bowl that can hold water
const canEmpty = (b, r) => !!r && b.world.clay.bowl(r) && r.props.wet < 2 && !b.world.joins.of(r.id).length && b.world.clay.inside(r.id).every((id) => I.SMALL.has(b.world.things.get(id)?.kind));   // or could, once he has taken out what's in it
const soft = (r) => r?.kind === 'clay' && r.props.wet > 0 && !r.props.open;
const bowls = (b) => [...b.world.things.values()].filter((r) => b.world.clay.bowl(r) && ['loose', 'held'].includes(r.state));

// the bowl to fill or to pour out of: the one that was named, or else the nearest one that can hold water. Null: none of them can
export function bowlFor(b, ref) {
  if (b.world.clay.bowl(b.world.things.get(ref))) return ref;
  const p = b.hornet.body().translation(), far = (r) => { const at = b.world.poseOf(r.id)?.p; return r.state === 'held' || !at ? -1 : Math.hypot(at[0] - p.x, at[2] - p.z); };
  return bowls(b).filter((r) => usable(b, r)).sort((x, y) => far(x) - far(y))[0]?.id || null;
}

// ---- ideas of its own ----
// what an idea of its own can start with (own.js), when the model doesn't think of one: [how likely, step]
export function starts(own) {
  const b = own.brain, w = b.world, h = b.hornet, draw = (list) => own.draw(list), planks = own.bigs(), rests = ['stump', 'bigrock', ...own.bigs('rock')], out = [];
  const lump = canDig(w) || h.spots().some((s) => s.kind === 'clay' && b.seen[s.id] && canShape(h, s.id) && !w.clay.dear(s.id));
  if (lump) { const form = draw(Object.keys(FORMS)); out.push([3, { do: 'make', form, n: /ball|flat/.test(form) && b.random() < 0.3 ? 2 : 1 }], [1, { do: 'dig' }]); }
  const up = planks.filter((id) => liftable(h, id) && !leansOn(w, id));
  if (up.length) out.push([2, { do: 'prop', it: draw(up), to: draw(rests) }]);
  const pairs = up.flatMap((x) => planks.filter((y) => y !== x && !w.joins.whole(x).includes(y)).map((y) => [x, y]));
  if (pairs.length && w.joins.list.filter((j) => j.how === 'tied').length < 2) { const [it, to] = draw(pairs); out.push([1.5, { do: 'tie', it, to }]); }
  const tied = w.joins.list.find((j) => j.how === 'tied' && planks.includes(j.a) && planks.includes(j.b));
  if (tied) out.push([1, { do: 'untie', it: tied.a, to: tied.b }]);
  if (tied && w.weight(tied.a) < TOWS) out.push([1, { do: 'take', it: tied.a, to: draw(['stump', 'tree', 'lantern', 'middle']) }]);
  const cloth = h.spots().find((s) => s.kind === 'blanket' && b.seen[s.id]);
  if (cloth) out.push([1.5, { do: 'spread', it: cloth.id, to: draw([null, ...rests, ...planks]) }]);
  if (bowlFor(b)) out.push([1.5, { do: 'fill', it: bowlFor(b) }]);
  return out;
}

// and what more there is to do with what such a step left: small: any kind of small thing here. Undefined when s isn't one of these
export function after(own, s, small) {
  const b = own.brain, w = b.world, draw = (list) => own.draw(list), it = small && `*${small}`, gone = (id) => !!id && id[0] !== '*' && w.things.has(id) && !w.bodies.has(id), clay = { it: '*clay', n: s.n || 1, as: { it: s.n > 1 ? 'them' : 'it' } }, one = s.n > 1 ? null : clay;
  const aim = () => draw(['tree', 'stump', 'lantern', 'bigrock', 'pond', ...own.bigs()]), careful = Object.keys(w.planks.whole).length > 0;   // one broken plank is enough
  if (VERB[s.do] && (gone(s.it) || gone(s.to))) return [];   // it fell off the island since, or someone took it
  switch (s.do) {
    case 'make': return {
      ball: [[3, { do: 'throw', ...clay, to: aim() }], [2, { do: 'stack', ...clay, to: draw(['stump', 'bigrock', ...own.bigs()]) }], one && [1, { do: 'jump', ...one }], one && [1, { do: 'roll', ...one, to: aim() }]],
      bowl: [it && [4, { do: 'stack', it, to: '*clay', form: 'bowl', n: 1 + Math.floor(b.random() * 2), as: { to: 'it' } }], one && [1, { do: 'take', ...one, to: draw(['lantern', 'tree', 'middle']) }]],
      flat: [one ? it && [2, { do: 'stack', it, to: '*clay', as: { to: 'it' } }] : [2, { do: 'stack', ...clay, to: '*clay' }], [1, { do: 'stack', ...clay, to: 'stump' }], one && [1, { do: 'jump', ...one }]],
      tall: one ? [[3, { do: 'tip', it: '*clay', as: one.as }], it && small !== 'clay' && [2, { do: 'throw', it, to: '*clay', as: { to: 'it' } }]] : [],
    }[s.form] || [];
    case 'dig': return one ? [[3, { do: 'make', ...one, form: draw(Object.keys(FORMS)) }], [2, { do: 'throw', ...one, to: aim() }], [1, { do: 'jump', ...one }]] : [[1, { do: 'stack', ...clay, to: 'stump' }]];
    case 'tip': return [[1, { do: 'look', it: s.it, as: s.as || { it: 'it' } }]];
    case 'twist': { const [x, y] = own.bigs().filter((id) => liftable(b.hornet, id)); return y ? [[2, { do: 'tie', it: x, to: y }]] : []; }
    case 'tie': return [w.weight(s.it) + (w.joins.whole(s.it).includes(s.to) ? 0 : w.weight(s.to)) < TOWS && [4, { do: 'take', it: s.it, to: draw(['stump', 'bigrock', 'tree', 'lantern', 'middle']) }], [1, { do: 'pull', it: s.it }], it && [1, { do: 'stack', it, to: s.it }]];
    case 'untie': return [[1, { do: 'take', it: s.it, to: draw(['stump', 'tree', 'lantern', 'middle']) }]];
    case 'prop': return [it && [3, { do: 'stack', it, to: s.it, n: 1 + Math.floor(b.random() * 3) }], it && [2, { do: 'roll', it, to: s.it }], !careful && [1, { do: 'jump', it: s.it }]];
    case 'jump': return w.things.get(s.it)?.kind === 'plank' ? [[1, { do: 'look', it: s.it }]] : [];
    case 'spread': return s.to ? [[2, { do: 'look', it: s.it }], [1, { do: 'touch', it: s.it }], [1, { do: 'pickup', it: s.it }]] : [[3, { do: 'sit', it: s.it }], [1, { do: 'sleep' }]];
    case 'fill': return [[3, { do: 'pour', it: s.it, to: draw(['tree', 'tree', 'bigrock', 'stump', ...own.bigs('rock')]) }], [1, { do: 'take', it: s.it, to: draw(['lantern', 'tree', 'stump']) }]];
    case 'pour': return s.to ? [[1, { do: 'look', it: s.to }]] : [];
    case 'splash': return [[1, { do: 'sit', it: 'pond' }]];
    default: return s.to === '*clay' && s.as?.to ? [[1, { do: 'look', it: '*clay', as: { it: 'it' } }]] : undefined;   // a pebble it put in the new bowl, or threw at it
  }
}

// a few plans with these that people could suggest about a thing: lists of steps. plank: another one than that
export function ideas(b, id, kind, plank) {
  const w = b.world, h = b.hornet, dug = canDig(w), rec = w.things.get(id), ball = { do: 'make', it: '*clay', form: 'ball' }, thrown = (to) => dug && [ball, { do: 'throw', it: '*clay', to, as: { it: 'it' } }];
  const long = ['plank-long', 'plank-medium'].find((x) => w.things.has(x) && b.seen[x] && liftable(h, x) && !leansOn(w, x) && x !== id), up = kind === 'plank' && liftable(h, id) && !leansOn(w, id), pebbles = (it, n) => ({ do: 'stack', it: '*pebble', to: it, n });
  switch (kind || id) {
    case 'plank': return [up && [{ do: 'prop', it: id, to: 'stump' }, pebbles(id, 2)], up && plank && !w.joins.whole(id).includes(plank) && w.weight(id) + w.weight(plank) < TOWS && [{ do: 'tie', it: id, to: plank }, { do: 'take', it: id, to: 'stump' }]];
    case 'claybank': return dug ? [[{ ...ball, n: 2 }, { do: 'stack', it: '*clay', to: 'stump', n: 2, as: { it: 'them' } }], [{ ...ball, form: 'tall' }, { do: 'tip', it: '*clay', as: { it: 'it' } }], [{ ...ball, form: 'bowl' }, { do: 'stack', it: '*pebble', to: '*clay', form: 'bowl', as: { to: 'it' } }]] : [];
    case 'stump': return [dug && [ball, { do: 'stack', it: '*clay', to: 'stump', as: { it: 'it' } }]];
    case 'bigrock': return [long && [{ do: 'prop', it: long, to: 'bigrock' }, { do: 'jump', it: long }]];
    case 'tree': case 'pond': return [thrown(id)];
    case 'cord': return [long && b.seen['plank-short'] && !w.joins.whole(long).includes('plank-short') && [{ do: 'tie', it: 'plank-short', to: long }], [{ do: 'take', it: id, to: 'lantern' }]];
    case 'blanket': return [[{ do: 'take', it: id, to: 'tree' }, { do: 'spread', it: id, as: { it: 'it' } }, { do: 'sit', it: id, as: { it: 'it' } }]];
    case 'clay': {
      const { form } = rec.props, bowl = usable(b, rec) && [{ do: 'fill', it: id }, { do: 'pour', it: id, to: 'tree' }], [first, last] = rec.props.wet ? ['throw', 'stack'] : ['stack', 'throw'];
      if (rec.props.open || rec.left?.gift || w.joins.of(id).length) return [];
      if (form === 'bowl') return [bowl, !w.clay.inside(id).length && [{ do: 'stack', it: '*pebble', to: id }]];
      if (form === 'tall') return [[{ do: 'tip', it: id }], [{ do: 'throw', it: '*pebble', to: id }]];
      return [first, last].map((x) => [{ do: x, it: id, to: x === 'throw' ? 'tree' : 'stump' }]);
    }
    default: return [];
  }
}

// one of the usual things it did with these (making.js), as the step it comes down to: [step, the clay or cord that came of it],
// or null, also when it never got to that
export const LEADS = { clay: 2, prop: 2, bowl: 1, water: 1, twist: 1, tie: 1, untie: 1, jump: 1, splash: 1, blanket: 1 };   // how many times those can lead on to something more
export function lastOf(b, th) {
  const how = th.how || {};
  if (!KEY[th.kind]?.some((move) => (th.did || []).includes(move))) return null;
  switch (th.kind) {
    case 'clay': return [{ do: 'make', it: '*clay', form: how.form }, how.made || th.thing];
    case 'prop': return [{ do: 'prop', it: th.thing, to: how.on }];
    case 'bowl': return b.world.things.get(how.bowl)?.water ? [{ do: 'fill', it: how.bowl }] : null;
    case 'water': return [{ do: 'pour', it: how.bowl, to: th.thing }];
    case 'twist': return [{ do: 'twist' }, how.cord];
    case 'tie': case 'untie': return [{ do: th.kind, it: th.thing, to: how.with }];
    case 'jump': return [{ do: 'jump', it: th.thing }];
    case 'splash': return [{ do: 'splash' }];
    case 'blanket': return [{ do: 'spread', it: th.thing, to: how.on || null }];
    default: return null;
  }
}

// ---- in words ----
// it, to: what they're called here. words(verb, rest): that verb in its three forms, with the rest after it
export function say(b, s, { it, to, many, words }) {
  const n = s.n || 1, times = TIMES[n] || '';
  switch (s.do) {
    case 'make': { const [one, some, short] = FORMS[s.form] || FORMS.ball; return words('make', s.it[0] !== '*' || s.as?.it ? `${short} out of ${it}` : n > 1 ? `${many(n)} ${some}` : one); }
    case 'dig': return words('dig', n > 1 ? `${many(n)} lumps of clay` : 'a lump of clay');
    case 'twist': return words('twist', n > 1 ? `${many(n)} cords out of reeds` : 'a cord out of reeds');
    case 'tie': { const [x, y] = [s.it, s.to].map((id) => b.world.things.get(id)?.props); return words('tie', x?.broken && y?.broken && x.of === y.of ? `the two ${several(nameOf(b.world.things.get(s.it)))} together` : `${it} to ${to}`); }
    case 'untie': return words('untie', to ? `${it} from ${to}` : it);
    case 'prop': return words('prop', `one end of ${it} onto ${to}`);
    case 'tip': return s.as?.it ? words('tip', it).map((x) => x.replace(/^(\S+) over (.*)$/, '$1 $2 over')) : words('tip', it);
    case 'jump': return s.form === 'broken' ? words('break', it) : words('jump', `on ${it}${times}`);
    case 'spread': return words('spread', to ? `${it} over ${to}` : `${it} out on the grass`);
    case 'fill': return words('fill', `${it || (bowls(b).length === 1 ? 'the clay bowl' : 'a clay bowl')} with water`);
    case 'pour': return s.to === 'tree' ? words('water', 'the tree') : words('pour', to ? `water over ${to}` : 'the water out on the grass');
    case 'splash': return words('splash', `about in the pond${times}`);
    default: return null;
  }
}

// how a step went, once it's over, or null when it's only that he did it. past: that he did it, in words
export function went(b, s, [line, , past], { ok, why }) {
  const t = s.t || {};
  if (s.do === 'jump' && t.got && ok) return `${past.replace(/^broke /, 'jumped on ')}, ${t.got === 'nothing happened' ? 'but' : 'and'} ${t.got}`;
  if (s.do === 'make' && s.form === 'tall' && ok && (t.stands || t.fell)) return `${past}, ${t.stands ? `and it stands${t.fell ? ', though it fell over the first time' : ''}` : 'but it fell over'}`;
  if (s.do === 'prop' && ok && t.up) return `${past}, and it stayed${t.slid ? `, after it slid off ${t.slid > 1 ? 'twice' : 'once'}` : ''}`;
  return null;
}

// a plan of only this step is one of his own things to do as well (making.js), and those go on a little longer: he looks at
// what he made, and tugs at the knot. Whether c, off his menu, is that one. null: there is none
export function usual(b, s) {
  const pair = (a, b) => [a, b].sort().join(' '), is = (id) => !s.it || (s.it[0] === '*' ? id === 'claybank' || b.world.things.get(id)?.kind === s.it.slice(1) : id === s.it);
  if (s.n > 1 || s.as) return null;
  switch (s.do) {
    case 'make': return (c) => c.kind === 'clay' && c.which === s.form && is(c.thing);
    case 'twist': case 'splash': return (c) => c.kind === s.do;
    case 'tie': return (c) => c.kind === 'tie' && pair(c.thing, c.which) === pair(s.it, s.to);
    case 'untie': return (c) => c.kind === 'untie' && (s.to ? pair(c.thing, c.which) === pair(s.it, s.to) : [c.thing, c.which].includes(s.it));
    case 'prop': return (c) => c.kind === 'prop' && c.thing === s.it && c.which === s.to;
    case 'jump': return s.form ? null : (c) => c.kind === 'jump' && is(c.thing);
    case 'spread': return (c) => c.kind === 'blanket' && c.which === (s.to || 'grass');
    case 'pour': return s.to ? (c) => c.kind === 'water' && c.thing === s.to : null;
    default: return null;
  }
}

// a blanket lies over it, by then: there's nothing to put on top of it
export function covered(b, id, before) {
  const w = b.world, last = before.findLast((x) => x.it === '*blanket' || w.things.get(x.it)?.kind === 'blanket');
  return last ? last.do === 'spread' && last.to === id : w.soft.hides(id);
}

// something tall that's made of clay: one that stands there, or the one that was made just before
export const tall = (b, s, before) => (s.it?.[0] === '*' ? !!s.as?.it && before.findLast((x) => NEW[x.do] === 'clay')?.form === 'tall' : b.world.things.get(s.it)?.props?.form === 'tall');

// ---- can it be done? ----
// { no: why not }, or { add: steps it takes first }. s may change, but never into something else than was meant. before: the
// steps before it. name(ref): what it's called, kind(ref): what it is
export function check(b, s, before, name, kind) {
  const w = b.world, h = b.hornet, it = s.it && name(s.it), to = s.to && name(s.to), made = (k, form = null) => before.some((x) => NEW[x.do] === k && (!form || x.form === form)), add = [];
  const plank = (ref) => kind(ref) === 'plank', moves = (id) => before.some((x) => x.it === id && x.to), at = (id) => { const o = !w.poseOf(id) && h.places.find((x) => x.id === id); return o ? [o.x, 0, o.z] : w.poseOf(id)?.p; };
  // a plank that's in the pond, or too far from where one of its ends is to go: he drags it there first
  const bring = (id, on) => { const p = at(id), q = at(on); if (p && q && !moves(id) && liftable(h, id) && (wet(h, id) || Math.hypot(p[0] - q[0], p[2] - q[2]) > DOING_RULES.haul.far)) add.push({ do: 'take', it: id, to: on }); };
  switch (s.do) {
    case 'make': {
      s.to = null;
      if (!FORMS[s.form]) return { no: "clay can't be made into that" };
      if (!s.it) s.it = '*clay';
      if (kind(s.it) !== 'clay') return { no: `nothing can be made out of ${it}` };
      const rec = w.things.get(s.it);
      if (rec && !soft(rec)) return { no: `${it} is too ${rec.props.open ? 'broken' : 'dry'} to make anything of` };
      if (s.it[0] === '*' && !s.as?.it && !made('clay') && !canDig(w) && !h.spots().some((x) => x.kind === 'clay' && soft(w.things.get(x.id)) && !w.clay.dear(x.id))) return { no: 'there is no soft clay to use' };
      if (s.n > 3) s.n = 3;
      return { add };
    }
    case 'dig': Object.assign(s, { it: '*clay', to: null }); if (s.n > 3) s.n = 3; return canDig(w) ? { add } : { no: 'there is enough clay about already' };
    case 'twist': Object.assign(s, { it: '*cord', to: null }); if (s.n > DOING_RULES.cords) s.n = DOING_RULES.cords; return cordsAbout(w) < DOING_RULES.cords ? { add } : { no: 'there are enough cords about already' };
    case 'tie': {
      if (!s.it || !s.to) return { no: 'it takes two planks to tie together' };
      const other = [s.it, s.to].find((x) => !plank(x));
      if (other) return { no: `only planks can be tied together, and not ${name(other)}` };
      if (w.joins.whole(s.it).includes(s.to) && !before.some((x) => x.do === 'untie')) return { no: `${it} and ${to} are tied together already` };
      const [light, heavy] = [s.it, s.to].sort((x, y) => w.weight(x) - w.weight(y));
      if (wet(h, heavy) && !moves(heavy)) add.push({ do: 'take', it: heavy, to: 'ashore' });
      if (!moves(heavy)) bring(light, heavy);
      return { add };
    }
    case 'untie': {
      if (s.it && !plank(s.it)) return { no: `${it} isn't tied to anything` };
      const tied = s.it ? w.joins.of(s.it).filter((j) => j.how === 'tied' && (!s.to || j.a === s.to || j.b === s.to)) : [];
      const will = before.some((x) => x.do === 'tie' && [x.it, x.to].includes(s.it) && (!s.to || [x.it, x.to].includes(s.to)));
      return tied.length || will ? { add } : { no: s.to ? `${it} isn't tied to ${to}` : `${it || 'nothing here'} isn't tied to anything` };
    }
    case 'prop':
      if (!plank(s.it)) return { no: `${it || 'that'} has no end to lift` };
      if (!s.to || !(RESTS.has(s.to) || ['rock', 'plank'].includes(kind(s.to)))) return { no: `a plank wouldn't stay up on ${to || 'that'}` };
      if (w.joins.whole(s.it).includes(s.to)) return { no: `${it} is tied to ${to}` };
      if (plank(s.to) && wet(h, s.to) && !moves(s.to)) add.push({ do: 'take', it: s.to, to: 'ashore' });
      bring(s.it, s.to);
      return { add };
    case 'tip': s.to = null; return tall(b, s, before) ? { add } : { no: `${it || 'that'} can't be knocked over` };
    case 'jump': {
      s.to = null;
      const k = kind(s.it);
      if (k !== 'plank' && k !== 'clay') return { no: s.it ? `jumping on ${it} would do nothing` : 'there is nothing to jump on' };
      if (k === 'plank' && s.it[0] !== '*' && !moves(s.it)) {
        const p = at(s.it), [far, on] = p ? [...RESTS].map((r) => [Math.hypot(at(r)[0] - p[0], at(r)[2] - p[2]), r]).sort((x, y) => x[0] - y[0])[0] : [0];
        if (s.form === 'broken' && far > DOING_RULES.haul.far - 0.8 && liftable(h, s.it) && weakSpot(w, s.it).arm < BENDS && !before.some((x) => x.do === 'prop' && x.it === s.it)) add.push({ do: 'take', it: s.it, to: on });   // it breaks best with one end up on one of those
        else if (wet(h, s.it)) add.push({ do: 'take', it: s.it, to: 'ashore' });
      }
      return { add };
    }
    case 'spread': {
      const all = [...w.things.values()].filter((r) => r.kind === 'blanket' && ['loose', 'held'].includes(r.state));
      if (!s.it) s.it = all.length === 1 ? all[0].id : '*blanket';
      if (!all.length) return { no: 'there is no blanket here' };
      if (kind(s.it) !== 'blanket') return { no: `${it} can't be spread out` };
      if (s.to && !(DRAPED.has(s.to) || DRAPED.has(kind(s.to)))) return { no: `the blanket wouldn't stay on ${to}` };
      return { add };
    }
    case 'fill': case 'pour': {
      if (s.do === 'fill') s.to = null;
      if (s.to === 'pond' || s.to === 'seed') return { no: s.to === 'pond' ? 'the pond has enough water' : 'the glowing thing is out of reach' };
      const one = s.it && s.it[0] !== '*' ? w.things.get(s.it) : null, all = bowls(b);
      if (s.it && !(one && w.clay.bowl(one)) && !(s.it === '*clay' && (s.as?.it || made('clay', 'bowl')))) return { no: `${it} can't hold water` };
      if (!one) s.it = null;
      if (canEmpty(b, one) || (!one && all.some((r) => canEmpty(b, r)))) return { add };
      if (!all.length && !made('clay', 'bowl')) return { no: 'there is no bowl to hold the water' };
      return { no: all.some((r) => w.clay.bowl(r) && r.props.wet < 2) ? 'there is something in the bowl' : 'a clay bowl has to dry first, before it can hold water' };
    }
    case 'splash': Object.assign(s, { it: null, to: null }); return { add };
    default: return { add };
  }
}

// what of these it can do as things are now, in plain words, for what the model is told (ask-plan.js)
export function can(b) {
  const w = b.world, known = knownTo(b), planks = known.filter((r) => r.kind === 'plank').length, clay = canDig(w) || known.some(soft);
  return [clay && 'make a ball, a bowl, a flat cake or something tall out of clay', planks && 'lift one end of a plank onto something', planks > 1 && 'tie two planks together', w.joins.list.some((j) => j.how === 'tied') && 'untie them',
    cordsAbout(w) < DOING_RULES.cords && 'twist a cord out of reeds', `jump on ${[planks && 'a plank', (clay || known.some((r) => r.kind === 'clay')) && 'clay'].filter(Boolean).join(' or on ') || 'something'}`,
    known.some((r) => r.kind === 'blanket') && 'spread the blanket over something', bowls(b).some((r) => usable(b, r)) && 'fill the clay bowl with water and pour it over something', 'splash about in the pond'].filter(Boolean);
}
const knownTo = (b) => [...b.world.things.values()].filter((r) => ['loose', 'held'].includes(r.state) && b.seen[r.id] && !b.seen[r.id].missing);
// the cords and blankets there are: ["two cords", "a blanket"]
export const cloths = (b) => ['cord', 'blanket'].flatMap((kind) => { const all = knownTo(b).filter((r) => r.kind === kind); return all.length > 1 ? [`${all.length === 2 ? 'two' : 'three'} ${several(nameOf(all[0]))}`] : all.map((r) => nameOf(r)); });
// and what people might say about it, as ask-plan.js shows it to the model: what they say, what they'd like, how far he can do
// that, and what he does then
export function examples(b) {
  const w = b.world, known = knownTo(b), planks = known.filter((r) => r.kind === 'plank').map((r) => nameOf(r));
  return [
    (canDig(w) || known.some(soft)) && ['make a cup and put some fruit in it', 'a clay bowl with an apple in it', 0, 'make a clay bowl', 'put an apple in it'],
    planks.length > 0 && ['a ramp for the stones, up that huge rock', 'a plank up against the big rock, and a pebble on it', 0, `lift one end of ${planks[0]} onto the big rock`, 'roll a pebble at it'],
    planks.length > 1 && ['build a raft and sail away', 'planks tied together, on the water', 1, `tie ${planks[0]} to ${planks[1]}`, 'push them into the pond'],
  ].filter(Boolean);
}

// a cord or a blanket, for the steps in plans.js: carried, put somewhere, looked at. A blanket goes over things. s may become
// that. Returns why not, or nothing
export function light(s, it, to) {
  if (s.do === 'push' || s.do === 'pull') s.do = 'take';
  if ((s.do === 'throw' || s.do === 'take') && s.to === 'pond') { s.do = 'take'; return ''; }
  if (s.do === 'stack' && /blanket/.test(it) && (DRAPED.has(s.to) || DRAPED.has(to))) { s.do = 'spread'; return ''; }
  if (s.do === 'stack') s.do = 'take';   // a cord only slides off: beside it, then
  return s.do === 'throw' || s.do === 'roll' ? `${it} is too light to ${s.do}` : s.do === 'topple' ? `${it} can't be knocked over` : '';
}

// ---- doing it: what a step takes next ----
// as in plans.js: { move, target, ... } for his body, { ok } when it's done, or { fail: why }
const near = (h, list) => { const p = h.body().translation(); return list.map((x) => [x, Math.hypot(x.x - p.x, x.z - p.z)]).sort((x, y) => x[1] - y[1])[0]?.[0].id || null; };
const lies = (b, kind, now, k, ok) => b.hornet.spots().filter((x) => x.kind === kind && x.loose && k.knows(b, x.id) && !I.inPond(x.x, x.z) && (b.hornet.unreachable.get(x.id) || 0) <= now && ok(b.world.things.get(x.id), x));

// whether they lie still, or don't in all the time he has waited. Nothing is lifted or laid on while it moves
const settled = (b, t, ...ids) => ids.every((id) => b.world.bodies.get(id)?.isSleeping() !== false) || (t.still = (t.still || 0) + 1) > 9;

const standing = (b, id) => { const { x, z } = b.world.bodies.get(id).rotation(); return 1 - 2 * (x * x + z * z) > 0.85; };   // upright, or nearly

// one after another, until there are as many as he wants
function some(b, s, t, k, move, target, can, enough) {
  const made = (t.made ||= []), n = s.n || 1;
  if (made.length >= n) return { ok: '' };
  if (made.length && b.hornet.holding) return k.down;
  if (!can) return made.length ? { ok: `there were ${enough} then`, some: true } : { fail: `there were ${enough} already` };
  return t.no?.[move] > 1 ? { fail: t.why || 'there was no way there' } : { move, target };
}

// a cord in his hands first: one that lies about, or he twists one
function cord(b, t, now, k, then) {
  const h = b.hornet, w = b.world;
  if (h.held()?.kind === 'cord') return then();
  const loose = near(h, lies(b, 'cord', now, k, () => !t.no?.pickup));
  if (loose) return k.got(b, loose, t, then);
  if (cordsAbout(w) >= DOING_RULES.cords) return { fail: 'there was no cord left for it' };
  return t.no?.twist > 1 ? { fail: t.why || 'there was no way to the reeds' } : { move: 'twist', target: null };
}

// a bowl of water in his hands first
function bowlful(b, s, t, now, k, then) {
  const h = b.hornet, w = b.world, held = h.held();
  t.id = s.it || (held && usable(b, held) ? held.id : t.id && canEmpty(b, w.things.get(t.id)) ? t.id : near(h, lies(b, 'clay', now, k, (r) => usable(b, r))) || near(h, lies(b, 'clay', now, k, (r) => canEmpty(b, r))));
  const bowl = t.id && w.things.get(t.id);
  if (!bowl) return { fail: 'there was no bowl for it' };
  if (!canEmpty(b, bowl)) return { fail: bowl.props.wet < 2 ? 'there was something in the bowl' : 'the bowl was still too soft to hold water' };
  const [first] = w.clay.inside(t.id);
  if (first) {   // what's in it comes out first, one thing after another
    if (t.taking !== first) Object.assign(t, { taking: first, grabs: 0 });
    return h.holding ? k.down : k.got(b, first, t, () => k.down);
  }
  if (t.taking) { if (h.holding === t.taking) return k.down; Object.assign(t, { taking: null, grabs: 0 }); }
  if (bowl.water && s.do === 'fill') return { ok: t.goes ? '' : 'it was full already' };
  return k.got(b, t.id, t, () => (bowl.water ? then() : t.no?.fill > 1 ? { fail: t.why || 'there was no way to the water' } : { move: 'fill', target: 'pond' }));
}

const RUN = {
  make(b, s, t, now, k) {
    const h = b.hornet, w = b.world, n = s.n || 1, made = (t.made ||= []), any = s.it[0] === '*' && !s.as?.it, good = (r) => soft(r) && !w.clay.dear(r.id) && !made.includes(r.id);
    if (h.watch) return k.wait();   // does it stand?
    if (made.length >= n) return { ok: '' };
    if (!t.use) {
      const held = h.held();
      t.use = !any ? k.pick(b, s, t, now, made) : good(held) ? held.id : near(h, lies(b, 'clay', now, k, (r) => good(r) && r.props.form === 'lump'));
      if (!t.use && any && canDig(w) && !(t.no?.dig > 1)) return { move: 'dig', target: 'claybank' };
      if (!t.use && any) t.use = near(h, lies(b, 'clay', now, k, (r) => good(r) && r.props.form !== s.form && r.props.form !== 'bowl'));   // something he made before, then
      if (!t.use) return made.length ? { ok: `there was only enough soft clay for ${k.many(made.length)}`, some: true } : { fail: 'there was no soft clay for it' };
    }
    const rec = w.things.get(t.use), body = w.bodies.get(t.use);
    if (!rec || !k.there(b, t.use)) return { fail: "it wasn't there any more" };
    if (!soft(rec)) return { fail: `it was too ${rec.props.open ? 'broken' : 'dry'} to make anything of` };
    if (h.holding === t.use) return k.down;
    if (t.no?.shape > 1) return { fail: t.why || 'there was no way to get to it' };
    if (canShape(h, t.use)) return { move: 'shape', target: t.use, form: s.form };
    if (!body.isSleeping()) return (t.still = (t.still || 0) + 1) < 9 ? k.wait(1.5) : { fail: "it wouldn't lie still" };
    return w.joins.of(t.use).length ? { fail: 'it was stuck to something' } : k.got(b, t.use, t, () => k.down);   // up on something, or in the pond: down on the grass first
  },
  dig: (b, s, t, now, k) => some(b, s, t, k, 'dig', 'claybank', canDig(b.world), 'enough lumps of clay about'),
  twist: (b, s, t, now, k) => some(b, s, t, k, 'twist', null, cordsAbout(b.world) < DOING_RULES.cords, 'enough cords about'),
  tie(b, s, t, now, k) {
    const h = b.hornet, w = b.world, both = [s.it, s.to];
    if (!both.every((x) => k.there(b, x))) return { fail: "one of them wasn't there any more" };
    if (w.joins.whole(s.it).includes(s.to)) return { ok: t.goes ? '' : 'they were tied together already' };
    if (h.watch) return k.wait();
    if (t.no?.tie > 2) return { fail: t.why || "it wouldn't hold" };
    if (meeting(w, s.it, s.to)) return cord(b, t, now, k, () => ({ move: 'tie', target: s.it, with: s.to }));
    if (!settled(b, t, ...both)) return k.wait(1.5);   // still coming down on each other
    if ((t.hauls || 0) >= TRIES) return { fail: "they wouldn't stay on top of each other" };
    const way = [both, [s.to, s.it]].find(([x, on]) => !(t.no?.haul > 1) && liftable(h, x) && canHaul(h, x, on));   // one has to lie on the other first
    if (!way) return { fail: both.some((x) => liftable(h, x)) ? 'there was no way to lay one on the other' : 'they were too heavy to lay on each other' };
    return { move: 'haul', target: way[0], on: way[1] };
  },
  untie(b, s, t, now, k) {
    const w = b.world, j = k.there(b, s.it) && w.joins.of(s.it).find((x) => x.how === 'tied' && (!s.to || x.a === s.to || x.b === s.to));
    if (!j) return t.goes ? { ok: '' } : { fail: "it wasn't tied to anything" };
    return t.no?.untie > 1 ? { fail: t.why || "there was no getting at the knot" } : { move: 'untie', target: s.it, with: j.a === s.it ? j.b : j.a };
  },
  prop(b, s, t, now, k) {
    const h = b.hornet;
    if (h.watch) return k.wait();
    if (!k.there(b, s.it)) return { fail: "it wasn't there any more" };
    if (t.up || leansOn(b.world, s.it) === s.to) return { ok: t.hauls ? '' : 'it was up there already' };
    const tied = h.world.joins.whole(s.it).length > 1 ? " with what it's tied to" : '';
    if (!liftable(h, s.it)) return { fail: `it was too heavy to lift${tied}` };
    if (!settled(b, t, s.it, s.to)) return k.wait(1.5);
    if ((t.hauls || 0) >= TRIES || t.no?.haul) return { fail: t.slid ? `it slid off${t.slid > 1 ? ' every time' : ''}` : tied ? `it wouldn't go up there${tied}` : t.why || "it wouldn't go up there" };
    return { move: 'haul', target: s.it, on: s.to };
  },
  jump(b, s, t, now, k) {
    const h = b.hornet, w = b.world, broken = s.form === 'broken', most = broken ? TRIES : s.n || 1, id = k.pick(b, s, t, now);
    if (h.watch) return k.wait();
    if (t.broke) return { ok: '' };
    if (!id) return t.goes ? { ok: '' } : { fail: "it wasn't there any more" };
    if ((t.goes || 0) >= most || (broken && t.squashed)) return broken ? { fail: t.squashed ? `it only ${t.got.replace(/^it /, '')}` : t.got === 'nothing happened' ? 'nothing happened' : 'it held' } : { ok: '' };
    if (h.holding === id) return k.down;
    if (broken && w.things.get(id).kind === 'plank' && w.bodies.get(id).isSleeping() && weakSpot(w, id).arm < BENDS && (t.hauls || 0) < TRIES && liftable(h, id)) {   // it only breaks with its ends held up: one of them goes up on something
      const p = w.bodies.get(id).translation(), far = (o) => Math.hypot(o.x - p.x, o.z - p.z) + (RESTS.has(o.id) ? 0 : 3), on = restsFor(h, id).filter((o) => !t.tried?.includes(o.id)).sort((x, y) => far(x) - far(y)).slice(0, 5).find((o) => canHaul(h, id, o.id))?.id;
      if (on) { (t.tried ||= []).push(on); return { move: 'haul', target: id, on }; }
    }
    if (!w.bodies.get(id).isSleeping()) return (t.still = (t.still || 0) + 1) < 9 ? k.wait(1.5) : { fail: "it wouldn't lie still" };
    return t.no?.jump ? { fail: t.why || 'there was no way to get on it' } : { move: 'jump', target: id };
  },
  spread(b, s, t, now, k) {
    if (t.goes) return { ok: '' };
    const id = k.pick(b, s, t, now);
    if (!id) return { fail: 'there was no blanket to be found' };
    return t.no?.spread > 1 ? { fail: t.why || 'there was no room for it' } : k.got(b, id, t, () => ({ move: 'spread', target: s.to }));
  },
  fill: (b, s, t, now, k) => bowlful(b, s, t, now, k, () => ({ ok: '' })),
  pour: (b, s, t, now, k) => (t.goes ? { ok: '' } : t.no?.pour > 1 ? { fail: t.why || 'there was no way there' } : bowlful(b, s, t, now, k, () => ({ move: 'pour', target: s.to }))),
  tip(b, s, t, now, k) {
    if (b.hornet.watch) return k.wait(1.5);
    if (t.down) return { ok: '' };
    const id = k.pick(b, s, t, now);
    if (!id) return { fail: 'it was gone' };
    if ((t.goes || 0) > 1 || t.no?.topple) return { fail: t.why || "it wouldn't fall over" };
    return b.world.bodies.get(id) && standing(b, id) ? { move: 'topple', target: id } : { ok: 'it had fallen over by itself' };
  },
  splash: (b, s, t) => ((t.goes || 0) >= (s.n || 1) ? { ok: '' } : t.no?.splash ? { fail: t.why || 'there was no way there' } : { move: 'splash', target: 'pond' }),
};
export const run = (b, s, t, now, k) => RUN[s.do](b, s, t, now, k);

// his body did one of these moves for a step. e: what happened. Returns whether it was one of them
export function moved(b, s, t, m, e) {
  if (!MOVES.has(m.move)) return false;
  if (e.missed) { (t.no ||= {})[m.move] = (t.no[m.move] || 0) + 1; return true; }
  if (m.move === 'dig' || m.move === 'twist') {
    t.grabs = 0;
    if (s.do === m.move) { (t.made ||= []).push(e.thing); t.id = e.thing; } else if (s.do === 'make') t.use = e.thing;
    return true;
  }
  if (m.move === 'shape') { (t.made ||= []).push(m.target); t.id = m.target; t.use = null; }
  if (m.move === 'haul') { t.hauls = (t.hauls || 0) + 1; t.hauled = m.target; if (e.lost) t.why = "it wouldn't go up there"; return true; }
  if (m.move === 'jump') { t.got = finding(m, e); if (e.broke) Object.assign(t, { broke: e.broke, made: e.broke }); if (e.squashed) t.squashed = true; }
  if (m.move === 'fill') { t.grabs = 0; if (s.do !== 'fill') return true; }
  t.goes = (t.goes || 0) + 1;
  return true;
}

// and he saw how it turned out: does it stay up there, does it stand?
export function saw(s, e) {
  const t = s.t;
  if (e.knocked) { t.down = e.saw === 'it fell over'; return; }
  if (e.leans) { if (e.saw === 'it stayed') t.up = true; else t.slid = (t.slid || 0) + 1; }
  if (e.saw === 'it stands') t.stands = true;
  if (e.saw === 'it fell over') {
    t.fell = (t.fell || 0) + 1;
    if (t.fell < 2 && s.do === 'make') { t.made = t.made.filter((x) => x !== e.thing); t.use = e.thing; }   // once more, then
  }
}
export const isTrial = (s) => ['tie', 'prop', 'jump', 'tip'].includes(s.do) || (s.do === 'make' && s.form === 'tall');
