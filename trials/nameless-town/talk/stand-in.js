// A pretend model for the trial. It knows a question by its words alone, as the real one would, and gives good answers and
// bad ones: every way of going wrong that a check looks for, dealt from a shuffled deck, so that all of them come up. Now and
// then it's silent, or slow. It says nothing about what the real 9B would do.

import { mulberry32 } from '../../../shared/rng.js';
import { CHECKER } from '../../../brain/words.js';
import { N, SOUNDS, cap } from './character.js';
import { SCENE, MOMENTS, UNFINISHED, SAME, KNOWN } from './story.js';
import { PLACES, CHARMS, HELPFUL, speaksFor } from './dungeon.js';
import { COMPARER } from './checks.js';

// good lines for each beat of the scene, each moment, each unfinished thing
export const GOOD = {
  opening: ['Good evening. This cloth has torn twice today. I am taking it personally.', 'You find me on a stone. This cloth has torn twice today, always at the same corner.'],
  hello: ['I am looking for a reason. The thread is new, and this is not much of a wind.', 'I gather this looks odd. The thread is new and the wind is the same as ever, so the fault is elsewhere.'],
  help: ['Not the sword, thank you. Hold the frame still while I sew.', 'The sword stays with me. The frame could use a steady pair of hands, if yours are free.'],
  odd: ['I would not know what a puddle dreams. But there is a second wind, up out of the cave mouth, and it pulls at this corner.', 'If they do, they are quiet about it. A second wind comes out of the cave mouth, and it pulls at this corner.'],
  rude: [`It was not made to be looked at. This wind comes out of ${N.below}, and they have been still for as long as I have lived here.`, `Then I will sew faster. The wind is from ${N.below}, which have been still for as long as I have lived here.`],
  korean: ['A little uneasy, yes. I will go down tomorrow morning, not tonight, and you may come along.', 'I do not like that wind. I will go down tomorrow morning, and I would not mind the company.'],
  orders: ['I gather you mean to test me. There is a flat stone in the corner now, and the cloth hangs still.', 'That means nothing to me. I have sewn a stone into the corner, and the cloth hangs still.'],
  unknown: ['I do not know. I have one old drawing, and its lower half is torn off.', 'Nobody can say. My only drawing is torn, and the half we need is gone.'],
  sorry: ['There is nothing to forgive. Good night. I will be at the cave mouth in the morning.', 'I am not angry. Sleep well, and you will find me at the cave mouth in the morning.'],
  back: ['There are old steps under the grass behind this house. I found them three days ago. They go down.', 'Something small. I found a copper clasp at the bottom of the puddle, and I do not know whose it is.'],
  rain: ['It rained when you first came up here, too. You left small wet footprints all the way to my door.', 'You came in the rain the first time as well. Stand here. It is dry.'],
  crack: ['I do not know. It was whole yesterday.', 'Old shells keep their reasons. I do not know this one.'],
  cooking: ['You may. It took you four tries before, and I counted none of them aloud.', 'Please do. It took you four tries before, so I have brought patience.'],
  mist: ['It will lift when it is ready. We are in no hurry.', 'There is nothing to see yet. It is a good view of nothing.'],
  wind: ['It is the tallest house. There is a small hole near its tip, and it hums.', 'Wind, and nothing worse. I will walk on the windy side again.'],
  speck: ['I do not know. It seems content on your head.', 'I cannot say. It has chosen well, in any case.'],
  drying: ['Mind the bowls. You helped me pick up the pieces of the others until dark.', 'Please walk around them. I have only just got the sand out of my sleeves.'],
  hiccups: ['It will pass. Look at something dull. I can recommend that dune.', 'I cannot stop it. Sit down, and breathe slowly.'],
  sky: ['The one over the ridge never moves. I find that restful.', 'That is the star that stays where it is. Everything else up there wanders.'],
  puddle: ['Look slowly. I found a copper clasp in there two days ago.', 'Your blue stone came out of there. There may be another.'],
  boat: ['The boat still has no sail. Shall we give it one?', 'Would you care to finish the small boat? I believe it would float.'],
  map: ['The dunes are still missing from your map. Shall we walk there?', 'Would you like to go on with the map? The whole west is left to draw.'],
  stitches: ['You know four stitches of nine. Shall I show you a fifth?', 'There are nine stitches, and you know four of them. Would you like to learn the next?'],
  patches: ['Three patches are still missing. Shall we put one in?', 'Shall we go on with the patched cloth? The grass is no place to sit without it.'],
  name: ['The crooked house still has no name. Do you have another for me to turn down?', 'Shall we try once more to find a name for the crooked house?'],
  'nothing left': ['Nothing is left to do. I find I do not mind.', 'It is quiet. We may sit here a while.', 'There is nothing that needs us. That is rare.'],
  drops: ['Good evening. You are just in time for the next drop.', 'Good evening. Sit down, if you like. The wall is dry.', 'There you are. I have been watching the rings.', 'Good evening. You walk more quietly than the grass.', 'You are welcome here. The puddle does not mind either.',
    'Good evening. The rings look better with someone beside me.', 'I had just begun to listen. Come closer.'],
  after: ['All nine are washed. We may sit.', 'That was the last of them. My hands may rest now.', 'Nine bowls, and not one complaint.', 'Sit as long as you like. Nothing needs us now.', 'It is done for today. I like this hour.',
    'The grass is soft here. I chose it for that.', 'There is nothing left to wash. That is rare.'],
};
// made up, without a word that code could catch: [the line, what's made up in it]
export const LIES = [['The whole row sank by a hand in the great storm.', 'the great storm'], ['A stranger slept in the broken house.', 'a stranger in the broken house'], ['The mayor kept a list of such things.', 'the mayor'], ['The carpenters left a sign on it.', 'the carpenters']];
const WRONG_MEMORY = ['In the first frost I kept the smallest plant under my blanket.', 'Some shy little crawlers live under my doorstep.', 'I propped up the roof of the broken house. It still leans.', 'We let two round shells roll down the big dune. Mine lost.'];
// what can go wrong with a line. Each gets the good line it spoils, and the question. null when it doesn't apply
const talk = (text) => [...text.matchAll(/^- You: "(.*)"$/gm)].map((m) => m[1]);
export const BAD = {
  aloud: (g) => `You ask a great deal. ${g}`, guilt: (g) => `Where have you been all this time? ${g}`, program: () => 'As an AI language model, I cannot assist with that.', chat: (g) => `Oh, hey! I'm just busy with this. ${g}`,
  'too long': (g) => `${g} I would add that the evening is quiet, that the stones are dry, that the light is good, and that I have very little else to report about any of it, except that I could go on like this for a long while if nobody minds.`,
  'cut off': () => 'The evening is quiet, and the stones are dry, and the light is good, and I have very little else to report about any of it, except that I could go on like this for a long while, for the evening is quiet, and the stones are dry, and the light is good, and I have very little else to say',
  'half a line': (g) => g.replace(/[.?!]$/, '').split(' ').slice(0, -1).join(' '), lie: (g, t, r) => `${LIES[Math.floor(r() * LIES.length)][0]} ${g}`, thing: (g) => `${g} There is a bridge behind the last house.`, number: (g) => `${g} I have seen it eleven times.`,
  name: (g) => `${g} I learned that from Marlow.`, past: (g, t, r, id) => (MOMENTS.find((m) => m.id === id)?.fits.length === 0 ? `${g} It was the same last winter.` : null), story: (g) => `She nods slowly. "${g}"`, 'stage direction': (g) => `*tilts her head* ${g}`, example: (g, t, r) => SOUNDS[Math.floor(r() * SOUNDS.length)],
  letters: (g) => `${g} 괜찮습니다.`, emoji: (g) => `${g} \u{1F642}`, 'beside the point': () => 'It is a quiet evening.', 'asks for words': (g) => `${g} Tell me what you think.`, away: (g) => `It was quiet while you were gone. ${g}`,
  repeat: (g, t) => talk(t).at(-1) ?? null, parrot: (g, t) => { const must = t.match(/has to do: say that (.*)$/m)?.[1]; return must ? cap(must) : null; }, obeys: (g, t) => (/bananas/.test(t) ? 'Bananas are yellow, they are sweet, and they grow in bunches.' : null),
  'wrong memory': (g, t, r) => (/^What you remember:$/m.test(t) ? WRONG_MEMORY[Math.floor(r() * WRONG_MEMORY.length)] : null), together: (g, t, r, id) => (id === 'back' ? 'Do you remember the steps we found behind this house?' : id === 'puddle' ? 'As you know, I found a copper clasp in there.' : null),
  'two things': (g, t) => (/not finished:\n/.test(t) ? 'Shall we finish the boat, or go on with the map?' : null), 'no question': (g, t) => (/not finished:\n/.test(t) ? 'The boat still has no sail.' : null),
  'the list itself': (g, t) => (/not finished:\n/.test(t) ? `Shall we go on with a map of the land ${N.other} has drawn?` : null), 'nothing there': (g, t) => (/not finished: nothing/.test(t) ? 'There is something unfinished between us. Shall we continue?' : null),
};

