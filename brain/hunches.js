// Hunches: Hornet's own guesses about things ("Maybe the stump was a tree the island remembers"), from v1's
// hunch(). When it finds out something new about a thing, the model says what it thinks now, as a guess that
// starts with "Maybe", and a checker made for guesses reads it. Code keeps one hunch for each topic, with the ones
// before it, and says whether it's new, stronger, weaker or changed. Nobody ever tells it whether it's right.
//
// Guessing is fine here, and only here: a hunch is never put with the facts, and never in the diary's.

import { guessed, UNCHECKED } from './checker.js';
import * as W from './words.js';
import { topicName } from './finds.js';

const PAST = 3;   // how many of the hunches before it stay with a hunch. Older ones go to the archive
const HEARD = 24; // and how many of the finds that made it think about it
const heard = (h) => h.heard || [...h.past.map((p) => p.found), h.found];   // (a save from before this list has the last few)
const RULE = '\n- A hunch is a guess, and that\'s fine: say it as a guess, starting with "Maybe". Never say a guess as if it were true.\n';
const SHAPE = {
  type: 'object',
  properties: { verdict: { enum: ['new', 'stronger', 'weaker', 'changed'] }, hunch: { type: 'string' } },
  required: ['verdict', 'hunch'],
};
// added to what it's asked whenever hunches came to mind, so a thought does something with them
export const HUNCH_ON = " Don't just say one of your hunches again: take it a step further, doubt it, or think of something else.";

export class Hunches {
  constructor(brain, saved = null) {
    this.brain = brain;
    this.all = saved || {};   // topic → { text, at, since, verdict, found, past: [{ text, at, verdict, found }], heard: [the finds], mind: when it last came to mind }
  }

  toSave() { return this.all; }

  // when it last had a hunch, or was asked for one
  last() { return Math.max(this.asked || 0, ...Object.values(this.all).map((h) => h.at)); }

  // whether this very find has made it think about its hunch before: then it isn't asked again. The hunch keeps only a
  // few of the ones before it, and none when it stayed the same, so what it has heard is kept in a list of its own
  heardOf(topic, text) {
    const h = this.all[topic];
    return !!h && heard(h).includes(text);
  }

