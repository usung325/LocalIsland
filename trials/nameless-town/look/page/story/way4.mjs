// Step 4.4, way 4: the old steps behind Candela's house, the room under the town, Umbel, who only comes when Lilt's chime rings, and the
// fourth word, which Brim finishes on foot. Interactions 22 to 25 of Yoo Sung's file. How it's staged is Claude's, the words aren't.
import { homes } from './how-far.mjs';
const W = 'madhavi', C = 'calling Umbel', UNTIL = 0.6;   // UNTIL: how far Umbel's light goes. It's the piece's lit_until (models/assets/way4.cjs)
const before = (s) => homes(s, 3), found = (s) => s.flag('old steps found'), below = (s) => s.place() === 'under', called = (s) => s.flag('umbel called'), left = (s) => s.flag('umbel left'), lit = (s) => s.flag('madhavi: his'), open = (s) => s.flag('way 4 open'), taken = (s) => s.flag('stone madhavi found'), home = (s) => homes(s, 4);
const ROOM = { place: 'the room', whole: true, frame: { tall: 6.6, pitch: 0.7 }, yaw: 0.16 }, GROOVE = { place: 'groove', whole: true, frame: { tall: 5, pitch: 0.95 }, yaw: 0.05 }, SIDE = 0.35;

// the chime. Somebody has to ring it, so Lilt has to be there
const rings = async (s) => { await s.go('lilt', 'lilt rings'); s.look('lilt', 'mushrooms'); s.act('lilt', 'sing', { secs: 2.4 }); await s.wait(0.3); s.ring(); await s.wait(2); };

