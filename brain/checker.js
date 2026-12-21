// The checker: a second look at what the model wrote, before anyone sees it (v1's invented() and write()).
// A line that says something happened, or that something is there or is some way, when the facts don't say
// so, is caught: it's written in chat-log.txt as caught, and never shown as Hornet's.

import { CHARACTER, CHECKER, notThere, sentences } from './words.js';

export const UNCHECKED = "couldn't be checked";   // the checker gave no answer: the line isn't shown either

// why a line is made up, or null if the facts back it up. ai: the job's way to the model
export async function invented(ai, facts, line) {
  const quick = notThere(line, facts);   // quick check in code: island things that aren't in its facts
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

// the model writes from the facts, then the checker looks: two tries, then nothing. Returns
// { line, caught: [[line, why], ...] }, line null when there's nothing to say
export async function write(ai, facts, task) {
  let prompt = `Everything that is true for you right now:\n${facts}\n\n${task}`;
  const caught = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    const line = await ai.ask({ system: CHARACTER, text: prompt });
    if (!line) return { line: null, caught, silent: true };
    const why = await invented(ai, facts, line);
    if (!why) return { line, caught };
    caught.push([line, why]);
    if (why === UNCHECKED) return { line: null, caught };   // no use asking again
    prompt += "\n\nYour last try said things that aren't in the facts. Say something simpler, using only the facts.";
  }
  return { line: null, caught };
}
