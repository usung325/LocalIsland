// The stage of the caves: what a scene down there can ask for, as stage.mjs is for the town. Seen from the side, so there's only x and y.
// The gallery of way 5 is on the same page, as a place of its own (HALL in rooms.mjs), with Candela and Pip in it.
import * as R from './rooms.mjs';
import brim from '../models/brim.cjs';

const FLOOR = 0.3, STONE = { x: R.HATCH.x + 0.95, y: FLOOR }, H = R.HALL, on = (dx, dy = FLOOR) => [H.x + dx, H.y + dy];
export const PLACES = {
  'stone yavat': { at: [STONE.x, STONE.y], tip: 0.75 }, passage: { at: [R.PASSAGE.x, R.PASSAGE.y], tip: 1.75 },
  ...Object.fromEntries(H.lamps.map(([x, y], i) => [`lamp ${i}`, { at: H.from[i], tip: y - H.from[i][1] + 0.42, x }])), word: { at: H.word, tip: 0 }, note: { at: H.note, tip: 0.6 }, 'way out': { at: [H.out[0] + 0.1, H.out[1]], tip: 1.2, x: H.out[0] + 0.7 },
  'candela reads': { at: on(-7.35) }, 'candela waits': { at: on(-4.9) }, 'brim waits': { at: on(-6.6) }, 'brim before': { at: on(5.7) }, 'candela before': { at: on(4.9) }, 'passage end': { at: H.shell }, 'brim by Pip': { at: on(7.65) }, 'candela by Pip': { at: on(6.95) }, 'pip lamp': { at: H.pip_lamp, tip: 1.3 },
};
const TALL = { brim: 0.52, candela: 1, pip: 0.62 };
// what's in the picture from top to bottom, in metres. wide: at least this much from side to side. up: how high over its place the middle is
const FRAMES = { close: { tall: 1.9 }, small: { tall: 1.5 }, two: { tall: 2.4 }, run: { tall: 5 }, word: { tall: 9.5, wide: 11, up: 0 } };

// what lies or stands down there besides the rooms. there: is it there now?
export const THINGS = ({ flag, open, hall = false, lamps = null }) => [
  { id: 'mark', prototype: 'mark', at: [R.HATCH.x, R.GROUND - 1.15, -1.12], size: 1.15, there: !!open },
  { id: 'stone_yavat', prototype: 'small_yavat', at: [STONE.x, STONE.y, 0.35], size: 1.25, there: flag('scene: the slab opens') && !flag('stone yavat found') },
  ...[false, true].map((is) => ({ id: is ? 'door_open' : 'door', prototype: is ? 'door_open' : 'door', at: [R.PASSAGE.x, R.PASSAGE.y, -1.1], there: flag('way 4 open') === is })),
  ...H.lamps.flatMap(([x, y], i) => [false, true].map((lit) => ({ id: `lamp_${i}${lit ? '_lit' : ''}`, prototype: lit ? 'lamp_lit' : 'lamp', at: [x, y, H.z.lamp], there: hall && !!lamps && lamps.is(i) === lit }))),
  ...H.lamps.map((_, i) => ({ id: `stroke_${i}`, prototype: `stroke_${i}`, at: [H.x, H.y, 0], there: hall && !!lamps && i < lamps.lit })),
  ...[false, true].map((is) => ({ id: is ? 'shell_open' : 'shell', prototype: is ? 'shell_open' : 'shell', at: [...H.shell, 0], there: hall && flag('way 5 open') === is })), { id: 'pip_lamp', prototype: 'pip_lamp', at: [...H.pip_lamp, H.z.pip_lamp], there: hall },
  { id: 'map', prototype: 'map', at: [H.note[0], H.note[1], H.z.note], there: hall && flag('map left') }, { id: 'note', prototype: 'note', at: [H.note[0] + 0.45, H.note[1], H.z.note], there: hall && flag('note left') },
];

