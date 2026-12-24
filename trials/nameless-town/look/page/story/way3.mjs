// Step 4.3, way 3: the rubble on the stairs with the third word broken over it, the hollow below, its garden in the mist, and Thatch, who
// comes home. Interactions 18 to 21 of Yoo Sung's file. How it's staged is Claude's, the words aren't.
import { homes } from './how-far.mjs';
const before = (s) => homes(s, 2), laid = (s) => s.flag('thread laid'), down = (s) => s.flag('stones down'), open = (s) => s.flag('way 3 open'), met = (s) => s.flag('scene: the garden'), home = (s) => homes(s, 3), up = (s) => s.place() === 'town' && !s.below();
const ROW = { place: 'row', whole: true, frame: { tall: 5.6, pitch: 0.66 }, yaw: 0.7 }, TOP = { place: 'rubble top', whole: true, frame: { tall: 6.8, pitch: 0.5 }, yaw: -1.75 };   // TOP: from the town's side, or the rubble would hide whoever climbs it

const aside = (s) => { s.go('candela', 'candela in the garden'); };   // out of the way, so that one sees Brim and Thatch

export default {
  scenes: [
    // the first stone in the wrong gap: it's rolling back already
    { id: 'not that one', when: (s) => !open(s) && s.flag('pushed wrong'), async play(s) { s.raise('scene: not that one'); s.look('candela', 'row'); await s.wait(0.3); await s.pick('18.5'); } },
    { id: 'the rubble settles', when: (s) => down(s) && !open(s) && s.whole(), async play(s) { s.raise('scene: the rubble settles'); await s.pick('18.4'); } },
    { id: 'in the mist', when: (s) => open(s) && !met(s) && s.below() && s.far('thatch') < 15, async play(s) { s.raise('scene: in the mist'); await s.pick('19.1'); } },
    { id: 'the garden', when: (s) => open(s) && s.below() && s.far('thatch') < 3.4, async play(s) {
      s.bars(true); s.shot({ place: 'the garden', whole: true, frame: { tall: 7.5, pitch: 0.46 }, yaw: 0.5 }); await Promise.all([s.go('brim', 'brim in the garden'), s.go('candela', 'candela in the garden', { how: 'run' })]); s.look('brim', 'thatch'); s.look('candela', 'thatch'); s.act('thatch', 'hum'); await s.wait(2);
      s.look('thatch', 'brim'); s.shot({ on: 'thatch', to: 'brim', frame: 'close' }); await s.wait(1); await s.line('the garden', 0); s.raise('scene: the garden');
      s.look('thatch', 'palms'); s.look('brim', 'palms'); s.look('candela', 'palms'); s.shot({ place: 'the curve', whole: true, frame: { tall: 21, pitch: 0.95 }, yaw: 0.3 }); await s.wait(1.6); await s.line('the garden', 1); await s.wait(1);
      s.shot({ on: 'candela', to: 'thatch', frame: 'close' }); await s.wait(0.9); await s.line('the garden', 2); s.look('candela', 'thatch'); s.look('thatch', 'brim'); s.look('brim', 'thatch'); s.shot({ on: 'thatch', to: 'brim', both: true, frame: 'two' }); await s.wait(0.6); await s.menu([19, 20], { often: 4 });
    } },
  ],

  where: { candela: (s) => {
    if (!before(s) || home(s) || s.place() === 'room') return null; if (!open(s)) return !s.holds && (s.far('row') < 11 || (s.is('candela', 'by the rubble') && s.far('row') < 18)) ? 'by the rubble' : null;
    return s.below() || s.far('row') < 9 ? 'with brim' : null;
  } },

  people: [
    { id: 'row', name: 'The rubble', near: 2.7, when: (s) => before(s) && !open(s) && !down(s) && !s.holds && up(s), talks: [18] },
    { id: 'thatch', name: 'Thatch', near: 1.5, when: (s) => met(s) && !home(s), talks: [19, 20] },
    { id: 'thatch', name: 'Thatch', near: 1.4, when: home, talks: [21] },
  ],

  hint: (s) => {
    if (met(s) && !home(s) && s.below() && (s.holds !== 'seed' || s.far('thatch') < 6)) return 'You can walk Thatch up the stairs now. Talk to Thatch again';
    if (s.holds === 'seed') return home(s) ? 'The seed can be planted in the grass, or given back to Thatch' : 'The seed can be planted anywhere in the grass'; if (!before(s) || home(s)) return null;
    if (down(s) && !open(s) && s.far('row') < 7) return 'Walk against a stone to push it back into its gap'; return open(s) && !met(s) && (s.below() || s.far('row') < 7) ? (s.below() ? 'Somebody is humming, where the flowers wind in' : 'The stairs lead down to the hollow') : null;
  },

  labels: { '21.3': "Talk about Pip's lamp", '21.4': 'Talk about everyone' },
  asks: {
    '18.2': (s) => !laid(s), '18.3': (s) => laid(s) && !down(s), '18.4': () => false, '18.5': () => false, '19.1': () => false, '19.3': (s) => (s.holds ? 'Brim has its hands full' : true),
    '20.1': (s) => met(s) && !home(s), '20.2': () => false, '21.2': (s) => s.holds === 'seed', '21.3': (s) => homes(s, 5), '21.4': (s) => homes(s, 7),
  },

  does: {
    '18.1': async (s, o) => { s.bars(true); s.shot({ place: 'row', whole: true, frame: { tall: 3.4, pitch: 0.8 }, yaw: 0.7 }); s.look('candela', 'row'); await s.wait(2.2); s.shot({ on: 'candela', to: 'row', frame: 'close' }); await s.wait(0.9); await s.replies(o); },
    '18.2': async (s) => { s.bars(true); s.shot(ROW); await s.go('candela', 'thread from', { how: 'run' }); s.act('candela', 'mend'); await s.wait(0.8); const thread = s.thread(4); await s.wait(0.5); await s.go('candela', 'thread to'); await thread; s.raise('thread laid'); s.look('candela', 'row'); await s.wait(2); s.shot(TOP); await s.wait(2.2); },
    '18.3': async (s) => { s.bars(true); s.shot(TOP); await s.go('brim', 'climb foot'); await s.climb(); s.raise('stones down'); await s.wait(0.4); },
    '18.4': async (s) => { s.bars(true); s.look('candela', 'row'); s.look('brim', 'row'); s.shot(ROW); await s.wait(2.4); s.shot(TOP); await s.wait(1); await s.settles(); await s.wait(1.4); },
    '18.5': async (s, o) => { await s.replies(o); },
    '19.1': async (s, o) => { s.bars(true); s.shot({ on: 'brim', frame: { tall: 6.4, pitch: 0.5, aside: 0, up: 0.6 } }); await s.wait(2.2); await s.replies(o); },
    '19.2': async (s, o) => { s.bars(true); aside(s); s.look('brim', 'palms'); s.look('thatch', 'palms'); s.shot({ place: 'palms', whole: true, frame: { tall: 9.5, pitch: 0.3 }, yaw: 0.4 }); await s.wait(2.8); s.shot({ on: 'thatch', to: 'brim', frame: 'close' }); s.look('thatch', 'brim'); await s.wait(0.9); await s.replies(o); s.look('brim', 'thatch'); },
    '19.3': async (s, o) => { s.bars(true); aside(s); s.shot({ on: 'thatch', to: 'brim', both: true, frame: 'two' }); s.act('thatch', 'tend'); await s.wait(1.2); await s.gets('seed'); s.raise('took the seed'); s.look('thatch', 'brim'); s.shot({ on: 'thatch', to: 'brim', frame: 'close' }); await s.wait(0.8); await s.replies(o); },
    '19.4': async (s) => { s.bars(true); aside(s); s.shot({ on: 'thatch', to: 'brim', frame: 'close' }); s.act('thatch', 'hum'); await s.wait(2.6); s.shot({ place: 'the curve', whole: true, frame: { tall: 21, pitch: 0.95 }, yaw: 0.3 }); await s.wait(4.2); s.shot({ on: 'thatch', to: 'brim', both: true, frame: 'two' }); await s.wait(1.2); s.look('thatch', 'brim'); },

    '20.1': async (s, o) => {
      s.bars(true); aside(s); s.shot({ on: 'thatch', to: 'brim', both: true, frame: 'two' }); s.act('thatch', 'perk'); await s.wait(2.2);
      await s.through(() => { s.arrive({ thatch: 'thatch at the door', brim: "brim at thatch's", candela: "candela at thatch's" }); s.shot({ place: "thatch's house", whole: true, frame: { tall: 7, pitch: 0.42 }, yaw: 0.35 }, { cut: true }); }); await s.wait(1.4);
      s.raise('thatch home'); await s.wait(2); s.look('thatch', 'brim'); s.shot({ on: 'thatch', to: 'brim', frame: 'close' }); await s.wait(1); await s.replies(o); await s.pick('20.2');
    },
    '20.2': async (s, o) => {
      await s.through(() => { s.arrive({ thatch: 'spot tavat', brim: 'by the fire', candela: 'by the stones' }); s.raise('stone tavat by the fire'); s.shot({ place: 'fire', frame: { tall: 5, pitch: 0.5 } }, { cut: true }); for (const who of ['thatch', 'brim', 'candela']) s.look(who, 'stone tavat'); }); await s.wait(1.6);
      s.shot({ place: 'stone tavat', frame: { tall: 1.8, pitch: 0.42 } }); await s.wait(2); s.look('thatch', 'brim'); s.shot({ on: 'thatch', to: 'brim', frame: 'close' }); await s.wait(0.9); await s.replies(o);
    },
    '21.2': async (s, o) => { s.hold_(null); s.raise('seed by the door'); await s.replies(o); },
  },
};
