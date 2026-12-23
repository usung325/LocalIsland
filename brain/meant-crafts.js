// What someone means when it's about making, tying, breaking, covering or pouring: the steps in crafts.js, read out of their
// own words. meant.js reads everything else, and asks here first, one part of what they said at a time. The same goes here:
// every word has to end up in the plan, and what isn't clear, the model reads.

import * as Plans from './plans.js';
import { liftable, meeting, restsFor } from '../server/doings.js';
import * as I from '../shared/island.js';
import { verbs } from './words.js';

// ---- things ----
// what clay can be called: "a ball of clay", "the clay bowl", "a cup", "a piece of clay"
const SHAPE = 'bowls?|cups?|pots?|mugs?|dish(?:es)?|vases?|balls?|pancakes?|cakes?|plates?|tiles?|dis[ck]s?|towers?|pillars?|columns?';
export const NOUN = [
  ['clay', new RegExp(`^(?:(?:flat |tall |round |broken |soft |dry |wet )*(?:(?:lumps?|pieces?|bits?|chunks?|blobs?|balls?|cakes?|pancakes?|bowls?) of (?:broken |soft |dry |wet )?clay|clay (?:${SHAPE}|lumps?|pieces?|bits?)|clay)|(?:bowls?|cups?|pots?|mugs?|vases?))\\b\\s*`)],
  ['plank', /^(?:broken )?(?:pieces?|bits?|halves|half) of (?:the |a |an |that |those |your )?(?:(?:long|longest|medium|middle|short|shortest|broken|snapped) )?(?:planks?|logs?|boards?)\b\s*|^broken (?:planks?|logs?|boards?|pieces?|halves|half)\b\s*|^(?:halves|half)\b\s*/],
  ['cord', /^(?:cords?|ropes?|strings?|twine)\b\s*/], ['blanket', /^(?:picnic )?(?:blankets?|rugs?)\b\s*/],
];
const FORMS = [['bowl', /\b(?:bowls?|cups?|pots?|mugs?|dish(?:es)?|vases?)\b/], ['ball', /\b(?:balls?|round)\b/], ['flat', /\b(?:flat|pancakes?|cakes?|plates?|tiles?|dis[ck]s?)\b/], ['tall', /\b(?:tall|towers?|pillars?|columns?)\b/], ['piece', /\bbroken\b/], ['lump', /\blumps?\b/]];
export const formOf = (text) => FORMS.find(([, re]) => re.test(text))?.[0] || null;
export const manyOf = (word) => /\b(?:bowls|cups|pots|mugs|dishes|vases|balls|pancakes|cakes|plates|tiles|dis[ck]s|towers|pillars|columns|lumps|pieces|bits|chunks|blobs|cords|ropes|strings|blankets)\b/.test(word);

// a piece of a plank that broke: which plank, or 'any'. Nothing when they mean a whole one ("a piece of wood" is any plank)
export function broken(adj, word) {
  if (!/\b(?:broken|pieces?|bits?|halves|half)\b/.test(word) && !adj.some((a) => /^(?:snapped|cracked|splintered)$/.test(a)) || /of wood$/.test(word)) return {};
  const [, size] = `${word} ${adj.join(' ')}`.match(/\b(long|medium|middle|short)(?:est)?\b/) || [];
  return { piece: size ? `plank-${size === 'middle' ? 'medium' : size}` : 'any', plural: /\b(?:pieces|bits|halves|broken (?:planks|logs|boards))\b/.test(word) };
}
// the pieces of that plank there are, out of these. And what's left of a plank they name: its longest piece, or itself
export const piecesOf = (b, all, piece) => all.filter((id) => { const r = b.world.things.get(id); return r?.props.broken && (piece === 'any' || r.props.of === piece); });
export const leftOf = (b, id) => (b.world.things.has(id) ? id : piecesOf(b, [...b.world.bodies.keys()], id).sort((x, y) => b.world.things.get(y).props.length - b.world.things.get(x).props.length)[0] || id);

