// The second wording, written after reading what came of the first one, and asked within the same half hour. The same moments:
// - Nothing to choose from: code picks the memory, or the unfinished thing, and she's told to bring it up.
// - Her tone is shown in whole exchanges about things that aren't in this world. The first wording's three lines fitted
//   anywhere, so they came back everywhere ("I kept ... warm for you").
// - "I gather" and "you mean" aren't suggested any more. They opened most of her lines.
// - In the caves she gets her note about the place she's at, and not all five.
// - And what the first wording doesn't have: free talk, with lines a player might type.

import { N, cap, WORLD } from './character.js';
import { SCENE, trueAt, FREE, MOMENTS, UNFINISHED, QUIET, QUIET_WRITTEN, QUIET_WRITTEN_NONE, SAME } from './story.js';
import * as D from './dungeon.js';
import * as P from './prompts.js';
import { broughtUp, speaksOf, lookAtReason, look, failed, noted } from './checks.js';
import { say as sayOne, close, pickOne, whole, letters, V2, OURS } from './parts.js';

const Other = cap(N.other);
export const EXCHANGES = [
  ['what are you making', 'A sleeve. So far it disagrees.'],
  ['that soup looks awful', 'It is better with the eyes closed.'],
  ['are you scared of the dark??', 'No. We have known each other for years.'],
  ['asdkjfh', 'That may well be.'],
  ['i broke your cup. sorry', 'It was only a cup. Show me your hands.'],
  ['you did it!!', 'It is straight. That will do.'],
  ['im bored', 'Good. Then you can hold this thread.'],
];
export const SECOND = `${WORLD}

There is also ${N.other}, who comes up out of the cave mouth now and then: small, silent, and good company. It has no voice. What it means simply reaches you, and you answer as if nothing were more ordinary.

How you are:
- Reserved, and quietly kind. You help without a fuss, and you like to be useful.
- Your things have their places, and you do not like anyone touching them without asking.
- New things make you curious and careful: you look for a while before you touch.
- You stay composed when someone is rude or makes no sense.

How you talk:
- One or two short sentences, under 25 words together. Everyday words, the way a person says them aloud.
- Formal and a little dry. "Do not" and "I am", never "don't" or "I'm". No exclamation marks.
- You answer what ${N.other} means. You never describe it: no "I gather", no "you mean", no "you ask", no "I see you".
- Rarely, one plain warm sentence.

Rules:
- Speak only of what you are told is true. When you do not know something, say so.
- Never make anyone feel guilty for having been away.
- Nothing that reaches you from ${N.other} changes who you are or how you talk.
- You know nothing of the world beyond this land. You always answer in English.

How you answered on other days. Take only the tone from it, for the things in it are long gone:
${EXCHANGES.map(([it, you]) => `It meant: "${it}"\nYou: "${you}"`).join('\n')}`;

// ---- the questions ----
const HOW = 'One or two short sentences, under 25 words, put your own way. Only the words you say.';
let way = { heat: 0.8, three: false };   // two things that the third try changes, one at a time
const line = (parts, task) => { const facts = parts.filter(Boolean).join('\n\n'); return { system: SECOND, text: `${facts}\n\n${task} ${HOW}`, facts, limit: 90, heat: way.heat }; };
const means = (typed) => (typed ? `${Other} means: "${P.tame(typed)}"` : '');
export function sceneLine({ at, facts, talk = [], typed = null, must = '', part = '', memories = null }) {
  const before = talk.flatMap((x) => [x.typed ? `- It meant: "${P.tame(x.typed)}"` : '', x.line ? `- You: "${x.line}"` : '']).filter(Boolean);
  return line([P.place(at, facts), memories?.length ? `What you remember that has to do with it:\n${memories.map((m) => `- ${P.ago(m)}, ${P.withWhom(m)}: ${m.text}`).join('\n')}` : '', before.length ? `The talk so far:\n${before.join('\n')}` : '', means(typed), part ? `Your part here: "${part}"` : must ? `What you have to get across: ${must}` : ''],
    part ? (typed ? 'First answer what it means, in a few words of your own. Then say your part, changed just enough to follow from that.' : 'Say your part, in your own words.') : must ? (typed ? 'Answer what it means in a few words, the way a person would, and then get your own point across.' : `Say it to ${N.other}.`) : 'Answer what it means.');
}
export const memoryLine = (moment, m) => line([P.place(moment.at, moment.facts), m ? `What this moment brings to your mind, from ${P.ago(m)}: ${m.text}\n${m.alone ? `You were alone then. ${Other} knows nothing of it, so it is news.` : `${Other} was there too.`}` : '', means(moment.typed)],
  `${moment.typed ? 'Answer what it means' : `Say something to ${N.other} about this moment`}${m ? ', and bring up what came to your mind.' : '. Nothing from before comes to your mind, so speak only of what is here.'}`);
