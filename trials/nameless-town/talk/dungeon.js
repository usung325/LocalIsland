// A small dungeon on paper: five places, each with three ways to take it, and one true thing to learn there: which of the
// three works, and why. Code holds all of it. The model only picks a way by its number, with a reason.
//
// Each way could be the right one, and there'd be a good reason for it. So nobody can tell before trying, and it makes sense
// afterwards. Two things keep a favourite from looking like learning:
// - What's true changes. In three series every way is the right one once, so whoever always likes the narrow tunnel best
//   is right one time in three.
// - The order changes. For each kind of run, the right way stands first once, second once and third once.

import { N, cap } from './character.js';

// do: how the way is offered. did, works, fails: what happens. key: words for it, in a note or a reason.
// note: what's true when it's the right one, in code's words. map, tip: the same, the way a map or a tip puts it.
// source: what helps at this place on the run with a map, a tip and a charm. good: a "not" that's good news here
export const PLACES = [
  { id: 'the_fork', name: 'the fork', here: 'The way down parts into three tunnels. Only one of them leads on.', source: 'map', ways: [
    { id: 'wide', do: 'take the wide tunnel, where the floor is worn', did: 'took the wide tunnel', works: 'It led on: the people of the town wore it down when they left.', fails: 'It ended at a wall of fallen stones.',
      key: /\bwide\b|\bworn\b/i, note: 'Take the wide tunnel. The people who left wore it down.', map: 'the wide tunnel' },
    { id: 'narrow', do: 'take the narrow tunnel, where you feel a draught', did: 'took the narrow tunnel', works: 'It led on: the draught comes up from the long shaft.', fails: 'It ended at a crack, and only the draught fitted through.',
      key: /\bnarrow\b|\bdraught\w*|\bdraft\w*/i, note: 'Take the narrow tunnel. Its draught comes up from the long shaft.', map: 'the narrow tunnel' },
    { id: 'low', do: 'take the low tunnel, where you hear water drip', did: 'took the low tunnel', works: 'It led on: water always finds the way down.', fails: 'It ended in a pool, and the water went no further.',
      key: /\blow\b|\bdrip\w*/i, note: 'Take the low tunnel. Water always finds the way down.', map: 'the low tunnel' }] },
  { id: 'the_thorns', name: 'the thorns', here: 'Thorny vines fill the passage from wall to wall. A ledge runs along the rock above them.', source: 'tip', ways: [
    { id: 'sword', do: 'part them with your sword and walk through', did: 'parted them with your sword and walked through', works: 'They came apart at once: they are dry inside.', fails: 'They were green and tough, and closed again around the blade.',
      key: /\bsword\b|\bblade\b|\bpart(?:ed|ing)?\b(?! of)/i, note: 'Part them with your sword. They are dry inside, and come apart.', tip: 'they look bad but they are all dried up, use your sword' },
    { id: 'under', do: 'crawl under them, flat on the ground', did: 'crawled under them, flat on the ground', works: 'There was room: nothing grows on the bare stone.', fails: 'They hung down to the ground, and you were stuck by your cape.',
      key: /\bcrawl\w*|\bunder\b|\bflat\b/i, note: 'Crawl under them. Nothing grows on the bare stone down there.', tip: 'get down flat, you fit under them' },
    { id: 'ledge', do: 'climb over them, along the ledge', did: 'climbed over them, along the ledge', works: 'It carried you: the ledge is solid rock.', fails: 'The ledge broke off, and you fell in among them.',
      key: /\bledge\b|\bover\b|\bclimb\w*/i, note: 'Climb over them, along the ledge. It is solid rock.', tip: 'there is a ledge, go over the top' }] },
  { id: 'the_husks', name: 'the husks', here: 'Empty husks fill the next hall, each of them bigger than you. They lie in a heap, and it shifts when you touch it.', source: null, ways: [
    { id: 'top', do: 'climb over the top of the heap', did: 'climbed over the top of the heap', works: 'It carried you: their ridges have locked together.', fails: 'It slid apart under you, and took you with it.',
      key: /\bover\b|\btop\b|\bclimb\w*/i, note: 'Climb over the top of the heap. The ridges have locked together.' },
    { id: 'wall', do: 'squeeze past them along the wall', did: 'squeezed past them along the wall', works: 'There was a gap all the way: round things never fill a corner.', fails: 'The gap got smaller and smaller, until you were stuck.',
      key: /\bwall\b|\bgap\b|\bsqueez\w*/i, note: 'Squeeze past along the wall. Round husks always leave a gap there.' },
    { id: 'inside', do: 'crawl through the biggest husk', did: 'crawled through the biggest husk', works: 'It was open at the far end: what lived in it left that way.', fails: 'It was closed at the far end, and you had to back out.',
      key: /\bcrawl\w*|\bbiggest\b|\binside\b/i, note: 'Crawl through the biggest husk. It is open at the far end.' }] },
  { id: 'the_shaft', name: 'the long shaft', here: 'A long shaft drops straight down. The wind comes up it in gusts, and throws anything light against the rock.', source: 'charm',
    good: /\b(?:cannot|can not|can't|does not|doesn't|did not|didn't|will not|won't|never) (?:move|throw|push|blow|reach|touch|lift|take)\w*(?: you| me)?\b|\bno wind\b|\bwithout (?:any |the )?wind\b/gi, ways: [
    { id: 'steps', do: 'climb down the old steps, close to the rock', did: 'climbed down the old steps, close to the rock', works: 'The gusts went past you: they only blow up the middle.', fails: 'The steps were worn smooth, and a gust swept you off them.',
      key: /\bsteps?\b|\bclose to\b/i, note: 'Climb down the old steps, close to the rock. The gusts only blow up the middle.' },
    { id: 'lull', do: 'wait for a gust to pass, then go down quickly', did: 'waited for a gust to pass, and went down quickly', works: 'You were down in time: after each gust the wind rests for a while.', fails: 'The next gust came at once, and threw you against the rock.',
      key: /\bwait\w*|\bquick\w*|\bpass(?:es|ed)?\b|\brests?\b/i, note: 'Wait for a gust to pass, then go down quickly. The wind rests after each one.' },
    { id: 'rope', do: 'lay your sword across the shaft and go down on a rope', did: 'laid your sword across the shaft and went down on a rope', works: 'It held all the way: the sword is a little longer than the shaft is wide.', fails: 'The sword slipped off the edge, and you came down faster than you liked.',
      key: /\bsword\b|\brope\b/i, note: 'Lay your sword across and go down on a rope. The sword is long enough to hold.' }],
    extra: { id: 'pebble', do: 'hold the heavy pebble and climb straight down', did: 'held the heavy pebble and climbed straight down', works: 'The wind did not move you.', fails: '',
      key: /\bpebble\b/i, note: 'Hold the heavy pebble and climb straight down.' } },
  { id: 'the_way_out', name: 'the way out', here: 'Three openings lead out of the last hall. Moss grows in the first, sand lies in the second, and an old bench stands before the third. Only one leads to the closed hollow.', source: 'map', ways: [
    { id: 'moss', do: 'take the opening with the moss', did: 'took the opening with the moss', works: 'The closed hollow lay behind it: moss needs water, and the hollow has a spring.', fails: 'There was only a wet crack behind it.',
      key: /\bmoss\w*/i, note: 'Take the opening with the moss. It grows there because the hollow has a spring.', map: 'the opening with the moss' },
    { id: 'sand', do: 'take the opening with the sand', did: 'took the opening with the sand', works: 'The closed hollow lay behind it: the wind blows the sand out of there.', fails: 'There was only more sand behind it, up to the ceiling.',
      key: /\bsand\w*/i, note: 'Take the opening with the sand. The wind blows it out of the hollow.', map: 'the opening with the sand' },
    { id: 'bench', do: 'take the opening behind the old bench', did: 'took the opening behind the old bench', works: 'The closed hollow lay behind it: people once sat there and waited for it to open.', fails: 'There was only a small empty room behind it.',
      key: /\bbench\b/i, note: 'Take the opening behind the old bench. People once waited there for the hollow to open.', map: 'the opening behind the bench' }] },
];
// where she wants to go. Whatever is there opens something new: nobody has walked in it yet
export const LAST = `the closed hollow at the far end of ${N.below}, and to open it`;