export default {
  notice(s) { if (open(s)) s.lay(W, 'all', 0, 2); else if (lit(s)) { s.lay(W, 'umbel', 0, UNTIL); if (below(s)) s.trace(W, UNTIL, 1); } },

  scenes: [
    { id: C, when: (s) => below(s) && !called(s) && s.along('lilt') && !s.holds && s.far('mushrooms') < 5.5, async play(s) {
      s.bars(true); s.shot(ROOM); await Promise.all([s.go('brim', 'brim watches'), s.go('candela', 'candela below', { how: 'run' }), s.go('lilt', 'lilt below', { how: 'run' })]); for (const who of ['brim', 'candela', 'lilt']) s.look(who, 'mushrooms');
      s.shot({ on: 'lilt', to: 'mushrooms', frame: 'close' }); await s.wait(1); await s.line(C, 0); s.shot({ place: 'mushrooms', whole: true, frame: { tall: 3.4, pitch: 0.42 }, yaw: SIDE }); await rings(s);
      s.raise('umbel called'); await s.wait(3.6); s.look('umbel', 'brim'); s.shot({ on: 'umbel', to: 'brim', frame: 'close' }); s.act('umbel', 'speak'); await s.wait(1); await s.pick('22.2');
      await s.menu([24], { often: 2, leave: false }); if (!s.times('24.2')) await s.line(C, 2);
      await s.pick('23.2'); s.shot({ on: 'umbel', to: 'brim', frame: 'close' }); s.look('umbel', 'brim'); s.act('umbel', 'speak'); await s.wait(1); await s.line(C, 3); await s.line(C, 4); s.act('umbel', 'stand');
      s.look('candela', 'umbel'); s.shot({ on: 'candela', to: 'umbel', frame: 'close' }); await s.wait(0.8); await s.line(C, 5);
    } },
    { id: 'the stone sinks', when: (s) => below(s) && lit(s) && !open(s) && s.traced(W), async play(s) { s.raise('scene: the stone sinks'); await s.pick('23.3'); if (!left(s)) await s.pick('24.3'); } },
  ],

  // she comes along to the steps and down them. While Umbel is there, Lilt stays too
  where: { candela: (s) => {
    if (below(s)) return 'with brim'; if (!before(s) || home(s) || s.place() === 'room' || s.below()) return null; if (s.holds === 'stone madhavi') return 'with brim';
    return s.far('old steps') < 8 ? 'with brim' : null;
  } },

  people: [
    { id: 'old steps', name: 'Clear the grass away', near: 3.1, when: (s) => before(s) && !found(s) && !s.holds && s.place() === 'town', async play(s) {
      s.bars(true); s.shot({ place: 'old steps', whole: true, frame: { tall: 5, pitch: 0.6 }, yaw: 1.1 }); await s.go('brim', 'before the steps'); s.look('brim', 'old steps'); for (let i = 0; i < 2; i++) { s.act('brim', 'strike', { secs: 0.5 }); await s.wait(0.7); }
      s.dug(); s.raise('old steps found'); await s.wait(2.4);
    } },
    { id: 'old steps', name: 'Down the old steps', near: 3.1, when: (s) => found(s) && s.place() === 'town' && !s.below(), play: (s) => s.goes('down') },
    { id: 'way up', name: 'Up the old steps', near: 1.1, when: (s) => below(s) && s.holds !== 'stone madhavi', play: (s) => s.goes('up') },
    { id: 'way up', name: 'Carry it up the old steps', near: 1.1, when: (s) => below(s) && s.holds === 'stone madhavi', play: (s) => s.pick('25.1') },
    { id: 'mushrooms', name: 'The small mushrooms', near: 1.75, when: (s) => below(s) && (!called(s) || left(s)), talks: [22] },
    { id: 'groove', name: 'The stone with the empty groove', near: 2.5, when: (s) => below(s) && !lit(s), talks: [23] },
    { id: 'umbel', name: 'Umbel', near: 1.6, when: (s) => below(s) && lit(s) && !left(s), talks: [24] },
    { id: 'stone madhavi below', name: 'Pick up the stone', near: 1, when: (s) => below(s) && open(s) && !taken(s) && !s.holds, play: async (s) => { await s.gets('stone madhavi'); s.raise('stone madhavi found'); } },
    { id: 'passage', name: 'Into the passage', near: 1, when: (s) => below(s) && open(s), async play(s) { const to = await s.choose([{ key: 'hollow', text: 'To the hollow' }, { key: 'bench', text: 'To the bench in the cave' }, ...(home(s) ? [{ key: 'gallery', text: 'Down to the deep gallery' }] : [])], { title: 'The passage' }); if (to === 'gallery') await s.toCave('gallery'); if (to === 'hollow') await s.goes('hollow'); if (to === 'bench') await s.toCave(); } },
    { id: 'tunnel end', name: 'Into the passage', near: 1.5, when: (s) => open(s) && s.below(), play: (s) => s.goes('tunnel') },
    { id: 'fire', name: 'Set the stone by the fire', near: 4.2, when: (s) => s.holds === 'stone madhavi' && s.place() === 'town' && !s.below(), play: (s) => s.pick('25.2') },
  ],

  hint: (s) => {
    if (below(s)) return lit(s) && !open(s) ? 'Run along the groove from where the light stops. It comes with you' : !called(s) && s.far('mushrooms') < 5 ? 'Somebody sleeps here. Lilt has a chime that might wake them, if he walks along with you' : null;
    return before(s) && !found(s) && s.place() === 'town' && !s.below() ? s.far('old steps') < 9 && 'Something lies under the grass here' : null;
  },

  labels: { '22.2': "Ring Lilt's chime", '24.1': 'Point at the groove, to ask the name' },
  asks: {
    '22.1': (s) => !called(s), '22.2': (s) => (called(s) ? false : s.along('lilt') ? true : 'only with Lilt. He walks along if you ask him'), '22.3': (s) => left(s) && s.along('lilt'),
    '23.1': (s) => !lit(s), '23.2': () => false, '23.3': () => false, '23.4': (s) => !lit(s), '24.3': (s) => lit(s),
  },

  does: {
    '22.1': async (s) => { s.look('brim', 'mushrooms'); await s.wait(2.4); },
    '22.2': async (s, o) => { await s.replies(o); },
    '22.3': async (s, o) => { s.look('brim', 'mushrooms'); await rings(s); await s.wait(1.6); s.look('lilt', 'brim'); await s.replies(o); },
    '23.1': async (s) => { s.bars(true); s.look('brim', 'groove'); s.shot(GROOVE); await s.wait(3.4); },
    '23.2': async (s) => { s.shot(GROOVE); for (const who of ['brim', 'candela', 'lilt']) s.look(who, 'groove'); await s.wait(0.7); await s.traces(6.5); s.raise('madhavi: his'); await s.wait(0.9); await s.go('umbel', 'umbel sits'); },
    '23.3': async (s, o) => { s.bars(true); for (const who of ['brim', 'candela', 'umbel']) s.look(who, 'stone_'); s.shot(GROOVE); await s.wait(2.4); s.shot({ place: 'stone_', whole: true, frame: { tall: 4.6, pitch: 0.4 }, yaw: 0.12 }); await s.wait(0.8); await s.sinks(); await s.wait(0.5); s.look('candela', 'brim'); s.look('brim', 'candela'); s.shot({ on: 'candela', to: 'brim', frame: 'close' }); await s.wait(0.9); await s.replies(o); },
    '23.4': async (s, o) => { s.bars(true); s.shot(GROOVE); await s.go('brim', 'groove edge'); await s.go('brim', 'in the groove'); await s.wait(0.8); s.look('candela', 'brim'); s.shot({ on: 'candela', to: 'brim', frame: 'close' }); await s.wait(0.8); await s.replies(o); },
    '24.1': async (s, o) => { s.look('brim', 'groove'); s.look('umbel', 'groove'); await s.wait(1.2); s.look('umbel', 'brim'); s.act('umbel', 'speak'); await s.replies(o); s.look('brim', 'umbel'); },
    '24.2': async (s, o) => { s.act('umbel', 'speak'); await s.wait(0.5); await s.replies(o); },
    '24.3': async (s, o) => { s.bars(true); for (const who of ['brim', 'candela']) s.look(who, 'umbel'); s.look('umbel', 'brim'); s.shot({ on: 'umbel', to: 'brim', frame: 'close' }); s.act('umbel', 'speak'); await s.wait(0.8); await s.replies(o); s.shot(ROOM); await s.lifts(); },
    '25.1': async (s, o) => { s.bars(true); await s.goes('up'); s.shot({ on: 'candela', to: 'brim', frame: 'close' }); s.look('candela', 'brim'); s.look('brim', 'candela'); await s.wait(1); await s.replies(o); },
    '25.2': async (s, o) => {
      s.bars(true); s.shot({ place: 'fire', frame: { tall: 4.6, pitch: 0.5 } }); await Promise.all([s.go('brim', 'spot madhavi'), s.go('candela', 'by the fire', { how: 'run' })]); s.look('candela', 'stone madhavi');
      await s.put('stone madhavi'); s.shot({ place: 'stone madhavi', frame: { tall: 1.7, pitch: 0.42 } }); await s.wait(2); s.look('brim', 'candela'); s.look('candela', 'stone madhavi'); s.shot({ on: 'candela', to: 'brim', frame: 'close' }); await s.wait(0.7); await s.replies(o);
    },
  },
};
