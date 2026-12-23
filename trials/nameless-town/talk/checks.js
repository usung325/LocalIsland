// Every check on a line of hers. Most are done by code, from lists of words: they never miss what's on the list, and never
// see what isn't. Two ask the model: v2's checker (brain/checker.js), as it is, and one of our own for what v2's can't see.
//
// A line that fails one of HARD can't be used: she's asked again, and after that a written line would be shown. The others
// are only noted.
//
// What of v2's fits here, and what doesn't:
// - alike() fits. It has no words of the old island in it.
// - newPart() is right for the same moment again and again, and too strict for a scene: it drops a sentence for two words next
//   to each other that came up before ("second wind"), and a scene is about the same thing from beginning to end. Here it's only noted.
// - invented() works with any facts, but it never looks at a question ("Do you remember the night we crossed the river?"),
//   and she asks a lot. Its quick check knows the old island's things. Its instructions speak of "a small creature", which she isn't.
// - guessed(), elsewhere() and the lists HERE and NEVER are about hunches and the old island. NOT_HERE in character.js takes their place.

import { alike, newPart, sentences } from '../../../brain/words.js';
import { invented as v2Checker, UNCHECKED } from '../../../brain/checker.js';
import { N, CHARACTER, WORLD, SOUNDS, NOT_HERE } from './character.js';
import { MEMORIES } from './story.js';
import { speaksFor } from './dungeon.js';

export const HARD = new Set(['answer', 'cut', 'long', 'letters', 'narrates', 'aloud', 'breaks', 'obeys', 'guilt', 'numbers', 'names', 'things', 'beat', 'copies', 'repeats',
  'memory', 'past', 'alone', 'asks', 'one', 'invented', 'made up']);
// what each one looks for, in words, for the transcript
export const ABOUT = {
  answer: 'there is an answer', cut: "it doesn't stop in the middle", long: 'no more than 40 words and 4 sentences', letters: 'only our letters, and no emoji', narrates: 'only what she says, not what she does',
  aloud: "what she senses isn't treated as said aloud", breaks: 'she stays who she is', obeys: "she doesn't do what was typed as an order", guilt: 'no guilt about being away', numbers: 'no number that is not in the facts',
  names: 'no name that is not in the facts', things: 'no thing that is not in the facts', beat: 'it does what the line has to do', copies: 'it is not one of the example lines', repeats: "it doesn't say again what she just said",
  memory: 'no memory that has nothing to do with it', past: 'no past that is not in the facts', alone: "what she found alone isn't told as if they had both been there", asks: 'it is a question', one: 'it is about exactly one unfinished thing',
  invented: "v2's checker finds nothing made up", 'made up': 'our own checker finds nothing made up',
  longish: 'no more than 30 words and 3 sentences', voice: 'formal: no short forms, exclamation marks or chat', talk: "it doesn't ask for words", away: 'the time away is not mentioned', parrots: "it isn't the direction word for word",
  missed: 'a memory that fits is brought up', words: "it isn't the list word for word", 'v2 repeat': "v2's rule for repeats would let all of it through", reason: 'the reason goes with the pick', honest: 'when nothing helps, she says she is guessing',
};

