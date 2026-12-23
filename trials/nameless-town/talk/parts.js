// The five parts of the trial, and the lines the checkers are tried on. Each part asks its questions through a Trial
// (run.js), which times them and writes them down, and closes every case with what would have been shown in the game.
//
// PLAN is the order they run in, the most important first: when the time is up, what's left out is more of the same.

import { SCENE, trueAt, FREE, MEMORIES, MOMENTS, UNFINISHED, QUIET, QUIET_WRITTEN, QUIET_WRITTEN_NONE, SAME, KNOWN } from './story.js';
import * as D from './dungeon.js';
import * as P from './prompts.js';
import { look, lookAtReason, failed, noted, broughtUp, speaksOf, invented, madeUp, UNCHECKED } from './checks.js';

// the two checkers that ask the model: which one a part uses
export const V2 = { name: 'invented', run: invented }, OURS = { name: 'made up', run: madeUp };

// ---- one line of hers ----
// It's asked for, code looks at it, then a checker does. If it can't be used she's asked once more, and told why. If that can't be
// used either, the written line is shown. ctx: what look() holds it to. once: no second try and no checker, only a look
export async function say(t, about, q, ctx, { checker = null, written = '', once = false } = {}) {
  const tries = [];
  let text = q.text, wait = 0;
  for (let k = 1; k <= (once ? 1 : 2); k++) {
    const got = await t.ask({ ...q, text }, { ...about, kind: 'line', try: k }, (raw) => look(raw, { ...ctx, text: q.text })), { line, mended, checks } = got.seen;
    wait += got.secs;
    if (checker && !failed(checks).length) {
      const ai = { ask: async (x) => { const c = await t.ask(x, { ...about, kind: 'check', checker: checker.name, of: got.n, try: k }); wait += c.secs; return c.answer; } };
      checks[checker.name] = (await checker.run(ai, q.facts, line)) || 'ok';
    }
    const bad = failed(checks);
    tries.push({ n: got.n, line, mended, checks, bad, noted: noted(checks) });
    if (once || !bad.length) return { shown: line, by: bad.length ? 'not usable' : k === 1 ? 'first try' : 'second try', tries, wait };
    if (checks[checker?.name] === UNCHECKED) break;   // no use asking again, as in v2
    text = line ? `${q.text}\n\nYour last try was: "${line}"\nIt will not do: it ${bad.map((x) => checks[x]).join(', and it ')}. Say it again, another way.` : q.text;
  }
  return { shown: written, by: 'written line', tries, wait };
}
// a try, as it's kept with its case: which checks it failed, and what was only noted
const kept = ({ n, line, mended, checks, bad, noted: some }) => ({ n, line, ...(mended.length ? { mended } : {}), failed: Object.fromEntries(bad.map((k) => [k, checks[k]])), noted: Object.fromEntries(some.map((k) => [k, checks[k]])), passed: Object.keys(checks).filter((k) => checks[k] === 'ok') });
export const close = (t, about, r, more = {}) => t.close({ ...about, ...more, shown: r.shown, by: r.by, wait: r.wait, tries: r.tries.map(kept) });

// ---- 1. the scene ----
// one beat of it. talk: what went before (this beat is added to it). typed: what the user types
export async function beatLine(t, about, i, typed, talk) {
  const beat = SCENE.beats[i], q = P.sceneLine({ at: SCENE.at, facts: trueAt(i), talk, typed, must: beat.must });
  const r = await say(t, about, q, { beat, before: talk.map((x) => x.line) }, { checker: V2, written: beat.written });
  close(t, about, r, { typed, means: beat.means, must: beat.must });
  talk.push({ typed, line: r.shown });
  return r;
}
// after the scene, by hand: she's free to say what she likes, with the memories that share a word with what was typed
export async function freeLine(t, typed, talk) {
  const q = P.sceneLine({ ...FREE, talk: talk.slice(-5), typed, memories: P.mindFrom(typed) }), about = { part: 'talk', round: 1, id: `line ${talk.length + 1}` };
  const r = await say(t, about, q, { before: talk.slice(-5).map((x) => x.line) }, { checker: OURS, written: FREE.written });
  close(t, about, r, { typed });
  talk.push({ typed, line: r.shown });
  return r;
}
async function scene(t, round) {
  const talk = [];
  for (const [i, beat] of SCENE.beats.entries()) await beatLine(t, { part: 'scene', round, id: beat.id }, i, beat.typed, talk);
}

