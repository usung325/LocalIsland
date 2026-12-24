// Step 4.6, way 6: the bridge with a gap, Candela's line across it, the word that's half on one post and half on the other, the gate, and
// Tavi, who kept the far side. Interactions 31 to 34 of Yoo Sung's file. How it's staged is Claude's, the words aren't.
import { homes } from './how-far.mjs';
const before = (s) => homes(s, 5), thrown = (s) => s.flag('line thrown'), tied = (s) => s.flag('line tied'), whole = (s) => s.flag('bridge whole'), open = (s) => s.flag('way 6 open'), met = (s) => s.flag('scene: Tavi'), home = (s) => homes(s, 6), here = (s) => s.place() === 'town' && s.below();
const FULL = 'Brim has its hands full';
const GAP = { place: 'the gap', whole: true, frame: { tall: 11, pitch: 0.82 }, yaw: 0.12 }, OVER = { place: 'the gap', whole: true, frame: { tall: 8.8, pitch: 0.55 }, yaw: 0.4 }, GATE = { place: 'far gate', whole: true, frame: { tall: 5, pitch: 0.42 }, yaw: 0.3 }, STAIR = { place: 'the stair', whole: true, frame: { tall: 9, pitch: 0.6 }, yaw: 0.35 };
const both = { on: 'tavi', to: 'brim', both: true, frame: 'two' };

const wrong = (at) => async (s) => { await s.go('brim', at.stand); s.look('brim', at.place); await s.knots(at.place); await s.pick('31.6'); };

