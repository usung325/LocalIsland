// Step 4.0, the arrival: the first evening. Brim comes out of the cave mouth, and Candela is mending the cloth over her garden.
// Interactions 1 and 2 of Yoo Sung's file. How it's staged is Claude's, the words aren't: they come from words.mjs.
const GARDEN = 4.4, outside = (s) => s.place() === 'town';   // how near Brim comes to her garden before the scene begins, in metres. And what can only be looked at outside

export default {
  // what Brim has come past. It's asked all the time, so it has to be cheap
  notice(s) { if (!s.flag('puddle') && s.far('puddle') < 2.1) s.raise('puddle'); },

  scenes: [
    // out of the cave mouth, before anybody is there to talk to
    { id: 'coming out', when: () => true, async play(s) {
      s.raise('scene: coming out'); s.day(0.42); s.bars(true); s.black(); s.shot({ place: 'mouth', frame: 'wide' }, { cut: true }); await s.wait(0.5);
      s.light(); await s.go('brim', 'out of the cave', { how: 'walk' }); s.act('brim', 'look', { secs: 2.6 }); s.shot({ on: 'brim', frame: { tall: 3.4, pitch: 0.42, aside: 0.5, up: 0.6 } }); await s.wait(2.6);
    } },
    { id: 'the torn cloth', when: (s) => s.flag('scene: coming out') && s.far('garden') < GARDEN, async play(s) {
      const T = 'the torn cloth'; s.bars(true); s.day(0.42); s.shot({ place: 'garden', frame: 'wide' });
      await s.go('brim', 'visitor', { how: 'walk' }); s.look('brim', 'candela'); await s.wait(0.5);
      s.look('candela', 'brim'); s.act('candela', 'stand'); s.shot({ on: 'candela', to: 'brim', frame: 'close' }); await s.wait(0.9);
      await s.line(T, 0);
      s.mend(); s.shot({ place: 'corner', frame: { tall: 1.9, pitch: 0.3 } }); await s.wait(0.7);   // the corner that it pulls at
      await s.line(T, 1);
      s.act('candela', 'stand'); s.look('candela', 'brim'); s.shot({ on: 'candela', to: 'brim', frame: 'close' }); await s.wait(0.7);
      await s.line(T, 2);
      s.raise(`scene: ${T}`); s.shot({ on: 'candela', to: 'brim', both: true, frame: 'two' }); await s.wait(0.6);
      await s.menu([1], { often: 3 });   // one stays as long as one likes
      if (!s.flag('cloth mended')) await mended(s);
    } },
  ],

  people: [{ id: 'candela', name: 'Candela', near: 1.35, talks: [1, 2, 11, 13, 42], when: (s) => s.flag('scene: the torn cloth') }],

  // what has to be so for an option. Words: it's there, but it can't be picked yet, and this says why
  asks: {
    '1.1': (s) => !s.flag('cloth mended'), '1.2': outside, '1.3': (s) => (s.holds === 'flower' ? true : 'no flower yet. They grow along the way'),
    '2.1': outside, '2.2': (s) => s.flag('puddle'),
  },

  does: {
    '1.1': async (s, o) => { s.act('brim', 'sit'); closer(s, 'candela'); await s.replies(o); await mended(s); s.act('brim', 'stand'); },
    '1.2': async (s, o) => { s.look('brim', 'cave mouth'); if (s.scene()) s.shot({ on: 'brim', to: 'cave mouth', frame: { tall: 2.2, pitch: 0.24, aside: 2.3, up: 0.9 } }); await s.wait(2.1); closer(s, 'candela'); await s.replies(o); s.look('brim', 'candela'); },
    '1.3': async (s, o) => { closer(s, 'candela', 'two'); await s.give('flower'); s.hold_(null); closer(s, 'candela'); await s.replies(o); s.raise('flower by the door'); s.act('candela', 'stand'); },
    '2.1': async (s, o) => { s.act('brim', 'look'); await s.wait(2.4); s.look('brim', 'candela'); await s.replies(o); },
    '2.4': async (s, o) => { s.act('brim', 'sit'); await s.wait(0.4); s.act('candela', 'sit'); await s.replies(o); await s.wait(3.5); s.act('candela', 'stand'); s.act('brim', 'stand'); await s.wait(0.3); },
  },
};

// in a scene the camera comes in on whoever talks. Next to somebody in play it stays where it is
const closer = (s, who, frame = 'close') => { if (s.scene()) s.shot(frame === 'two' ? { on: who, to: 'brim', both: true, frame } : { on: who, to: 'brim', frame }); };
// she sews the corner on again
async function mended(s) {
  s.mend(); if (s.scene()) s.shot({ on: 'candela', to: 'corner', both: true, frame: { tall: 2.1, pitch: 0.32, aside: 0.8, up: 0.55 } });
  await s.wait(3.2); s.raise('cloth mended'); await s.wait(1.6); s.look('candela', 'brim'); s.act('candela', 'stand'); if (s.scene()) s.shot({ on: 'candela', to: 'brim', both: true, frame: 'two' }); await s.wait(0.5);
}
