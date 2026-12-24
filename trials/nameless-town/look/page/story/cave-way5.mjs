// Step 4.5, way 5, down in the deep gallery: six lamps along the fifth word. Brim finds the order alone, leaves a map for Candela, she tries it
// herself and knows more after each run, and the last lamp needs both of them. Behind the passage is Pip. Interactions 26 to 29 of Yoo Sung's
// file. How it's staged is Claude's, the words aren't. The lamps and how she gets about are in gallery.mjs.
import { homes } from './how-far.mjs';
import { ALONE, MANY } from '../gallery.mjs';
const hall = (s) => s.place() === 'gallery', mapped = (s) => s.flag('lamps mapped'), came = (s) => s.flag('candela in the gallery'), together = (s) => s.flag('lamps together'), open = (s) => s.flag('way 5 open'), met = (s) => s.flag('scene: Pip'), gone = (s) => s.flag('pip comes up') || homes(s, 5);
const WORD = { place: 'word', frame: 'word' }, KNOWS = ['candela knows the first lamp', 'candela knows the second lamp'], WRONG = [2, 3];   // KNOWS: what she learns from each run, kept in the save. WRONG: which lamp she takes for the next one

// one run of hers: the lamps she knows, one more that she gets right, and then the wrong one
async function tries(s, option) {
  const knows = KNOWS.filter((k) => s.flag(k)).length; s.bars(true); s.darken(); s.shot({ on: 'candela', frame: 'run' }); await s.wait(0.4);
  for (let i = 0; i <= knows; i++) { await s.go('candela', `lamp ${i}`); await s.lights('candela', i); await s.wait(0.25); }
  const last = WRONG[Math.min(knows, WRONG.length - 1)]; await s.go('candela', `lamp ${last}`); await s.lights('candela', last); await s.wait(1.5);
  s.look('brim', 'candela'); await s.go('candela', 'candela waits'); s.look('candela', 'brim'); s.shot({ on: 'candela', to: 'brim', frame: 'close' }); await s.wait(0.8); if (KNOWS[knows]) s.raise(KNOWS[knows]); await s.replies(option);
}
// she comes down when something lies there for her, and reads it
async function reads(s, what, option) {
  s.bars(true); s.raise(`${what} left`); s.shot({ place: 'note', frame: 'close' }); await s.wait(1.4);
  if (!came(s)) { s.raise('candela in the gallery'); await s.through(() => { s.arrive({ brim: 'brim waits', candela: 'candela reads' }); s.shot({ place: 'candela reads', frame: 'two' }, { cut: true }); }); } else await s.go('candela', 'candela reads');
  s.look('candela', 'note'); s.look('brim', 'candela'); await s.wait(1.6); s.shot({ on: 'candela', to: 'brim', frame: 'close' }); await s.wait(0.7); s.look('candela', 'brim'); await s.replies(option); await s.go('candela', 'candela waits'); s.look('candela', 'brim');
}