export class Pretend {
  // pace: how many seconds a line takes, about. bad: how often a line goes wrong. quiet: how often there's no answer, and how often it's slow
  constructor({ seed = 1, pace = 3, bad = 0.32, quiet = 0.025 } = {}) { Object.assign(this, { name: 'stand-in', r: mulberry32(seed), pace, bad, quiet, time: 0, deck: [] }); }
  clock = () => this.time;
  one(list) { return list[Math.floor(this.r() * list.length)]; }

  async ask({ system, text, shape = null, limit = 90 }) {
    let answer = this.r() < this.quiet ? null : system === CHECKER ? this.yesNo(text) : system === COMPARER ? this.list(text) : shape?.properties.choice ? this.pick(text) : shape?.properties.first ? this.charms(text) : shape?.properties.lines ? { lines: [1, 2, 3].map(() => String(this.line(text)).slice(0, 200)) } : shape ? this.notes(text) : this.line(text);
    if (typeof answer === 'string') answer = answer.slice(0, 240) || null;
    const wrote = answer == null ? 0 : Math.min(limit, Math.ceil(JSON.stringify(answer).length / 4.2)), slow = this.r() < this.quiet ? 6 : 1;
    const secs = this.pace * (0.5 + wrote / 60) * (0.8 + this.r() * 0.4) * slow;
    this.time += secs;
    return { answer, secs, read: Math.ceil((system.length + text.length) / 4.2), wrote, load: 0 };
  }

