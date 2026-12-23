// The stage: what a scene can ask for, done with the page's camera, its people and its boxes. story/story.mjs says when, story/arrival.mjs
// and the ones after it say what. story-test.mjs has another stage, without a page, that can do the same things.
import * as G from './geo.mjs';
import { shotOn, shotOfTwo, distOf, FRAMES } from './shot.mjs';
import candela from '../models/candela.cjs';
import brim from '../models/brim.cjs';
import { PIECES } from './pieces.mjs';

const TALL = { brim: 0.6, candela: 1, lilt: 0.7, umbel: 1.5 }, BASE = 0.62;   // BASE: the side that scenes are seen from, the one play begins with
const [HX, HZ] = G.DOORS.home, { SPOTS } = PIECES.garden, inGarden = ([x, y, z]) => { const [a, b] = G.turned([x, z], G.GARDEN.way); return [G.GARDEN.x + a, G.GARDEN.y + y, G.GARDEN.z + b]; };
// places by name: where, and which way whoever stands there looks
export const PLACES = {
  garden: { at: [G.GARDEN.x, G.GARDEN.y + 0.5, G.GARDEN.z] }, mend: { at: inGarden(SPOTS.mend.at), turn: SPOTS.mend.turn + G.GARDEN.way }, visitor: { at: inGarden(SPOTS.visitor.at), turn: SPOTS.visitor.turn + G.GARDEN.way }, corner: { at: inGarden(SPOTS.corner) },
  puddle: { at: [G.SPRING.x, G.SPRING.y, G.SPRING.z] }, home: { at: [G.HOUSE.x, G.HOUSE.y + 1, G.HOUSE.z] }, door: { at: [HX, 0, HZ] }, mouth: { at: [G.MOUTH.x + 2.2, 0.4, G.MOUTH.z] }, 'cave mouth': { at: [G.MOUTH.x, 0, G.MOUTH.z] }, 'out of the cave': { at: [-55.4, 0, 8.3], turn: 75 },
};

export function makeStage(app, talk, { flag }) {
  const { walker } = app, waiting = []; let clock = 0, scene = false, giver = null;
  const who = (name) => ({ at: walker[name].at, turn: walker[name].turn, tall: TALL[name] }), spot = (name) => (walker[name] && TALL[name] ? who(name) : { ...PLACES[name], tall: 0 });
  const until = (ready, most = 60) => new Promise((done) => waiting.push({ ready, done, since: clock, most })), wait = (secs) => { const end = clock + secs; return until(() => clock >= end, secs + 1); };

  // what Candela does when nobody needs her: she mends until the cloth is whole, and then goes on her round
  function usual() { if (!flag('cloth mended')) stage.mend(); else walker.release('candela'); }

  // a shot, worked out afresh for each picture, because they move. { on, to, both, frame } or { place, frame }
  function frameOf(shot) {
    const frame = typeof shot.frame === 'string' ? FRAMES[shot.frame] : shot.frame, base = shot.yaw ?? BASE;
    const s = shot.place ? { target: [...PLACES[shot.place].at], tall: frame.tall, pitch: frame.pitch, yaw: base } : shot.both ? shotOfTwo(spot(shot.on), spot(shot.to), frame, base) : shotOn(spot(shot.on), shot.to ? spot(shot.to) : null, frame, base);
    // the box with the words covers the bottom of the picture, so what matters sits a little higher. Where the choices stand at the side (a phone held sideways), the two make room for them
    const wide = shot.both ? app.beside?.() || 0 : 0, over = s.tall * wide * 0.21;
    return { target: [s.target[0] + Math.cos(s.yaw) * over, s.target[1] - s.tall * (wide ? 0.02 : 0.09), s.target[2] - Math.sin(s.yaw) * over], dist: distOf(s.tall), pitch: s.pitch, yaw: s.yaw };
  }
  const stage = {
    PLACES, usual, wait, get giver() { return giver; }, scene: () => scene,
    tick(t) { clock = t; for (const w of [...waiting]) if (w.ready() || clock - w.since > w.most) { waiting.splice(waiting.indexOf(w), 1); w.done(); } },
    far(id) { const a = spot(id).at, b = walker.brim.at; return Math.hypot(a[0] - b[0], a[2] - b[2]); },
    async go(name, place, { how = 'walk' } = {}) { const { at, turn } = PLACES[place], way = walker.direct(name, { to: [at[0], at[2]], turn, how }); await until(() => way.done, 14); if (!way.done) { walker.put(walker[name], at[0], at[2], turn); walker.direct(name, { turn }); } },
    act(name, move, { secs } = {}) { walker.direct(name, { move }); if (secs) wait(secs).then(() => { if (walker[name].move === move) walker.direct(name, {}); }); },
    mend() { walker.direct('candela', { to: [PLACES.mend.at[0], PLACES.mend.at[2]], turn: PLACES.mend.turn, move: 'mend', how: 'walk' }); },   // at the corner of the cloth
    look: (name, at) => walker.look(name, TALL[at] && walker[at] ? walker[at] : PLACES[at].at),
    shot(shot, { cut } = {}) { app.look(shot && (() => frameOf(shot)), cut); },
    say: (name, words) => talk.say(name, words), choose: (list, how) => talk.choose(list, how),
    bars(on) { scene = on; talk.bars(on); walker.hold(true); }, day(v) { app.toDay = v; }, black() { app.dark = true; app.shade = 0; }, light() { app.dark = false; },
    // Brim holds something out, and Candela takes it at the same moment
    async give() {
      const near = () => Math.hypot(walker.brim.at[0] - walker.candela.at[0], walker.brim.at[2] - walker.candela.at[2]), [bx, , bz] = walker.brim.at, [cx, , cz] = walker.candela.at, d = near() || 1;
      if (d > 0.75) { const way = walker.direct('brim', { to: [cx + ((bx - cx) / d) * 0.66, cz + ((bz - cz) / d) * 0.66], how: 'walk' }); await until(() => way.done, 4); } walker.look('brim', walker.candela); walker.look('candela', walker.brim); await wait(0.5);
      walker.act('give', { secs: brim.HOLD.over.give, at: [[brim.HOLD.gives, () => { giver = 'candela'; }]] }); walker.direct('candela', { move: 'take' }); await wait(candela.HOLD.over.take + 0.1); walker.direct('candela', { move: 'holding' });
    },
    async meet(name) { walker.hold(true); walker.direct(name, { move: 'stand' }); walker.look(name, walker.brim); walker.look('brim', walker[name]); await wait(0.35); },
    over() { giver = null; scene = false; talk.bars(false); app.dark = false; app.look(null); walker.direct('brim', {}); walker.release('brim'); walker.hold(false); usual(); },
    trouble(err) { app.error = err.message; console.error(err); },
  };
  return stage;
}