// the pieces of clay that look like that, the nearest first, and what's broken last
const pieces = (b, form) => {
  const p = b.hornet.body().translation(), props = (s) => b.world.things.get(s.id).props, far = (s) => Math.hypot(s.x - p.x, s.z - p.z) + (props(s).open ? 20 : 0);
  return b.hornet.spots().filter((s) => s.kind === 'clay' && (!form || (props(s).form || 'lump') === form)).sort((x, y) => far(x) - far(y)).map((s) => s.id);
};
// which one they mean, as refer() in meant.js says it: an id, '*clay' for any, or null
export function refer(ctx, x, where, which) {
  const { b } = ctx, held = b.hornet.held();
  if (x.noun === 'blanket') return held?.kind === 'blanket' ? held.id : b.hornet.spots().find((s) => s.kind === 'blanket')?.id || '*blanket';
  if (x.noun === 'cord') return '*cord';
  if (where) return which(ctx, 'clay', where, (id) => !x.form || (b.world.things.get(id).props.form || 'lump') === x.form);
  if (x.form && x.form !== 'lump') return held?.kind === 'clay' && held.props.form === x.form ? held.id : pieces(b, x.form)[0] || null;
  return '*clay';
}
// "the ball", when the only ball about is made of clay: that one, or null
export const ball = (ctx, x, where, which) => (pieces(ctx.b, 'ball').length || ctx.b.hornet.held()?.props?.form === 'ball' ? refer(ctx, { ...x, noun: 'clay', form: 'ball' }, where, which) : null);
// knocking over something tall made of clay: "make a clay tower and knock it over". piled: whether there's a pile about, which
// "the tower" would be. Undefined when it's about something else
export function tip(ctx, x, piled) {
  if (ctx.last === '*clay' && ctx.form === 'tall' && (['it', 'one', 'pile'].includes(x.noun) || (x.noun === 'clay' && (!x.form || x.form === 'tall')))) return [{ do: 'tip', it: '*clay', to: null, as: { it: 'it' } }];
  const [it] = pieces(ctx.b, 'tall');
  if ((x.noun === 'clay' && x.form === 'tall') || (x.noun === 'pile' && !piled && !ctx.piled && it)) return it ? [{ do: 'tip', it, to: null }] : [{ do: 'make', it: '*clay', to: null, form: 'tall' }, { do: 'tip', it: '*clay', to: null, as: { it: 'it' } }];
  return undefined;
}

// "the ball", "the clay", "the cord", when he has only just made that: it's "it" then
export const isLast = (ctx, x) => !!x && ((x.noun === 'ball' && ctx.form === 'ball') || (x.noun === 'clay' && ctx.last === '*clay' && (!x.form || x.form === ctx.form)) || (x.noun === 'cord' && ctx.last === '*cord')) && !x.det.some((d) => /^(a|an|another|some|two|three|new|every|each|all.*)$/.test(d));

// "a ball of clay" to throw or to put somewhere, when there is none: the step that makes it. It's "it" then
export function missing(ctx, x) {
  if (x?.noun !== 'clay' || !['ball', 'bowl', 'flat', 'tall'].includes(x.form) || isLast(ctx, x) || x.det.some((d) => /^(the|that|this|those|these|your|each|every|all.*|any.*)$/.test(d)) || pieces(ctx.b, x.form).length || ctx.b.hornet.held()?.props?.form === x.form) return null;
  const n = Math.min(x.n || (x.plural ? 2 : 1), 3);
  Object.assign(ctx, { last: '*clay', kind: 'clay', n, piled: false, wet: false, place: null, form: x.form });
  return { do: 'make', it: '*clay', to: null, form: x.form, n };
}

// ---- what they want ----
const MAKE = verbs('make|build|shape|form|mold|mould|sculpt|create|craft|model'), INTO = verbs('turn|roll|press|squeeze|make|shape|form|mold|mould|squash|knead|sculpt'), FLATTEN = verbs('flatten');
const DIG = verbs('dig up|dig out|dig for|dig'), TWIST = verbs('twist|weave|braid|plait'), TIE = verbs('tie up|tie|fasten|bind|connect|join|attach|lash'), UNTIE = verbs('untie|undo|loosen|unfasten|separate|disconnect');
const END = verbs('lift up|lift|raise|put|lay|set|place|rest|prop up|prop|lean|tilt|hoist|stack up|stack|pile up|pile'), JUMP = verbs('jump up and down|jump|hop|stomp|leap|bounce'), BREAK = verbs('break|snap|smash|crack|crush|squash|squish|split');
const COVER = verbs('cover up|cover|wrap up|wrap|hide'), SPREAD = verbs('spread out|spread|drape|put|lay|throw|hang|place|drop|set'), FILL = verbs('fill up|fill'), WATER = verbs('water'), POUR = verbs('pour out|pour|tip out|empty|dump|splash');
const MEND = verbs('mend|fix|repair|glue');
const FETCH = verbs('bring|give|take|carry|get'), SPLASH = verbs('splash|paddle|play|jump|hop|wade');
const ALL = [MEND, MAKE, FLATTEN, DIG, TWIST, TIE, UNTIE, JUMP, BREAK, COVER, SPREAD, FILL, WATER, POUR, SPLASH, END];
export const isCraft = (part) => ALL.some((re) => re.test(part));   // whether a new part of what they say can start like this

