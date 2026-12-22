// What someone means, in their own words. Every word that says something has to end up in the plan: what to do, with what,
// and where. "Stack a pebble on that pebble on the big rock" is a pebble, on the pebble that's on the big rock, and never
// just a pebble on the big rock. When code can't place every word, it doesn't guess: the model reads it (people.js), and
// without the model, Hornet only thinks about it.

import * as Hands from '../server/hands.js';
import * as P from './perceive.js';
import * as Plans from './plans.js';
import * as I from '../shared/island.js';
import { SMALL } from '../shared/island.js';

// "pushing" is "push", and so is "pushed"
const ing = (v) => [v, `${v}s`, `${v}es`, `${v}ing`, `${v.replace(/e$/, '')}ing`, `${v}${v.slice(-1)}ing`];
const verbs = (list) => new RegExp(`^(${list.split('|').flatMap((v) => { const [first, ...rest] = v.split(' '); return ing(first).map((x) => [x, ...rest].join(' ')); }).sort((a, b) => b.length - a.length).join('|')})\\b\\s*`);
const DO = [   // the first that fits
  ['topple', verbs('knock over|knock down|knock|topple over|topple|tip over|tip|push over|kick over|break|smash|destroy|crash|wreck|collapse|demolish|take down|bring down|tear down')],
  ['tower', /^(build|building|make|making|create|creating|start|starting) (?=(a |an |another |some |the )?((really|very|super|tall|taller|tallest|big|little|small|new|high|huge|tiny|stone|rock|pebble|apple) )*(towers?|piles?|stacks?|cairns?)\b)/],
  ['stack', verbs('stack up|stack|pile up|pile|balance|heap up|heap')],
  ['pickup', verbs('pick up|lift up|lift|grab|hold|get|fetch|catch')],
  ['putdown', verbs('put down|set down|lay down|let go of|let go')],
  ['throw', verbs('throw|toss|chuck|fling|hurl|lob|launch|shoot|yeet|pitch')], ['drop', verbs('drop|dump')],
  ['roll', verbs('roll|bowl|kick')],
  ['push', verbs('push|shove|nudge|budge')], ['pull', verbs('pull|drag|haul|tug|yank|heave')],
  ['take', verbs('move|carry|bring|take|slide|transport|return|deliver|gather|collect|hide')], ['put', verbs('put|place|set|lay|leave|rest|stick|position|prop')],
  ['touch', verbs('touch|pet|pat|poke|hug|feel|stroke|tap|hit')],
  ['shake', /^(shake|shaking)( the)?( apple| fruit)? tree\b\s*/], ['drink', /^(drink|drinking|have a drink|take a sip)( some)?( water)?( from| at)?( the)?( pond)?\b\s*/],
  ['eat', /^(eat|eating|have|having) (something( to eat)?|an? (apple|snack)|the apple|some (food|fruit))\b\s*/], ['sleep', /^(sleep|sleeping|nap|napping|have a nap|take a nap)\b\s*/],
  ['wait', /^(wait|waiting|stand still|standing still|stop and listen|listen|do nothing)\b\s*/],
  ['sit', verbs('sit down|sit|rest|relax|chill')], ['look', verbs('look at|look|watch|inspect|check out|check|examine|study|admire|stare at|gaze at|see|visit|count')],
  ['go', verbs('go|walk|run|head|stroll|move|stand|come|get')],
];
const HANDS = new Set(['topple', 'tower', 'stack', 'pickup', 'putdown', 'throw', 'drop', 'roll', 'push', 'pull', 'take', 'put', 'touch']);   // what these ask for, the usual things he does (threads.js) can't stand in for
// what comes before what they want, and after it, and says nothing
const BEFORE = /^(hey|hi|hello|ok|okay|so|well|hornet|please|pls|plz|maybe|perhaps|also|now|then|next|just|and|or|first|after that|why not|why don't (?:you|we)|how about|what about|what if you|let's|lets|you should|you could|you can|you might|could you|can you|would you|will you|won't you|do you want to|do you wanna|want to|wanna|would you like to|i want you to|i'd like you to|i would like you to|try to|try and|try|trying|go and|go ahead and|attempt to|see if you can|see if|if you can|it would be (?:nice|cool|fun) (?:if you|to)|go(?= (?:touch|get|grab|pick|push|pull|throw|stack|roll|take|carry|knock|build|make|put|look|sit|drag|move|shake)\b))[,\s]+/;
const AFTER = /[,\s]+(please|pls|plz|for me|now|again|a bit|a little|a little bit|if you can|if you want|if you like|if possible|for fun|lol|haha|today|sometime|instead|too|as well|hornet|with your hands|with both hands|for a while|for a bit|okay|ok|and see what happens|to see what happens|and see if it stays|or something|really hard|very hard|as hard as you can|hard|gently|carefully|slowly|quickly|all the way|as far as you can|together)$/;
const HOW = /\b(carefully|gently|slowly|quickly|really|very|right|straight|all the way|directly|just|also|maybe|together|actually)\b/g;
const HIGH = /\b(as (?:high|tall) as (?:you can|possible)|really (?:high|tall)|super (?:high|tall)|higher and higher)\b/;
const NOT = /\b(don't|dont|not|never|stop|isn't|can't|won't|didn't|without)\b/, TALK = /\b(i|i'm|i'd|i'll|i've|me|my|we|she|he|they|was|were|did|had|yesterday|because|when|while|until|before|after|if|who|why|how|what|where|which|is|are|am|do|does|have you|think|dreamed|hope|love|like)\b/;

const NUMBERS = { a: 1, an: 1, one: 1, another: 1, two: 2, both: 2, couple: 2, three: 3, few: 3, some: 3, several: 4, multiple: 4, four: 4, many: 5, lots: 5, bunch: 4, five: 5, all: 5, every: 5, six: 6, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6 };
const DET = /^(a couple of|a few of|a few|a bunch of|lots of|all of|all the|one of|some of|one more|two more|a|an|the|that|this|those|these|some|any|your|its|another|more|each|every|all|both|one|two|three|four|five|six|several|multiple|many|few|[2-6])\b\s*/;
const ADJ = /^(really|very|super|tall|taller|tallest|high|new|other|different|same|extra|single|whole|nice|good|old|flat|round|smooth|loose|wooden|nearest|closest|next|little|small|smaller|smallest|tiny|big|bigger|biggest|large|huge|heavy|giant|long|longest|medium|middle|short|shortest|glowing|glowy|shining|shiny|bright|light|apple|fruit|tree|stone|rock|pebble)\b\s*/;
const NOUN = [
  ['seed', /^(glowing|glowy|shining|shiny|bright) (thing|things|light|object|orb|ball|seed|stuff|one|dot)\b\s*|^glow\b\s*/],
  ['bank', /^(side|edge|bank|shore|rim)( of)? (the )?(pond|water|lake)\b\s*/], 
  ['edge', /^((edge|cliff edge|cliffside|cliff|rim|brink|border|side|end)( of)?( the| this| your)? (island|world|cliff|earth|land|map|ledge)|edge|cliffside|cliff|rim|brink)\b\s*/],
  ['bigrock', /^(big|bigger|biggest|huge|giant|large) (rock|stone|boulder)\b\s*|^boulder\b\s*/],
  ['pebble', /^(small|little|tiny|smaller|smallest) (rock|stone)s?\b\s*|^(pebble|stone)s?\b\s*/], ['rocks', /^rocks?\b\s*/],
  ['plank', /^(planks?|logs?|boards?|woods?|beams?|timbers?|sticks?|(piece|pieces) of wood)\b\s*/], ['apple', /^(apples?|fruits?)\b\s*/], ['shell', /^(seashells?|shells?)\b\s*/], ['ball', /^balls?\b\s*/],
  ['stump', /^(tree stump|stump)\b\s*/], ['tree', /^((apple|fruit) tree|tree)\b\s*/], ['lantern', /^(lantern|lamp)\b\s*/], ['pond', /^(pond|lake|water|pool)\b\s*/],
  ['ledge', /^(ledge|other side|other island|small island|little island)\b\s*/], ['gap', /^gap\b\s*/], ['void', /^(void|abyss|space|sky|clouds?|nothingness)\b\s*/], ['world', /^(island|world)\b\s*/],
  ['middle', /^(middle|center|centre)( of( the)? (island|world))?\b\s*/], ['ground', /^(ground|floor|dirt)\b\s*/], ['grass', /^grass\b\s*/],
  ['pile', /^(towers?|piles?|stacks?|cairns?)\b\s*/], ['it', /^(it|them|that|this|those|these|one|ones)\b\s*/], ['any', /^(something|anything|things?|objects?|items?|stuff|everything|toys?)\b\s*/],
];
const PREP = /^(on top of|on to|onto|on|(?:over|down|up|out|back|in) (?:to|into|towards?|by)|over|off of|off|out of|into|in|to|towards|toward|at|across|next to|close to|near|beside|besides|by|against|under|underneath|behind|in front of|around|from|past|down)\b\s*/;
const STRONG = new Set(['on top of', 'on to', 'onto', 'into', 'to', 'towards', 'toward', 'at', 'off', 'off of', 'out of', 'over', 'across', 'past', 'down']);   // where it's to go. The others may only say which one is meant

// a thing in someone's words: { noun, n, plural, adj: [...] , rest }, or null
function thing(text) {
  let rest = text, n = null, m;
  const adj = [], det = [], both = text.match(/^(each other|one another)\b\s*/);
  if (both) return { noun: 'each', n, adj, det, plural: false, rest: text.slice(both[0].length) };
  while ((m = rest.match(DET)) && rest.length > m[0].length) {   // ("that" alone is a thing)
    det.push(m[1]);
    const num = m[1].split(' ').map((w) => NUMBERS[w]).filter(Boolean);
    if (num.length && n === null) n = Math.max(...num);
    rest = rest.slice(m[0].length);
  }
  for (let guard = 0; guard < 6; guard++) {
    for (const [noun, re] of NOUN) {
      if (!(m = rest.match(re))) continue;
      if (noun === 'pile') { const of = rest.slice(m[0].length).match(/^(?:of|with) (?:the |some )?(?:pebbles?|stones?|rocks?|apples?|things)\b\s*/); if (of) m = [m[0] + of[0]]; }   // "the stack of pebbles"
      const word = m[0].trim(), out = { noun, n, adj, det, plural: /s$/.test(word) && !['grass'].includes(word) && noun !== 'it', rest: rest.slice(m[0].length) };
      if (out.noun === 'it' && adj.length) out.noun = 'one';   // "the small one"
      return out;
    }
    if (!(m = rest.match(ADJ))) return null;
    adj.push(m[1]);
    rest = rest.slice(m[0].length);
  }
  return null;
}

// cuts it into parts, where the next one starts with something to do: "pick up the pebble and throw it at the lantern"
function parts(text) {
  const out = [];
  for (const bit of text.split(/\s*(?:[,;.!?]+\s*(?:and )?(?:then )?|\band then\b|\bthen\b|\band\b)\s*/).filter(Boolean)) {
    let x = bit.trim(), was;
    do { was = x; x = x.replace(BEFORE, ''); } while (x !== was);
    if (!x) continue;
    if (DO.some(([, re]) => re.test(x)) || !out.length) out.push(x);
    else out[out.length - 1] += ` and ${x}`;
  }
  return out;
}

// their words, in small letters, without what says nothing
export function clean(text) {
  let x = text.toLowerCase().replace(/[\u2018\u2019`]/g, "'").replace(/\bdo u\b/g, 'do you').replace(/\bu\b/g, 'you').replace(/\bur\b/g, 'your').replace(/[^a-z0-9',;.!?\u00c0-\u024f]+/g, ' ').replace(/\s+([,;.!?])/g, '$1').replace(/\s+/g, ' ').replace(/[.!?\s]+$/, '').trim(), was;
  do { was = x; x = x.replace(BEFORE, '').replace(AFTER, ''); } while (x !== was);
  return x;
}

// what they ask him to do with his hands: whether any of it does. Then only a plan will do, or a thought
export const isHandy = (text) => !NOT.test(clean(text)) && parts(clean(text)).some((x) => HANDS.has(DO.find(([, re]) => re.test(x))?.[0]) && !IDIOM.test(x));
const IDIOM = /^(take|taking|have|having|get|getting) (a |an |some )?(nap|rest|look|closer look|walk|break|seat|drink|sip|stroll|sleep|comfy|cozy|comfortable|up|closer|over|across|to|back)\b|^(put|leave|set|let)\b.*\b(alone|be)$/;

// the plan someone's words ask for: { steps }, or { no: why it can't be done }, or null when code can't tell for sure what
// they mean
export function parse(b, said) {
  if (/[^\u0000-\u024f\u2010-\u2027]/.test(said)) return null;   // not in letters code can read
  let text = clean(said);
  const high = HIGH.test(text);
  text = text.replace(HIGH, ' ').replace(/\s+/g, ' ').trim();
  if (!text || NOT.test(text) || TALK.test(text.replace(/\b(what's|like that)\b/g, ' '))) return null;
  const steps = [], ctx = { b, last: null, used: [] };
  for (const part of parts(text)) {
    const got = clause(ctx, part.replace(HOW, ' ').replace(/\s+/g, ' ').trim(), high);
    if (!got) return null;
    steps.push(...got);
  }
  return steps.length ? Plans.check(b, steps) : null;
}

// the same for what the model says they mean: "They want it to throw a pebble" is "throw a pebble"
export const parseMeans = (b, means) => parse(b, String(means || '')) || parse(b, String(means || '').replace(/^\W*(?:(?:they|someone|the person) (?:want|wants|wish|would like|is asking|are asking|asks?|suggests?)s? )?(?:for )?(?:(?:it|him|hornet|the creature|the small creature|you) )?(?:(?:should|could|can|to) )*/i, ''));

// which thing or place is meant: an id, or '*pebble' for any. do: what it's for. "Rocks" to throw are pebbles: rocks are far
// too heavy
const EASY = new Set(['throw', 'roll', 'stack', 'tower', 'pickup', 'drop']);
function refer(ctx, x, verb, to = null, where = null) {
  const { b } = ctx, { noun, adj } = x, size = adj.find((a) => /^(long|longest|medium|middle|short|shortest|big|bigger|biggest|large|huge|heavy|giant|little|small|smaller|smallest|tiny)$/.test(a));
  const bySize = (kind) => ({ long: 'plank-long', longest: 'plank-long', biggest: 'plank-long', medium: 'plank-medium', middle: 'plank-medium', short: 'plank-short', shortest: 'plank-short', smallest: 'plank-short' }[size] && kind === 'plank' ? { long: 'plank-long', longest: 'plank-long', biggest: 'plank-long', medium: 'plank-medium', middle: 'plank-medium', short: 'plank-short', shortest: 'plank-short', smallest: 'plank-short' }[size] : null);
  switch (noun) {
    case 'it': return ctx.last;
    case 'one': return size && /^(big|large|huge|heavy|giant|bigger|biggest)$/.test(size) ? null : ctx.last?.[0] === '*' ? ctx.last : ctx.kind ? `*${ctx.kind}` : null;
    case 'any': return size && /^(big|bigger|biggest|large|huge|heavy|giant)$/.test(size) ? big(ctx, 'plank', to) : '*pebble';
    case 'rocks': {   // a rock to throw or stack is a pebble. "The rock" he's to roll is one he can push, and "a pebble on a rock" is a real one
      const light = x.asTarget ? ctx.word === 'rocks' : verb === 'roll' ? !x.det.includes('the') : EASY.has(verb) || verb === 'put' || verb === 'take';
      return light ? which(ctx, 'pebble', where) : big(ctx, 'rock', to);
    }
    case 'plank': return bySize('plank') || big(ctx, 'plank', to, where);
    case 'pebble': case 'apple': case 'shell': case 'ball': return which(ctx, noun, where);
    case 'bigrock': case 'stump': case 'tree': case 'lantern': case 'pond': case 'seed': return noun;
    case 'pile': return '*pile';
    default: return null;
  }
}
// any small thing of a kind, or the very one they mean ("the pebble on the big rock")
function which(ctx, kind, where) {
  const { b } = ctx;
  const all = [...b.world.bodies.keys()].filter((id) => b.world.things.get(id).kind === kind && I.landAt(b.world.bodies.get(id).translation().x, b.world.bodies.get(id).translation().z) === I.MAIN);
  const held = b.hornet.held()?.kind === kind ? [b.hornet.holding] : [];
  if (!where) return `*${kind}`;
  const near = all.map((id) => { const t = b.world.bodies.get(id).translation(), on = Hands.pileUnder(b.world, id), at = Hands.placeOf(b.hornet, where, [t.x, t.z]); return { id, on: on.on === where || on.pile.includes(where), d: at ? Hands.gapTo(b.hornet, id, at) : Infinity, y: t.y }; });
  const best = near.filter((x) => x.on).sort((x, y) => y.y - x.y)[0] || near.filter((x) => x.d < 1.2).sort((x, y) => x.d - y.d)[0];
  return best?.id || null;
}
// the big things of a kind, the nearest first
const bigs = ({ b }, kind) => { const p = b.hornet.body().translation(), far = ([, body]) => Math.hypot(body.translation().x - p.x, body.translation().z - p.z);
  return [...b.world.bodies].filter(([id, body]) => b.world.things.get(id).kind === kind && I.landAt(body.translation().x, body.translation().z) === I.MAIN).sort((x, y) => far(x) - far(y)).map(([id]) => id); };
// a big thing of a kind: the nearest one that isn't there yet
function big(ctx, kind, to, where = null) {
  const { b } = ctx, p = b.hornet.body().translation(), at = where && Hands.placeOf(b.hornet, where, [p.x, p.z]);
  const all = [...b.world.bodies].filter(([id, body]) => b.world.things.get(id).kind === kind && I.landAt(body.translation().x, body.translation().z) === I.MAIN && !ctx.used.includes(id))
    .map(([id, body]) => { const t = body.translation(); return [id, at ? Hands.gapTo(b.hornet, id, at) : Math.hypot(t.x - p.x, t.z - p.z) + (to && Plans.SOMEWHERE.has(to) && to !== 'here' && Hands.isThere(b.hornet, id, to) ? 20 : 0)]; });
  return all.sort((x, y) => x[1] - y[1])[0]?.[0] || null;
}

// where something is to go, from the word before it and the thing after it: { to }, or null. big: whether what goes there is
function place(ctx, prep, x, isBig, verb) {
  const off = /^(off|off of|out of|over|down|past)$/.test(prep), beside = /^(next to|close to|near|beside|besides|by|around|against|behind|in front of)$/.test(prep);
  switch (x.noun) {
    case 'edge': case 'world': return off || (x.noun === 'edge' && prep === 'from') ? { to: 'over' } : x.noun === 'edge' ? { to: 'edge' } : null;
    case 'ledge': return off && prep !== 'over' ? { to: 'over' } : beside ? { to: 'gap' } : { to: isBig ? 'across' : 'ledge' };   // (off "the ledge": there's only the island's edge to throw it off)
    case 'gap': return /^(over|across|past)$/.test(prep) ? { to: isBig ? 'across' : 'ledge' } : /^(in|into|down|to|at)$/.test(prep) && verb !== 'go' ? { to: 'over' } : { to: 'gap' };
    case 'void': return { to: 'over' };
    case 'middle': return { to: 'middle' };
    case 'ground': case 'grass': return /^(on|onto|on to|in|to)$/.test(prep) ? { to: 'here' } : null;
    case 'bank': return { to: 'bank' };
    case 'pond': return beside || prep === 'to' && verb === 'go' ? { to: 'bank' } : { to: 'pond' };
    case 'each': return ctx.kind ? { to: `*${ctx.kind}` } : null;
    default: { const to = refer(ctx, { ...x, asTarget: true }, verb, null, x.where || null); return to ? { to, on: /^(on top of|on to|onto|on)$/.test(prep), off: /^(off|off of|from)$/.test(prep) } : null; }
  }
}

// one part of what they said, as steps, or null when a word in it is left over
function clause(ctx, part, high) {
  const [verb, re] = DO.find(([, r]) => r.test(part)) || [];
  if (!verb || IDIOM.test(part)) return null;
  const { b } = ctx, hit = part.match(/^(?:hit|hitting|bonk|bonking|strike|knock at|knock on) (.+) with (.+)$/);
  if (hit) return clause(ctx, `throw ${hit[2]} at ${hit[1]}`, high);
  let rest = part.replace(re, ''), made = null;
  if (verb === 'tower') {   // "a really tall tower of pebbles on the stump", "a pebble tower": what it's made of, then where
    const [all, before, , of = ''] = rest.match(/^(.*?)\b(towers?|piles?|stacks?|cairns?)\b\s*(?:(?:of|with|out of|from|using) (.*))?/) || [];
    made = (of && thing(of)) || thing(`${before.replace(/^(a|an|the|another|some)\s+/, '')}pebbles`);
    if (!made) return null;
    if (/\b(tall|taller|tallest|high|huge|big)\b/.test(before)) high = true;
    if (/\bapple\b/.test(before) && !of) made.noun = 'apple';
    rest = of ? made.rest : rest.slice(all.length);
    if (of && made.plural) made.n ||= null;
  }
  const obj = made || (PREP.test(rest) ? null : thing(rest));
  if (obj && !made) rest = obj.rest;
  const small = obj && verb === 'stack' && obj.plural && thing(rest);   // "stack pebbles, small one on top of another": the second says more about the first
  if (small && small.noun === 'one') { rest = small.rest; obj.one = true; }
  if (/^down\b/.test(rest) && verb === 'put') { ctx.last ??= null; rest = rest.replace(/^down\b\s*/, ''); if (!rest) return [{ do: 'putdown', it: null, to: null }]; }
  if (/^(up|over|down|away)$/.test(rest)) { if (verb === 'throw' && rest === 'away') rest = 'off the island'; else if (['pickup', 'topple', 'stack', 'push'].includes(verb)) { if (verb === 'push') return topple(ctx, obj); rest = ''; } }
  const where = [];
  for (let guard = 0; rest && guard < 4; guard++) {   // each "on the stump", "by the pond"
    const p = rest.match(PREP), x = p && thing(rest.slice(p[0].length));
    if (!x) return null;
    where.push({ prep: p[1].replace(/^on to$/, 'onto').replace(/^(over|down|up|out|back|in) /, ''), x });   // "down to" is "to"
    rest = x.rest;
  }
  if (rest) return null;
  if (made) return stack(ctx, { ...made, plural: true }, where, high, true);
  // of two places, the one it's to go to, and the one that only says which is meant
  let to = null, which1 = null;
  const strong = where.map((w) => STRONG.has(w.prep));
  if (where.length === 1) { if (!obj || strong[0] || !['touch', 'pickup', 'look', 'topple'].includes(verb) || where[0].prep === 'off') to = where[0]; else which1 = where[0]; }
  else if (where.length) {
    const k = verb === 'stack' || verb === 'put' ? where.findIndex((w) => /^on/.test(w.prep) || STRONG.has(w.prep)) : strong.lastIndexOf(true), at = k < 0 ? where.length - 1 : k;
    to = where[at];
    if (at > 0) which1 = where[at - 1];
    if (where[at + 1]) { const q = place(ctx, where[at + 1].prep, where[at + 1].x, false, verb); if (!q?.to || Plans.SOMEWHERE.has(q.to)) return null; to.x.where = q.to; }
    if (where.length > 2 + (at > 0 ? 0 : 0) && where.length !== at + 2) return null;
  }
  const near = which1 && place(ctx, which1.prep, which1.x, false, verb);
  if (which1 && (!near?.to || Plans.SOMEWHERE.has(near.to))) return null;
  if (verb === 'stack') return stack(ctx, obj, to ? [to] : [], high, false, near?.to);
  if (verb === 'topple') return to && obj && to.prep !== 'on' ? topple(ctx, { ...obj, where: place(ctx, to.prep, to.x, false, verb)?.to }) : topple(ctx, obj && { ...obj, where: near?.to || (to && place(ctx, to.prep, to.x, false, verb)?.to) });
  if (['wait', 'drink', 'sleep', 'eat', 'shake'].includes(verb)) return obj || to ? null : [{ do: verb, it: null, to: null }];
  if (verb === 'go' || verb === 'sit' || verb === 'look') {
    if (obj && to) return null;
    const x = obj ? { prep: 'to', x: obj } : to;
    if (!x) return verb === 'sit' ? [{ do: 'sit', it: null, to: null }] : null;
    const p = x.x.noun === 'grass' ? null : place(ctx, x.prep, x.x, false, 'go');
    if (!p?.to) return null;
    const by = p.to === 'bank' ? 'pond' : p.to === 'ledge' || p.to === 'across' ? (verb === 'look' ? 'seed' : null) : p.to;
    if (!by) return null;   // over the gap: he can't
    ctx.last = Plans.SOMEWHERE.has(by) ? ctx.last : by;
    return [verb === 'go' ? { do: 'go', it: null, to: p.to } : { do: verb, it: by, to: null }];
  }
  // with his hands: what, and where to
  if (obj) ctx.word = obj.noun;
  const heavy = obj && (obj.noun === 'plank' || (obj.noun === 'rocks' && ['push', 'pull'].includes(verb)) || (obj.noun === 'any' && obj.adj.some((a) => /^(big|bigger|biggest|large|huge|heavy|giant)$/.test(a))) || (obj.noun === 'it' && Plans.isBig(b, ctx.last)));
  if (heavy && obj.noun !== 'it' && (obj.plural || to?.x.noun === 'each')) {   // "the logs": each of them, one after another
    const all = bigs(ctx, obj.noun === 'rocks' ? 'rock' : 'plank'), n = Math.min(all.length, obj.n || 2);
    if (to?.x.noun === 'each') return n > 1 ? [{ do: 'take', it: all[0], to: all[1] }] : null;
    const at = to && place(ctx, to.prep, to.x, true, verb);
    if (to && (!at || at.on || at.off)) return null;
    ctx.used.push(...all.slice(0, n));
    return n ? all.slice(0, n).map((it) => ({ do: ['push', 'pull'].includes(verb) ? verb : at ? 'take' : 'push', it, to: at?.to || null })) : null;
  }
  const at = to && place(ctx, to.prep, to.x, heavy, verb);
  if (to && !at) return null;
  if (!obj) return verb === 'putdown' ? [{ do: 'putdown', it: null, to: null }] : null;
  if (verb === 'touch') return at ? null : obj.noun === 'grass' || obj.noun === 'ground' ? [{ do: 'touch', it: 'grass', to: null }] : done(ctx, [{ do: 'touch', it: refer(ctx, obj, verb, null, near?.to), to: null }]);
  if (obj.noun === 'pile') return ['push', 'pull', 'drop'].includes(verb) && !at ? topple(ctx, obj) : null;
  const it = refer(ctx, obj, verb, at?.to, near?.to);
  if (!it || it === '*pile') return null;
  const n = obj.n || (obj.plural ? 2 : 1), kind = Plans.kindOf(b, it), smallOne = SMALL.has(kind);
  if (kind && it[0] === '*') ctx.kind = kind;
  switch (verb) {
    case 'pickup': return at ? (verb === 'pickup' && smallOne ? done(ctx, [{ do: 'take', it, to: at.to }]) : null) : done(ctx, [{ do: 'pickup', it, to: null }]);
    case 'putdown': return done(ctx, [{ do: 'putdown', it: null, to: null }]);
    case 'throw': case 'roll': return at?.off ? null : done(ctx, [{ do: verb, it, to: at?.to || null, n: it[0] === '*' ? n : 1 }]);
    case 'push': case 'pull':
      if (at?.off) return smallOne ? topple(ctx, { ...obj, where: at.to }) : null;
      return done(ctx, [{ do: verb, it, to: at?.to || null }]);
    case 'drop': case 'take': case 'put': {
      if (!at) return verb === 'take' && !smallOne ? done(ctx, [{ do: 'push', it, to: null }]) : null;
      if (at.off) return smallOne ? topple(ctx, { ...obj, where: at.to }) : null;
      if (at.on && smallOne) return stack(ctx, obj, [to], high, false, near?.to);
      if (at.on && !smallOne && at.to !== 'pond') return [{ do: 'stack', it, to: at.to }];   // a plank on top of something: he can't lift one, and check() says so
      return done(ctx, [{ do: 'take', it, to: at.to, n: it[0] === '*' ? n : 1 }]);
    }
    default: return null;
  }
}
const done = (ctx, steps) => {
  if (steps.some((s) => s.it === null && s.do !== 'putdown')) return null;
  const s = steps[steps.length - 1];
  if (s.it) { ctx.last = s.it; if (s.it[0] !== '*') ctx.used.push(s.it); }
  return steps;
};

function stack(ctx, obj, where, high, tower, near = null) {
  const { b } = ctx;
  if (!obj) return null;
  const x = obj.noun === 'any' && !obj.adj.length ? { ...obj, noun: 'pebble' } : obj, it = refer(ctx, x, 'stack', null, near), kind = it && Plans.kindOf(b, it);
  if (!it) return null;
  if (!SMALL.has(kind)) return [{ do: 'stack', it, to: 'stump' }];   // too heavy to lift: check() says so
  Object.assign(ctx, { kind, word: x.noun });
  const at = where.length ? place(ctx, where[0].prep, where[0].x, false, 'stack') : { to: `*${kind}` }, under = where[0]?.x.where;
  if (!at && under && SMALL.has(where[0].x.noun) && where[0].x.noun === kind && !Plans.SOMEWHERE.has(under)) return done(ctx, [{ do: 'stack', it: `*${kind}`, to: under, n: 2 }]);   // "on the pebble on the stump", when there's none there: one, and then another on top of it
  if (!at?.to || (Plans.SOMEWHERE.has(at.to) && at.to !== 'here')) return null;
  const to = at.to === 'here' ? `*${kind}` : at.to, same = Plans.kindOf(b, to) === kind && to[0] === '*';
  // how many: "stack three pebbles" is three high, "stack pebbles" too, and "a pebble on another" is one on top of one
  const said = obj.one ? 1 : obj.n || (obj.plural || tower ? 3 : 1), n = high ? 5 : same && said > 1 ? said - 1 : said;
  if (at.to !== 'here' && where.length && !/^on/.test(where[0].prep) && !['pond'].includes(to)) return null;
  return done(ctx, [{ do: 'stack', it: it[0] !== '*' && n > 1 ? `*${kind}` : it, to, n }]);
}

function topple(ctx, obj) {
  if (!obj) return null;
  const { b } = ctx, on = obj.where && !Plans.SOMEWHERE.has(obj.where) ? obj.where : null;
  if (obj.noun === 'pile' || obj.noun === 'it') return [{ do: 'topple', it: on, to: null }];
  const it = refer(ctx, obj, 'pickup', null, on);
  if (!it || !SMALL.has(Plans.kindOf(b, it))) return null;
  return [{ do: 'topple', it: on || (it[0] === '*' ? null : it), to: null }];
}

// what they named, for checking a plan the model wrote: every one of these has to be in it. Returns the first that isn't, in
// words, or null
export function leftOut(b, said, steps) {
  const text = clean(said), kinds = steps.flatMap((s) => [s.it, s.to]).filter(Boolean), has = (...k) => kinds.some((r) => k.includes(r) || k.includes(Plans.kindOf(b, r)));
  const near = ['edge', 'over', 'gap', 'across', 'ledge', 'seed'];
  for (const [re, words, ...k] of [
    [/\b(glowing|glowy|shining|shiny) \w+/, 'the glowing thing', 'seed', 'ledge', 'across'], [/\b(big|biggest|huge|giant) (rock|stone)\b|\bboulder\b/, 'the big rock', 'bigrock', 'rock'],
    [/\blong (plank|log|board)/, 'the long plank', 'plank-long'], [/\bmedium (plank|log|board)/, 'the medium plank', 'plank-medium'], [/\bshort (plank|log|board)/, 'the short plank', 'plank-short'],
    [/\b(planks?|logs?|boards?|wood)\b/, 'a plank', 'plank'], [/\b(pebbles?|stones?)\b/, 'a pebble', 'pebble', 'rock', 'bigrock'], [/\brocks?\b/, 'a rock', 'rock', 'pebble', 'bigrock'], [/\bapples?\b(?! tree)/, 'an apple', 'apple'],
    [/\b(sea)?shells?\b/, 'the shell', 'shell'], [/\bballs?\b/, 'the ball', 'ball', 'seed'], [/\bstump\b/, 'the stump', 'stump'], [/(?<!apple |fruit )\btree\b(?! stump)|\b(apple|fruit) tree\b/, 'the tree', 'tree'], [/\b(lantern|lamp)\b/, 'the lantern', 'lantern'],
    [/\b(pond|lake)\b/, 'the pond', 'pond', 'bank'], [/\b(edge|cliff|rim)\b/, 'the edge', ...near], [/\bledge\b/, 'the ledge', ...near], [/\bgap\b/, 'the gap', ...near],
  ]) if (re.test(text) && !has(...k) && !(words === 'the tree' && steps.some((s) => s.do === 'shake')) && !(words === 'an apple' && steps.some((s) => s.do === 'eat' || s.do === 'shake')) && !(words === 'the pond' && steps.some((s) => s.do === 'drink'))) return words;
  const two = /\b(pebbles?|stones?|rocks?)\b.*\b(on|onto|at|to) (top of )?(another|other|that|the other|each other|one another|a|an)?\s*(small |little )?(pebbles?|stones?|each other|one another|ones?)\b/;
  if (two.test(text) && !steps.some((s) => s.to && Plans.kindOf(b, s.it) === 'pebble' && (Plans.kindOf(b, s.to) === 'pebble' || s.n > 1))) return 'the second pebble';
  if (/\b(get|go|climb|jump|cross|reach|fly|travel|swim)\b.*\b(ledge|gap|glowing|shining|shiny|other side)\b/.test(text) && steps.every((s) => ['look', 'sit', 'wait'].includes(s.do))) return 'getting there';
  if (/\b(throw|toss|chuck|fling)/.test(text) && !steps.some((s) => s.do === 'throw' || (s.do === 'push' && s.to) || s.do === 'roll')) return 'the throwing';
  if (/\b(stack|pile up|tower)/.test(text) && !steps.some((s) => s.do === 'stack')) return 'the stacking';
  return null;
}