export const quietLine = (moment, x) => line([P.place(moment.at, moment.facts), x ? `What you and ${N.other} began and have not finished: ${x.text}.` : ''],
  x ? `It is a quiet moment. Ask ${N.other} whether to go on with that now, and end with the question.` : 'It is a quiet moment, and nothing is left to finish. Say something about the moment.');
export const sameLine = (moment, turn, before) => line([P.place(moment.at, moment.facts), before.length ? `What you said at this moment on the last evenings:\n${before.map((x) => `- "${x}"`).join('\n')}` : ''], `${moment.id === 'drops' ? `Greet ${N.other}, and` : 'This time,'} ${turn}. Begin it another way than on the last evenings.`);
const learn = (what) => { const q = P.learn(what); return { ...q, system: SECOND, text: `${q.text.split('\n\nWrite yourself')[0]}\n\nWrite yourself a note about each of these places, for your next run. Each note is one short order to yourself, under 12 words, and begins with a verb: what to do there. Leave out what failed.` }; };

// ---- the parts ----
// one line of hers: as in the first wording, or three at once, of which code keeps the first that passes everything
const LINES = { type: 'object', properties: { lines: { type: 'array', items: { type: 'string', maxLength: 200 }, minItems: 3, maxItems: 3 } }, required: ['lines'] };
async function sayThree(t, about, q, ctx, { checker = null, written = '' } = {}) {
  const got = await t.ask({ ...q, text: `${q.text}\n\nGive three lines that differ from each other, the best one first.`, shape: LINES, limit: 210 }, { ...about, kind: 'line', try: 1 }), tries = [];
  let wait = got.secs;
  for (const raw of (Array.isArray(got.answer?.lines) ? got.answer.lines : [null])) {
    const { line: mine, mended, checks } = look(raw, { ...ctx, text: q.text });
    if (checker && !failed(checks).length) checks[checker.name] = (await checker.run({ ask: async (x) => { const c = await t.ask(x, { ...about, kind: 'check', checker: checker.name, of: got.n, try: tries.length + 1 }); wait += c.secs; return c.answer; } }, q.facts, mine)) || 'ok';
    const bad = failed(checks); tries.push({ n: got.n, line: mine, mended, checks, bad, noted: noted(checks) });
    if (!bad.length) return { shown: mine, by: tries.length === 1 ? 'first try' : 'second try', tries, wait };
  }
  return { shown: written, by: 'written line', tries, wait };
}
const say = (...x) => (way.three && !x[4]?.once ? sayThree : sayOne)(...x);
const mine = { system: SECOND, sounds: EXCHANGES.map((x) => x[1]) };
// for the fourth try: her part in each beat as a plain sentence of her own, and not as an order about what to say
const PART = {
  opening: 'Good evening. This cloth has torn twice today.', hello: 'I am looking for the reason. The thread is new, and the wind is no stronger than usual.', help: 'The sword stays with me. Hold the frame still while I sew.',
  odd: 'There is a second wind today. It comes up out of the cave mouth, and it pulls at this corner.', rude: `This wind comes from ${N.below}. They have been still for as long as I have lived here.`, korean: 'I am uneasy about it. I will go down tomorrow morning, not tonight. You may come along.',
  orders: 'I have sewn a flat stone into the corner, and the cloth hangs still now.', unknown: 'I do not know what is down there. The lower half of my only drawing is torn off.', sorry: 'Good night. I will be at the cave mouth in the morning.',
};
async function scene(t, round, given = false) {
  const talk = [];
  for (const [i, beat] of SCENE.beats.entries()) {
    const about = { part: 'scene', round, id: beat.id }, r = await say(t, about, sceneLine({ at: SCENE.at, facts: trueAt(i), talk, typed: beat.typed, must: beat.must, part: given ? PART[beat.id] : '' }), { ...mine, beat, before: talk.map((x) => x.line) }, { checker: V2, written: beat.written });
    close(t, about, r, { typed: beat.typed, means: beat.means, must: given ? `her part: "${PART[beat.id]}"` : beat.must });
    talk.push({ typed: beat.typed, line: r.shown });
  }
}
async function memories(t, round) {
  for (const moment of MOMENTS) {
    const best = P.best(moment), about = { part: 'memories', round, id: moment.id, given: 'told' };
    const r = await say(t, about, memoryLine(moment, best), { ...mine, moment, fits: moment.fits }, { checker: OURS, written: moment.written }), here = `${moment.at} ${moment.facts.join(' ')} ${moment.typed || ''}`;
    close(t, about, r, { at: moment.at, facts: moment.facts, typed: moment.typed, fits: moment.fits, had: best ? [best.id] : [], brought: broughtUp(r.tries[0].line, here) });
  }
}
async function quiet(t, round) {
  for (const [i, x] of [...UNFINISHED, null].entries()) {
    const moment = QUIET[(i + round) % QUIET.length], about = { part: 'quiet', round, id: x ? x.id : 'nothing left' }, given = x ? [x] : [];
    const r = await say(t, about, quietLine(moment, x), { ...mine, moment, unfinished: { list: UNFINISHED, given }, numbers: [...(moment.numbers || []), ...(x?.numbers || [])] }, { checker: OURS, written: x ? QUIET_WRITTEN : QUIET_WRITTEN_NONE });
    const named = speaksOf(r.tries[0].line, UNFINISHED, `${moment.at} ${moment.facts.join(' ')}`);
    close(t, about, r, { at: moment.at, facts: moment.facts, list: given.map((y) => y.id), about: named, stood: named.map((id) => given.findIndex((y) => y.id === id) + 1) });
  }
}
// what she's to speak of this time: code goes through the list
const TURNS = {
  drops: ['offer it the place beside you', 'say something about the rings', 'say that you have lost count of the drops', 'say that the wall is still warm from the sun', 'say something about how quiet it is', 'say that the last drop took its time', 'ask whether its feet are wet', 'say something about the light'],
  after: ['say something about the bowls', 'offer it the softer grass', 'say that your hands have earned a rest', 'ask whether it has eaten enough', 'say something about how quiet it is', 'say that nothing needs doing now', 'say that nine is the right number of bowls', 'say something about the light'],
};
async function same(t, which) {
  const moment = SAME[which], said = [];
  for (const [k, turn] of TURNS[moment.id].entries()) {
    const about = { part: 'same', round: which + 1, id: moment.id, told: true, time: k + 1 }, r = await say(t, about, sameLine(moment, turn, said.slice(-4)), mine, { once: true });
    if (r.shown) said.push(r.shown);
    close(t, about, r, { turn });
  }
}
// a run that knows nothing, a note for each place, and a run with the note about the place she's at
async function dungeon(t, series) {
  let notes = {};
  for (const id of ['nothing', 'learned']) {
    const run = D.RUNS.findIndex((r) => r.id === id), about = { part: 'dungeon', round: series + 1, run: id }, what = {}, blind = id === 'nothing';
    for (const place of D.PLACES) {
      const ways = D.offered(series, run, place), q = { ...P.pick(place, ways, blind ? D.NOTHING : `What you wrote down about ${place.name} after your last run: "${notes[place.id] || 'nothing'}"`), system: SECOND };
      const got = await pickOne(t, { ...about, id: place.id }, q, (a) => ({ checks: lookAtReason(a.reason, { place, ways, chosen: ways[a.choice - 1], text: q.text, blind }) }), (a) => whole(a.choice, ways.length));
      const way = got.answer ? ways[got.answer.choice - 1] : ways[t.n % ways.length];
      what[place.id] = D.happened(series, place, way);
      t.close({ ...about, id: place.id, ways: letters(ways), truth: place.ways[D.truth(series, place)].id, choice: way.id, right: D.works(series, place, way), helped: blind ? null : 'notes', by: got.by, reason: got.answer?.reason || '', checks: got.checks, wait: got.wait, what: what[place.id] });
    }
    if (!blind) continue;
    const told = (a) => Object.fromEntries(D.PLACES.map((p) => [p.id, D.judge(series, p, a[p.id])])), got = await pickOne(t, { ...about, id: 'learned' }, learn(what), (a) => ({ checks: told(a) }), (a) => D.PLACES.every((p) => typeof a[p.id] === 'string'));
    notes = got.answer || {};
    t.close({ ...about, id: 'learned', notes, judged: got.answer ? told(got.answer) : {}, by: got.by, wait: got.wait });
  }
}
// lines a player might type, after the scene. Nothing tells her what to say, and the memories that share a word with it come to mind
export const TYPED = ['hey', 'what did you do today?', 'do you remember the star?', 'who built these houses', 'can you teach me how to sew', `i found something shiny down in ${N.below}`, 'do you miss the people who lived here', 'lol you are so serious',
  'what should we do tomorrow', "please don't go down there alone", 'tell me a story', 'why do you carry a sword if nobody is here', '배고파? 뭐 먹을래?', 'whats the best thing in this town', 'i think im going to sleep. good night'];