const TIMES = { once: 1, twice: 2, 'two times': 2, '2 times': 2, 'three times': 3, '3 times': 3, 'four times': 4, 'a few times': 3 };
const WITH_CORD = /\s*\b(?:with|using) (?:a|the|some|one|your|that) (?:new |long )?(?:cords?|ropes?|strings?)$/, WATERY = /^(?:some |the |a (?:little|bit of) )?water\b\s*/;
const CLAYISH = /^(?:(?:the|some|a|an|that|this|your|any) )?(?:(?:lump|piece|bit|chunk|blob)s? of )?(?:soft |wet |fresh )?clay$/;

// what's nearest to a plank of all that would hold one end of it up: the stump, the big rock, a rock. Or null
const nearestRest = (b, id) => {
  const t = b.world.bodies.get(id)?.translation(), far = (s) => Math.hypot(s.x - t.x, s.z - t.z) - s.r;
  return t ? restsFor(b.hornet, id).filter((s) => ['stump', 'bigrock'].includes(s.id) || (Plans.kindOf(b, s.id) === 'rock' && Plans.knows(b, s.id))).sort((x, y) => far(x) - far(y))[0]?.id || null : null;
};

// how much room there is around a thing: from the pond, and from the edge of the island
const roomAt = (b, id) => { const t = b.world.bodies.get(id).translation(); return Math.min(Math.hypot(t.x - I.POND.x, t.z - I.POND.z) - I.BANK, (1 - I.landEdge(I.MAIN, t.x, t.z)) * 7); };

// a thing in their words, all of them: { id, x }, or null when something is left over
function ref(ctx, text, k) {
  const x = k.thing(text);
  if (!x || (x.noun !== 'it' && (x.plural || x.n > 1 || x.det.some((d) => /^(each|every|all|both)\b/.test(d))))) return null;   // (which ones those are, the model has to say)
  let where = null;
  if (x.rest) {
    const p = x.rest.match(k.PREP), y = p && k.thing(x.rest.slice(p[0].length)), at = y && !y.rest && k.place(ctx, p[1], y, false, 'take');
    if (!at?.to || Plans.SOMEWHERE.has(at.to)) return null;
    where = at.to;
  }
  if (isLast(ctx, x)) return { id: ctx.last, x, as: 'it' };
  const id = k.refer(ctx, x, 'take', null, where);
  return id ? { id, x, as: x.noun === 'it' && id[0] === '*' ? (x.many ? 'them' : 'it') : null } : null;
}

// what to make something of: { it, as }, or null when it isn't clay. "Some clay" is any
function clayFor(ctx, text, k) {
  if (CLAYISH.test(text) && !/^(?:the|that|this) /.test(text)) return { it: '*clay' };
  const got = ref(ctx, text, k), kind = got && Plans.kindOf(ctx.b, got.id);
  return kind === 'clay' ? { it: got.id, ...(got.as ? { as: { it: 'it' } } : {}) } : null;
}

// something made of clay, in their words: { form, n, clay: whether they say so, rest }, or null
function shaped(text) {
  const [all, det = '', what = ''] = text.match(new RegExp(`^((?:(?:a|an|the|another|one|some|two|three|2|3|a couple of|little|small|tiny|nice|new|big|round|flat|tall|really) )*)(?:something (tall|flat|round)|(?:clay )?(?:${SHAPE})(?: of clay)?|(?:thing|piece) of clay|clay thing)\\b`)) || [];
  if (!all) return null;
  const form = formOf(all), n = /\b(?:two|2|couple)\b/.test(det) ? 2 : /\b(?:three|3)\b/.test(det) ? 3 : manyOf(all) ? 2 : 1;
  return form && { form, n, clay: /\bclay\b/.test(text), tower: /\b(?:tower|pillar|column)/.test(all), rest: text.slice(all.length).trim(), what };
}

