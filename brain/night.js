// The night's work, once every night while Hornet is asleep (v1's dream()). Its day becomes a few memories and a
// diary entry.
//
// - Old memories fade a little every night. Tonight the biggest moments are kept, and the model picks two more to
//   remember for a long time, and says how it feels about them.
// - The model writes tonight's diary entry from what really happened that day, and the checker reads it one
//   sentence at a time. Its hunches aren't among what happened, so a guess never gets told as a fact.
// - What fades or gets too old goes to the archive (hornet/archive.jsonl). Nothing is ever deleted.
//
// Everything is asked first and changed at the end, all at once. If the island is stopped in the middle, the night's
// work starts over when it's back.

import { invented, UNCHECKED } from './checker.js';
import * as W from './words.js';

const HOUR = 3600e3;
const LATE = 30 * HOUR;   // no night's work for this long (the mini was off at night, say): any sleep will do
const FADE = 0.9;         // what a memory keeps of its strength each night
const GONE = 0.3;         // below this, it's faded: about 20 nights for something it chose to keep
const KEEP = { memories: 48, diary: 30 };
const BIG = 2.5;          // a moment this big is always kept
const PICKS = 10;         // how many the model picks its two from, with up to 3 of its hunches among them

// the shape of its answer: two numbers from the list, and how each feels
const pickShape = (count) => ({
  type: 'object',
  properties: {
    keep: {
      type: 'array', minItems: 2, maxItems: 2,
      items: { type: 'object', properties: { n: { type: 'integer', enum: Array.from({ length: count }, (_, i) => i + 1) }, feel: { type: 'string' } }, required: ['n', 'feel'] },
    },
  },
  required: ['keep'],
});

const when = (at) => { const h = new Date(at).getHours(); return h >= 21 ? 'late in the evening' : h < 5 ? 'in the middle of the night' : `in the ${W.partOfDay(at)}`; };

// which night it is: the date it began, so it's the same one before and after midnight
const nightOf = (now) => new Date(now - 12 * HOUR).toDateString();

export class Night {
  constructor(brain, saved = null) {
    this.brain = brain;
    const s = saved || {};
    this.memories = s.memories || [];   // { at, text, w, feel }
    this.diary = s.diary || [];         // { at, text }
    this.slept = s.slept ?? (brain.record[0]?.at ?? brain.world.now()) - 1;   // its day began here: the last night's work, or its first day
    this.night = s.night || '';         // the night the last night's work was done in
    this.spent = s.spent || {};         // today so far: what it spent its time with → minutes
    this.working = false;
  }

  toSave() {
    const { memories, diary, slept, night, spent } = this;
    return { memories, diary, slept, night, spent };
  }

  spend(name, minutes) { this.spent[name] = Math.round(((this.spent[name] || 0) + minutes) * 10) / 10; }

  // Hornet is asleep. Starts the night's work if it's night and it isn't done yet, and returns whether it did
  asleep(now) {
    const b = this.brain;
    if (this.working) return false;
    if (b.hornet.isNight(now) ? this.night === nightOf(now) : now - this.slept < LATE) return false;
    const day = [...new Map(b.record.filter((e) => e.at > this.slept).map((e) => [e.text, e])).values()];   // each thing once
    if (day.length < 3) return false;
    const must = day.filter((e) => e.w >= BIG), some = day.filter((e) => e.w >= 1 && e.w < BIG);
    // its hunches of the day: the last one about each thing, the newest three
    const hunches = [...new Map(some.filter((e) => e.hunch).map((e) => [e.hunch, e])).values()].sort((x, y) => y.at - x.at).slice(0, 3);
    const maybe = this.shuffle([...hunches, ...this.biggest(some.filter((e) => !e.hunch), PICKS - hunches.length)]);   // so the order doesn't sway it
    const facts = this.dayFacts(day, now);
    this.working = true;
    b.event({ mind: 'the night starts', things: day.length });
    const work = async (ai) => ({ picks: maybe.length > 2 ? await pick(ai, maybe) : null, ...(await entry(ai, facts)) });
    b.jobs.start("the night's work", work, (got) => {
      this.working = false;
      this.finish(day, must, maybe, got);
    }, true);
    return true;
  }

  shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(this.brain.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  // the biggest n of them. Between equals it's chance, so the morning counts as much as the evening
  biggest(list, n) { return this.shuffle([...list]).sort((x, y) => y.w - x.w).slice(0, n); }

  // what the diary is written from: the main things that happened today, oldest first, and what it spent its day with
  dayFacts(day, now) {
    const main = this.biggest(day.filter((e) => !e.hunch && !e.quiet && e.w >= 0.5), PICKS).sort((x, y) => x.at - y.at);
    const spent = Object.entries(this.spent).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([name]) => name);
    return JSON.stringify({
      'your name': W.NAME,
      'you feel': this.brain.feelings(now),
      'the main things that happened today, oldest first': main.map((e) => `${when(e.at)}: ${e.text}`),
      'what you spent your day with, most first': spent.length ? spent : ['pottering about'],
    }, null, 1);
  }

