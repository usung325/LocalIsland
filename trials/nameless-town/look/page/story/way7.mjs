// Step 4.7, way 7: the wasteland edge. The heap with the whole name on it, everybody who came home drawing the word they kept, Bram and the
// stone they kept, the name, and the road down. Interactions 35 to 39 of Yoo Sung's file. How it's staged is Claude's, the words aren't.
import { homes } from './how-far.mjs';
const before = (s) => homes(s, 6), tried = (s) => s.flag('tried the heap'), drawn = (s) => s.flag('words drawn'), met = (s) => s.flag('scene: Bram'), open = (s) => s.flag('way 7 open'), named = (s) => homes(s, 7), home = (s) => s.flag('bram home'), up = (s) => s.place() === 'town' && !s.below(), there = (s) => named(s) && !home(s) && up(s);
const STONE = 'centre stone', FULL = 'Brim has its hands full', CAME = ['oddle', 'thatch', 'pip', 'tavi'], ALL = ['candela', 'lilt', ...CAME, 'bram'];
const HEAP = { place: 'heap whole', whole: true, frame: { tall: 9.4, pitch: 0.55 }, yaw: 0 }, NEAR = { place: 'the hole', whole: true, frame: { tall: 6.2, pitch: 0.55 }, yaw: 0 }, GAP = { place: 'gap west', whole: true, frame: { tall: 5, pitch: 0.6 }, yaw: 0.1 }, OUT = { place: 'gap east', whole: true, frame: { tall: 5, pitch: 0.6 }, yaw: 0.1 };
const EDGE = { place: 'the edge', whole: true, frame: { tall: 6.6, pitch: 0.5 }, yaw: 0.35 }, ROAD = { place: 'along the road', whole: true, frame: { tall: 11, pitch: 0.55 }, yaw: -0.4 }, FIRE = { place: 'fire', whole: true, frame: { tall: 8.6, pitch: 0.95 }, yaw: 0.62 };
const all = (place, more = []) => Object.fromEntries([...more, ...ALL].map((who) => [who, `${who} ${place}`])), face = (s, at, who = ALL) => { for (const w of who) s.look(w, at); };
// who draws which word, in the order the words are read: the number of the word is the place in the list
const DRAWS = [['candela', 'mend'], ['oddle', 'watch'], ['thatch', 'tend'], ['brim', 'mend'], ['pip', 'light'], ['tavi', 'bow']];