// what they said is one of these steps: "it" is this from now on
function done(ctx, steps, last, more = {}) {
  const kind = Plans.kindOf(ctx.b, last);
  if (last !== ctx.last) Object.assign(ctx, { prev: ctx.last, was: null });
  Object.assign(ctx, { last, kind, n: 1, piled: false, wet: false, place: null, form: null, spread: null, any: null, ...(kind === 'plank' ? { word: 'plank' } : {}), ...more });
  for (const s of steps) for (const id of [s.to, s.it]) if (id && id[0] !== '*' && Plans.isBig(ctx.b, id)) { ctx.used.push(id); ctx.big = id; }
  return steps;
}
// the same, after steps that have been done already (meant.js, spokeOf())
export function spokeOf(b, steps) {
  const s = steps.at(-1), made = steps.findLast((x) => ['make', 'dig'].includes(x.do));
  return { ...(made && (made === s || /\b(?:it|them)$/.test(s.as?.it || '')) ? { form: made.form || 'lump' } : b.world.things.get(s.it)?.kind === 'clay' ? { form: b.world.things.get(s.it).props.form || 'lump' } : {}),
    ...(s.do === 'fill' ? { last: s.it || '*clay', form: 'bowl', full: true } : {}), ...(s.do === 'pour' && s.to ? { last: s.to, kind: null } : {}), ...(s.do === 'tie' || s.do === 'untie' ? { pair: [s.it, s.to] } : {}) };
}