export function makeCaveStage(app, talk, { save, dropped }) {
  const waiting = []; let clock = 0, scene = false, act = null, shot = null;
  const until = (ready, most = 60) => new Promise((done) => waiting.push({ ready, done, since: clock, most })), wait = (secs) => { const end = clock + secs; return until(() => clock >= end, secs + 1); };
  const him = (name) => (name === 'brim' ? app.body : app.guests?.[name]), spot = (id) => (him(id) ? [him(id).x, him(id).y] : PLACES[id].at), fade = async () => { app.leaves = 0.4; await wait(0.42); };
  const moves = { brim: { light: 'give' }, candela: { light: 'take' } };
  const stage = {
    PLACES, wait, scene: () => scene, get doing() { return act; }, get shot_() { return shot; }, tick(t) { clock = t; for (const w of [...waiting]) if (w.ready() || clock - w.since > w.most) { waiting.splice(waiting.indexOf(w), 1); w.done(); } },
    tip(id) { if (him(id)) return [him(id).x, him(id).y + TALL[id] + 0.25]; const { at: [x, y], tip, x: over } = PLACES[id]; return [over ?? x, y + tip]; }, stays: (id) => !!him(id),
    far(id) { const p = him(id) || PLACES[id] ? spot(id) : null; return p ? Math.hypot(p[0] - app.body.x, (p[1] - app.body.y) * 1.5) : 99; },
    say: (name, words) => talk.say(name, words), choose: (list, how) => talk.choose(list, how), bars(is) { scene = is; talk.bars(is); },
    // the camera: { on, to, both, frame } or { place, frame }, or null for back to Brim. The page glides there (cave.mjs). It answers where the middle is and how much is in the picture
    shot(next, { cut = false } = {}) { shot = next ? { ...next, cut } : null; },
    frame() {
      if (!shot || !app.hall) return null; const f = FRAMES[shot.frame] ?? shot.frame, a = shot.on ? spot(shot.on) : PLACES[shot.place].at, b = shot.to ? spot(shot.to) : null, high = shot.on ? TALL[shot.on] * 0.62 : 0.55, k = b ? (shot.both ? 0.5 : 0.18) : 0;
      return { at: [a[0] + (b ? (b[0] - a[0]) * k : 0), Math.max(a[1] + (f.up ?? high) - (f.up === 0 ? 0 : f.tall * 0.09), H.y + f.tall * 0.5 - Math.min(1.1, f.tall * 0.4))], tall: f.tall, wide: f.wide ?? 0, cut: shot.cut };   // the box with the words is over the bottom, so what counts is a little higher
    },
    place: () => (app.hall ? 'gallery' : 'cave'), way: (name) => !!app.ways[name], along: () => false, with: () => false, within: () => false, is: () => false, dropped, landed: () => app.body.on && app.body.y < 1 && !app.hall,
    async under() { await stage.toTown('tunnel'); }, async toTown(at) { app.gone = at; app.leaves = 0.4; await wait(0.4); if (!app.stay) location.href = `/?at=${at.replaceAll(' ', '+')}&day=${app.day}`; await wait(3); },   // through the passage, to Umbel's room. Or up into the town
    async goes(to) { await fade(); app.enter(to); app.dark = 0.45; await wait(0.3); }, async through(then) { await fade(); then(); app.dark = 0.45; await wait(0.4); },
    async meet(id) { stage.look('brim', id); if (him(id)) stage.look(id, 'brim'); await wait(0.1); },
    look(name, id) { const w = him(name), [x] = spot(id); if (w && Math.abs(x - w.x) > 0.02) w.side = Math.sign(x - w.x); },
    arrive(places) { for (const [name, place] of Object.entries(places)) him(name).put(...PLACES[place].at); },
    go(name, place) { const [x, y] = PLACES[place].at; if (name !== 'brim') return him(name).go(x, y); app.leads = x; return until(() => Math.abs(app.body.x - x) < 0.06, 8).then(() => { app.leads = null; }); },   // Brim only along the floor it's on
    act(name, move) { him(name).does = move && move !== 'stand' ? { move, since: clock } : null; },
    async take(what) { app.body.side = Math.sign(PLACES[what].at[0] - app.body.x) || 1; act = 'pick'; await wait(brim.HOLD.takes); save.set({ story: { holds: what, flags: { [`${what} found`]: true } } }); await wait(brim.HOLD.over.pick - brim.HOLD.takes); act = null; },
    // ---- the lamps ----
    get lamps() { return app.lamps; }, darken() { app.lamps.dark(); app.kept(); },
    async lights(name, i) { const move = moves[name].light, w = him(name); if (Math.abs(H.lamps[i][0] - w.x) > 0.05) w.side = Math.sign(H.lamps[i][0] - w.x); if (name === 'brim') act = move; else stage.act(name, move); await wait(0.5); app.lamps.light(i); await wait(0.2); if (name === 'brim') act = null; else stage.act(name, null); },
    async shines() { app.sound.play('light', { secs: 2.6 }); await wait(2.6); }, async opens() { app.sound.play('stone'); app.shakes = clock; await wait(1.5); save.set({ story: { flags: { 'way 5 open': true } } }); app.shakes = null; app.opened(); await wait(0.6); },
    over() { act = null; scene = false; shot = null; app.leads = null; for (const g of Object.values(app.guests ?? {})) g.does = null; talk.bars(false); }, trouble(err) { app.error = err.message; console.error(err); },
  };
  return stage;
}
