// From plain words to a plan. The model is good with words and bad with forms: asked to fill in what, with what and where,
// the real 9B mixed up where a thing is with where it goes, and took everything to the stump. So it only says again, in short
// plain sentences, what someone wants him to do, or what he has in mind himself. A few examples show it how. Code reads
// those sentences the way it reads anyone's (meant.js), and checks them. What it can't read or do isn't a plan.

import * as Plans from './plans.js';
import * as Meant from './meant.js';
import * as Crafts from './crafts.js';
import * as W from './words.js';
import { SMALL } from '../shared/island.js';
import { ONLY } from '../shared/details.js';
import { nameOf } from '../server/places.js';
import { several } from '../shared/names.js';

const CAN = ['just so', 'something like it', 'no way', 'only talk'];
const shape = (can) => ({ type: 'object', properties: { wish: { type: 'string', maxLength: 90 }, can: { type: 'string', enum: can }, steps: { type: 'array', items: { type: 'string' }, maxItems: Plans.LIMITS.steps } }, required: ['wish', 'can', 'steps'] });
const SHOW = [   // what someone says, what they'd like, whether he can do that (one of CAN), and what he does then
  ['yeet that log into space', 'a plank off the island', 0, 'push a plank off the island'],
  ['how are you feeling today?', 'nothing, they ask how it feels', 3],
  ['can u get some stones over to the lamp and build something tall there', 'a tower of pebbles by the lantern', 0, 'carry four pebbles to the lantern', 'stack them on top of each other'],
  ['your snack would look good on that tree stump', 'an apple on the stump', 0, 'put an apple on the stump'],
  ['put up a fence of logs around the lantern', 'planks all around the lantern', 1, 'drag the short plank to the lantern', 'drag the medium plank to the lantern'],
  ['turn into a bird', 'that it becomes a bird', 2],
  ["let's see if a stone will stay up on that log", 'a pebble on a plank', 0, 'put a pebble on the short plank'],
  ['a castle! make me a castle!', 'a castle', 1, 'stack five pebbles on top of each other'],
  ['I had such a long day', 'nothing, they talk about their day', 3],
  ['find a way to the other side', 'a way over the gap', 0, 'push the long plank across the gap'],
  ['make it rain stones on the tree, then rest there', 'pebbles falling on the tree, and a rest under it', 1, 'throw four pebbles at the tree', 'sit by the tree'],
  ['let the lamp dance a bit', 'the lantern moving', 1, 'push the lantern'],
  ['what is that light over there?', 'nothing, they ask about the light', 3],
  ['I dare you to hit that light over there', 'something thrown at the glowing thing', 0, 'throw a pebble at the glowing thing'],
  ['a hut out of wood would be so cozy', 'a hut made of planks', 1, 'drag the short plank to the medium plank', 'drag the long plank to the medium plank', 'sit by the medium plank'],
  ['the big rock looks all alone', 'company for the big rock', 1, 'put an apple on the big rock', 'sit by the big rock'],
];
const SHAPED = /\s*\b(?:in|into|as|like) (?:an? |the )?(?:\w+ )?(?:circle|ring|row|line|square|pattern|shape|spiral|star|heart|wall|fence|path)\b/gi;   // when it's only something like it anyway, how they'd lie doesn't matter
const whisper = (text) => `They whisper: "${text}"`;
const examples = (b) => [...SHOW, ...Crafts.examples(b)].map(([text, wish, can, ...steps]) => `${whisper(text)}\n${JSON.stringify({ wish, can: CAN[can], steps })}`).join('\n\n');

// the small things here, in words: "six pebbles, an apple, a clay bowl"
export function small(b) {
  const count = {}, named = [['pebble.dark', 'the dark pebble'], ['pebble.pale', 'the pale pebble']].filter(([k]) => { const id = ONLY[k], rec = b.world.things.get(id); return rec && b.seen[id] && !b.seen[id].missing && ['loose', 'held'].includes(rec.state); }).map(([k, words]) => [ONLY[k], words]);
  for (const id of Object.keys(b.seen)) { if (named.some(([x]) => x === id)) continue; const rec = b.world.things.get(id); if (rec && !b.seen[id].missing && ['loose', 'held'].includes(rec.state) && SMALL.has(rec.kind) && !rec.props?.open) count[nameOf(rec)] = (count[nameOf(rec)] || 0) + 1; }
  return [...Object.entries(count).map(([what, n]) => (n > 1 ? `${Plans.many(n)} ${several(what)}` : what)), ...named.map(([, words]) => words)].join(', ') || 'none';
}
// what he can do with his hands, for when he thinks of something himself
const list = (all) => all.join(', ').replace(/, ([^,]*)$/, all.length > 2 ? ', and $1' : ' and $1');
export const hands = (b) => `You can drag or push a plank, carry, throw, roll or stack small things (${small(b)}), and knock a pile down. You can also ${list(Crafts.can(b))}. The lantern, the stump and the rocks never move, and the planks are too heavy to carry.`;

function teach(b) {
  const all = [...b.world.things.values()].filter((t) => t.kind === 'plank' && b.world.bodies.has(t.id)), like = (t) => all.filter((x) => nameOf(x) === nameOf(t));
  const planks = all.filter((t) => like(t)[0] === t).map((t) => (like(t).length > 1 ? `${Plans.many(like(t).length)} ${several(nameOf(t))}` : `${nameOf(t)}${t.id === 'plank-long' ? ' (it reaches across the gap, like a bridge)' : ''}`));
  return `People whisper things to a small creature on an island. You say in the plainest words what they would like ("wish"), whether the creature can do that ("can"), and what it does then ("steps"), one short sentence for each thing it does. The creature can:
drag or push a plank; carry, throw or roll a small thing; put one on top of something; stack some; knock over a pile; pick up, put down, touch, look at, go to, sit by; wander around, drink, eat, nap, shake the tree;
${Crafts.can(b).join('; ')}.
There are: ${[small(b), ...Crafts.cloths(b)].join(', ')}, ${planks.length ? `${planks.join(', ')}, ` : ''}the big rock, rocks too heavy to move, the tree, the stump, the lantern, the pond, the glowing thing on the other side of the gap, the edge of the island, the middle of the island.
It can do it "just so", or only "something like it": the nearest thing it can really do with those same things. There's "no way" when nothing it can do is like it, and they "only talk" when they don't ask for anything. Those two have no steps.
Keep to the things and places they named: add nothing, swap nothing, leave nothing out.`;
}