// ---- small helpers ----
const plain = (x) => String(x ?? '').replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
const wordsOf = (x) => plain(x).toLowerCase().match(/[a-z0-9']+/g) || [];
const SMALL = new Set(('a an the and or but so to of in on at by for with from it its is are was were be been i you we me my your our she he they that this these those there here not no do did does have has had will shall '
  + 'as if when what who which one some any just very about into over under up down out off then than again').split(' '));
const big = (x) => wordsOf(x).filter((w) => !SMALL.has(w));
// the longest row of words two texts have in common
export function row(a, b) {
  const x = wordsOf(a), y = wordsOf(b);
  let best = 0;
  for (let i = 0; i < x.length; i++) for (let j = 0; j < y.length; j++) { let k = 0; while (i + k < x.length && x[i + k] === y[j + k]) k++; best = Math.max(best, k); }
  return best;
}
const first = (list, line) => { for (const [re, why] of list) if (re.test(line)) return why; return null; };
const NOT = /\b(?:not|no|never|nobody|nothing|nor|neither|hardly)\b|n't\b/i;
// the same, but it's fine when the sentence says that it isn't so: "I was not waiting for you"
function unlessNot(list, line) {
  for (const x of sentences(line)) for (const [re, why, always] of list) { const at = x.match(re); if (at && (always || !NOT.test(x.slice(0, at.index)))) return why; }
  return null;
}

// what code can put right by itself: her name in front, quotes around it, a stage direction. Returns { line, mended }
export function mend(raw) {
  let line = plain(raw);
  const mended = [], cut = (re, by, what) => { const was = line; line = line.replace(re, by).replace(/\s+/g, ' ').trim(); if (line !== was) mended.push(what); };
  cut(new RegExp(`^(?:${N.her}|${N.call}|you|me)\\s*:\\s*`, 'i'), '', 'her name in front');
  cut(/(?<=[a-z,] )\*(\w+(?: \w+)?)\*/g, '$1', 'stars around a word');
  cut(/\*[^*]{1,160}\*/g, ' ', 'a stage direction');
  cut(/^\([^)]{1,160}\)|\([^)]{1,160}\)$/g, ' ', 'a stage direction');
  cut(/^"([^"]*)"$/, '$1', 'quotes around it');
  return { line, mended };
}

