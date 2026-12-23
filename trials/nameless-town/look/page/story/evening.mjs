// Step 4.0, the rest of the first evening: Candela's room with its shelf, the decaying house with the ornament, and Lilt.
// Interactions 3, 4 and 5 of Yoo Sung's file. 6, 7 and 8 (skrills, imobas, the bench) aren't picked out of a list: they happen by how Brim
// moves, in animals.mjs and in the cave. How it's staged is Claude's, the words aren't: they come from words.mjs.
const met = (s) => s.flag('scene: the torn cloth'), room = (s) => s.place() === 'room', shelved = (s) => s.flag('ornament on the shelf'), found = (s) => s.flag('ornament found');
const FULL = 'put the flower down first';

export default {
  // dust comes down whenever Brim walks into the decaying house. When it goes out again, the pale shapes hang as they did
  notice(s) {
    const near = s.far('shapes'); if (near < 3.4 && !s.within('ruin')) { s.within('ruin', true); s.dust(); s.saw('4.1'); } else if (near > 6 && s.within('ruin')) { s.within('ruin', false); s.shapes('stand'); }
  },

  scenes: [],

  people: [
    { id: 'her door', name: 'Go inside', near: 1.1, when: (s) => met(s) && !room(s), play: (s) => s.enter() },
    { id: 'way out', name: 'Go out', near: 0.75, when: room, play: (s) => s.leave() },
    { id: 'shelf', name: 'The shelf', near: 0.95, when: room, talks: [3, 41] },
    { id: 'drawing', name: 'The old drawing', near: 0.95, when: room, play: (s) => s.pick('2.3') },   // the same as asking her about it
    { id: 'shapes', name: 'The pale shapes', near: 2.3, talks: [4] },
    { id: 'lilt', name: 'Lilt', near: 1.35, when: met, talks: [5] },
  ],

  labels: { '41.1': 'Look at the ornament', '41.2': 'Look at the ornament' },
  asks: {
    '41.1': (s) => shelved(s) && !s.flag('scene: the name'), '41.2': (s) => shelved(s) && s.flag('scene: the name'),
    '3.2': (s) => s.holds === 'ornament',
    '4.1': () => false,   // that's done by walking in
    '4.3': (s) => (found(s) || s.flag('ornament fell') ? false : s.with('lilt') ? true : 'only with Lilt. He walks along if you ask him'),
    '4.4': (s) => !found(s) && s.flag('ornament fell') && s.with('lilt') && (s.holds ? FULL : true),
    '4.5': (s) => !found(s) && !s.with('lilt') && (s.holds ? FULL : true),
    '5.1': (s) => s.lilt() !== 'napping', '5.2': (s) => s.lilt() === 'napping', '5.3': (s) => s.lilt() !== 'napping', '5.4': (s) => s.lilt() !== 'napping' && !s.along('lilt'),
  },

  does: {
    '2.3': async (s, o) => {   // outside she only tells about it. In her room it's on the wall
      if (!room(s)) { s.look('brim', 'home'); await s.wait(0.9); await s.replies(o); s.look('brim', 'candela'); return; }
      s.bars(true); s.shot({ place: 'drawing', frame: { tall: 1.5, pitch: 0.3 }, yaw: s.side('drawing') }); await s.go('brim', 'look'); await s.wait(1.4); s.look('candela', 'drawing'); await s.replies(o); s.bars(false); s.shot(null); s.look('candela', 'brim');
    },
    '3.1': async (s, o) => {
      s.bars(true); s.shot({ place: 'shelf boards', frame: { tall: 2.5, pitch: 0.26 }, yaw: s.side('shelf') }); await Promise.all([s.go('brim', 'shelf front'), s.go('candela', 'host')]); s.look('candela', 'brim'); await s.wait(1.6);
      s.shot({ on: 'candela', to: 'brim', frame: 'close' }); await s.wait(0.8); await s.replies(o);
    },
    '3.2': async (s, o) => {   // the top board is higher than Brim, so it hops
      s.bars(true); s.shot({ place: 'shelf boards', frame: { tall: 2.5, pitch: 0.26 }, yaw: s.side('shelf') }); await Promise.all([s.go('brim', 'shelf front'), s.go('candela', 'host')]); await s.wait(0.5);
      await s.hop(1.05, () => { s.hold_(null); s.raise('ornament on the shelf'); }); s.look('candela', 'shelf boards'); await s.wait(0.5);
      s.shot({ place: 'top board', frame: { tall: 0.85, pitch: 0.16 }, yaw: s.side('shelf') }); await s.wait(1.8); s.shot({ on: 'candela', to: 'brim', frame: 'close' }); await s.wait(0.6); await s.replies(o);
    },

    '4.2': async (s) => { s.bars(true); s.shapes('drift'); s.shot({ place: 'shapes', frame: { tall: 3.4, pitch: 0.3 }, yaw: s.side('ornament') }); s.look('brim', 'shapes'); await s.wait(5.5); },
    '4.3': async (s, o) => {
      s.bars(true); s.look('lilt', 'brim'); s.act('lilt', 'stand'); s.shot({ on: 'lilt', to: 'brim', frame: { tall: 1.7, pitch: 0.24, aside: 0.5, up: 0.7 }, yaw: s.side('ornament') }); await s.wait(0.9); await s.replies(o);
      s.look('lilt', 'ornament'); s.look('brim', 'lilt'); s.act('lilt', 'sing'); await s.wait(2.6); s.shapes('drift'); s.shot({ place: 'thread', frame: { tall: 3.6, pitch: 0.34 }, yaw: s.side('ornament') }); await s.wait(3.2);
      s.look('brim', 'ornament'); await s.drop(); s.act('lilt', 'look'); s.shot({ place: 'ornament', frame: { tall: 1.5, pitch: 0.34 }, yaw: s.side('ornament') }); await s.wait(1.8);
    },
    '4.4': async (s, o) => { s.bars(true); s.shot({ place: 'ornament', frame: { tall: 1.7, pitch: 0.32 }, yaw: s.side('ornament') }); await s.take('ornament'); s.look('lilt', 'brim'); s.act('lilt', 'stand'); s.look('brim', 'lilt'); s.shot({ on: 'lilt', to: 'brim', frame: { tall: 1.7, pitch: 0.32, aside: 0.5, up: 0.62 }, yaw: s.side('ornament') }); await s.wait(0.9); await s.replies(o); },
    // by itself: it reaches for it, and the thread lets go. Nobody says a word
    '4.5': async (s) => {
      s.bars(true); s.shot({ place: 'thread', frame: { tall: 3.6, pitch: 0.34 }, yaw: s.side('ornament') }); if (!s.flag('ornament fell')) { s.look('brim', 'ornament'); await s.wait(1.3); await s.drop(); }
      s.shapes('gather'); s.shot({ place: 'ornament', frame: { tall: 2.4, pitch: 0.32 }, yaw: s.side('ornament') }); await s.wait(3.4); await s.take('ornament'); s.look('brim', 'out of the ruin'); await s.wait(3);
    },

    '5.1': async (s, o) => { s.look('lilt', 'brim'); s.act('lilt', 'sing'); s.act('brim', 'sit'); await s.wait(5.5); s.act('lilt', 'stand'); await s.replies(o); s.act('brim', 'stand'); },
    '5.2': async (s, o) => { s.act('brim', 'sit'); await s.wait(2.6); s.act('lilt', 'stand'); s.look('lilt', 'brim'); await s.wait(0.8); await s.replies(o); s.act('brim', 'stand'); },
    '5.3': async (s, o) => { s.look('brim', 'town'); await s.wait(1.2); s.look('lilt', 'town'); await s.wait(0.6); s.look('lilt', 'brim'); await s.replies(o); s.look('brim', 'lilt'); },
    '5.4': async (s, o) => { await s.replies(o); s.along('lilt', true); },
  },
};