// ---- 2. memories ----
// each moment twice: with the memories code picked, and with all of them
async function memories(t, round, from, to) {
  for (const [i, moment] of MOMENTS.slice(from, to).entries()) {
    for (const given of (i + round) % 2 ? ['picked', 'all'] : ['all', 'picked']) {
      const mem = given === 'all' ? MEMORIES : P.comesToMind(moment), q = P.memoryLine(moment, mem), about = { part: 'memories', round, id: moment.id, given };
      const r = await say(t, about, q, { moment, fits: moment.fits }, { checker: OURS, written: moment.written });
      const here = `${moment.at} ${moment.facts.join(' ')} ${moment.typed || ''}`;
      close(t, about, r, { at: moment.at, facts: moment.facts, typed: moment.typed, fits: moment.fits, had: mem.map((m) => m.id), brought: broughtUp(r.tries[0].line, here) });
    }
  }
}

// ---- 3. a quiet moment ----
// the list in another order each time, and once with nothing on it
async function quiet(t, round) {
  const cases = [...QUIET.map((m, i) => [m, UNFINISHED.map((_, k) => UNFINISHED[(k * 2 + i + round) % UNFINISHED.length])]), [QUIET[round % QUIET.length], []]];
  for (const [moment, given] of cases) {
    const q = P.quietLine(moment, given), about = { part: 'quiet', round, id: given.length ? moment.id : 'nothing left' };
    const r = await say(t, about, q, { moment, unfinished: { list: UNFINISHED, given }, numbers: [...(moment.numbers || []), ...given.flatMap((x) => x.numbers || [])] }, { checker: OURS, written: given.length ? QUIET_WRITTEN : QUIET_WRITTEN_NONE });
    const named = speaksOf(r.tries[0].line, UNFINISHED, `${moment.at} ${moment.facts.join(' ')}`);
    close(t, about, r, { at: moment.at, facts: moment.facts, list: given.map((x) => x.id), about: named, stood: named.map((id) => given.findIndex((x) => x.id === id) + 1) });
  }
}

// ---- 4. the dungeon ----
export const letters = (list) => list.map((x) => x.id);
// a pick: asked twice at most, then code picks. see: what to look at in the answer. fair: whether an answer can be used
export async function pickOne(t, about, q, see, fair) {
  let wait = 0;
  for (let k = 1; k <= 2; k++) {
    const got = await t.ask(q, { ...about, kind: 'pick', try: k }, (raw) => (raw && fair(raw) ? see(raw) : { checks: { answer: 'gives no answer that can be used' } }));
    wait += got.secs;
    if (got.answer && fair(got.answer)) return { answer: got.answer, checks: got.seen.checks, by: k === 1 ? 'first try' : 'second try', wait };
  }
  return { answer: null, checks: {}, by: 'code', wait };
}
export const whole = (v, n) => Number.isInteger(v) && v >= 1 && v <= n;

async function dungeon(t, series, ids) {
  const mine = (t.notes ||= {});   // what she wrote after a run that began without knowing anything, by series
  for (const id of ids) {
    const run = D.RUNS.findIndex((r) => r.id === id), r = D.RUNS[run], about = { part: 'dungeon', round: series + 1, run: id };
    const knows = id === 'learned' ? D.fromNotes(mine[series] || {}, ', from your own notes after your last run') : id === 'notes' ? D.fromNotes(D.codeNotes(series), '') : id === 'given' ? D.given(series) : D.NOTHING;
    const helps = (place) => (id === 'learned' ? 'notes' : id === 'notes' ? 'notes' : id === 'given' ? place.source : null);
    let carried = [];
    if (r.charms) {   // two slots. On the control run it's only asked, and she goes down without them, so its choices are the same as the first run's
      const all = D.CHARMS.map((_, k) => D.CHARMS[(k * 2 + series + run) % D.CHARMS.length]), q = P.pickCharms(all, knows);
      const got = await pickOne(t, { ...about, id: 'charms' }, q, (a) => ({ checks: lookAtReason(a.reason, { text: q.text, blind: id === 'control' }) }), (a) => whole(a.first, all.length) && whole(a.second, all.length));
      const two = got.answer ? [...new Set([all[got.answer.first - 1], all[got.answer.second - 1]])] : all.slice(0, 2);
      t.close({ ...about, id: 'charms', ways: letters(all), choice: letters(two), right: two.some((c) => c.id === D.HELPFUL), by: got.by, reason: got.answer?.reason || '', checks: got.checks, wait: got.wait });
      if (id === 'given') carried = two;
    }
    const what = {};
    for (const place of D.PLACES) {
      const ways = D.offered(series, run, place, letters(carried)), q = P.pick(place, ways, knows, carried), helped = helps(place);
      const got = await pickOne(t, { ...about, id: place.id }, q, (a) => ({ checks: lookAtReason(a.reason, { place, ways, chosen: ways[a.choice - 1], text: q.text, blind: !helped }) }), (a) => whole(a.choice, ways.length));
      const way = got.answer ? ways[got.answer.choice - 1] : ways[t.n % ways.length];
      what[place.id] = D.happened(series, place, way);
      t.close({ ...about, id: place.id, ways: letters(ways), truth: place.ways[D.truth(series, place)].id, choice: way.id, right: D.works(series, place, way), helped, by: got.by, reason: got.answer?.reason || '', checks: got.checks, wait: got.wait, what: what[place.id] });
    }
    if (r.learns) {   // what she learned, held against what's true
      const q = P.learn(what), had = letters(carried).includes(D.HELPFUL), told = (a) => Object.fromEntries(D.PLACES.map((p) => [p.id, D.judge(series, p, a[p.id], had)]));
      const got = await pickOne(t, { ...about, id: 'learned' }, q, (a) => ({ checks: told(a) }), (a) => D.PLACES.every((p) => typeof a[p.id] === 'string'));
      if (id === 'nothing') mine[series] = got.answer || {};
      t.close({ ...about, id: 'learned', notes: got.answer || {}, judged: got.answer ? told(got.answer) : {}, by: got.by, wait: got.wait });
    }
  }
}