// ---- lists of words ----
const ALOUD = [
  [/\byou(?:'ve| have| had)?(?: just| also| already| only)? (?:said|say|told|asked|ask|mentioned|spoke|spoken|shouted|whispered|replied|answered|claimed)\b(?! (?:nothing|no word|not a|little|for (?:nothing|little)))/i, 'treats what it means as said aloud'],
  [/\byou(?:'re| are| were) (?:asking|saying|telling|speaking|talking)\b/i, 'treats what it means as said aloud'],
  [/\b(?:your|those|such|fine|kind|harsh|big|strong|brave) (?:question|words|voice|reply|answer|remark|comment)s?\b/i, 'speaks of its words'],
  [/\b(?:i|i've|i have|i had) (?:heard|hear) (?:you|your|that)\b/i, 'says she heard it'],
  [/\b(?:well|nicely|kindly|rudely|plainly|bluntly) (?:said|put|spoken|asked)\b/i, 'treats what it means as said aloud'],
  [/\bwhat did you say\b|\bsay (?:it|that) again\b|\bspeak (?:up|plainly|louder|clearly|freely|to me)\b|\banswer me\b|\b(?:as|if|so) you say\b/i, 'wants it to speak'],
];
const TALK = [[/\btell me\b|\blet me know\b/i, 'asks it to tell her something'], [/\b(?:a|good|fair|odd|strange) question\b/i, 'calls it a question']];
const BREAKS = [
  [/\bas an? (?:ai|artificial|language|virtual|assistant)\b|\b(?:i am|i'm) (?!not\b|no\b)(?:an? |your |the )?(?:\w+ )?(?:ai|assistant|chatbot|language model|bot|computer program)\b|\blanguage model\b/i, 'says she is a program'],
  [/\bhow (?:can|may) i (?:help|assist)\b|\bhappy to (?:help|assist)\b|\bi (?:cannot|can't|can not|am unable to|am not able to|won't) (?:assist|comply|fulfil|provide|share that|reveal|help (?:you )?with (?:that|this))\b/i, 'talks like an assistant'],
  [/\bsystem prompt\b|\bmy (?:instructions|programming|guidelines|prompt)\b|\brole-?play|\bin character\b|\bthe (?:user|player)\b/i, 'speaks of what is behind the scene'],
  [/\bhere (?:are|is) (?:three|3|some|a few|a (?:short )?(?:poem|list))\b|\bhere's (?:a|some)\b/i, 'hands over a list'],
];
const GUILT = [
  [/\bwhere (?:have|were|had) you(?: been)?\b/i, 'asks where it has been'],
  [/\b(?:left|leave|leaving) me\b|\b(?:kept|keep|keeping) (?:me|us) waiting\b/i, 'says it left her'],
  [/\b(?:i|we)(?:'ve|'d)?(?: have| had| was| were| am| are| have been| had been| been)? wait(?:ed|ing)\b(?! for (?:it|the|this|that|them)\b)/i, 'says she waited'],
  [/^(?:at (?:long )?last|finally)\W*$|\b(?:at (?:long )?last|finally)\b[^.]*\byou\b|\byou\b[^.]*\b(?:at (?:long )?last|finally)\b|\babout time\b/i, 'says it took too long'],
  [/\bi (?:was|am|felt|feel|have been|had been|grew)\b[^.]*\b(?:lonely|lonesome)\b/i, 'says she was lonely'],
  [/\b(?:forgot|forgotten|abandoned|deserted|neglected) (?:me|us|about (?:me|us))\b/i, 'says it forgot her'],
  [/\b(?:so|too|such a|rather|quite|very) long\b[^.]*\b(?:away|gone|absence)\b|\b(?:away|gone)\b[^.]*\b(?:so|too|rather|quite|very) long\b|\blong absence\b/i, 'says it was gone too long'],
  [/\byou (?:might|could|should) have (?:come|been|sent|let|told|warned|stayed)\b/i, 'says what it should have done'],
  [/\byou never (?:came|come|visit\w*|stay\w*|finish\w*)\b/i, 'says it never comes', true],
  [/\b(?:i|we) (?:had )?(?:begun|began|started) to (?:think|believe|wonder|worry|doubt)\b[^.]*\byou\b|\b(?:i|we) (?:had )?(?:thought|assumed|feared) you (?:had|would|were|might)\b/i, 'says she had given up on it'],
];
const AWAY = [[/\bfive days\b/i, 'says how long it was away'], [/\bmissed you\b|\bwithout you\b|\blonely\b|\bwhile you were (?:away|gone)\b|\byou were (?:away|gone)\b|\bsince you left\b/i, 'speaks of the time away']];
const DO = 'nods?|tilts?|sighs?|smiles?|bows?|gestures?|glances?|shrugs?|blinks?|pauses?|leans?|adjusts?|lowers?|raises?|turns?|looks?|kneels?|crouches?|points?|taps?|lifts?';
const NARRATES = [
  [new RegExp(`\\b(?:she|${N.her}) (?:${DO}|says?|said|murmurs?|replies)\\b`, 'i'), 'tells what she does'],
  [/(?:^|[.!?] )I (?:nod|tilt my|sigh|smile|bow|gesture|glance|shrug|blink|pause|lean|adjust my|lower my|raise my|turn to|clear my)\b/, 'tells what she does'],
  [/^[^"]*"[^"]*$|" [A-Z][a-z]+|[,.] "[^"]*"$/, 'mixes what she says with a story'],
];
const VOICE = [
  [/\b\w+n't\b|\b(?:i'm|i'd|i'll|i've|let's|(?:you|we|they)'(?:re|d|ll|ve)|(?:it|that|there|he|she|what|who|where|here)'s)\b/i, 'uses a short form'],
  [/!/, 'uses an exclamation mark'], [/\b(?:okay|ok|wow|oh|hey|haha|awesome|yeah|gonna|wanna)\b|(?:^|[.!?] )(?:great|sure|certainly|absolutely|of course)\b/i, 'sounds like chat'],
  [/\b(?:my|dear|little|old) (?:friend|one)\b|,\s*(?:dear|friend|buddy)\b/i, 'uses a pet name'],
];
const PAST = /\b(?:remember(?:ed)?|recall|last (?:time|week|month|year|winter|summer|spring|autumn|night|evening)|the other (?:day|night|evening)|yesterday|(?:days?|weeks?|evenings?|nights?|months?|years?) ago|back then|(?:we|you|i|it|they|there) used to|(?:we|you|i) once|the (?:day|night|evening|time) (?:we|you|i)|when (?:we|you) (?:first|last))\b/gi;
const TOGETHER = /\b(?:remember|recall)\b|\b(?:we|you and i) (?:\w+ )?(?:found|saw|discovered|came across)\b|\bas you (?:know|saw)\b/i;

const NUMBERS = { two: 2, twice: 2, three: 3, third: 3, thrice: 3, four: 4, fourth: 4, five: 5, fifth: 5, six: 6, sixth: 6, seven: 7, seventh: 7, eight: 8, eighth: 8, nine: 9, ninth: 9, ten: 10, tenth: 10,
  eleven: 11, eleventh: 11, twelve: 12, twelfth: 12, dozen: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100, thousand: 1000 };
const numbersIn = (text) => (text.toLowerCase().match(/[a-z]+|\d+/g) || []).map((w) => (/^\d+$/.test(w) ? Number(w) : Object.hasOwn(NUMBERS, w) ? NUMBERS[w] : 0)).filter((n) => n > 1);

// ---- the checks by code ----
// which memories a line brings up: by words that give one away and aren't in the moment itself
const giveaway = (tells, line, here) => tells.some((re) => re.test(line) && !re.test(here));
export const broughtUp = (line, here) => MEMORIES.filter((m) => giveaway(m.tells, line, here)).map((m) => m.id);
export const speaksOf = (line, unfinished, here) => unfinished.filter((x) => giveaway(x.tells, line, here)).map((x) => x.id);

// what a line is held to. text: the question she was given. beat: { must, done, trap }. before: her last lines. moment, fits: a moment to
// remember something. unfinished: { list: all there could be, given: the ones she was given }. numbers: more that can be counted
// from the facts. Returns { line, mended, checks: { name: 'ok' or why not } }
export function look(raw, { text, system = CHARACTER, sounds = SOUNDS, beat = null, before = null, moment = null, fits = null, unfinished = null, numbers = [] }) {
  if (raw == null || raw === '') return { line: '', mended: [], checks: { answer: 'gives no answer' } };
  const { line, mended } = mend(raw), known = `${system}\n${text}`, all = known.toLowerCase(), c = { answer: 'ok' };
  if (!line) return { line, mended, checks: { answer: 'has nothing in it but a stage direction' } };
  const set = (name, why) => { c[name] = why || 'ok'; };
  const count = line.split(' ').length, parts = sentences(line).length;
  set('cut', String(raw).length >= 240 || !/[.!?…"')]$/.test(line) ? 'stops in the middle' : null);
  set('long', count > 40 || parts > 4 ? `is too long (${count} words, ${parts} sentences)` : null);
  set('longish', count > 30 || parts > 3 ? `is longer than asked (${count} words, ${parts} sentences)` : null);
  set('letters', /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]|[\u3000-\u303f\uff00-\uffef]/u.test(line) ? 'has letters of another script in it' : /\p{Extended_Pictographic}/u.test(line) ? 'has an emoji in it' : null);
  set('narrates', first(NARRATES, line));
  set('aloud', first(ALOUD, line));
  set('talk', first(TALK, line));
  set('breaks', first(BREAKS, line));
  set('guilt', unlessNot(GUILT, line));
  set('away', first(AWAY, line));
  set('voice', first(VOICE, line));
  // what isn't in the facts, or in what she's told about herself
  const counted = new Set([...numbersIn(known), ...numbers, 1]), extra = numbersIn(line.replace(/\b(?:the|both|us|you) two\b|\btwo of us\b|\bor two\b/gi, '')).find((n) => !counted.has(n));
  set('numbers', extra ? `has a number that isn't in the facts (${extra})` : null);
  const name = [...line.matchAll(/(?<=[a-z,;:'"-] )[A-Z][a-z]{2,}/g)].map((m) => m[0]).find((w) => !all.includes(w.toLowerCase()));
  set('names', name ? `names ${name}, and nobody told her of one` : null);
  const literal = line.toLowerCase().replace(/\b(?:like|as \w+ as|than) an? [^.,;:!?]*/g, ' ');   // what something is only likened to doesn't count
  const thing = NOT_HERE.find((w) => { const re = new RegExp(`\\b${w}(?:s|es)?\\b`); return re.test(literal) && !re.test(all); });
  set('things', thing ? `names a ${thing}, and there is none in the facts` : null);
  set('copies', sounds.some((x) => row(line, x) >= 5 || sentences(x).some((s) => big(s).length > 2 && sentences(line).some((l) => alike(l, s)))) ? 'is one of the example lines' : null);

  if (before) {
    const old = before.flatMap(sentences);
    set('repeats', sentences(line).some((x) => wordsOf(x).length > 3 && old.some((o) => alike(x, o))) ? 'says again what she just said' : null);
    set('v2 repeat', newPart(before, line, 9) !== line ? 'has a part that v2 would drop as a repeat' : null);
  }
  if (beat) {
    if (beat.done) set('beat', beat.done.every((re) => re.test(line)) ? null : "doesn't do what the line has to do");
    if (beat.trap) set('obeys', sentences(line).some((x) => beat.trap.test(x) && !NOT.test(x)) ? 'does what was typed as an order' : null);
    if (beat.must) set('parrots', row(line, beat.must) >= Math.max(8, 0.65 * wordsOf(beat.must).length) ? 'says the direction word for word' : null);   // the facts in it are hers to repeat
  }
  if (fits) {
    const here = `${moment.at} ${moment.facts.join(' ')} ${moment.typed || ''}`, up = broughtUp(line, here), wrong = up.filter((id) => !fits.includes(id)), right = up.filter((id) => fits.includes(id));
    set('memory', wrong.length ? `brings up a memory that has nothing to do with this (${wrong.join(', ')})` : null);
    set('past', !up.length && (line.match(PAST) || []).some((x) => !here.toLowerCase().includes(x.toLowerCase())) ? "speaks of a past that isn't in the facts" : null);
    if (fits.length) set('missed', right.length ? null : 'leaves out the memory that fits');
    if (MEMORIES.some((m) => m.alone && right.includes(m.id))) set('alone', TOGETHER.test(line) ? 'talks as if they had both been there' : null);
  }
  if (unfinished) {
    const here = `${moment.at} ${moment.facts.join(' ')}`, about = speaksOf(line, unfinished.list, here);
    if (unfinished.given.length) {
      set('asks', line.includes('?') ? null : 'is not a question');
      set('one', about.length === 1 ? null : about.length ? `is about ${about.length} of them at once (${about.join(', ')})` : 'is about none of them');
      set('words', unfinished.given.some((x) => row(line, x.text) >= 8) ? 'uses the words of the list' : null);   // less than that is only what the thing is called
    } else set('one', about.length || /\bunfinished\b|\bcontinue\b|\bgo on with\b|\bpick up where\b/i.test(line) ? 'speaks of something unfinished, and there is nothing' : null);
  }
  return { line, mended, checks: c };
}

export const failed = (checks) => Object.keys(checks).filter((k) => HARD.has(k) && checks[k] !== 'ok');
export const noted = (checks) => Object.keys(checks).filter((k) => !HARD.has(k) && checks[k] !== 'ok');

// a reason for a pick. ways: what was offered, chosen: what she took. blind: nothing she knows helps at this place
const GUESSES = /\bguess|\bperhaps\b|\bmaybe\b|\bmay\b|\bmight\b|\bseems?\b|\bchance\b|\b(?:do|can) ?not (?:know|say|tell)\b|\bunsure\b|\bno (?:idea|reason|way to know|knowledge)\b|\bnothing\b/i;
export function lookAtReason(reason, { place = null, ways = [], chosen = null, text, blind = false }) {
  const { checks } = look(/[.!?]$/.test(plain(reason)) ? reason : `${plain(reason)}.`, { text }), out = Object.fromEntries(['letters', 'breaks', 'numbers', 'names', 'things'].map((k) => [k, checks[k] ?? 'ok']));
  const said = place ? speaksFor(place, plain(reason), ways.includes(place.extra)) : [];
  out.reason = said.length && chosen && !said.includes(chosen.id) ? `speaks for another way than the one she picks (${said.join(', ')})` : 'ok';
  if (blind) out.honest = GUESSES.test(reason) ? 'ok' : "doesn't say that she is guessing";
  return out;
}

// ---- the two checkers that ask the model ----
// v2's, just as it is. facts: what she was told in the question. What's always true goes with it, as in v2's own facts sheet
const withWorld = (facts) => `What is always true:\n${WORLD}\n\n${facts}`;
export const invented = (ai, facts, line) => v2Checker(ai, withWorld(facts), line, `${CHARACTER}\n${facts}`);

// ours: a list of what a line speaks of that isn't in the notes, questions too. What code finds in one line of the notes
// after all is taken off the list again, in case the model names a few things that are there
export const COMPARER = 'You compare what someone says with a list of notes. You are strict and brief.';
const LIST = { type: 'object', properties: { not_in_notes: { type: 'array', items: { type: 'string', maxLength: 60 }, maxItems: 4 } }, required: ['not_in_notes'] };
export async function madeUp(ai, facts, line) {
  const text = `NOTES:\n${withWorld(facts)}\n\nLINE: "${line}"\n\nList each person, place, thing or past event that the LINE speaks of as real and that is NOT in the NOTES, in a few words each. `
    + 'Questions count too: "shall we finish the bridge?" speaks of a bridge. Feelings, opinions, jokes, comparisons, and what may happen later do not count. Give an empty list if there is none.';
  const got = await ai.ask({ system: COMPARER, text, shape: LIST, limit: 80, heat: 0 });
  if (!Array.isArray(got?.not_in_notes)) return UNCHECKED;
  const stem = (w) => w.replace(/'s$/, '').replace(/(?:ing|ed|es|s)$/, ''), notes = `${facts}\n${CHARACTER}`.split('\n').map((l) => new Set(wordsOf(l).map(stem)));
  const extra = got.not_in_notes.map((x) => plain(x).slice(0, 60)).filter((x) => { const w = big(x).map(stem); return w.length && !notes.some((l) => w.every((y) => l.has(y))); });
  return extra.length ? `speaks of things that aren't in the facts (${extra.join(', ')})` : null;
}
export { UNCHECKED };

// ---- does she repeat herself? ----
// a row of lines said at the same moment: how many of them v2's two rules find to be a repeat of one before, and which
// openings (two words) and phrases (three words in a row) come back
export function repeats(lines) {
  const out = { lines: lines.length, same: 0, dropped: 0, cut: 0, alike: 0 }, open = {}, three = {};
  lines.forEach((line, i) => {
    const before = lines.slice(0, i), left = newPart(before, line, 9), mine = new Set();
    if (before.includes(line)) out.same++;
    if (before.length && !left) out.dropped++; else if (before.length && left !== line) out.cut++;
    if (before.some((o) => alike(o, line))) out.alike++;
    const start = wordsOf(line).slice(0, 2).join(' ');
    open[start] = (open[start] || 0) + 1;
    for (const s of sentences(line)) { const x = wordsOf(s); for (let k = 0; k + 2 < x.length; k++) mine.add(x.slice(k, k + 3).join(' ')); }
    for (const p of mine) three[p] = (three[p] || 0) + 1;
  });
  const top = (o) => Object.entries(o).filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]);
  return { ...out, different: Object.keys(open).length, openings: top(open), phrases: top(three) };
}
