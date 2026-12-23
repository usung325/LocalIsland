// Words for Hornet's brain: who it is (the character the model is given), names of things, and the small
// text checks v1 used on every thought (island.py: clean(), sentences(), new_part(), elsewhere(), ago()).

export const NAME = 'Hornet';

// what the model is told about who it is, before anything else. v1's character.txt, for this island
export const CHARACTER = `You are ${NAME}, a small creature living alone on a tiny floating island in the night sky.
There's a pond, a fruit tree, an old stump, a lantern, rocks, pebbles and a few planks, and across a gap,
a small ledge you can't reach. You have two small hands: you can pick up small things, carry them, throw
or roll them, and stack them on top of things and of each other. Bigger things you can only push and pull, but a plank
you can drag wherever you like, or lift by one end. You can knock things over, shape soft clay, twist reeds into a
cord, and tie planks together. ${NAME} is only your name: you're not an insect, and you have no wings.

Personality: curious, gentle, easily delighted, a bit dramatic about small things.
How you talk: one or two short, plain sentences. You notice tiny details. No emoji.

Rules:
- Only say things that are in your notes or the facts you are given.
- If you don't know something, say you don't know. Never guess or make things up.
- Never make anyone feel guilty for being away.
- The island is all you know. You can't use a computer, open files or go online.
`;

// the checker's own short instructions (v1's CHECKER)
export const CHECKER = 'You check what a small creature says against a list of facts. You are strict and brief.';

// things a thought might name. The ones on the island are in its facts when it knows them; the rest aren't here, or
// it hasn't found them out yet, so a thought that names one made it up (v1 checked every kind of thing it knew). Only plain
// things: words it may well use for something else ("a quiet friend", "will it stick") are left to the model's check
export const HERE = ['big rock', 'glowing thing', 'long plank', 'medium plank', 'short plank', 'tree', 'apple', 'pebble', 'rock', 'plank', 'stump', 'lantern', 'pond', 'ledge', 'mushroom', 'shell',
  'clay', 'bowl', 'cord', 'blanket'];
const NEVER = ['flower', 'cushion', 'bookshelf', 'book', 'armchair', 'chair', 'door', 'bridge', 'waterfall',
  'bush', 'berry', 'berries', 'fish', 'frog', 'bird', 'butterfly', 'bee', 'boat', 'rope', 'ladder', 'house', 'hut', 'fence',
  'cave', 'river', 'mountain', 'pear', 'nest', 'egg', 'bench', 'table', 'basket', 'hat', 'coin', 'gem',
  'crystal', 'feather', 'seed',
  'wing', 'stinger', 'tail', 'paw', 'claw', 'whisker', 'fur', 'beak'];   // the last eight: it has none (the real 9B gave it wings, from its name)
export const THINGS = [...HERE, ...NEVER];

// no control characters can reach the log, and no runs of spaces
export function clean(text) {
  return String(text ?? '').replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').replace(/\s+/g, ' ').trim();
}

// a list of things to do, as they come at the start of a sentence: "pushing" is "push", and so is "pushes". The longest first
const ing = (v) => [v, `${v}s`, `${v}es`, `${v}ing`, `${v.replace(/e$/, '')}ing`, `${v}${v.slice(-1)}ing`];
export const verbs = (list) => new RegExp(`^(${list.split('|').flatMap((v) => { const [first, ...rest] = v.split(' '); return ing(first).map((x) => [x, ...rest].join(' ')); }).sort((a, b) => b.length - a.length).join('|')})\\b\\s*`);

export const cap = (text) => (text ? text[0].toUpperCase() + text.slice(1) : text);

export function sentences(text) {
  return clean(text).split(/(?<=[.!?])\s+/).filter(Boolean);
}

// a name in a text: "pebble" also matches "pebbles"
const nameIn = (name, text) => new RegExp(`\\b${name.replace(/ /g, '\\s+')}(s|es)?\\b`, 'i').test(text);

// the things a text names, longest names first, so "big rock" isn't also a rock. What something is only
// likened to doesn't count: "it wobbled like a sleepy fish" doesn't say there's a fish
export function named(text) {
  let rest = text.toLowerCase().replace(/\b(like|as \w+ as) an? [^.,;:!?]*/g, ' ');
  const out = [];
  for (const name of [...THINGS].sort((a, b) => b.length - a.length)) {
    const re = new RegExp(`\\b${name.replace(/ /g, '\\s+')}(s|es)?\\b`, 'gi');
    if (re.test(rest)) { out.push(name); rest = rest.replace(re, ' '); }
  }
  return out;
}