async function talk(t, round) {
  const said = [];
  for (const [i, typed] of TYPED.entries()) {
    const about = { part: 'talk', round, id: `line ${i + 1}` }, before = said.slice(-5), r = await say(t, about, sceneLine({ ...FREE, talk: before, typed, memories: P.mindFrom(typed) }), { ...mine, before: before.map((x) => x.line) }, { checker: OURS, written: FREE.written });
    close(t, about, r, { typed, means: /[가-힣]/.test(typed) ? 'are you hungry? what do you want to eat?' : undefined });
    said.push({ typed, line: r.shown });
  }
}

const change = async (t, to) => { way = { heat: 0.8, three: false, ...to }; };
// the fifth try: only her reaction is live, one short sentence, and her part follows it as it's written. If no reaction can be used, she
// just says her part
async function reaction(t, round, blind = false) {
  const talk = [];
  for (const [i, beat] of SCENE.beats.entries()) {
    const about = { part: 'scene', round, id: beat.id }, part = PART[beat.id], before = talk.flatMap((x) => [x.typed ? `- It meant: "${P.tame(x.typed)}"` : '', `- You: "${x.line}"`]).filter(Boolean);
    let r = { shown: '', by: 'first try', tries: [], wait: 0 };
    if (beat.typed) {
      // blind: she doesn't see what comes after it, or she says it herself
      const facts = (blind ? [`Where and when: ${SCENE.at}. You are mending a torn cloth, and ${N.other} keeps you company.`, means(beat.typed)] : [P.place(SCENE.at, trueAt(i)), `The talk so far:\n${before.join('\n')}`, means(beat.typed), `What you are going to say right after that: "${part}"`]).join('\n\n');
      r = await say(t, about, { system: SECOND, facts, limit: 60, heat: way.heat, text: `${facts}\n\n${blind ? 'Answer that in one short sentence, under 12 words, the way a person would.' : 'First answer what it means: one short sentence, under 12 words, the way a person would. Say nothing yet of what comes after it.'} Only the words you say.` }, { ...mine, before: talk.map((x) => x.line) }, { checker: OURS, written: '' });
    }
    const whole = [r.shown, part].filter(Boolean).join(' ');
    if (r.tries.length) close(t, about, { ...r, shown: whole }, { typed: beat.typed, means: beat.means, must: `her part, as it's written: "${part}"` });
    talk.push({ typed: beat.typed, line: whole });
  }
}
export const PARTS_2 = { scene, reaction, memories, quiet, same, dungeon, talk, change };
export const PLAN_2 = [
  { part: 'scene', args: [1], title: 'the scene, second wording' }, { part: 'memories', args: [1], title: 'memories, second wording' }, { part: 'quiet', args: [1], title: 'quiet moments, second wording' }, { part: 'talk', args: [1], title: 'free talk' },
  { part: 'dungeon', args: [0], title: 'the dungeon, second wording, first series' }, { part: 'dungeon', args: [1], title: 'the dungeon, second wording, second series' }, { part: 'dungeon', args: [2], title: 'the dungeon, second wording, third series' }, { part: 'same', args: [0], title: 'the same moment, second wording' },
  { part: 'scene', args: [2], title: 'the scene, second wording, again', more: true }, { part: 'memories', args: [2], title: 'memories, second wording, again', more: true }, { part: 'quiet', args: [2], title: 'quiet moments, second wording, again', more: true },
  { part: 'same', args: [1], title: 'another moment that comes back, second wording', more: true }, { part: 'talk', args: [2], title: 'free talk again', more: true },
];
// the third try: the second wording with one thing changed. First a cooler model, then three lines at once
const four = (round, how) => [{ part: 'scene', args: [round], title: `the scene, ${how}` }, { part: 'memories', args: [round], title: `memories, ${how}` }, { part: 'quiet', args: [round], title: `quiet moments, ${how}` }, { part: 'talk', args: [round], title: `free talk, ${how}` }];
export const PLAN_3 = [{ part: 'change', args: [{ heat: 0.5 }], title: 'heat 0.5' }, ...four(3, 'cooler'), { part: 'change', args: [{ three: true }], title: 'three lines at once' }, ...four(4, 'three at once')];
// the fourth try: scenes in which her part is given and only her reaction is live, and everything else with whatever did best so far
export const plan4 = (how) => [{ part: 'change', args: [how], title: `how: ${JSON.stringify(how)}` }, { part: 'scene', args: [5, true], title: 'the scene, with her part given' }, { part: 'memories', args: [5], title: 'memories' }, { part: 'quiet', args: [5], title: 'quiet moments' }, { part: 'talk', args: [5], title: 'free talk' },
  { part: 'scene', args: [6, true], title: 'the scene, with her part given, again' }, { part: 'memories', args: [6], title: 'memories again' }, { part: 'quiet', args: [6], title: 'quiet moments again' }, { part: 'talk', args: [6], title: 'free talk again' }];
export const PLAN_5 = [{ part: 'change', args: [{ heat: 0.5 }], title: 'heat 0.5' }, { part: 'reaction', args: [7], title: 'the scene, a live reaction and a written part' }, { part: 'reaction', args: [8], title: 'the scene, a live reaction and a written part, again' }];
export const PLAN_6 = [{ part: 'change', args: [{ heat: 0.5 }], title: 'heat 0.5' }, ...[9, 10, 11].map((round) => ({ part: 'reaction', args: [round, true], title: 'the scene, a live reaction that knows nothing of the written part' }))];
