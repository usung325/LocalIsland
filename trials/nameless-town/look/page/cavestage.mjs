// The stage of the cave: what a scene down there can ask for, as stage.mjs is for the town. Seen from the side, so there's only x and y.
import * as R from './rooms.mjs';
import brim from '../models/brim.cjs';

const FLOOR = 0.3, STONE = { x: R.HATCH.x + 0.95, y: FLOOR };
export const PLACES = { 'stone yavat': { at: [STONE.x, STONE.y], tip: 0.75 }, passage: { at: [R.PASSAGE.x, R.PASSAGE.y], tip: 1.75 } };
// what lies or stands down there besides the rooms. there: is it there now?
export const THINGS = ({ flag, open }) => [
  { id: 'mark', prototype: 'mark', at: [R.HATCH.x, R.GROUND - 1.15, -1.12], size: 1.15, there: !!open },
  { id: 'stone_yavat', prototype: 'small_yavat', at: [STONE.x, STONE.y, 0.35], size: 1.25, there: flag('scene: the slab opens') && !flag('stone yavat found') },
  ...[false, true].map((on) => ({ id: on ? 'door_open' : 'door', prototype: on ? 'door_open' : 'door', at: [R.PASSAGE.x, R.PASSAGE.y, -1.1], there: flag('way 4 open') === on })),
];

export function makeCaveStage(app, talk, { save, dropped }) {
  const waiting = []; let clock = 0, scene = false, act = null;
  const until = (ready, most = 60) => new Promise((done) => waiting.push({ ready, done, since: clock, most })), wait = (secs) => { const end = clock + secs; return until(() => clock >= end, secs + 1); };
  const stage = {
    PLACES, wait, scene: () => scene, get act() { return act; }, tick(t) { clock = t; for (const w of [...waiting]) if (w.ready() || clock - w.since > w.most) { waiting.splice(waiting.indexOf(w), 1); w.done(); } },
    tip(id) { const { at: [x, y], tip } = PLACES[id]; return [x, y + tip]; }, stays: () => false,
    far(id) { const p = PLACES[id]; return p ? Math.hypot(p.at[0] - app.body.x, (p.at[1] - app.body.y) * 1.5) : 99; },
    say: (name, words) => talk.say(name, words), choose: (list, how) => talk.choose(list, how), bars(on) { scene = on; talk.bars(on); }, shot() {},
    place: () => 'cave', way: (name) => !!app.ways[name], along: () => false, with: () => false, within: () => false, is: () => false, dropped, landed: () => app.body.on && app.body.y < 1,
    async under() { app.gone = 'tunnel'; app.leaves = 0.4; await wait(0.4); if (!app.stay) location.href = `/?at=tunnel&day=${app.day}`; await wait(3); },   // through the passage, to Umbel's room
    async meet() { await wait(0.1); }, look() {},
    async take(what) { app.body.side = Math.sign(PLACES[what].at[0] - app.body.x) || 1; act = 'pick'; await wait(brim.HOLD.takes); save.set({ story: { holds: what, flags: { [`${what} found`]: true } } }); await wait(brim.HOLD.over.pick - brim.HOLD.takes); act = null; },
    over() { act = null; scene = false; talk.bars(false); }, trouble(err) { app.error = err.message; console.error(err); },
  };
  return stage;
}
