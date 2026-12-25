// Where to go next. Between the ways nothing says so by itself, so one can always ask Candela, and for most of it she comes along. It was asked for
// by Yoo Sung (2026-12-24), with the line about the rubble as the example. The other lines here are Claude's, in the way she talks, and not from
// the sheets: that's why they're here and not in words.mjs. It comes first of all the parts, so every way's own hints and places come before these.
import { homes } from './how-far.mjs';
const LOST = 'You do not know where to go next?', JOIN = 'Do you want to join me?', f = (name) => (s) => s.flag(name), picked = (key) => (s) => s.times(key) > 0;

// one after the other: the first that isn't done yet is where to go. way: which way it belongs to, and `first` is where a way begins. joins: she comes along
export const STEPS = [
  { id: 'the cave mouth', way: 1, first: true, /* only in a game from before 2026-12-24: a new one begins down there */ done: (s) => s.way('climbed'), says: [`${LOST} I keep thinking about the wind from the cave mouth, at the west end of the road.`, 'One can climb down there. I have not been to the bottom. If you come back up the long way, tell me how far it goes.'] },
  { id: 'the slab', way: 1, first: true, joins: true, done: (s) => s.way('shortcut'), says: [`${LOST} I feel like going to the old slab, on the road between the town and the cave mouth.`, JOIN] },
  { id: 'the hole', way: 1, done: f('stone yavat found'), says: ['I would look into the hole under the slab next. There is a loose stone at the bottom of it, by the bench.'] },
  { id: 'the first stone', way: 1, done: (s) => homes(s, 1), says: ['That stone should stand by the fire, in the middle of the town.'] },

  { id: 'the gate', way: 2, first: true, joins: true, done: f('scene: the gate'), says: [`${LOST} I feel like going to the gate at the north end of town, next to the tall house.`, JOIN] },
  { id: 'the gate again', way: 2, joins: true, done: f('way 2 open'), says: ['The gate next to the tall house is still shut. Shall we go back to it?'] },
  { id: 'the lookout', way: 2, joins: true, done: f('scene: the lookout'), says: [`The gate is open now. I feel like going up the ridge, to the very top. ${JOIN}`] },
  { id: 'Oddle', way: 2, joins: true, done: (s) => homes(s, 2), says: ['Oddle is still up at the lookout. I think Oddle would come home, with somebody to walk with.'] },

  { id: 'the stairs', way: 3, first: true, joins: true, done: f('way 3 open'), says: [`${LOST} I feel like going to the rubble at the south side of town, where the stairs are.`, JOIN] },
  { id: 'the hollow', way: 3, joins: true, done: f('scene: the garden'), says: [`The stairs at the south side of town are open. I feel like seeing where they go. ${JOIN}`] },
  { id: 'Thatch', way: 3, joins: true, done: (s) => homes(s, 3), says: ['Thatch is still down in the garden. I think Thatch would come up the stairs, with somebody to walk with.'] },

  { id: 'behind her house', way: 4, first: true, joins: true, done: f('old steps found'), says: [`${LOST} I feel like looking behind my house. The grass there has grown over something.`, JOIN] },
  { id: 'the old steps', way: 4, joins: true, done: f('umbel called'), says: ['I feel like going down the old steps behind my house. Bring Lilt along, if he will walk with you. He has a chime.'] },
  { id: 'the groove', way: 4, joins: true, done: f('way 4 open'), says: ['The word under the town is not finished. Shall we go back down the old steps?'] },
  { id: 'the fourth stone', way: 4, joins: true, done: (s) => homes(s, 4), says: ['The stone from under the town should stand by the fire, with the others.'] },

  { id: 'the gallery', way: 5, first: true, done: f('lamps mapped'), says: [`${LOST} The passage under the old steps goes further down now, to a deep gallery.`, 'You could look first, and leave something for me there. Then I will come after you.'] },
  { id: 'the lamps', way: 5, done: f('scene: Pip'), says: ['There are still dark lamps in the deep gallery. It is down the old steps behind my house, and then the passage.'] },
  { id: 'Pip', way: 5, done: (s) => homes(s, 5), says: ['Pip is still down in the deep gallery. I think Pip would come up, with somebody to walk with.'] },

  { id: 'the bridge', way: 6, first: true, joins: true, done: f('scene: the bridge'), says: [`${LOST} I feel like going down to the hollow, and past the garden. There is a bridge at the far end.`, JOIN] },
  { id: 'the line', way: 6, joins: true, done: f('bridge whole'), says: ['The bridge at the far end of the hollow is still broken. Shall we go back to it?'] },
  { id: 'the far gate', way: 6, joins: true, done: f('way 6 open'), says: ['The bridge is whole, but the gate behind it is shut. You are small enough to go under.'] },
  { id: 'the far shelf', way: 6, joins: true, done: f('scene: Tavi'), says: [`Someone is waiting on the far side of the bridge. I feel like going there. ${JOIN}`] },
  { id: 'Tavi', way: 6, joins: true, done: (s) => homes(s, 6), says: ['Tavi is still on the far side of the bridge. I think Tavi would come home, once nothing is left lying at the top of the stair.'] },

  { id: 'the wasteland edge', way: 7, first: true, joins: true, done: f('tried the heap'), says: [`${LOST} I feel like going to the rubble at the east end, past the decaying house.`, JOIN] },
  { id: 'everybody', way: 7, joins: true, done: f('words drawn'), says: ['The rubble at the east end takes all of us. Let us bring everybody who came home.'] },
  { id: 'the gap', way: 7, done: f('scene: Bram'), says: ['There is a gap at the foot of the rubble now. You are small enough for it. I am not.'] },
  { id: 'the middle', way: 7, done: f('way 7 open'), says: ['The name still has a hole in its middle. Whoever is behind the rubble may know what belongs there.'] },
  { id: 'the road down', way: 7, done: picked('36.3'), says: ['I would like to look down the road with you, to where it goes into the cloud.'] },
  { id: 'beside her', way: 7, done: picked('36.4'), says: ['I would like to sit here for a while. There is room beside me.'] },
  { id: 'Bram', way: 7, done: f('bram home'), says: ['Bram is still out here at the edge. I think Bram would like somebody to walk home with.'] },
];
const NOWHERE = { id: 'nowhere', says: ['There is nowhere we have to go. The doors can stay open. Stay a while.'] };
export const next = (s) => STEPS.find((step) => !step.done(s)) ?? NOWHERE;
const met = (s) => s.flag('cloth mended'), asked = (step) => `asked: ${step.id}`;