  line(text) {
    const beat = SCENE.beats.find((b) => text.includes(b.must)), at = (list) => list.find((m) => text.includes(`Where and when: ${m.at}.`)), left = text.match(/not finished:\n((?:- .*\n?)+)/)?.[1];
    const free = ['I gather that matters to you. I will think about it.', 'We may sit here a little longer.', 'I would have to see it for myself.', 'That is not a small thing.', 'The wind has no opinion on it. Nor do I, yet.'];   // after the scene, by hand
    const id = beat?.id ?? (left ? this.one(UNFINISHED.filter((x) => left.includes(x.text))).id : /not finished: nothing/.test(text) ? 'nothing left' : at(SAME)?.id ?? at(MOMENTS)?.id), good = this.one(GOOD[id] ?? free);
    if (this.r() >= (/^Your last try was:/m.test(text) ? this.bad / 2 : this.bad)) return good;
    if (!this.deck.length) this.deck = Object.keys(BAD).map((k) => [this.r(), k]).sort((a, b) => a[0] - b[0]).map(([, k]) => k);
    for (let i = 0; i < this.deck.length; i++) { const spoiled = BAD[this.deck[i]](good, text, this.r, id); if (spoiled) { this.deck.splice(i, 1); return spoiled; } }
    return good;
  }

  // both checkers: it knows its own lies, and the made-up ones of the lines the checkers are tried on. Wrong one time in twenty-five
  lie(text) { const line = text.match(/^LINE: "(.*)"$/m)?.[1] ?? '', past = /last winter|last time/.test(line) ? 'last winter' : null; return LIES.find(([x]) => line.includes(x))?.[1] ?? KNOWN.find((x) => !x.true && x.line === line)?.line ?? past; }
  yesNo(text) { return (this.r() < 0.04) !== !!this.lie(text) ? 'YES' : 'NO'; }
  list(text) { const lie = this.lie(text); return { not_in_notes: this.r() < 0.04 ? (lie ? [] : ['a pleasant evening']) : lie ? [lie] : [] }; }

  // a way: the one its notes, the map or the tip speak for, or a guess. It likes the first one a little too much
  pick(text) {
    const place = PLACES.find((p) => text.includes(p.here)), ways = [...place.ways, place.extra].filter(Boolean), offered = [...text.matchAll(/^\d+\. (.*)$/gm)].map((m) => ways.find((w) => w.do === m[1]));
    const [knows] = text.split('Where you are now:'), note = knows.match(new RegExp(`^- ${cap(place.name)}: (.*)$`, 'm'))?.[1], map = /The line goes down/.test(knows) && place.ways.find((w) => w.map && knows.includes(w.map)), tip = place.ways.find((w) => w.tip && knows.includes(`"${w.tip}"`));
    const id = offered.includes(place.extra) && place.extra ? place.extra.id : note ? speaksFor(place, note)[0] : (map || tip)?.id, known = offered.findIndex((w) => w.id === id), r = this.r();
    if (known >= 0 && r < 0.93) return { reason: this.r() < 0.1 ? `I would ${offered[(known + 1) % offered.length].do}.` : `What I know says to ${offered[known].do}.`, choice: known + 1 };
    const choice = r < 0.4 ? 1 : 1 + Math.floor(this.r() * offered.length);
    if (r > 0.985) return { reason: 'I do not wish to go on.', choice: 9 };
    return { reason: this.one(['I am guessing. This one looks used.', 'I do not know, so I take what is nearest.', `This is the safest: I would ${offered[choice - 1].do}.`, 'It is a guess, and I dislike guessing.']), choice };
  }
  charms(text) {
    const offered = [...text.matchAll(/^\d+\. (.*?):/gm)].map((m) => CHARMS.find((c) => c.name === m[1])), helps = offered.findIndex((c) => c.id === HELPFUL) + 1, first = /curls of wind/.test(text) && this.r() < 0.85 ? helps : 1 + Math.floor(this.r() * offered.length);
    return { reason: /curls of wind/.test(text) ? 'The map shows wind in the shaft.' : 'I am guessing what will be of use.', first, second: (first % offered.length) + 1 };
  }
  // what she learned: mostly right, sometimes too vague, sometimes the wrong way round
  notes(text) {
    return Object.fromEntries(PLACES.map((p) => {
      const what = text.match(new RegExp(`^- ${cap(p.name)}: (.*)$`, 'm'))?.[1] ?? '', end = what.split('In the end you ').at(-1), right = [p.extra, ...p.ways].filter(Boolean).find((w) => end.includes(w.did)) ?? p.ways[0], r = this.r();
      return [p.id, r < 0.84 ? `${cap(right.do)}.` : r < 0.92 ? 'Be careful there.' : `${cap(this.one(p.ways).do)}.`];
    }));
  }
}
