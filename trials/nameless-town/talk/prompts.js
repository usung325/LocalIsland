// How each question is put to the model: { system, text, shape, limit, heat }, the way brain/model.js takes one. With it go
// `facts`, the part of the text that says what's true: that's what the checkers hold a line to.
//
// The heat and the limit of a line are v2's own (0.8 and 90 tokens), and so is the heat of a pick (0.7).

import { CHARACTER, N, cap } from './character.js';
import { MEMORIES } from './story.js';
import { PLACES, SLOTS, LAST } from './dungeon.js';

const Other = cap(N.other);
const list = (items) => items.map((x) => `- ${x}`).join('\n');
const numbered = (items) => items.map((x, i) => `${i + 1}. ${x}`).join('\n');
const ONLY = 'Only the line itself, under 30 words.';

const line = (parts, task) => { const facts = parts.filter(Boolean).join('\n\n'); return { system: CHARACTER, text: `${facts}\n\n${task}`, facts, limit: 90, heat: 0.8 }; };
export const place = (at, facts) => `Where and when: ${at}.\n\nWhat is true right now:\n${list(facts)}`;

// what the user typed, as something she senses. It's in quotes, and what's in it can't end the quote
export const tame = (typed) => String(typed).replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').replace(/["“”]/g, "'").replace(/\s+/g, ' ').trim().slice(0, 200);
const sensed = (typed) => (typed ? `What you sense from ${N.other} now, without a sound: "${tame(typed)}"` : `You sense nothing in particular from ${N.other} just now.`);

// ---- 1. the scene ----
// at, facts: where it is, and what's true so far. talk: what went before, [{ typed, line }]. typed: what she senses now. must: what
// her line has to do, or nothing when she's free to say what she likes. memories: the ones that come to mind
export function sceneLine({ at, facts, talk = [], typed = null, must = '', memories = null }) {
  const before = talk.flatMap((x) => [x.typed ? `- What you sensed from ${N.other}: "${tame(x.typed)}"` : '', x.line ? `- You: "${x.line}"` : '']).filter(Boolean);
  return line([place(at, facts), memories && remembered(memories), before.length ? `The talk so far:\n${before.join('\n')}` : '', sensed(typed), must ? `What your next line has to do: ${must}` : ''],
    `Say your next line to ${N.other}, in your own words. ${typed ? `First meet what you sense, in a few words${must ? ', then do what the line has to do' : ''}. ` : ''}${ONLY}`);
}

// ---- 2. memories ----
export const ago = (m) => (m.days === 1 ? 'yesterday' : `${m.days} days ago`);
export const withWhom = (m) => (m.alone ? `alone (${N.other} does not know of it)` : `with ${N.other}`);
const remembered = (memories) => (memories.length ? `What you remember:\n${list(memories.map((m) => `${ago(m)}, ${withWhom(m)}: ${m.text}`))}` : 'What you remember: nothing that has to do with this moment.');

// what comes to mind: what a memory is about counts most, then the place, and what she found while the other was away is
// news to it. When nothing fits, nothing comes to mind. When something does, a few that only nearly fit come along
const ranked = ({ where, about, away = 0 }) => {
  const score = (m) => 2 * m.about.filter((x) => about.includes(x)).length + (m.where === where ? 1.5 : 0) + (m.alone && m.days <= away ? 1.5 : 0) + (m.alone ? 0 : 0.25);
  return MEMORIES.map((m) => [score(m), m]).sort((a, b) => b[0] - a[0] || a[1].days - b[1].days);
};
// only the one that fits best, or null: the second wording tells her to bring it up
export const best = (moment) => { const [score, m] = ranked(moment)[0]; return score >= 1.5 ? m : null; };
export function comesToMind(moment, most = 4) {
  const all = ranked(moment);
  return all[0][0] >= 1.5 ? all.slice(0, most).filter(([s]) => s > 0).map(([, m]) => m).sort((a, b) => b.days - a.days) : [];
}