  // its day is over: what it keeps, what fades, and its diary
  finish(day, must, maybe, got) {
    const b = this.brain, now = b.world.now();
    for (const m of this.memories) m.w = Math.round(m.w * FADE * 1000) / 1000;
    for (const e of must) this.keep(e);
    // what the model chose lasts like a big moment. Without it, the two biggest
    const chose = got?.picks?.length ? got.picks : this.biggest(maybe, 2).map((e) => ({ e, feel: '' }));
    for (const { e, feel } of chose) this.keep(e, feel, got?.picks?.length ? BIG : 0);
    const keeps = [...must.map((e) => ({ e, feel: '' })), ...chose];
    if (keeps.length) b.log(`${W.NAME} (keeps memories)${got?.picks?.length ? '' : ' [code chose]'}`, keeps.map(({ e, feel }) => `${e.text}${feel ? ` ("${feel}")` : ''}`).join(' / '));
    const strong = [...this.memories].sort((x, y) => y.w - x.w);
    for (const m of this.memories.filter((x) => x.w < GONE || strong.indexOf(x) >= KEEP.memories)) {
      if (b.archive('a memory that faded', m)) this.memories.splice(this.memories.indexOf(m), 1);
    }
    this.memories.sort((x, y) => x.at - y.at);

    for (const [text, why] of got?.caught || []) {
      b.log(why === UNCHECKED ? `${W.NAME}'s diary [dropped: the checker gave no answer]` : `${W.NAME}'s diary [caught by the checker: it ${why}]`, text);
      b.event({ mind: 'caught', text, why, diary: true });
    }
    let text = got?.diary;
    if (!text) {   // no model, or it kept making things up: the three biggest things, as they were written down
      const top = this.biggest(day.filter((e) => !e.hunch && !e.quiet), 3).sort((x, y) => x.at - y.at);
      text = `Today I ${top.map((e) => e.text).join(', and ')}.`;
    }
    this.diary.push({ at: now, text });
    while (this.diary.length > KEEP.diary && b.archive('a diary entry', this.diary[0])) this.diary.shift();
    b.log(`${W.NAME}'s diary${got?.diary ? '' : ' [built-in]'}`, text);
    b.event({ mind: 'diary', text, memories: this.memories.length });
    b.finds.settle(now);
    this.slept = now;
    if (b.hornet.isNight(now)) this.night = nightOf(now);
    this.spent = {};
    if (b.thread) b.thread.counted = Math.max(0, (b.thread.paused || now) - b.thread.started - (b.thread.away || 0)) / 60e3;   // what he's still in the middle of: those minutes were today's
  }

  // an event from its record becomes a memory. If it happened before, that memory is fresh again
  keep(e, feel = '', weight = 0) {
    const same = this.memories.find((m) => m.text === e.text);
    const m = same || { at: e.at, text: e.text, w: 0 };
    Object.assign(m, { at: e.at, w: Math.max(m.w, weight || Math.max(e.w, 1.5)) }, feel ? { feel } : {});
    if (!same) this.memories.push(m);
  }
}

// the model picks two of the day's moments to keep, and says how it feels about each: [{ e, feel }], or null
async function pick(ai, maybe) {
  const text = `Today:\n${maybe.map((e, i) => `${i + 1}. ${e.text}`).join('\n')}\n\nYou're falling asleep. Which 2 of these do you want to `
    + 'remember for a long time? For each, say how you feel about it in a few words.';
  const got = await ai.ask({ system: W.CHARACTER, text, shape: pickShape(maybe.length), limit: 80, heat: 0.5 });
  const seen = new Set(), out = [];
  for (const k of Array.isArray(got?.keep) ? got.keep : []) {
    const e = maybe[k.n - 1];
    if (!e || seen.has(e)) continue;
    seen.add(e);
    out.push({ e, feel: W.clean(k.feel).slice(0, 60) });
  }
  return out.length ? out : null;
}

// tonight's diary entry: three tries, then nothing. Returns { diary, caught }
async function entry(ai, facts) {
  let prompt = `${facts}\n\nYou're falling asleep. Write tonight's diary entry: two short sentences about your day, in your own voice, `
    + 'under 30 words. Only use what happened above.';
  const caught = [];
  for (let attempt = 0; attempt < 3; attempt++) {
    const text = await ai.ask({ system: W.CHARACTER, text: prompt });
    if (!text) return { diary: null, caught };
    let why = null;
    for (const x of W.sentences(text)) if ((why = await invented(ai, facts, x))) break;
    if (!why) return { diary: text, caught };
    caught.push([text, why]);
    if (why === UNCHECKED) break;   // no use asking again
    prompt += "\n\nYour last try said things that didn't happen today. Say something simpler, using only what happened above.";
  }
  return { diary: null, caught };
}