export default {
  notice(s) {
    if (!hall(s) || open(s)) return; const { lit, wrong } = s.lamps; if (wrong !== null) s.saw('26.2'); if (lit >= ALONE && !mapped(s)) { s.raise('lamps mapped'); s.saw('26.3'); }
  },

  scenes: [
    { id: 'into the gallery', when: hall, async play(s) { s.raise('scene: into the gallery'); s.bars(true); s.saw('26.1'); await s.wait(0.6); s.shot(WORD); await s.wait(4.2); s.shot(null); await s.wait(0.8); } },
    { id: 'Pip', when: (s) => hall(s) && together(s) && s.lamps.lit >= MANY, async play(s) {
      await s.pick('27.4');
      await Promise.all([s.go('brim', 'brim by Pip'), s.go('candela', 'candela by Pip')]); for (const who of ['brim', 'candela']) s.look(who, 'pip'); s.look('pip', 'brim'); s.act('pip', 'light'); s.shot({ on: 'pip', frame: 'small' }); await s.wait(1.6); s.act('pip', 'glad'); await s.wait(1.4); s.act('pip', 'talk'); await s.line('Pip', 0); s.act('pip', 'stand');
      s.shot({ on: 'candela', to: 'pip', frame: 'close' }); await s.wait(0.9); await s.line('Pip', 1); s.raise('scene: Pip'); s.shot({ on: 'brim', to: 'pip', both: true, frame: 'two' }); await s.wait(0.6); await s.menu([28, 29], { often: 4 });
    } },
  ],

  people: [
    ...[0, 1, 2, 3, 4].map((i) => ({ id: `lamp ${i}`, name: 'Light the lamp', near: 0.75, when: (s) => hall(s) && !open(s) && !s.lamps.is(i) && s.lamps.wrong === null, play: (s) => s.lights('brim', i) })),
    { id: 'note', name: 'For Candela', near: 1, when: (s) => hall(s) && mapped(s) && !together(s) && !open(s), talks: [26] },
    { id: 'candela', name: 'Candela', near: 1.2, when: (s) => hall(s) && came(s) && !open(s), talks: [27] },
    { id: 'pip', name: 'Pip', near: 1.3, when: (s) => hall(s) && met(s) && !gone(s), talks: [28, 29] },
    { id: 'way out', name: 'Back up the passage', near: 0.8, when: hall, async play(s) { const to = await s.choose([{ key: 'bench', text: 'To the bench in the cave' }, { key: 'room', text: 'To the room under the town' }], { title: 'The passage' }); if (to === 'bench') await s.goes('bench'); if (to === 'room') await s.under(); } },
  ],

  hint: (s) => {
    if (!hall(s) || gone(s)) return null; if (open(s)) return met(s) ? 'Pip can come up to the town' : null;
    if (together(s)) return s.lamps.lit === ALONE ? 'The last lamp hangs too high for one. Jump onto her head, and from there up to it' : 'You light one, and she lights the next';
    if (came(s)) return 'Candela would like to try the lamps herself'; if (mapped(s)) return 'The last lamp hangs too high for one alone. By the way in, something can be left for Candela';
    return s.times('26.2') ? 'A lamp lit out of order goes out, and takes the ones before it along. The word is written from the outside in' : 'Six lamps hang along the dark word';
  },

  labels: { '29.1': 'Walk up to the town with Pip', '28.1': 'Go closer' },
  asks: {
    '26.1': () => false, '26.2': () => false, '26.3': () => false, '27.2': (s) => s.times('27.1') > 0, '27.3': (s) => s.times('27.2') > 0, '27.4': () => false,
    '29.1': (s) => !gone(s), '29.2': () => false, '29.3': () => false,
  },

  does: {
    '26.4': (s, o) => reads(s, 'map', o), '26.5': (s, o) => reads(s, 'note', o),
    '27.1': tries, '27.2': tries,
    '27.3': async (s, o) => { s.bars(true); s.shot({ on: 'candela', to: 'brim', frame: 'close' }); s.look('candela', 'brim'); await s.wait(0.8); await s.replies(o); s.darken(); s.raise('lamps together'); },
    '27.4': async (s) => {   // the whole word in light, and then the passage, seen from the floor before it
      s.bars(true); await s.wait(0.5); s.shot(WORD); await s.wait(1); await s.shines(); await s.wait(1.2);
      await s.through(() => { s.arrive({ brim: 'brim before', candela: 'candela before' }); s.shot({ place: 'passage end', frame: 'run' }, { cut: true }); }); await s.wait(1); await s.opens(); await s.wait(1);
    },
    '28.1': async (s, o) => { s.bars(true); s.look('pip', 'brim'); s.act('pip', 'glad'); s.shot({ on: 'pip', frame: 'small' }); await s.wait(1.2); s.act('pip', 'talk'); await s.replies(o); s.act('pip', 'stand'); },
    '28.2': async (s, o) => { s.bars(true); s.look('brim', 'pip lamp'); s.look('pip', 'pip lamp'); s.shot({ place: 'pip lamp', frame: 'small' }); await s.wait(1.8); s.look('pip', 'brim'); s.act('pip', 'talk'); s.shot({ on: 'pip', frame: 'small' }); await s.wait(0.7); await s.replies(o); s.act('pip', 'stand'); s.look('brim', 'pip'); },
    '28.3': async (s, o) => { s.bars(true); s.shot({ on: 'pip', frame: 'small' }); s.act('pip', 'mine'); await s.wait(1.8); s.look('pip', 'brim'); s.act('pip', 'talk'); await s.replies(o); s.act('pip', 'stand'); },
    '29.1': async (s) => { s.bars(true); s.act('pip', 'glad'); s.shot({ on: 'brim', to: 'pip', both: true, frame: 'two' }); await s.wait(1.8); s.raise('pip comes up'); s.keeps(); await s.toTown('the old steps'); },   // what's said up there comes in the town (way5.mjs)
  },
};