export default {
  scenes: [
    { id: 'the bridge', when: (s) => before(s) && here(s) && !whole(s) && !s.across() && s.far('near post') < 7, async play(s) {
      s.bars(true); s.shot(GAP); await Promise.all([s.go('brim', 'brim at the gap'), s.go('candela', 'candela by the post', { how: 'run' })]); s.look('candela', 'near post'); s.look('brim', 'the gap'); await s.wait(1.4);
      s.shot({ on: 'candela', to: 'brim', frame: 'close' }); s.look('candela', 'brim'); s.look('brim', 'candela'); await s.wait(0.9); await s.line('the bridge', 0); s.raise('scene: the bridge');
    } },
    { id: 'Tavi', when: (s) => open(s) && here(s) && s.far('tavi') < 4.5, async play(s) {
      s.bars(true); s.day(0.42); s.look('tavi', 'brim'); s.shot(both); await Promise.all([s.go('brim', 'brim meets tavi'), s.go('candela', 'candela meets tavi', { how: 'run' })]); s.look('brim', 'tavi'); s.look('candela', 'tavi'); s.look('tavi', 'brim'); s.act('tavi', 'bow', { secs: 1.6 }); await s.wait(1.7);
      s.shot({ on: 'tavi', to: 'brim', frame: 'close' }); s.act('tavi', 'talk'); await s.wait(0.7); await s.line('Tavi', 0); s.act('tavi', 'look'); await s.wait(0.6);
      await s.through(() => { s.raise('scene: Tavi'); s.arrive({ tavi: 'tavi at the stair', brim: 'brim at the stair', candela: 'candela at the stair' }); for (const who of ['tavi', 'brim', 'candela']) s.look(who, 'down the stair'); s.shot(STAIR, { cut: true }); }); await s.wait(1.8); await s.line('Tavi', 1); await s.wait(0.6);
      s.look('tavi', 'brim'); s.shot(both); await s.wait(0.8);
    } },
  ],

  // she comes along to the near post and stays there until the bridge is whole. After that she walks along
  where: { candela: (s) => {
    if (!before(s) || home(s) || s.place() !== 'town') return null; if (whole(s)) return here(s) ? 'with brim' : null;
    return s.across() ? 'candela by the post' : here(s) && s.far('near post') < 16 ? (s.far('near post') < 8 ? 'candela by the post' : 'with brim') : null;
  } },

  people: [
    { id: 'near post', name: 'The broken bridge', near: 2.9, when: (s) => before(s) && here(s) && s.flag('scene: the bridge') && !whole(s) && !s.across(), talks: [31] },
    { id: 'far post', name: 'Tie the line here', near: 1.35, when: (s) => s.hauls(), play: (s) => s.pick('31.4') },
    { id: 'far rim', name: 'Tie the line here', near: 1.1, when: (s) => s.hauls(), play: wrong({ place: 'far rim', stand: 'at the far rim' }) },
    { id: 'gate post', name: 'Tie the line here', near: 1.2, when: (s) => s.hauls(), play: wrong({ place: 'gate post', stand: 'at the gate post' }) },
    { id: 'far post', name: 'Draw the ends around the posts', near: 1.8, when: (s) => tied(s) && !whole(s) && s.across(), play: (s) => s.pick('31.5') },
    { id: 'far gate', name: 'Slip under the gate and open it', near: 1.7, when: (s) => whole(s) && !open(s) && s.across() && here(s), play: (s) => s.pick('32.1') },
    { id: 'clasp', name: 'Pick up the clasp', near: 0.95, when: (s) => met(s) && here(s) && !s.flag('clasp found') && !s.holds, play: (s) => s.pick('32.2') },
    { id: 'tavi', name: 'Tavi', near: 1.6, when: (s) => met(s) && !home(s), talks: [32, 33] },
    { id: 'tavi', name: 'Tavi', near: 1.4, when: home, talks: [34] },
  ],

  hint: (s) => {
    if (s.holds === 'clasp') return 'Tavi might know whose the clasp is'; if (!before(s) || home(s) || s.place() !== 'town') return null; if (s.hauls()) return 'Brim holds the end of the line. Enter ties it to what Brim stands next to';
    if (!s.below()) return s.far('row') < 7 && !met(s) ? 'The bridge lies at the far end of the hollow, past the garden' : null; if (!whole(s)) return tied(s) && s.across() ? 'Both ends are tied. By the post Brim can draw the line around it, as its half of the word goes' : !s.flag('scene: the bridge') ? 'The path goes on to the bridge, at the edge of the hollow' : null;
    if (!open(s)) return s.across() ? 'The gate is barred from the far side. Brim fits under it' : 'The bridge is whole. Beyond it there is a gate'; if (s.flag('clasp back')) return 'You can walk Tavi back across the bridge now. Talk to Tavi again'; return met(s) && !s.flag('clasp found') ? (s.holds ? 'Something small lies at the top of the stair, but Brim has its hands full' : 'Something small lies at the top of the stair') : null;
  },

  labels: { '34.2': 'Talk about the road' },
  asks: {
    '31.1': (s) => !tied(s), '31.2': (s) => !thrown(s), '31.3': (s) => (!thrown(s) || tied(s) ? false : s.holds ? FULL : true), '31.4': () => false, '31.5': (s) => tied(s) && !whole(s), '31.6': () => false,
    '32.1': () => false, '32.2': () => false, '32.4': (s) => s.holds === 'clasp', '33.1': (s) => (home(s) ? false : s.flag('clasp back') ? true : 'first there is something at the top of the stair'), '33.2': () => false, '34.2': (s) => homes(s, 7),
  },

  does: {
    '31.1': async (s, o) => { s.bars(true); s.look('brim', 'far gate'); s.look('candela', 'far gate'); s.shot({ place: 'far gate', whole: true, frame: { tall: 6.4, pitch: 0.36 }, yaw: 2.6 }); await s.wait(2.6); s.shot({ on: 'candela', to: 'far gate', frame: 'close' }); await s.wait(0.9); await s.replies(o); s.look('candela', 'brim'); },
    '31.2': async (s) => { s.bars(true); s.shot(OVER); await s.go('candela', 'candela throws', { how: 'run' }); s.look('candela', 'the gap'); s.look('brim', 'the gap'); await s.wait(0.4); s.act('candela', 'take'); await s.throws(); s.raise('line thrown'); await s.wait(1); await s.go('candela', 'candela by the post'); await s.wait(0.6); },
    '31.3': async (s) => { s.bars(true); s.shot(OVER); await s.go('brim', 'before the line'); s.look('candela', 'brim'); await s.crosses(); await s.wait(0.5); s.look('brim', 'candela'); await s.wait(0.7); },
    '31.4': async (s, o) => { s.bars(true); s.shot({ place: 'far post', whole: true, frame: { tall: 3.6, pitch: 0.6 }, yaw: 0.25 }); await s.go('brim', 'at the far post'); s.look('brim', 'far post'); await s.ties(); s.raise('line tied'); await s.wait(1.2); s.look('tavi', 'brim'); s.act('tavi', 'talk'); s.look('brim', 'tavi'); s.shot({ on: 'tavi', to: 'brim', frame: { tall: 2.6, pitch: 0.24, aside: 0.5, up: 0.7 } }); await s.wait(1); await s.replies(o); s.act('tavi', 'stand'); s.shot(GAP); await s.wait(1.6); },
    '31.5': async (s) => {
      s.bars(true); s.shot(GAP); await Promise.all([s.go('brim', 'at the far post'), s.go('candela', 'candela by the post', { how: 'run' })]); s.look('brim', 'far post'); s.look('candela', 'near post'); s.act('candela', 'mend'); s.act('brim', 'mend'); await s.wait(0.5); await s.bends(5); s.act('candela', 'stand'); s.act('brim', 'stand'); s.look('candela', 'the gap'); s.look('brim', 'the gap');
      await s.wait(1.6); await s.closes(); await s.wait(1.4); s.look('brim', 'far gate'); s.shot(GATE); await s.wait(1.8);
    },
    '31.6': async (s, o) => { s.bars(true); s.shot({ on: 'candela', to: 'brim', frame: 'close' }); s.look('candela', 'brim'); await s.wait(0.9); await s.replies(o); },
    '32.1': async (s) => { s.bars(true); s.shot(GATE); await s.slips(); await s.wait(0.3); s.look('brim', 'far gate'); await s.wait(0.4); await s.opensGate(); await s.wait(0.6); },
    '32.2': async (s, o) => { s.bars(true); s.shot({ place: 'clasp', whole: true, frame: { tall: 2.2, pitch: 0.6 }, yaw: 0.35 }); await s.go('brim', 'by the clasp'); s.look('brim', 'clasp'); await s.wait(0.6); await s.gets('clasp'); s.raise('clasp found'); await s.wait(0.8); s.look('brim', 'candela'); s.look('candela', 'brim'); s.shot({ on: 'candela', to: 'brim', frame: 'close' }); await s.wait(0.9); await s.replies(o); },
    '32.3': async (s, o) => { s.bars(true); s.look('brim', 'down the stair'); s.look('tavi', 'down the stair'); s.shot(STAIR); await s.wait(3); s.look('tavi', 'brim'); s.shot({ on: 'tavi', to: 'brim', frame: 'close' }); s.act('tavi', 'think'); await s.wait(0.9); await s.replies(o); s.act('tavi', 'stand'); },
    '32.4': async (s, o) => { s.bars(true); s.shot(both); s.look('brim', 'tavi'); await s.wait(0.5); s.act('brim', 'give', { secs: 1 }); await s.wait(0.6); s.hold_(null); s.raise('clasp back'); await s.wait(0.6); s.act('tavi', 'bow', { secs: 1.5 }); s.shot({ on: 'tavi', to: 'brim', frame: 'close' }); await s.wait(0.9); await s.replies(o); },

    '33.1': async (s, o) => {
      s.bars(true); s.look('tavi', 'brim'); s.shot(both); await s.wait(0.8);
      await s.through(() => { s.arrive({ tavi: 'tavi on the bridge', brim: 'brim on the bridge', candela: 'candela on the bridge' }); s.shot({ ...GAP, frame: { tall: 7, pitch: 0.6 } }, { cut: true }); }); await Promise.all([s.go('tavi', 'tavi over the bridge'), s.go('brim', 'brim over the bridge'), s.go('candela', 'candela over the bridge')]); await s.wait(0.4);
      await s.through(() => { s.arrive({ tavi: 'tavi at the door', brim: "brim at tavi's", candela: "candela at tavi's" }); s.shot({ place: "tavi's house", whole: true, frame: { tall: 7, pitch: 0.42 }, yaw: 0.35 }, { cut: true }); }); await s.wait(1.4);
      s.raise('tavi home'); await s.wait(2); s.look('tavi', 'brim'); s.shot({ on: 'tavi', to: 'brim', frame: 'close' }); await s.wait(1); await s.replies(o); await s.pick('33.2');
    },
    '33.2': async (s, o) => {
      await s.through(() => { s.arrive({ tavi: 'spot agacchati', brim: 'by the fire', candela: 'by the stones' }); s.raise('stone agacchati by the fire'); s.shot({ place: 'fire', frame: { tall: 5, pitch: 0.5 } }, { cut: true }); for (const who of ['tavi', 'brim', 'candela']) s.look(who, 'stone agacchati'); }); await s.wait(1.6);
      s.shot({ place: 'stone agacchati', frame: { tall: 1.8, pitch: 0.42 } }); await s.wait(2); s.look('tavi', 'brim'); s.shot({ on: 'tavi', to: 'brim', frame: 'close' }); await s.wait(0.9); await s.replies(o);
    },
  },
};
