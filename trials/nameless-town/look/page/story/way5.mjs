// Step 4.5, way 5, up in the town: Pip comes up out of the gallery, brings home the fifth stone, and from then on lights a lamp at every door in
// the evening. Interactions 29 and 30 of Yoo Sung's file. The gallery itself is in cave-way5.mjs. How it's staged is Claude's, the words aren't.
import { homes } from './how-far.mjs';
const up = (s) => s.flag('pip comes up'), home = (s) => homes(s, 5), DOORS = ['first', 'second'];   // DOORS: the two that one sees Pip light. The rest come on one by one after them
export default {
  scenes: [
    { id: 'Pip comes up', when: (s) => up(s) && !home(s) && s.place() === 'town', async play(s) {
      s.raise('scene: Pip comes up'); s.bars(true); s.day(0.42); s.black(); s.arrive({ pip: 'pip at the door', brim: "brim at pip's", candela: "candela at pip's" }); s.shot({ place: "pip's house", whole: true, frame: { tall: 7, pitch: 0.42 }, yaw: 0.35 }, { cut: true }); s.raise('pip home'); await s.wait(0.6); s.light(); await s.wait(2.4);
      s.look('pip', 'brim'); s.act('pip', 'glad'); s.shot({ on: 'pip', to: 'brim', frame: 'close' }); await s.wait(1.4); await s.tells('29.1'); await s.pick('29.2'); await s.pick('29.3');
    } },
  ],
  people: [{ id: 'pip', name: 'Pip', near: 1.4, when: home, talks: [30] }],
  hint: (s) => {
    if (!homes(s, 4) || home(s) || s.holds || s.below()) return null; return s.place() === 'under' ? 'The passage goes further down now, to a deep gallery' : s.place() === 'town' && s.far('old steps') < 9 ? 'The passage under the old steps goes further down now' : null;
  },
  labels: { '30.2': 'Talk about Tavi', '30.3': 'Talk about the last lamp' },
  asks: { '30.2': (s) => homes(s, 6), '30.3': (s) => homes(s, 7) },
  does: {
    '29.2': async (s, o) => {
      await s.through(() => { s.arrive({ pip: 'spot punah', brim: 'by the fire', candela: 'by the stones' }); s.raise('stone punah by the fire'); s.shot({ place: 'fire', frame: { tall: 5, pitch: 0.5 } }, { cut: true }); for (const who of ['pip', 'brim', 'candela']) s.look(who, 'stone punah'); }); await s.wait(1.6);
      s.shot({ place: 'stone punah', frame: { tall: 1.8, pitch: 0.42 } }); await s.wait(2); s.look('pip', 'brim'); s.shot({ on: 'pip', to: 'brim', frame: 'close' }); await s.wait(0.9); await s.replies(o);
    },
    '29.3': async (s, o) => {   // two doors from close by, and then all of the town from above
      for (const [i, n] of DOORS.entries()) {
        await s.through(() => { s.arrive({ pip: `pip at the ${n} lamp`, brim: `brim at the ${n} lamp` }); s.shot({ place: `the ${n} lamp`, whole: true, frame: { tall: 4.6, pitch: 0.45 } }, { cut: true }); s.look('brim', 'pip'); }); await s.wait(0.5); s.act('pip', 'light'); await s.wait(1.1); s.doors(i + 1); await s.wait(1.5);
      }
      s.act('pip', 'stand'); s.look('pip', 'brim'); s.shot({ on: 'pip', to: 'brim', frame: 'close' }); await s.wait(0.8); await s.replies(o); s.shot({ place: 'fire', whole: true, frame: { tall: 46, pitch: 0.95 }, yaw: 0.62 }); await s.wait(1.6); await s.doors('all'); s.raise('doors lit'); await s.wait(1.8);
    },
  },
};