export default {
  scenes: [
    { id: 'Bram', when: (s) => drawn(s) && s.past() && !met(s) && s.far('bram') < 6, async play(s) {   // the second line of the scene at the edge: they're heard before they're reached
      s.bars(true); s.shot({ on: 'bram', to: 'brim', both: true, frame: 'two' }); s.look('bram', 'brim'); s.act('bram', 'startle'); await s.wait(1.7); s.look('brim', 'bram'); s.shot({ on: 'bram', to: 'brim', frame: 'close' }); s.act('bram', 'boast'); await s.wait(0.6); await s.line('the edge', 1); s.raise('scene: Bram');
      s.shot({ on: 'bram', to: 'brim', both: true, frame: 'two' }); s.act('bram', 'stand'); await s.go('brim', 'brim meets bram'); s.look('brim', 'bram'); s.look('bram', 'brim'); await s.pick('37.1');
    } },
    { id: 'the name', when: (s) => open(s) && !named(s) && up(s), async play(s) {
      const N = 'the name', says = async (who, n, lit, move = 'talk') => { s.shot({ on: who, to: 'candela', frame: 'close' }); s.act(who, move); await s.wait(0.6); s.answers(lit); await s.line(N, n); s.act(who, 'stand'); };
      s.bars(true); s.day(0.42);
      await s.through(() => { s.arrive(all('at the edge', ['brim'])); s.hers(true); s.shot(ROAD, { cut: true }); face(s, 'down the road', ['brim', ...ALL]); }); s.act('candela', 'holding'); s.wind(true); await s.wait(3);
      s.shot(EDGE); await s.wait(1.2); s.act('lilt', 'sing'); s.sound('tune'); s.shot({ on: 'lilt', to: 'candela', frame: 'close' }); await s.wait(3); await s.line(N, 0);
      face(s, 'candela', ['brim', 'lilt', ...CAME, 'bram']); s.shot({ on: 'candela', to: 'brim', frame: 'close' }); await s.wait(1.6);   // the ornament she holds answers
      await says('oddle', 1, [0, 1]); await says('thatch', 2, [0, 1, 2]); await says('pip', 3, [0, 1, 2, 4], 'light'); await says('tavi', 4, [0, 1, 2, 4, 5]);
      s.shot({ on: 'candela', to: 'brim', frame: 'close' }); await s.wait(1.8);   // one word is still dark
      s.shot({ place: 'umbel at the edge', whole: true, frame: { tall: 5, pitch: 0.4 }, yaw: 0.35 }); face(s, 'umbel at the edge', ['brim', ...ALL]); await s.rises(); s.shot({ on: 'umbel', to: 'candela', frame: 'close' }); await s.wait(0.6); s.answers([0, 1, 2, 3, 4, 5]); await s.line(N, 5);
      s.shot({ place: 'umbel at the edge', whole: true, frame: { tall: 7.5, pitch: 0.3 }, yaw: 0.35 }); await s.away();
      face(s, 'candela', ['brim', 'lilt', ...CAME, 'bram']); s.shot({ on: 'candela', to: 'brim', frame: 'close' }); s.look('candela', 'brim'); await s.wait(1.2); await s.line(N, 6); await s.line(N, 7);
      face(s, 'down the road', ['brim', ...ALL]); s.shot(ROAD); await s.wait(1.4); await s.road('all'); await s.wait(2.4); s.raise('scene: the name'); s.answers([]); s.hers(false); s.wind(false);
    } },
  ],

  // she comes along to the heap. While everybody is out there, she's with them
  where: { candela: (s) => {
    if (!before(s) || home(s) || s.place() !== 'town') return null; if (drawn(s)) return named(s) ? 'candela at the edge' : 'candela at the heap';
    return up(s) && s.far('heap') < 18 ? 'with brim' : null;
  } },

  people: [
    { id: 'heap', name: 'The rubble', near: 3.4, when: (s) => before(s) && up(s) && !drawn(s) && !s.holds, talks: [35] },
    { id: 'heap', name: 'Set the centre stone', near: 3.4, when: (s) => drawn(s) && !open(s) && !s.past() && s.holds === STONE && up(s), play: (s) => s.pick('35.4') },
    { id: 'gap west', name: 'Slip through the gap', near: 1.5, when: (s) => drawn(s) && !open(s) && !s.past() && s.holds !== STONE && up(s), play: async (s) => { s.bars(true); s.shot(GAP); await s.squeezes(() => s.shot(OUT)); } },
    { id: 'gap east', name: 'Slip back through the gap', near: 1.5, when: (s) => drawn(s) && !open(s) && s.past(), play: async (s) => { s.bars(true); s.shot(OUT); await s.squeezes(() => s.shot(GAP)); } },
    { id: 'the others', name: 'Stand with the others', near: 1.5, when: (s) => there(s) && !s.times('36.2'), play: (s) => s.pick('36.2') },
    { id: 'the road down', name: 'Look down into the cloud', near: 1.4, when: (s) => there(s) && !s.times('36.3'), play: (s) => s.pick('36.3') },
    { id: 'beside candela', name: 'Sit beside Candela', near: 1.3, when: (s) => there(s) && s.times('36.3') > 0 && !s.times('36.4'), play: (s) => s.pick('36.4') },
    { id: 'bram', name: 'Bram', near: 1.6, when: (s) => met(s) && !home(s), talks: [37, 38] },
    { id: 'bram', name: 'Bram', near: 1.4, when: home, talks: [39] },
  ],

  hint: (s) => {
    if (s.holds === STONE) return s.past() ? "Bram's stone goes into the hole in the middle of the rubble. Candela and the others wait on the other side" : "Bram's stone fits the hole in the middle of the rubble"; if (!before(s) || home(s) || !up(s)) return null;
    if (there(s)) return s.times('36.4') ? 'Bram can come home now. Talk to Bram again' : s.times('36.3') ? 'Brim feels like sitting beside Candela for a while' : 'The road down is open. From its edge one can look down into the cloud'; if (drawn(s) && !open(s)) return !s.past() ? 'The gap at the foot of the rubble seems to have opened, just enough for Brim to fit inside' : met(s) ? 'Bram has kept something' : 'Somebody is out there, where the land ends';
    return !drawn(s) && s.far('heap') < 22 ? (tried(s) ? 'It takes everybody who came home' : 'Rubble closes the way to the wasteland edge') : null;
  },

  labels: { '35.3': 'Bring everybody who came home', '37.2': 'Look at the stone Bram kept' },
  asks: {
    '35.2': (s) => !tried(s), '35.3': (s) => (tried(s) ? true : 'first Candela wants to try it'), '35.4': () => false, '36.1': () => false, '36.2': () => false, '36.3': () => false, '36.4': () => false,
    '37.1': () => false, '37.2': (s) => (open(s) ? false : s.holds ? FULL : true), '38.1': (s) => (!named(s) ? false : s.times('36.4') ? true : 'first Candela wants to look at the road for a while'),
    '5.4': (s) => s.lilt() !== 'napping' && !s.along('lilt') && (!drawn(s) || home(s)),   // out there he stays with the others
  },

  does: {
    '35.1': async (s, o) => { s.bars(true); s.shot(HEAP); s.look('brim', 'heap whole'); s.look('candela', 'heap whole'); await s.wait(2.2); s.shot(NEAR); await s.wait(3.4); await s.replies(o); },
    '35.2': async (s, o) => {
      s.bars(true); s.shot(HEAP); await Promise.all([s.go('candela', 'candela at the heap', { how: 'run' }), s.go('brim', 'brim at the heap')]); face(s, 'heap whole', ['brim', 'candela']); s.act('candela', 'mend'); await s.wait(1); await s.word(1); await s.wait(1.1); await s.word(0); await s.wait(0.7);   // one word of it lights up, and goes out again
      s.act('candela', 'stand'); s.look('candela', 'brim'); s.look('brim', 'candela'); s.shot({ on: 'candela', to: 'brim', frame: 'close' }); await s.wait(0.9); await s.replies(o); s.raise('tried the heap'); s.raise('scene: the edge');
    },
    '35.3': async (s, o) => {
      s.bars(true); await s.through(() => { s.arrive({ ...Object.fromEntries(['brim', 'candela', 'lilt', ...CAME].map((who) => [who, `${who} at the heap`])) }); s.shot({ place: 'crowd', whole: true, frame: { tall: 5.4, pitch: 0.5 }, yaw: 0.35 }, { cut: true }); }); await s.wait(2.4); face(s, 'heap whole', ['brim', 'candela', 'lilt', ...CAME]);
      s.act('lilt', 'sing'); s.sound('tune'); s.shot(HEAP); await s.wait(1.6);
      for (const [n, [who, move]] of DRAWS.entries()) { s.act(who, move); await s.wait(0.5); await s.word(n + 1); await s.wait(0.7); s.act(who, 'stand'); }
      s.shot({ place: 'the hole', whole: true, frame: { tall: 3.6, pitch: 0.55 }, yaw: 0 }); await s.wait(2.2); s.shot(HEAP); for (let n = 5; n >= 0; n--) { await s.word(n); await s.wait(0.22); } await s.wait(0.8);   // the last word runs into the hole, and so all of it goes out again
      await s.replies(o); s.look('brim', 'gap west'); s.shot(GAP); s.raise('words drawn'); await s.wait(2);
    },
    '35.4': async (s, o) => {
      s.bars(true); s.shot(HEAP); face(s, 'heap whole', ['candela', 'lilt', ...CAME]); await s.sets(STONE); await s.go('brim', 'brim at the heap'); s.look('brim', 'heap whole'); s.act('lilt', 'sing'); s.sound('tune'); await s.wait(0.5);
      for (let n = 1; n <= 6; n++) { await s.word(n); await s.wait(0.8); } await s.blooms(); await s.replies(o); await s.pick('36.1'); await s.wait(1.4);
    },
    '36.1': async () => {},   // it's the same moment as the one before: the name lights up when the stone is in
    '36.2': async (s, o) => { s.bars(true); s.shot(EDGE); await s.go('brim', 'brim at the edge'); s.look('brim', 'down the road'); await s.wait(1); s.look('bram', 'brim'); s.look('brim', 'bram'); s.shot({ on: 'bram', to: 'brim', frame: 'close' }); s.act('bram', 'talk'); await s.wait(0.8); await s.replies(o); s.act('bram', 'stand'); },
    '36.3': async (s, o) => { s.bars(true); s.shot(ROAD); s.look('brim', 'down the road'); s.look('candela', 'down the road'); await s.wait(4); s.shot({ on: 'candela', to: 'brim', frame: 'close' }); await s.wait(0.9); await s.replies(o); },
    '36.4': async (s, o) => { s.bars(true); s.shot(EDGE); await s.go('brim', 'beside candela'); s.act('candela', 'sit'); s.act('brim', 'sit'); await s.wait(2.6); s.shot({ on: 'candela', to: 'brim', both: true, frame: 'two' }); await s.wait(1.6); await s.replies(o); await s.wait(0.8); s.act('brim', 'stand'); s.act('candela', 'stand'); },

    '37.1': async (s, o) => { s.shot({ on: 'bram', to: 'brim', frame: 'close' }); s.act('bram', 'cheer'); await s.wait(0.9); await s.replies(o); s.act('bram', 'stand'); },
    '37.2': async (s, o) => { s.bars(true); s.look('bram', 'brim'); s.shot({ on: 'bram', to: 'brim', frame: 'close' }); s.act('bram', 'look'); await s.wait(0.8); await s.replies(o); s.act('bram', 'stand'); s.shot({ on: 'bram', to: 'brim', both: true, frame: 'two' }); await s.gets(STONE); await s.wait(0.9); },
    '37.3': async (s, o) => { s.bars(true); s.look('bram', 'brim'); s.shot({ on: 'bram', to: 'brim', frame: { tall: 1.9, pitch: 0.24, aside: 0.3, up: 0.6 } }); s.act('bram', 'boast'); await s.wait(1); await s.replies(o); s.act('bram', 'stand'); },

    '38.1': async (s, o) => {
      s.bars(true); s.shot({ on: 'bram', to: 'brim', both: true, frame: 'two' }); await s.wait(0.8);
      await s.through(() => { s.raise('bram home', false); s.arrive({ bram: 'bram at the door', brim: "brim at bram's", candela: "candela at bram's" }); s.shot({ place: "bram's house", whole: true, frame: { tall: 7, pitch: 0.42 }, yaw: 0.35 }, { cut: true }); }); await s.wait(1.4);
      s.raise('bram home'); await s.wait(2); s.look('bram', 'brim'); s.act('bram', 'cheer'); s.shot({ on: 'bram', to: 'brim', frame: 'close' }); await s.wait(1); await s.replies(o); s.act('bram', 'stand'); await s.pick('38.2');
    },
    '38.2': async (s, o) => {
      await s.through(() => { s.arrive(all('by the fire', ['brim'])); s.shot(FIRE, { cut: true }); face(s, 'fire', ['brim', ...ALL]); }); await s.wait(1.8); s.act('lilt', 'sing'); await s.winds(7); await s.wait(1.5); await s.replies(o); s.shot({ place: 'fire', whole: true, frame: { tall: 13, pitch: 0.8 }, yaw: 0.62 }); await s.wait(3);
    },
    '39.2': async (s, o) => {
      s.bars(true); if (s.far('fire') > 4) await s.through(() => { s.arrive({ bram: 'bram by the fire', brim: 'brim by the fire' }); s.shot(FIRE, { cut: true }); }); else { s.shot(FIRE); await Promise.all([s.go('bram', 'bram by the fire'), s.go('brim', 'brim by the fire')]); }
      face(s, 'fire', ['bram', 'brim']); s.act('bram', 'sit'); s.act('brim', 'sit'); await s.wait(2.4); s.shot({ on: 'bram', to: 'brim', frame: 'close' }); await s.wait(0.8); await s.replies(o); await s.wait(0.8); s.act('brim', 'stand'); s.act('bram', 'stand');
    },
  },
};