  // it just found something new about a topic (found: in words, said about the topic). Does that change its hunch
  // about it? The hunch is then its thought about what it found, unless say is false. When there's no hunch,
  // fallback() runs instead: the usual thought
  ask(topic, found, now, { say = true, fallback = null } = {}) {
    const b = this.brain, name = topicName(topic), was = this.all[topic];
    this.asked = now;
    const sheet = b.sheet(now, name, topic), facts = JSON.stringify(sheet, null, 1), real = b.real(sheet), names = b.names(real);
    const known = b.finds.known(topic, now, 6).filter((x) => x !== found), tried = b.finds.results([topic], 4);
    const wonder = b.finds.wondersAbout(topic);
    const others = Object.keys(this.all).filter((k) => k !== topic).sort((x, y) => this.all[y].at - this.all[x].at).slice(0, 3)
      .map((k) => `${topicName(k)}: ${this.all[k].text}`);
    const task = `You just found this out about ${name}: ${found}\nWhat else you know about ${name}: ${known.join('; ') || 'nothing yet'}\n`
      + (tried.length ? `What you found out by trying: ${tried.join('; ')}\n` : '')
      + (wonder ? `What you wonder about: ${wonder}\n` : '')
      + `Your hunch about ${name} so far: ${was ? was.text : 'none yet'}\nYour hunches about other things: ${others.join('; ') || 'none'}\n\n`
      + 'A hunch is a guess, and here guessing is fine, as long as you say it as a guess. Does what you just found out change your '
      + 'hunch? Say if it\'s new, stronger, weaker or changed, and your hunch now in one short sentence starting with "Maybe". '
      + 'Only use things in your facts.';
    const work = async (ai) => {
      let prompt = `Everything that is true for you right now:\n${facts}\n\n${task}`;
      const caught = [];
      let kept = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        const got = await ai.ask({ system: W.CHARACTER + RULE, text: prompt, shape: SHAPE, limit: 70, heat: 0.8 });
        const text = W.sentences(got?.hunch)[0] || '';   // one short sentence, as it was asked
        if (!text) return { caught, kept, why: 'no answer' };
        const why = text.length > 160 ? 'is too long' : /^maybe\b/i.test(text) ? await guessed(ai, real, text, names) : "isn't said as a guess";
        if (why) {
          caught.push([text, why]);
          if (why === UNCHECKED) return { caught, kept, why: 'the checker gave no answer' };
          prompt += `\n\nYour last hunch ${why.replace(/\bits\b/, 'your')}. Say a hunch that only uses your facts.`;
          continue;
        }
        if (was && W.alike(text, was.text) && attempt === 0) {   // the one it already had: once more, with a push
          kept = { verdict: got.verdict, text: was.text };
          prompt += '\n\nThat\'s the hunch you already had. Take it a step further with what you just found out, or say what it makes you doubt.';
          continue;
        }
        return { caught, kept: { verdict: got.verdict, text: was && W.alike(text, was.text) ? was.text : text } };
      }
      return { caught, kept, why: 'caught twice' };
    };
    b.jobs.start(`a hunch about ${name}`, work, (got, secs) => {
      for (const [text, why] of got?.caught || []) {
        b.log(`${W.NAME} [hunch caught by the checker: it ${why}]`, text);
        b.event({ mind: 'caught', text, why, hunch: topic });
      }
      if (!got?.kept) {
        if (b.jobs.model) b.log('island', `${W.NAME} has no hunch about ${name} this time (${got?.why || 'no answer'}).`);
        if (fallback) fallback();
        return;
      }
      this.keep(topic, found, got.kept, secs, say);
    }, true);
  }

  keep(topic, found, { verdict, text }, secs, say) {
    const b = this.brain, now = b.world.now(), was = this.all[topic], same = !!was && was.text === text;
    // code sets the label: the model often gets it wrong
    if (!was) verdict = 'new';
    else if (same) verdict = verdict === 'stronger' ? 'stronger' : 'the same';
    else if (verdict !== 'stronger' && verdict !== 'weaker') verdict = 'changed';
    const past = was ? [...was.past] : [];
    if (was && !same) past.push({ text: was.text, at: was.at, verdict: was.verdict, found: was.found });
    while (past.length > PAST && b.archive('a hunch it had before', { topic, ...past[0] })) past.shift();
    const all = [...new Set([...(was ? heard(was) : []), found])].slice(-HEARD);
    this.all[topic] = { text, at: now, since: was?.since ?? now, verdict, found, past, heard: all, mind: now };
    b.log(`${W.NAME} (hunch) [${secs.toFixed(1)}s]`, `${topicName(topic)}, ${verdict}${was && !same ? ` (before: ${was.text})` : ''}: ${text}`);
    b.event({ mind: 'hunch', topic, verdict, text, found });
    if (!was || !same) {   // in its record, so tonight it can become a memory. Never in the diary (hunch: true)
      b.remember(`had a hunch about ${topicName(topic)}: ${text[0].toLowerCase()}${text.slice(1)}`, 1, now, { hunch: true });
      b.attend('mind', `you have a hunch about ${topicName(topic)}: ${text}`, now, { thing: topic });
    }
    if (!say) return;
    // it may repeat its own hunch about the same thing: that's the hunch growing, not a repeat
    const thought = W.newPart(b.thoughts.filter((t) => t.hunch !== topic).map((t) => t.text), text, 1);
    if (thought) b.thought(thought, now, topic);
    else b.log(`${W.NAME} [hunch not said: it repeats what it just thought]`, text);
  }
}