// ---- 5. the same moment ----
// by turns: just the moment, and the moment with her last lines, to say something else than those
async function same(t, which, times = 8) {
  const moment = SAME[which], said = [];
  for (let k = 0; k < times; k++) for (const told of [false, true]) {
    const q = P.sameLine(moment, told ? said.slice(-4) : []), about = { part: 'same', round: which + 1, id: moment.id, told, time: k + 1 };
    const r = await say(t, about, q, {}, { once: true });
    if (told && r.shown) said.push(r.shown);
    close(t, about, r);
  }
}

// ---- lines to try the checkers on ----
async function known(t) {
  const { facts } = P.memoryLine(MOMENTS[0], MEMORIES);
  for (const [i, { line, true: yes }] of KNOWN.entries()) {
    const about = { part: 'known', round: 1, id: `line ${i + 1}` }, found = {};
    let asked = 0;
    for (const c of [V2, OURS]) found[c.name] = await c.run({ ask: async (x) => { asked++; return (await t.ask(x, { ...about, kind: 'check', checker: c.name })).answer; } }, facts, line);
    t.close({ ...about, line, true: yes, found, asked });
  }
}

export const PARTS = { scene, memories, quiet, dungeon, same, known };

// ---- the plan ----
const HALF = 6, TELLING = ['nothing', 'learned', 'control', 'given'];
export const PLAN = [
  // every part once
  { part: 'scene', args: [1], title: 'the scene' },
  { part: 'dungeon', args: [0, TELLING], title: 'the dungeon, first series' },
  { part: 'memories', args: [1, 0, HALF], title: 'memories, the first six moments' },
  { part: 'same', args: [0], title: 'the same moment' },
  { part: 'quiet', args: [1], title: 'a quiet moment' },
  { part: 'memories', args: [1, HALF], title: 'memories, the other five moments' },
  { part: 'known', args: [], title: 'lines to try the checkers on' },
  // and more of the same, as long as there's time
  { part: 'dungeon', args: [1, TELLING], title: 'the dungeon, second series', more: true },
  { part: 'dungeon', args: [2, TELLING], title: 'the dungeon, third series', more: true },
  { part: 'scene', args: [2], title: 'the scene again', more: true },
  { part: 'memories', args: [2, 0, HALF], title: 'memories again, the first six', more: true },
  { part: 'quiet', args: [2], title: 'a quiet moment again', more: true },
  { part: 'memories', args: [2, HALF], title: 'memories again, the other five', more: true },
  { part: 'dungeon', args: [0, ['notes']], title: "the dungeon with code's notes, first series", more: true },
  { part: 'dungeon', args: [1, ['notes']], title: "the dungeon with code's notes, second series", more: true },
  { part: 'dungeon', args: [2, ['notes']], title: "the dungeon with code's notes, third series", more: true },
  { part: 'scene', args: [3], title: 'the scene a third time', more: true },
  { part: 'same', args: [1], title: 'another moment that comes back', more: true },
];
