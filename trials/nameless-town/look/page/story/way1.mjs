// Step 4.1, way 1: the slab over the shortcut, the first mark under it, and the stone with the first word. Interactions 9, 10 and 11 of
// Yoo Sung's file, and the first of 40. The stone lies in the cave, so its first half is in the cave's own part (cave-way1.mjs).
const met = (s) => s.flag('cloth mended'), open = (s) => s.flag('scene: the slab opens'), found = (s) => s.flag('stone yavat found'), home = (s) => s.flag('stone yavat by the fire');
export const stones = (s) => ['yavat', 'kalam', 'tavat', 'madhavi', 'punah', 'agacchati'].filter((w) => s.flag(`stone ${w} by the fire`)).length;   // how many words are home

export default {
  scenes: [
    { id: 'the slab', when: (s) => met(s) && s.way('climbed') && !s.way('shortcut') && s.place() === 'town' && !s.holds && s.far('slab') < 6 && s.is('candela', 'by the slab'), async play(s) {
      s.bars(true); s.shot({ place: 'by the slab', frame: { tall: 2.8, pitch: 0.62 }, yaw: 0.3 }); s.look('candela', 'slab'); s.look('brim', 'candela'); await s.wait(0.9); await s.line('the slab', 0); s.raise('scene: the slab');
    } },
    { id: 'the slab opens', when: (s) => met(s) && s.way('shortcut') && s.place() === 'town' && !s.holds && s.far('slab') < 5.5, async play(s) {
      s.bars(true); s.shot({ place: 'slab', frame: { tall: 6.4, pitch: 0.55 }, yaw: 0.3 }); await Promise.all([s.go('candela', 'by the slab', { how: 'run' }), s.go('brim', 'at the edge')]); s.look('candela', 'slab'); await s.wait(0.6);
      s.shot({ on: 'candela', to: 'slab', frame: 'close' }); await s.wait(0.9); await s.pick('9.1'); s.raise('scene: the slab opens'); await s.menu([9], { often: 2 });
    } },
  ],

  // where somebody waits, or comes along to, when nothing else is going on
  where: { candela: (s) => {
    if (met(s) && !open(s) && s.way('climbed') && (s.far('slab') < 13 || s.is('candela', 'by the slab') && s.far('slab') < 20)) return 'by the slab';
    if (open(s) && !home(s)) return found(s) ? 'by the fire' : 'by the slab'; return null;
  } },

  people: [
    { id: 'slab', name: 'Strike the slab', near: 4.3, when: (s) => met(s) && s.way('climbed') && !s.way('shortcut') && !s.holds, play: (s) => s.strike() },
    { id: 'slab', name: 'The hole', near: 3.6, when: (s) => open(s) && s.place() === 'town' && !s.holds, talks: [9] },
    { id: 'fire', name: 'Set the stone by the fire', near: 4.2, when: (s) => s.holds === 'stone yavat', play: (s) => s.pick('10.2') },
    { id: 'stones', name: 'The name stones', near: 1.5, when: (s) => stones(s) > 0 && !s.holds, play: (s) => s.pick(`40.${s.flag('name in the square') ? 7 : stones(s)}`) },
  ],

  labels: { '11.1': 'Talk about the road' },
  asks: { '9.1': () => false, '11.1': (s) => stones(s) === 1 && !s.flag('scene: the gate') },

  does: {
    '9.2': async (s, o) => {
      s.raise('mark seen'); s.bars(true); await s.go('brim', 'at the edge'); s.look('brim', 'mark'); s.look('candela', 'mark'); s.shot({ place: 'mark', frame: { tall: 2.1, pitch: 0.5 }, yaw: 0 }); await s.wait(2.6);
      s.shot({ on: 'candela', to: 'brim', frame: 'close' }); await s.wait(0.7); await s.replies(o); s.look('candela', 'brim');
    },
    '9.3': async (s) => { s.bars(true); s.look('candela', 'brim'); await s.go('brim', 'at the edge'); s.fall(); await s.wait(3); },   // what she calls after it is said down there
    '10.2': async (s, o) => {
      s.bars(true); s.shot({ place: 'fire', frame: { tall: 4.6, pitch: 0.5 } }); await Promise.all([s.go('brim', 'spot yavat'), s.go('candela', 'by the fire', { how: 'run' })]); s.look('candela', 'stone yavat');
      await s.put('stone yavat'); s.shot({ place: 'stone yavat', frame: { tall: 1.7, pitch: 0.42 } }); await s.wait(2); s.look('brim', 'candela'); s.look('candela', 'stone yavat'); s.shot({ on: 'candela', to: 'brim', frame: 'close' }); await s.wait(0.7); await s.replies(o);
    },
    ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((n) => [`40.${n}`, async (s, o) => {   // what she says about the stones. She comes over for it
      s.look('brim', 'stones'); const near = s.far('candela') < 9; if (near) { await s.go('candela', 'by the stones'); s.look('candela', 'stones'); } await s.wait(0.5); if (near) await s.replies(o);
    }])),
  },
};
