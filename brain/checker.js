// The checker: a second look at what the model wrote, before anyone sees it (v1's invented() and write()).
// A line that says something happened, or that something is there or is some way, when the facts don't say
// so, is caught: it's written in chat-log.txt as caught, and never shown as Hornet's.

import { CHARACTER, CHECKER, claimsNotThere, clean, notThere, sentences } from './words.js';

export const UNCHECKED = "couldn't be checked";   // the checker gave no answer: the line isn't shown either

// why a line is made up, or null if the facts back it up. ai: the job's way to the model. names: everything Hornet
// knows the name of, when that's more than its facts say just now
export async function invented(ai, facts, line, names = facts) {
  const quick = notThere(line, names);   // quick check in code: island things it doesn't know of
  if (quick) return quick;
  const claims = sentences(line)         // wondering, asking and planning don't claim anything
    .filter((x) => !x.endsWith('?') && !/^(i wonder|i'll|i will|i hope|i want|maybe|perhaps)\b/i.test(x));
  if (!claims.length) return null;
  const question = `FACTS:\n${facts}\n\nLINE: "${claims.join(' ')}"\n\nDoes the LINE say that something happened, or that something exists or has a quality, `
    + 'that is NOT in the FACTS? Feelings, opinions, wishes, greetings, questions and saying "I don\'t know" are fine.\n'
    + 'Answer with one word: YES or NO.';
  const answer = await ai.ask({ system: CHECKER, text: question, limit: 3, heat: 0 });
  if (!answer) return UNCHECKED;
  return /^\s*yes/i.test(answer) ? "says something that isn't in its facts" : null;
}

// The checker for hunches (v1's guessed()). A hunch is a guess, and the usual check lets "maybe" through, so this one
// asks for a list instead: any object, place or creature the guess says is real that isn't in the facts, like a key
// it says it has. Returns why, or null
const LIST = { type: 'object', properties: { not_in_facts: { type: 'array', items: { type: 'string' } } }, required: ['not_in_facts'] };
export async function guessed(ai, facts, hunch, names = facts) {
  const quick = claimsNotThere(hunch, names);
  if (quick) return quick;
  const question = `FACTS:\n${facts}\n\nHUNCH: "${hunch}"\n\nList each object, place or creature that the HUNCH says it has, found or saw, or `
    + 'says is somewhere, but that is NOT in the FACTS. Guesses about what something might be, what it was for, what it means, why it is '
    + "so, or who might have made it don't count. Give an empty list if there is none.";
  const got = await ai.ask({ system: CHECKER, text: question, shape: LIST, limit: 60, heat: 0 });
  if (!Array.isArray(got?.not_in_facts)) return UNCHECKED;
  const extra = got.not_in_facts.map((x) => clean(x).slice(0, 60)).filter(Boolean);
  return extra.length ? `has things that aren't in its facts (${extra.join(', ')})` : null;
}

// the model writes from the facts, then the checker looks: two tries, then nothing. check: what the checker holds
// it to, when that isn't all of the facts (its hunches are in its facts, but they aren't true just because it
// guessed them). Returns { line, caught: [[line, why], ...] }, line null when there's nothing to say
export async function write(ai, facts, task, { check = facts, names = facts } = {}) {
  let prompt = `Everything that is true for you right now:\n${facts}\n\n${task}`;
  const caught = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    const line = await ai.ask({ system: CHARACTER, text: prompt });
    if (!line) return { line: null, caught, silent: true };
    const why = await invented(ai, check, line, names);
    if (!why) return { line, caught };
    caught.push([line, why]);
    if (why === UNCHECKED) return { line: null, caught };   // no use asking again
    prompt += "\n\nYour last try said things that aren't in the facts. Say something simpler, using only the facts.";
  }
  return { line: null, caught };
}
