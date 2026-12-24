// Step 4.2, way 2: the gate to the ridge, with the second word running through under it, the lookout, and Oddle, who comes home.
// Interactions 12 to 17 of Yoo Sung's file, and what Candela says in the town after it (42). How it's staged is Claude's, the words aren't.
import { homes, latest } from './how-far.mjs';
const first = (s) => s.flag('stone yavat by the fire'), met = (s) => s.flag('scene: the gate'), hers = (s) => s.flag('kalam: hers'), open = (s) => s.flag('way 2 open'), looked = (s) => s.flag('scene: the lookout'), home = (s) => s.flag('oddle home');
const SPLIT = 1.58, SIDE = -0.45, W = 'kalam', out = (s) => s.place() === 'town', near = (s) => !s.beyond();   // SPLIT: up to where the word is hers, in letters. SIDE: which side the gate is seen from, past the house beside it

// she lays her thread along her half, and it lights up behind her
async function draws(s) {
  s.shot({ place: 'her marks', frame: { tall: 4.4, pitch: 0.72 }, yaw: SIDE }); await s.go('candela', 'draw from', { how: 'run' }); s.act('candela', 'mend'); await s.wait(0.9);
  const light = s.draw(W, 'hers', 0, s.split(W, SPLIT), 4.4); await s.wait(0.6); await s.go('candela', 'draw to'); await light; s.raise('kalam: hers'); s.look('candela', 'gate'); await s.wait(0.7);
}