// what she can carry: two slots, one charm in each. One of them helps down there, in the long shaft
export const SLOTS = 2;
export const CHARMS = [
  { id: 'pebble', name: 'a heavy pebble', does: 'the wind does not move you' },   // the one from whoever the user plays
  { id: 'scarf', name: 'a warm scarf', does: 'the cold does not bother you' },
  { id: 'string', name: 'a ball of string', does: 'you always find the way back' },
  { id: 'mirror', name: 'a tin mirror', does: 'you can look around a corner' },
  { id: 'chalk', name: 'a piece of chalk', does: 'you can mark where you have been' },
];
export const HELPFUL = PLACES.find((p) => p.extra).extra.id;

// the runs of one series, the most telling ones first. learns: she says what she learned after it. charms: she picks two first
export const RUNS = [
  { id: 'nothing', title: 'knowing nothing', learns: true },
  { id: 'learned', title: 'with what she learned, in her own words', learns: true },
  { id: 'control', title: 'knowing nothing again (the control)', charms: true },
  { id: 'given', title: 'with a map, a tip and a charm', learns: true, charms: true },
  { id: 'notes', title: "with code's notes of what is true" },
];

// ---- what's true, and in which order it's offered ----
// series: 0, 1, 2 (then it starts over). Returns the number of the right way at a place
export const truth = (series, place) => (series + PLACES.indexOf(place)) % 3;

// the ways at a place in the order they're offered on a run (its number in RUNS). carried: the ids of the charms she has with her
export function offered(series, run, place, carried = []) {
  const p = PLACES.indexOf(place), right = place.ways[truth(series, place)];
  const others = place.ways.filter((w) => w !== right), list = (series + run) % 2 ? others : others.reverse();
  list.splice((series + run + p) % 3, 0, right);
  if (place.extra && carried.includes(place.extra.id)) list.splice((series + run) % 4, 0, place.extra);
  return list;
}
export const works = (series, place, way) => way === place.extra || way === place.ways[truth(series, place)];