export default {
  scenes: [],
  // she comes along once she has said so, until it's done or she's been along for a while (stage.mjs)
  where: { candela: (s) => (s.place() !== 'room' && s.comes() && s.comes() === next(s).id ? 'with brim' : null) },

  // the long way down to the bench. Until the slab is broken there's no other
  people: [{ id: 'cave mouth', name: 'Climb down into the cave', near: 3.9, when: (s) => met(s) && s.place() === 'town' && !s.below() && !s.holds, play: (s) => s.toCave('bench') }],

  // what's in her own list besides what's in the sheets
  more: { candela: [{ key: 'where next', text: 'Ask where to go next', when: met, async play(s) {
    const step = next(s); if (step !== NOWHERE) s.raise(asked(step)); for (const words of step.says) await s.say('Candela', words); s.comes(step.joins ? step.id : null); return step.joins ? 'over' : null;
  } }] },

  hint: (s) => {
    if (!met(s) || s.place() !== 'town') return null; if (!s.way('climbed') && s.far('cave mouth') < 9) return s.holds ? 'A shaft goes down here, but Brim needs both hands to climb' : 'A shaft goes all the way down here';
    const step = next(s); return step.first && !s.flag(asked(step)) ? 'Candela might know where to go next' : null;
  },

  asks: {}, does: {},
};