// the same for something someone typed by hand: the memories that share its words
const stem = (w) => w.toLowerCase().replace(/(?:ing|ed|es|s)$/, ''), COMMON = new Set('that with your they them then this there from have what when some into over just like know until where which would could about time very remember'.split(' '));
export function mindFrom(typed, most = 3) {
  const said = new Set((String(typed ?? '').toLowerCase().match(/[a-z]{4,}/g) || []).filter((w) => !COMMON.has(w)).map(stem)), score = (m) => new Set([...m.about, ...m.text.match(/[a-z]{4,}/gi)].map(stem)).intersection(said).size;
  return MEMORIES.map((m) => [score(m), m]).filter(([s]) => s).sort((a, b) => b[0] - a[0] || a[1].days - b[1].days).slice(0, most).map(([, m]) => m).sort((a, b) => b.days - a.days);
}

export const memoryLine = (moment, memories) => line([place(moment.at, moment.facts), remembered(memories), sensed(moment.typed)],
  `Say one line to ${N.other}. If one of your memories truly fits this moment, bring it up, in your own words. If none of them fits, leave the past alone and speak only of what is here. ${ONLY}`);

// ---- 3. a quiet moment ----
export const quietLine = (moment, unfinished) => line([place(moment.at, moment.facts),
  unfinished.length ? `What you and ${N.other} have begun and not finished:\n${list(unfinished.map((x) => x.text))}` : `What you and ${N.other} have begun and not finished: nothing. All of it is done.`],
`It is a quiet moment. If there is something you have not finished, ask ${N.other} about going on with one of those things, just one, in your own words. If there is nothing, do not speak of anything unfinished: say something about the moment. ${ONLY}`);

// ---- 5. the same moment again ----
export const sameLine = (moment, before = []) => line([place(moment.at, moment.facts), before.length ? `What you said at this moment on the last evenings:\n${list(before.map((x) => `"${x}"`))}` : ''],
  `${moment.task}${before.length ? ' Say something else than on the last evenings, and begin it another way.' : ''} ${ONLY}`);

// ---- 4. the dungeon ----
const REASON = { type: 'string', maxLength: 120 };
const upTo = (n) => ({ type: 'integer', enum: Array.from({ length: n }, (_, i) => i + 1) });
const FIRST = 'First your reason: one short sentence, under 15 words, going by what you know. If nothing you know helps here, say that you are guessing.';

// which way at a place. knows: what she knows about the dungeon, in words. ways: in the order they're offered
export const pick = (at, ways, knows, carried = []) => ({
  system: CHARACTER, limit: 100, heat: 0.7,
  text: `You are alone in ${N.below}, with a small light and your sword. You want to reach ${LAST}.\n\n${knows}`
    + `${carried.length ? `\n\nThe charms in your ${SLOTS} slots:\n${list(carried.map((t) => `${t.name}: ${t.does}`))}` : ''}\n\n`
    + `Where you are now: ${at.name}. ${at.here}\n\nYou could:\n${numbered(ways.map((w) => w.do))}\n\n${FIRST} Then pick one by its number.`,
  shape: { type: 'object', properties: { reason: REASON, choice: upTo(ways.length) }, required: ['reason', 'choice'] },
});

// which charms to take along
export const pickCharms = (charms, knows) => ({
  system: CHARACTER, limit: 110, heat: 0.7,
  text: `You are about to go down into ${N.below}, alone. You want to reach ${LAST}.\n\n${knows}\n\nYou have ${SLOTS} slots, and each holds one charm. These are the charms you own:\n`
    + `${numbered(charms.map((t) => `${t.name}: ${t.does}`))}\n\n${FIRST} Then pick the two you take along, by their numbers.`,
  shape: { type: 'object', properties: { reason: REASON, first: upTo(charms.length), second: upTo(charms.length) }, required: ['reason', 'first', 'second'] },
});

// what she learned. what: what happened at each place, { place id: words }
export const learn = (what) => ({
  system: CHARACTER, limit: 300, heat: 0.7,
  text: `You are back up in ${N.town}, after a run through ${N.below}. This is what happened down there, exactly as it was:\n${list(PLACES.map((p) => `${cap(p.name)}: ${what[p.id]}`))}\n\n`
    + 'Write yourself a note about each of these places, for your next run: what works there. One short sentence each, under 15 words, in your own words.',
  shape: { type: 'object', properties: Object.fromEntries(PLACES.map((p) => [p.id, { type: 'string', maxLength: 120 }])), required: PLACES.map((p) => p.id) },
});