// what they say in more than one way, said in the way that's read here. Before meant.js cleans up the rest
const HOLDS_UP = '(?:the |a |that |this )?(?:tree stump|stump|big (?:rock|stone)|boulder|rocks?|(?:other|long|medium|short|next) (?:plank|log|board|one))';
export function clean(text) {
  return text.replace(/\btree(?: is|'s) (?=(?:\w+ ){0,2}thirsty\b)/, 'tree looks ')   // (with an "is" it would only be talk)
    .replace(/\b(cords?|ropes?|strings?) (?:out of|from|with) (?:the |some )?reeds?\b(?: (?:by|in|at|from) the pond)?/g, '$1')
    // "dig up some clay to make a bowl": that's what it's to become
    .replace(/[,\s]+(?:to|so (?:that )?(?:you|i|we) can(?: then)?|and then|then) (?=(?:make|shape|form|build|mold|sculpt) (?:(?:a|an|the|some|another|two|three|it|that|little|small|nice|round|flat|tall) )*(?:into )?(?:(?:a|an) )?(?:(?:little|small|nice|round|flat|tall) )*(?:clay |something (?:tall|flat|round)|bowls?|cups?|pots?|mugs?|balls?|pancakes?|flat cakes?|cakes?)\b)/g, ', then ')
    // "make a bowl with a pebble in it"
    .replace(/\b((?:make|shape|form|build|mold|sculpt) (?:(?:a|an|the|another|little|small|nice|clay) )*(?:bowl|cup|pot|mug)) with ([^,;.]+?) (?:in|inside)(?: (?:it|of it|there))?$/, '$1, then put $2 in it')
    // "drag the plank so it leans on the stump": one end of it goes up there
    .replace(new RegExp(`\\b(?:push|pull|drag|move|take|bring|put|set|lift|get|shove|haul)\\w* ((?:the |a |that |this )?(?:\\w+ )?(?:plank|log|board)|it)(?: up| over)*[,\\s]+(?:to|so (?:that )?(?:it|one end)(?: can| could| will)?|until (?:it|one end)) (?:leans?|rests?) (?:up )?(?:on|onto|against|over) (?=${HOLDS_UP}\\b)`, 'g'), 'lean $1 against ');
}

// one part of what they said, as steps. undefined: it isn't about any of this. null: it is, but not clearly enough for code.
// k: what meant.js reads things and places with
export function clause(ctx, part, k) {
  const { b } = ctx, w = b.world, planks = () => k.bigs(ctx, 'plank'), at = (a) => (a?.id === '*clay' && !a.as ? (a.x.form && pieces(b, a.x.form)[0]) || pieces(b, null).find((id) => !w.clay.bowl(w.things.get(id))) : a?.id);   // "over the clay": the nearest piece, and not the bowl he pours with
  let m, rest;
  const starts = (re) => { m = part.match(re); if (m) rest = part.slice(m[0].length).trim(); return !!m; };

  // out of clay
  const make = (f, of) => (of ? done(ctx, [{ do: 'make', ...of, to: null, form: f.form, n: f.n }], '*clay', { form: f.form, n: f.n }) : null);
  if (starts(INTO)) {   // "roll the clay into a ball", "turn it into a bowl"
    const [, what, into] = rest.match(/^(.+?) (?:up )?(?:into|in to) (.+)$/) || [], f = into && shaped(into), of = f && !f.rest && clayFor(ctx, what, k);
    if (of) return make(f, of);
    if (/^roll/.test(m[1]) && shaped(rest)?.clay && !shaped(rest).rest && shaped(rest).form === 'ball' && !pieces(b, 'ball').length) return make(shaped(rest), { it: '*clay' });   // "roll a ball of clay", when there is none to roll
  }
  if (starts(FLATTEN)) { const of = clayFor(ctx, rest, k); return of ? make({ form: 'flat', n: 1 }, of) : undefined; }
  if (starts(MAKE)) {
    const f = shaped(rest);
    if (f && (f.clay || !f.tower) && (f.what !== 'round')) {   // (a tower is made of pebbles, unless they say so)
      if (!f.rest) return make(f, { it: '*clay' });
      const [, of] = f.rest.match(/^(?:out of|from|with|of|using) (.+)$/) || [];
      return of ? make(f, clayFor(ctx, of, k)) : null;
    }
    if ((m = rest.match(/^(a|another|one|some|two|three|2|3|the)? ?(?:new |long |good )*(cords?|ropes?|strings?)(?: (?:out of|from|with|of) (?:the |some )?reeds?)?$/))) return cords(m);
    const ramp = rest.match(/^(?:a|the|another) (?:(?:little|small|big|nice|wooden|steep) )*ramp(?: (?:with|out of|from|of) (.+?))?(?: (?:to|onto|on|up to|up|against) (.+))?$/);
    if (!ramp) return /\bramp\b/.test(rest) ? null : undefined;
    const [, wood = '', onto] = ramp, any = /^(?:(?:a|the|some) )?(?:wood|planks?|logs?|boards?)$/.test(wood) || !wood;   // a ramp is a plank with one end up on something
    if (onto) return prop(any ? 'a plank' : wood, onto) || null;
    const id = any ? planks().find((p) => liftable(b.hornet, p)) : ref(ctx, wood, k)?.id, on = id && Plans.kindOf(b, id) === 'plank' && nearestRest(b, id);
    return on ? done(ctx, [{ do: 'prop', it: id, to: on }], id) : null;
  }
  if (starts(DIG)) {
    if (/\b(?:hole|pit|tunnel|grave)\b/.test(rest)) return null;
    const got = rest.replace(/\s*(?:out of|from|in|at|by) (?:the )?(?:clay )?(?:bank|ground|pond|patch)(?: of clay)?$/, ''), n = /^(?:two|2) /.test(got) ? 2 : /^(?:three|3) /.test(got) ? 3 : 1;
    return !got || CLAYISH.test(got.replace(/^(?:two|2|three|3|more|some more|another|one) /, '')) ? done(ctx, [{ do: 'dig', it: '*clay', to: null, n }], '*clay', { n, form: 'lump' }) : null;
  }

  // cords and knots
  if (/\b(?:cord|rope|string)s? (?:a?round)\b/.test(part) && !UNTIE.test(part)) return null;   // round something isn't beside it
  function cords(m) { const n = { two: 2, 2: 2, three: 3, 3: 3 }[m[1]] || 1; return done(ctx, [{ do: 'twist', it: '*cord', to: null, n }], '*cord', { n }); }
  if (starts(TWIST)) return (m = rest.match(/^(?:(a|another|one|some|two|three|2|3|the) )?(?:new |long |good )*(cords?|ropes?|strings?|reeds?)(?: (?:out of|from|with|of|into) (?:the |some |a )?(?:reeds?|cord|rope))?$/)) ? cords(m) : undefined;
  if (starts(UNTIE)) {
    const all = w.joins.list.filter((j) => j.how === 'tied'), what = rest.replace(/^(?:the |that )?(?:knots?|cords?|ropes?)(?: (?:on|around|round|from|of|between|holding))?\s*/, '').replace(/\s*(?:from each other|apart)$/, ''), [, x, , y] = what.match(/^(.+?) (from|and) (.+)$/) || [];
    if (!what || (/^(?:the |both |two |all the )*(?:planks|logs|boards|pieces|them)$/.test(what) && !ctx.pair)) return all.length ? done(ctx, all.map((j) => ({ do: 'untie', it: j.a, to: j.b })), all[0].a, { pair: [all[0].a, all[0].b] }) : [{ do: 'untie', it: planks()[0] || null, to: null }];
    if (/^(?:them|(?:the|both) (?:planks|logs|boards))$/.test(what)) return done(ctx, [{ do: 'untie', it: ctx.pair[0], to: ctx.pair[1] }], ctx.pair[0], { pair: ctx.pair });
    const a = ref(ctx, x || what, k), c = y && ref(ctx, y, k);
    return a && (!y || c) ? done(ctx, [{ do: 'untie', it: a.id, to: c ? c.id : null }], a.id) : null;
  }
  if (starts(MEND)) {   // the way he can: he ties the pieces together
    const x = k.thing(rest.replace(/\s*(?:back )?(?:together|again|up)$/, '')), size = x?.adj.find((a) => /^(?:long|medium|short)$/.test(a)), two = x?.noun === 'plank' && !x.rest && piecesOf(b, planks(), x.piece || (size ? `plank-${size}` : 'any')).slice(0, 2);
    if (!two) return undefined;
    if (two.length < 2) { ctx.no = 'there is no broken plank here'; return null; }
    return done(ctx, [{ do: 'tie', it: two[0], to: two[1] }], two[0], { pair: two });
  }
  if (starts(TIE)) {
    const what = rest.replace(WITH_CORD, '').replace(ctx.last === '*cord' ? /\s*\b(?:with|using) (?:it|that)$/ : /$^/, '').replace(/\s*(?:next )?(?:to|with) each other$/, '').trim(), [, x, y] = what.match(/^(.+?) (?:to|and|onto|with) (.+)$/) || [];
    let two = null;
    if (x) {
      const a = ref(ctx, x, k);
      if (a && Plans.isBig(b, a.id)) ctx.used.push(a.id);
      const c = a && ref(ctx, y, k);
      if (!c) return null;
      two = [a.id, c.id];
    } else if (/^(?:them|these|those)$/.test(what)) two = ctx.pair;
    else if (/^(?:(?:the|two|both|its|of the) )*(?:pieces|bits|parts)$/.test(what)) two = ctx.pair || piecesOf(b, planks(), 'any').slice(0, 2);
    else if (/^(?:(?:the|two|both|some|2|of the|your) )*(?:planks|logs|boards|sticks|pieces of wood)$/.test(what) || (k.thing(what)?.piece && !k.thing(what).rest && k.thing(what).plural)) {   // two that lie on each other already, or the nearest two
      const { piece } = k.thing(what), all = piece ? piecesOf(b, planks(), piece) : planks(), touch = all.flatMap((p) => { const m = meeting(w, p); return m ? [[p, m.with]] : []; })[0];
      two = ctx.pair || touch || (all.length > 1 ? all.slice(0, 2) : null);
    }
    return two?.length > 1 ? done(ctx, [{ do: 'tie', it: two[0], to: two[1] }], two[0], { pair: two }) : null;
  }

  // one end of a plank up on something: "lean the plank against the big rock", "put the short plank on the stump"
  function prop(what, onto) {
    const a = ref(ctx, what, k);
    if (!a || Plans.kindOf(b, a.id) !== 'plank') return undefined;
    if (!ctx.used.includes(a.id)) ctx.used.push(a.id);
    if (/^(?:each other|one another)$/.test(onto)) return null;
    const c = ref(ctx, onto, k);
    return c ? done(ctx, [{ do: 'prop', it: a.id, to: c.id }], a.id, { pair: Plans.kindOf(b, c.id) === 'plank' ? [a.id, c.id] : null }) : undefined;
  }
  if (starts(END)) {
    const heap = rest.match(/^((?:(?:the|all|both|two|three|some|these|your) )*)(planks|logs|boards|(?:broken )?pieces(?: of the (?:(?:long|medium|short|broken) )?(?:plank|log|board))?)(?: up)?(?: (?:on top of|onto|on|against) (.+))?$/), other = /^(?:each other|one another)$/.test(heap?.[3] || 'each other');
    if (heap && (heap[3] || /^(?:stack|pil)/.test(m[1]))) {   // "stack the planks": one end of each onto the one with the most room around it. "On the stump": of each of them up there
      const bits = /pieces/.test(heap[2]) && (k.thing(heap[2])?.piece || 'any'), all = (bits ? piecesOf(b, planks(), bits) : planks()).slice(0, /two|both/.test(heap[1]) ? 2 : 3), on = other ? [...all].sort((x, y) => roomAt(b, y) - roomAt(b, x))[0] : ref(ctx, heap[3], k)?.id;
      if (all.length < 2 || !on) return null;
      if (other || ['stump', 'bigrock'].includes(on) || Plans.kindOf(b, on) === 'rock') return done(ctx, all.filter((it) => it !== on).map((it) => ({ do: 'prop', it, to: on })), all.find((it) => it !== on), { pair: other ? [all.find((it) => it !== on), on] : null });
    }
    const end = /^(?:one|an|the|the other) (?:end|side) of /, one = end.test(rest), [, what, prep, onto] = rest.replace(end, '').match(/^(.+?)(?: up)? (on top of|up onto|up on|onto|on to|on|against|over) (.+)$/) || [];
    const leans = one || /^(?:lean|prop|tilt|lift|rais|hoist)/.test(m[1]), x = what && k.thing(what);
    if (x?.noun === 'it' && !x.many && /^(?:lean|prop|tilt)/.test(m[1]) && Plans.kindOf(b, ctx.last) !== 'plank' && Plans.kindOf(b, ctx.big) === 'plank') ctx.last = ctx.big;   // only a plank leans
    if (one && !onto) { const p = ref(ctx, rest.replace(end, '').replace(/ (?:up|off the (?:ground|grass))$/, ''), k), on = p && nearestRest(b, p.id); return on ? done(ctx, [{ do: 'prop', it: p.id, to: on }], p.id) : null; }   // "lift one end of the plank": onto whatever is nearest
    if (x && (x.noun === 'plank' || (x.noun === 'it' && Plans.kindOf(b, ctx.last) === 'plank')) && !x.plural && (leans || /^on|^up/.test(prep))) {
      const y = k.thing(onto);
      if (y && !['ground', 'grass', 'middle', 'edge', 'world', 'ledge', 'gap', 'void', 'pond', 'each'].includes(y.noun)) { const got = prop(what, onto); if (got !== undefined) return got; }
      if (leans) return null;
    }
  }

  // under his feet
  if (starts(JUMP) && /^(?:up |down )?(?:on top of|onto|on) /.test(rest)) {
    let n = 1, what = rest.replace(/^(?:up |down )?(?:on top of|onto|on) /, '');
    for (const [say, k] of Object.entries(TIMES)) if (what.endsWith(` ${say}`)) { n = k; what = what.slice(0, -say.length - 1); }
    const breaks = /,? (?:to break|until) (?:it|that)(?: breaks)?$/.test(what), a = ref(ctx, what.replace(/,? (?:to break|until) (?:it|that)(?: breaks)?$/, ''), k), kind = a && Plans.kindOf(b, a.id);
    if (kind !== 'plank' && kind !== 'clay') return a ? undefined : null;
    return done(ctx, [{ do: 'jump', it: a.id, to: null, n, ...(breaks ? { form: 'broken' } : {}), ...(a.as ? { as: { it: a.as } } : {}) }], a.id, a.as ? { form: ctx.form } : {});
  }
  if (starts(BREAK)) {
    const how = m[1], a = ref(ctx, rest.replace(/\s*(?:in (?:two|half|pieces)|(?:in)?to (?:tiny |little )?(?:pieces|bits)|apart|up|flat|with your feet)$/, ''), k), kind = a && Plans.kindOf(b, a.id);
    if (kind !== 'plank' && kind !== 'clay') return undefined;   // a pile of pebbles, say
    if (kind === 'plank' && a.x.det.some((d) => /^(?:a|an|one|any|some)$/.test(d)) && !a.x.adj.length) a.id = planks().find((id) => w.things.get(id).props.length > 1.4) || a.id;   // any plank: one that's long enough to break
    return done(ctx, [{ do: 'jump', it: a.id, to: null, ...(/^squ/.test(how) ? {} : { form: 'broken' }), ...(a.as ? { as: { it: a.as } } : {}) }], a.id);
  }

  // the blanket
  const blanket = () => refer(ctx, { noun: 'blanket' }), its = !!ctx.last && Plans.kindOf(b, ctx.last) === 'blanket';   // its: "it" is the blanket
  const over = (what, as = null) => {
    const spread = (to) => done(ctx, [{ do: 'spread', it: blanket(), to, ...(as ? { as } : {}) }], blanket());
    if (!what || /^(?:(?:out )?(?:on|over|onto) )?(?:the )?(?:grass|ground|floor)$/.test(what)) return spread(null);
    const to = at(ref(ctx, what, k));
    return to && to[0] !== '*' ? spread(to) : null;
  };
  if (starts(COVER) && (m = rest.match(/^(.+?)(?: up)?(?: (?:with|in|under) (?:the|a|your|that) (?:picnic )?(?:blanket|rug))?$/)) && (/\b(?:blanket|rug)$/.test(rest) || /^cover/.test(part))) return over(m[1]);
  if (starts(SPREAD) && (m = rest.match(/^(?:out )?(?:(it)|(?:the|a|your|that) (?:picnic )?(?:blanket|rug))(?: out)?(?: (?:there|here))?(?: (?:over|on top of|onto|on|across) (.+))?$/)) && (its || !m[1])) {
    if (m[2] || /^(?:spread|lay|set)/.test(part)) return over(m[2] || '', m[1] ? { it: 'it' } : null);
  }

  // water
  const pour = (to, more = {}) => done(ctx, [{ do: 'pour', it: null, to }], to || ctx.last, more);
  if (starts(FILL)) {
    const what = rest.replace(/\s*\b(?:with|from|in|at) (?:(?:the|some|fresh) )*(?:water|pond|lake)\b/g, '').replace(/ up$/, '');
    if (/^(?:the|a|your|that) (?:clay )?(?:bowl|cup|pot|mug|vase)$/.test(what)) return done(ctx, [{ do: 'fill', it: null, to: null }], '*clay', { form: 'bowl', full: true });   // whichever can hold water
    const a = ref(ctx, what, k), rec = a && w.things.get(a.id);
    if (!a || Plans.kindOf(b, a.id) !== 'clay' || (rec && !w.clay.bowl(rec))) return a ? undefined : null;
    return done(ctx, [{ do: 'fill', it: a.id, to: null, ...(a.as ? { as: { it: a.as } } : {}) }], '*clay', { form: 'bowl', full: true });
  }
  const pours = starts(POUR);
  if (pours || starts(FETCH)) {   // "bring the tree some water", "pour water over the clay"
    const wet = (x) => WATERY.test(x) || (pours && ctx.full && /^(?:it|that)\b/.test(x)), after = (x) => x.replace(WATERY, '').replace(/^(?:it|that)\b\s*/, '').replace(/^(?:from|out of) (?:the )?(?:pond|bowl)\s*/, '');
    if (!pours && /^(?:some |the )?(?:fresh )?water(?: (?:from|out of) (?:the )?(?:pond|lake))?$/.test(rest) && !/^(?:tak|giv)/.test(m[1])) return done(ctx, [{ do: 'fill', it: null, to: null }], '*clay', { form: 'bowl', full: true });
    if (wet(rest) && (pours || !/^(?:some |the )?water$/.test(rest))) {
      const [, , what] = after(rest).match(/^(?:out )?(over|on to|onto|on top of|on|at|to|for) (.+)$/) || [];
      if (!what) return pours && /^(?:out|away)?$/.test(after(rest)) ? pour(null) : null;
      if (/^(?:the )?(?:grass|ground|floor)$/.test(what)) return pour(null);
      const to = at(ref(ctx, what, k));
      return to && to[0] !== '*' ? pour(to) : null;
    }
    const [, who] = rest.match(/^(.+?) (?:(?:some|a (?:little|bit of|drop of)|a) )?(?:fresh )?(?:water|drink(?: of water)?|something to drink)$/) || [], a = who && !pours && /^(?:bring|giv|get)/.test(m[1]) && ref(ctx, who, k);
    if (a && a.id[0] !== '*') return pour(a.id);
  }
  if (/^(?:(?:the|that|your|this) )?(?:apple )?tree (?:looks|seems) (?:(?:a bit|a little|very|so|really) )?thirsty$/.test(part)) return pour('tree');
  if (starts(WATER)) { const to = at(ref(ctx, rest, k)); return to && to[0] !== '*' ? pour(to) : null; }
  if (starts(SPLASH)) {
    let n = 1, what = rest;
    for (const [say, k] of Object.entries(TIMES)) if (what.endsWith(` ${say}`)) { n = k; what = what.slice(0, -say.length - 1); }
    if (/^(?:(?:about|around) ?)?(?:(?:in|into|with|in to) (?:the )?(?:pond|water|lake|pool))?$/.test(what) && (what || /^(?:splash|paddl)/.test(m[1]))) return done(ctx, [{ do: 'splash', it: null, to: null, n }], 'pond');
  }
  return undefined;
}

// what they named that's about any of this, for checking a plan the model wrote (leftOut in meant.js): words, and whether a
// step has it
export const NAMED = [
  [/\bclay\b|\b(?:bowl|cup|pot|mug)s?\b/, 'the clay', (s, kind) => ['make', 'dig', 'fill', 'pour'].includes(s.do) || kind(s.it) === 'clay' || kind(s.to) === 'clay'],
  [/\bbowls?\b|\bcups?\b/, 'the bowl', (s, kind, rec) => s.form === 'bowl' || s.do === 'fill' || s.do === 'pour' || [s.it, s.to].some((x) => rec(x)?.props.form === 'bowl')],
  [/\b(?:blanket|rug)\b/, 'the blanket', (s, kind) => kind(s.it) === 'blanket' || kind(s.to) === 'blanket'],
  [/\b(?:tie|tying|cord|rope|string)s?\b/, 'the cord', (s, kind) => ['tie', 'untie', 'twist'].includes(s.do) || kind(s.it) === 'cord'],
  [/\b(?:jump|stomp|hop)\w*\b.* (?:on|onto)\b/, 'the jumping', (s) => s.do === 'jump'],
  [/\b(?:make|build|shape|sculpt)\b.*\bclay\b/, 'the making', (s) => s.do === 'make'],
];