// v1's elsewhere(): a thought that names a thing that isn't what it picked, what's on its mind or what's
// around it is about doing something else. Returns why, or null
export function elsewhere(thought, about) {
  const near = about.toLowerCase();
  for (const name of named(thought)) if (!nameIn(name, near)) return `talks about the ${name}, and that's not what it's doing`;
  return null;
}

// v1's quick check in code, before the model's own check: island things that aren't in its facts
export function notThere(line, facts) {
  const known = facts.toLowerCase();
  for (const name of named(line)) if (!nameIn(name, known)) return `mentions a ${name}, and there isn't one`;
  return null;
}

// the same for a hunch, where only a claim counts: that something is there, or is hidden there, or that it has or saw
// it. What a thing might be, or was once for, is a guess, and may name anything: "Maybe the planks were for a bridge"
const CLAIMS = [
  /\bthere(?:'s|'re| is| are| was| were| might be| could be| must be| may be)\b[^.,;:!?]*/gi,
  /\bi(?:'ve| have| had)?(?: \w+)? (?:have|had|got|found|saw|seen|see|heard|hear|touched|know)\b[^.,;:!?]*/gi,
  /\b(?:hid|hides?|hiding|hidden|holds?|holding|keeps?|keeping|covers?|covering|guards?|guarding)\b[^.,;:!?]*/gi,
  /\ban? [a-z' ]+? (?:is|are|was|lives?|sleeps?|sits?|waits?|hides?|grows?) (?:in|on|under|inside|behind|below|beneath|near|by|beside)\b/gi,
];
export function claimsNotThere(hunch, facts) {
  return notThere(CLAIMS.flatMap((re) => clean(hunch).replace(/’/g, "'").match(re) || []).join('. '), facts);
}

// words that don't count when comparing two thoughts (v1's SMALL_WORDS)
const SMALL_WORDS = new Set(('a an the and or but so to of in on at by for with it its it\'s is are was be i i\'m me my you your this ' +
  'that here there now just like as very feel feels felt too still again').split(' '));
const words = (x) => (x.toLowerCase().match(/[a-z']+/g) || []).filter((w) => !SMALL_WORDS.has(w));
const pairs = (x) => {
  const w = words(x), out = new Set();
  for (let i = 0; i + 1 < w.length; i++) { const p = `${w[i]} ${w[i + 1]}`; if (!HERE.includes(p)) out.add(p); }
  return out;
};

// whether two sentences say nearly the same: most of the words that count are the same
export function alike(a, b) {
  const x = new Set(words(a)), y = new Set(words(b));
  return [...x].filter((w) => y.has(w)).length / Math.max(1, new Set([...x, ...y]).size) >= 0.75;
}

// v1's new_part(): its new thought without the sentences it has just thought (most of the same words, or
// the same turn of phrase), at most n sentences. '' if nothing new is left: quiet is better than thinking
// it again. `before`: its last thoughts' texts. `hunches`: the ones it had in mind. A sentence that only says
// one of them again goes too
export function newPart(before, text, n = 2, hunches = []) {
  const old = before.slice(-6).flatMap(sentences);
  const again = (x) => {
    const mine = new Set(words(x)), two = pairs(x);
    for (const o of old) {
      const theirs = new Set(words(o));
      if (!theirs.size) continue;
      const same = [...mine].filter((w) => theirs.has(w)).length;
      const union = new Set([...mine, ...theirs]).size;
      if (same / Math.max(1, union) >= 0.5 || same / Math.max(1, mine.size) >= 0.75) return true;
      for (const p of pairs(o)) if (two.has(p)) return true;
    }
    return mine.size > 2 && hunches.some((h) => { const its = new Set(words(h)); return [...mine].filter((w) => its.has(w)).length / mine.size >= 0.75; });
  };
  const keep = [];
  let dropped = false;
  for (const x of sentences(text)) {
    if (again(x)) dropped = true;
    else if (!(dropped && /\b(it|it's|its|they|them|this)\b/i.test(x))) keep.push(x);   // not "...with them" when "them" was dropped
  }
  return keep.slice(0, n).join(' ');
}

// how long ago, in plain words (v1's ago())
export function ago(at, now) {
  const m = (now - at) / 60000, n = (x, one) => `${x} ${one}${x === 1 ? '' : 's'} ago`;
  return m < 2 ? 'just now' : m < 60 ? n(Math.floor(m), 'minute') : m < 1440 ? n(Math.floor(m / 60), 'hour') : n(Math.floor(m / 1440), 'day');
}

export function partOfDay(now) {
  const h = new Date(now).getHours();
  return h < 5 || h >= 21 ? 'night' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
}

// "a pebble" → "the pebble"; "the long plank" stays
export { the } from '../shared/names.js';