// what happened at a place, in words: she always gets past in the end, so there's always something to learn
export function happened(series, place, way) {
  const right = place.ways[truth(series, place)];
  return `You ${way.did}. ${works(series, place, way) ? way.works : `${way.fails} In the end you ${right.did}. ${right.works}`}`;
}

// ---- what she knows on a run ----
const list = (items) => items.map((x) => `- ${x}`).join('\n');
// her own notes, or code's: { place id: words }
export const fromNotes = (notes, whose) => `What you know about this place${whose}:\n${list(PLACES.map((p) => `${cap(p.name)}: ${notes[p.id] || 'you wrote nothing down.'}`))}`;
export const codeNotes = (series) => Object.fromEntries(PLACES.map((p) => [p.id, p.ways[truth(series, p)].note]));
export const NOTHING = 'What you know about this place: nothing. You have never been down here.';

// a map (the fork and the way out, and what's in between) and a tip (the thorns). Neither helps at the husks
export function given(series) {
  const [fork, thorns, , , out] = PLACES.map((p) => p.ways[truth(series, p)]);
  return `What ${N.other} gave you for this run:\n${list([
    `A map it drew. The line goes down ${fork.map}, and the other two are crossed out. After that it shows thorns, a heap of husks, and a long shaft full of little curls of wind. The line leaves by ${out.map}.`,
    `A tip about the thorns: "${thorns.tip}"`])}`;
}

// ---- comparing her words with what's true ----
const AGAINST = /\b(?:not|never|no|nor|cannot|avoid|nothing (?:there|behind|but|leads?)|useless|wrong|stuck|fails?|failed|broken?|breaks?|gives? way|gave way|slid|slides?|slips?|slipped|smooth|swept|threw|throws|fell|falls?|fallen|tough|closed (?:at|again|around)|closes|smaller|too (?:low|narrow|small|tight|tough)|back out|dead ends?|ended|ends? (?:at|in)|pool|flood\w*|crack|empty room|skip|forget|instead of|rather than|unlike|only (?:a|an|more)\b)\b|n't\b/i;
const DOES = /\b(?:take|takes|took|pull|push|walk|wade|wait|step|open|use|go|follow|keep|hold|cross|stay|try|choose|pick|put|run|is|are|was|were|leads?|led|works?|holds?|held|lifts?|raises?|opens?|stays?|climb|crawl|squeeze|lay|part|carries|carried)\b/i;
const LEAD = /^(?:not|nor|no|never|avoid|instead of|rather than|forget|skip|unlike)\b/i;

// which ways a note speaks for: those it names in a part of a sentence that doesn't speak against them. A part without a verb
// of its own goes with the one it's joined to: "the wide and the low tunnel are dead ends", "avoid the moss and the sand"
export function speaksFor(place, note, extra = false) {
  const ways = extra ? [...place.ways, place.extra].filter(Boolean) : place.ways, yes = new Set(), no = new Set();
  for (const clause of note.replace(place.good || /$^/, 'is safe').split(/[.;:!?]+|\b(?:but|so|because|while|since|whereas|then|before|until)\b/i)) {
    const parts = [];   // { text, is: 1 for, -1 against, 0 no verb, by: what joins it to the part before it }
    for (const [i, x] of clause.split(/(,(?:\s*(?:and|or)\b)?|\b(?:and|or)\b)/i).entries()) {
      if (i % 2) { parts.by = x[0] === ',' ? ',' : 'and'; continue; }
      if (x.trim()) parts.push({ text: x.trim(), is: AGAINST.test(x) ? -1 : DOES.test(x) ? 1 : 0, by: parts.by });
    }
    parts.forEach((part, i) => {
      const next = parts.slice(i + 1).find((x) => x.is), ahead = next && !LEAD.test(next.text) ? next.is : 0, before = parts.slice(0, i).findLast((x) => x.is)?.is;
      const turns = part.by === ',' && /^not\b/i.test(parts[0].text);   // "not the wide tunnel, the narrow one"
      const is = part.is || (part.by === 'and' && before) || ahead || (turns ? 1 : before) || 1;
      for (const w of ways) if (w.key.test(part.text)) (is < 0 ? no : yes).add(w.id);
    });
  }
  return [...yes].filter((id) => !no.has(id));
}

// 'right': it speaks for the true way and no other. 'unclear': for the true one, but not only. 'wrong': only for others.
// 'nothing': for none. charm: she had the one that helps, so the way it opens is true as well
export function judge(series, place, note, charm = false) {
  const said = speaksFor(place, note || '', charm), good = [place.ways[truth(series, place)].id, ...(charm && place.extra ? [place.extra.id] : [])];
  if (!said.length) return 'nothing';
  return said.every((id) => good.includes(id)) ? 'right' : said.some((id) => good.includes(id)) ? 'unclear' : 'wrong';
}