// a sentence of his own, as something to do: "What if I roll it into the pond?" is "roll it into the pond"
export const bare = (text) => text.replace(/^\W*(?:(?:what if|how about if|maybe|perhaps|next|then|now|so|but|and|ooh|oh|hm+),? )*i(?:'d| would)?(?:(?: really)? (?:like|want|wish|love|hope|need) to|'ll| will| could| can| should| might| may| try to| try and| tried to)*\s+/i, '').replace(/[?!.\s]+$/, '');

// short sentences as steps: { steps }, or { no: why not, at: the first one that can't be read or done, some: the steps without
// what can't be done (after that, an "it" could be anything) }
export function read(b, list, after = []) {
  const all = list.map((x) => String(x).replace(/^[\W\d]+/, '').replace(/[\s.!]+$/, '')).filter(Boolean), got = (n) => Meant.parse(b, all.slice(0, n).join(', then '), after);
  const whole = got(all.length);
  if (whole?.steps) return whole;
  let some = null, bad = null;
  const good = [];
  for (const x of all) {
    const part = bad && /\b(it|its|them|those|these|that|one|another|both)\b/i.test(x) ? null : Meant.parse(b, [...good, x].join(', then '), after);
    if (part?.steps) { good.push(x); some = part.steps; } else bad ||= { no: part?.no || '', at: x, away: part?.away };
  }
  const away = bad?.away || whole?.away;
  return { no: bad?.no || whole?.no || '', at: bad?.at || all.at(-1), some, ...(away ? { away } : {}) };
}

// why it can't be done is only told when it's about what they said, and not about how the model put it
const fair = (no, said) => /too heavy|part of the island|there (?:is|are) no\b/.test(no) && W.named(no).length > 0 && W.named(no).every((x) => W.named(said).includes(x));

// what someone's words come down to: { steps }, { none: true } when there's nothing in it for him to do, { no: why it can't be
// done }, or null when the model gave no answer. own: words of his own. Then as much of it as can be done will do, without
// what's done already. after: the steps these come after, so "it" is what those were about
export async function plan(ai, b, text, { own = false, after = [] } = {}) {
  let said = own ? bare(text) : text;
  if (Meant.FOREIGN.test(said)) {   // in English first: it's good at that, and then code may well be sure
    const got = await ai.ask({ system: 'You translate into plain English. You are exact, and say nothing else.', text: `Say exactly this in English, in one short sentence:\n\n${said}`, limit: 70, heat: 0 });
    if (!got) return null;
    said = W.clean(got).replace(/^["']+|["']+$/g, '');
  }
  const fit = (p) => { const steps = own && p?.steps ? Plans.undone(b, p.steps) : p?.steps; return steps?.length ? { steps } : p?.steps ? { no: 'that is done already' } : p; };
  const sure = Meant.parse(b, said, after);
  if (sure?.steps || (sure && !own)) return fit(sure);
  let asked = `${examples(b)}\n\n${whisper(said)}`, can = CAN, last = null, more = null;
  for (let k = 0; k < 2; k++) {
    const got = await ai.ask({ system: teach(b), text: asked, shape: shape(can), limit: 220, heat: 0 });
    if (!got) return more || last;
    const list = (Array.isArray(got.steps) ? got.steps : []).filter((x) => typeof x === 'string' && x.trim());
    if (!list.length || CAN.indexOf(got.can) > 1) {
      if (k || own || got.can !== CAN[2] || !Meant.isMaking(said)) return more || last || { none: true };
      asked += `\n${JSON.stringify({ wish: got.wish, can: got.can, steps: [] })}\n\nNot just so, no. Then say something like it: the nearest thing it can really do with what is there.\n\n${whisper(said)}`;
      can = [CAN[1]];
      continue;
    }
    const all = read(b, got.can === CAN[1] ? list.map((x) => x.replace(SHAPED, '')) : list, after), p = fit(all), out = p.steps && !(own && k) && Meant.leftOut(b, said, all.steps), extra = !own && p.steps && !out && Meant.added(b, said, p.steps);
    if (p.away && !own) return { no: p.no, away: p.away };   // he can do it when it's back
    if (p.steps && !out && !(extra && !k)) return p;
    if (extra || (own && p.steps)) more = p;   // a place they didn't speak of: when it can't say it without, it stays. And of his own ideas, a part is good too
    const some = p.some && (own || (k && !Meant.leftOut(b, said, p.some) && !Meant.added(b, said, p.some))) ? fit({ steps: p.some }).steps : null;   // what can be done of it will do, for someone's words when all they named is in that
    last = { no: p.steps || (!own && !fair(p.no, said)) ? '' : p.no, ...(some ? { steps: some } : {}) };
    asked += `\n${JSON.stringify({ wish: got.wish, can: got.can, steps: list })}\n\nThat won't do: ${out ? `you left out ${out}` : extra ? `they didn't say anything about ${extra}` : p.no || `the creature has no way to "${p.at}"`}. Say it another way.\n\n${whisper(said)}`;
  }
  return more || last;
}