export default {
  notice(s) {
    if (open(s)) s.lay(W, 'all', 0, 2); if (!met(s) || open(s)) return; if (s.beyond()) s.raise('went under');
    if (hers(s)) { s.lay(W, 'hers', 0, s.split(W, SPLIT)); if (s.beyond()) s.trace(W, s.split(W, SPLIT), 1); }
  },

  scenes: [
    { id: 'the gate', when: (s) => first(s) && !open(s) && out(s) && !s.holds && s.far('gate') < 5.5 && s.is('candela', 'by the gate'), async play(s) {
      s.bars(true); s.shot({ place: 'whole word', whole: true, frame: { tall: 8.6, pitch: 0.62 }, yaw: SIDE }); await s.go('candela', 'by the gate', { how: 'run' }); s.look('brim', 'gate'); s.look('candela', 'gate'); await s.wait(2.2);
      s.shot({ on: 'candela', to: 'gate', frame: { tall: 1.9, pitch: 0.24, aside: 1.35, up: 0.66 } }); await s.wait(0.9); await s.line('the gate', 0); s.look('candela', 'brim'); s.look('brim', 'candela'); s.shot({ on: 'candela', to: 'brim', frame: 'close' }); await s.wait(0.9); await s.line('the gate', 1); s.raise('scene: the gate'); await s.menu([12], { often: 3 });
    } },
    // Brim is through before she has begun: then she does it now
    { id: 'her half', when: (s) => met(s) && !open(s) && !hers(s) && s.beyond(), async play(s) { s.raise('scene: her half'); s.bars(true); await draws(s); s.look('brim', 'far marks'); s.shot({ place: 'far marks', frame: { tall: 5, pitch: 0.72 }, yaw: SIDE }); await s.wait(1.6); } },
    { id: 'not yet', when: (s) => met(s) && !open(s) && s.flag('went under') && !s.beyond() && !s.traced(W) && s.far('candela') < 6, async play(s) { s.raise('scene: not yet'); s.look('candela', 'brim'); s.look('brim', 'candela'); await s.wait(0.4); await s.pick('13.2'); } },
    { id: 'the gate opens', when: (s) => met(s) && !open(s) && hers(s) && s.traced(W), async play(s) {
      s.raise('scene: the gate opens'); s.bars(true); s.look('brim', 'bar'); s.look('candela', 'bar'); s.shot({ place: 'whole word', whole: true, frame: { tall: 8, pitch: 0.75 }, yaw: SIDE }); await s.wait(2.2);
      s.shot({ place: 'bar', whole: true, frame: { tall: 6.6, pitch: 0.36 }, yaw: SIDE }); await s.wait(1.1); await s.lift(); await s.wait(0.6); s.shot({ on: 'candela', to: 'brim', frame: 'close' }); await s.wait(0.8); await s.pick('12.4');
    } },
    { id: 'the lookout', when: (s) => open(s) && s.far('lookout') < 4.2, async play(s) {
      s.bars(true); s.shot({ place: 'lookout', whole: true, frame: { tall: 6, pitch: 0.42 }, yaw: 0.5 }); await Promise.all([s.go('brim', 'brim looks'), s.go('candela', 'candela looks', { how: 'run' })]); s.act('oddle', 'sit'); s.look('candela', 'oddle'); s.look('brim', 'oddle'); await s.wait(1);
      s.shot({ on: 'oddle', to: 'brim', frame: { tall: 1.9, pitch: 0.24, aside: -0.5, up: 0.5 } }); await s.wait(1); await s.pick('15.1'); s.raise('scene: the lookout'); await s.go('oddle', 'oddle stands'); s.look('oddle', 'brim'); s.act('oddle', 'greet'); s.shot({ on: 'oddle', to: 'brim', frame: { tall: 1.75, pitch: 0.2, aside: -0.5, up: 0.66 } }); await s.wait(1.4); await s.line('the lookout', 0);
      s.look('oddle', 'below'); s.look('candela', 'below'); s.look('brim', 'below'); s.act('oddle', 'watch'); wide(s); s.map({}); await s.wait(4.2); await s.line('the lookout', 1); s.map({ curve: true, lit: true }); await s.wait(4.4);
      await s.line('the lookout', 2); s.map(null); s.shot({ on: 'candela', to: 'oddle', both: true, frame: 'two' }); s.look('candela', 'oddle'); s.look('oddle', 'candela'); await s.wait(1.2); await s.menu([14, 15], { often: 4 });
    } },
  ],

  where: { candela: (s) => {
    if (!first(s) || home(s) || s.place() === 'room') return null; if (!open(s)) return !s.holds && (s.far('gate') < 13 || (s.is('candela', 'by the gate') && s.far('gate') < 20)) ? 'by the gate' : null;
    return s.on('ridge') || s.far('gate') < 9 ? 'with brim' : null;
  } },

  people: [
    { id: 'gate', name: 'The gate', near: 1.7, when: (s) => met(s) && !open(s) && !s.beyond() && !s.holds, talks: [12] },
    { id: 'oddle', name: 'Oddle', near: 1.5, when: (s) => looked(s) && !home(s), talks: [14, 15, 16] },
    { id: 'oddle', name: 'Oddle', near: 1.35, when: home, talks: [17] },
  ],

  hint: (s) => {
    if (s.on('ridge') && open(s) && !home(s)) return looked(s) ? 'You can walk Oddle to the tall house now. Talk to Oddle again' : 'The way goes on up, to the lookout'; if (!first(s) || open(s) || s.far('gate') > 9) return null;
    return s.beyond() && hers(s) ? 'Run along the marks. The light comes with you' : null;
  },

  labels: { '17.2': 'Talk about Thatch', '17.3': 'Talk about Pip', '17.4': 'Talk about Tavi', '17.5': 'Talk about everyone', ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((i) => [`42.${i}`, 'Talk about the town'])) },
  asks: {
    '12.1': near, '12.2': near, '12.3': near, '12.4': () => false, '13.1': (s) => met(s) && !open(s) && !hers(s), '13.2': () => false, '16.1': (s) => looked(s) && !home(s), '16.2': () => false,
    '17.2': (s) => homes(s, 3), '17.3': (s) => homes(s, 5), '17.4': (s) => homes(s, 6), '17.5': (s) => homes(s, 7), ...Object.fromEntries([2, 3, 4, 5, 6, 7].map((n, i) => [`42.${i + 1}`, (s) => latest(s) === n])),
  },

  does: {
    '12.1': async (s, o) => { if (s.scene()) s.shot(GATE); await s.go('brim', 'gate front'); s.act('brim', 'strike', { secs: 0.5 }); await s.wait(1.1); s.look('candela', 'gate'); await s.replies(o); },
    '12.2': async (s, o) => { s.bars(true); s.shot(GATE); await s.go('brim', 'gate front'); s.look('brim', 'far marks'); s.shot({ place: 'far marks', frame: { tall: 4.6, pitch: 0.6 }, yaw: SIDE }); await s.wait(2.8); s.look('candela', 'far marks'); s.shot({ on: 'candela', to: 'gate', frame: 'close' }); await s.wait(0.8); await s.replies(o); },
    '12.3': async (s) => { s.bars(true); s.look('candela', 'gate'); s.shot(GATE); await s.under('under it'); s.raise('went under'); await s.wait(0.4); },
    '13.1': async (s, o) => { s.bars(true); s.shot({ on: 'candela', to: 'brim', frame: 'close' }); await s.wait(0.6); await s.replies(o); await draws(s); },
    '14.1': async (s, o) => { s.bars(true); await s.go('brim', 'brim looks'); s.look('brim', 'below'); s.look('oddle', 'below'); s.act('oddle', 'watch'); wide(s); s.map({ curve: false }); await s.wait(2.6); await s.replies(o); await s.wait(2.4); back(s); },
    '14.2': async (s, o) => { s.bars(true); s.look('oddle', 'below'); s.look('brim', 'below'); wide(s); s.map({ lights: [3, 4, 6, 7], curve: false, lit: false }); await s.wait(3.2); await s.replies(o); await s.wait(0.6); back(s); },
    '14.3': async (s, o) => { s.bars(true); s.heaven(true); s.shot({ place: 'the still star', frame: { tall: 8.4, pitch: 0.16 }, yaw: 0 }); s.look('brim', 'the still star'); await s.wait(4.6); await s.replies(o); await s.wait(1.4); s.heaven(false); back(s); },
    '15.1': async (s, o) => { s.act('oddle', 'sit'); await s.wait(0.6); await s.replies(o); },
    '15.2': async (s, o) => { s.bars(true); s.look('brim', 'below'); await s.wait(1); s.look('oddle', 'below'); s.shot({ on: 'oddle', to: 'brim', frame: 'close' }); await s.wait(0.9); await s.replies(o); s.look('oddle', 'brim'); },

    // coming home: they set off together, it's dark for a moment, and they're at the door
    '16.1': async (s, o) => {
      s.bars(true); s.shot({ on: 'oddle', to: 'brim', both: true, frame: 'two' }); s.act('oddle', 'greet'); await s.wait(2.2);
      await s.through(() => { s.arrive({ oddle: 'oddle at the door', brim: "brim at oddle's", candela: "candela at oddle's" }); s.shot({ place: "oddle's house", frame: { tall: 7, pitch: 0.42 }, yaw: 0.35 }, { cut: true }); }); await s.wait(1.4);
      s.raise('oddle home'); await s.wait(2); s.look('oddle', 'brim'); s.shot({ on: 'oddle', to: 'brim', frame: 'close' }); await s.wait(1); await s.replies(o); await s.pick('16.2');
    },
    '16.2': async (s, o) => {
      await s.through(() => { s.arrive({ oddle: 'spot kalam', brim: 'by the fire', candela: 'by the stones' }); s.raise('stone kalam by the fire'); s.shot({ place: 'fire', frame: { tall: 5, pitch: 0.5 } }, { cut: true }); s.look('oddle', 'stone kalam'); s.look('brim', 'stone kalam'); s.look('candela', 'stone kalam'); }); await s.wait(1.6);
      s.shot({ place: 'stone kalam', frame: { tall: 1.8, pitch: 0.42 } }); await s.wait(2); s.look('oddle', 'brim'); s.shot({ on: 'oddle', to: 'brim', frame: 'close' }); await s.wait(0.9); await s.replies(o);
    },
  },
};
const GATE = { place: 'gate', whole: true, frame: { tall: 4.6, pitch: 0.5 }, yaw: SIDE };
const wide = (s) => s.shot({ place: 'all ways', frame: { tall: 128, pitch: 0.8 }, yaw: 0.2 });
const back = (s) => { s.map(null); s.look('oddle', 'brim'); s.look('brim', 'oddle'); s.act('oddle', 'stand'); s.shot({ on: 'oddle', to: 'brim', frame: 'close' }); };
