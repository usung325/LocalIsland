// Who is where, and what everyone does. Brim goes by the keyboard, and runs and jumps with the cave's numbers (START in body.mjs). Candela
// walks around by herself, on a round through the town, to the decaying house and to the cave mouth. Lilt has a small round of his own: he
// sings, naps in the grass, and now and then has a look at the decaying house. Umbel follows his sheet, and the animals are in animals.mjs.
// A scene can tell Brim, Candela, Lilt and Umbel where to go, what to do and what to look at: hold(), direct(), look(), act() and release()
// at the bottom. And along() has somebody walk along with somebody.
// It's only walking about: what she really does with her day comes with the brain (PLAN.md, step 5). No page is needed for this file.
import * as G from './geo.mjs';
import { covers, PIECES } from './pieces.mjs';
import { beside } from './slab.mjs';
import { START } from './body.mjs';
import { makePaths } from './paths.mjs';
import { PLAY } from './shot.mjs';
import { makeAnimals, degrees, far, person, face, settle } from './animals.mjs';

export const SPEED = { walk: 0.69, run: 1.78 };   // metres a second: Candela's. The others have theirs further down
export const BRIM = { walk: 0.9, get run() { return START.run; } };   // Brim's: it runs, and walks while Shift is held
const KEYS = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] };

// ---- where one can walk ----
export function makeGround(solids) {
  const masks = Object.fromEntries(Object.entries(solids).map(([k, m]) => [k, { ...m, on: Uint8Array.from(atob(m.on), (c) => c.charCodeAt(0)) }]));
  const things = [...G.STUFF, ...G.OPENED].filter((s) => s.solid && masks[s.model.split('--')[0]]).map((s) => ({ ...s, mask: masks[s.model.split('--')[0]], gap: s.gap && masks[`${s.model.split('--')[0]}:gap`], c: Math.cos(s.way * G.DEG), q: Math.sin(s.way * G.DEG), out: s.lean ? s.r * 0.75 : s.r * 1.6 + 1.5 }));
  let opened = false, gone = () => false;   // is the hole of the shortcut free? And what isn't there right now (the page knows)
  const blocked = (x, z, thin = false) => Math.hypot(x - G.FIRE.x, z - G.FIRE.z) < 0.42 || things.some((s) => {
    const a = x - s.x, b = z - s.z; if (Math.abs(a) > s.out || Math.abs(b) > s.out || a * a + b * b >= s.out * s.out || s.id === (opened ? 'closed_1' : 'open_1') || gone(s.id)) return false; return s.lean || covers((thin && s.gap) || s.mask, (a * s.c - b * s.q) / s.size, (a * s.q + b * s.c) / s.size);
  });
  const DOORSTEP = G.ROOM.z + 2.45;   // Candela's room ends in its doorway. What's beyond that is only the outside of the model
  // what's true for Brim alone: it fits through the gap under the gate, once it may (tight). But not on past the marks while the gate is shut
  let tight = () => false; const news = [], shut = () => !gone('closed_2'), behind = ([x, , z]) => shut() && z < G.GATE.z && ((x > -1.2 && x < 5.6) || (G.AREA.ridge(x, z) > 0 && G.surface(x, z) > 1.5)), low = (x, z) => shut() && Math.abs(x - G.GATE.gap) < 0.8 && Math.abs(z - G.GATE.z) < 0.8, PAST = -23.2;
  let low6 = false; const thin_ = (thin) => thin && low6, inHeap = (x, z) => Math.abs(x - G.HEAP.x) < 5.4 && Math.abs(z - G.HEAP.z - 1.6) < 3.4;   // Brim slips under the gate of way 6 only when the story sends it there
  const sealed = (x, z) => G.indoors(x) === 2 && z < G.GROOVE.z + 0.42 && Math.abs(x - G.GROOVE.x) < 1.7 && !gone('groove_stone');   // the stone with the groove, while it closes the passage
  const free = (x, z, thin = false) => !(z > DOORSTEP && G.indoors(x) === 1) && G.rimBody(x, z) > 0.45 && G.pit(x, z) > 0.12 && G.hatch(x, z) > 0.12 && G.steps(x, z) > 0.12 && !sealed(x, z) && !G.railing(x, z) && !(x > G.PAST && x < 100) && !(G.barred(x, z) && !thin_(thin) && !gone('far_gate')) && (!blocked(x, z, thin && tight()) || (thin_(thin) && !gone('closed_7') && inHeap(x, z))) && !(thin && z < PAST && z > PAST - 1.5 && x > -4 && x < 9 && shut());   // nobody steps into a hole by themselves
  // the cliffs beside the gate. How steep the spot itself is has to count, or many small steps would add up to a way over them
  const cliff = (x, z) => (G.AREA.ridge(x, z) > -4 || (z > 8 && z < 122 && G.rimDeep(x, z) > -4 && (G.rimTop(x, z) < 2 || (x > 12 && z > 17)))) && Math.hypot(G.surface(x + 0.12, z) - G.surface(x - 0.12, z), G.surface(x, z + 0.12) - G.surface(x, z - 0.12)) > 0.24 * 1.5;
  const stand = (x, z) => free(x, z) && !cliff(x, z);
  // from one spot to the next: free, and not too steep. Whoever stands where nobody can stand may always get out, and down from a cliff
  const may = (x, z, X, Z, thin) => { if (!free(X, Z, thin)) return !free(x, z, thin); const up = G.surface(X, Z) - G.surface(x, z); return Math.abs(up) < 0.1 + Math.hypot(X - x, Z - z) * 1.25 && (!cliff(X, Z) || (up <= 0 && cliff(x, z))); };
  // a step. If something is in the way, along it: the first of these turns that works
  const TURNS = [0, 18, -18, 36, -36, 54, -54, 72, -72, 86, -86].map((d) => d * G.DEG);
  function step([x, , z], dx, dz, long, also = () => true, thin = false) {
    for (const t of TURNS) { const c = Math.cos(t), s = Math.sin(t), l = long * Math.max(0.12, c), X = x + (dx * c + dz * s) * l, Z = z + (dz * c - dx * s) * l; if (may(x, z, X, Z, thin) && also(X, Z)) return [X, Z]; }
    return null;
  }
  return { behind, low, news, set slips(on) { low6 = on; }, changed(...where) { news.push(where); }, set tight(f) { tight = f; }, free, stand, may, step, blocked, height: G.surface, get opened() { return opened; }, set opened(on) { opened = on; }, set gone(f) { gone = f; } };
}

// ---- the rounds. A stop: where, how to get there, what to do there and for how many seconds, and which way to look ----
const stop = (x, z, how = 'walk', what, secs = 0, turn) => ({ x, z, how, what, secs, turn }), [HX, HZ] = G.DOORS.home, EAST = [[9, 2.2], [20, 3.9], [30.5, 4.9]], WEST = [[-9, 2], [-24, 3.8], [-40, -0.6], [-54, 1.8], [-56.8, 1.6], [-56.2, 6.6], [-56.3, 9.6]];
export const ROUND = [
  stop(HX, HZ, 'walk', 'look', 4), stop(-5, 2, 'walk'), stop(-9.3, 1.5, 'walk', 'look', 7, 205), stop(-9.3, 1.5, 'walk', 'sit', 9, 205), stop(-5, 2.2, 'walk'), stop(1, 1.2, 'walk'), stop(2.4, -1.4, 'walk', 'sit', 12, 150),
  stop(1.1, -4, 'walk'), stop(1.2, -9, 'run'), stop(1.6, -14.4, 'walk', 'look', 5, 180), stop(1.1, -4, 'run'), stop(1.4, 1, 'run'),
  ...EAST.map(([x, z]) => stop(x, z, 'run')), stop(35.6, 5.6, 'walk', 'look', 8, 185), ...[...EAST].reverse().map(([x, z]) => stop(x, z, 'walk')), stop(1, 1.5, 'walk', 'stand', 3),
  ...WEST.map(([x, z]) => stop(x, z, 'run')), stop(-57.6, 10.9, 'walk', 'look', 7, 290), ...[...WEST].reverse().map(([x, z]) => stop(x, z, 'run')), stop(-5, 2, 'walk'),
];
// Lilt sings on the square and near the garden, and naps in the grass until somebody talks to him, or for 40 seconds. trip: only on every third
// time around, after the second: over to the decaying house and into it, to stand before the pale shapes for half a minute, and back
const { shapes: [SX, , SZ] } = PIECES.decaying_house.SPOTS, INTO = [...EAST, [34.4, 4.3], [34.5, 1.2]], TRIPS = 3;
const LILT = [stop(4.4, 5.2, 'walk', 'look', 5, 30), stop(4.4, 5.2, 'walk', 'sing', 22, 30), stop(-1.6, 4.4, 'walk', 'wave', 3, 30), stop(-1.6, 4.4, 'walk', 'sing', 20, 30), stop(-6.4, 4.8, 'walk', 'nap', 40, 60), stop(-6.4, 4.8, 'walk', 'look', 4, 200), stop(0.6, 6.2, 'run', 'stand', 4, 30),
  ...[...INTO.map(([x, z]) => stop(x, z, 'walk')), stop(G.RUIN.x + SX - 0.3, G.RUIN.z + SZ + 1.1, 'walk', 'look', 30, 175), ...[...INTO].reverse().map(([x, z]) => stop(x, z, 'run'))].map((s) => ({ ...s, trip: true }))];
export const PLACES = { town: [1.6, 3, 20], home: [HX + 1.2, HZ + 1.4, 215], 'the gate': [2, -14.6, 180], 'cave mouth': [-57.6, 8.8, 270], dunes: [-88, -5.6, 270], 'closed passage': [-25.4, 5.4, 0], 'decaying house': [35.8, 5.2, 180], 'the rubble': [38.2, 4.4, 90], 'the old steps': [G.STEPS.x - 1.6, G.STEPS.z - 1.9, 36], tunnel: [G.GROOVE.x, G.GROOVE.z - 0.75, 0], 'the hollow': [G.TUNNEL_END.x + 0.7, G.TUNNEL_END.z + 1.7, 20] };

const LILTS = { walk: 0.52, run: 1.05, carry: 0.36 }, FLOATS = { walk: 0.6, run: 1.2 };   // Lilt's metres a second, and Umbel's: he has no legs, so he floats
// whoever comes home in the course of the story: how fast they are, and what they do in the town. Until then they're where the page says (waits)
export const RESIDENTS = {
  oddle: { paces: { walk: 0.42, run: 0.8 }, round: [stop(6.2, -12.6, 'walk', 'look', 22, 195), stop(3, -11.6, 'walk', 'watch', 26, 182), stop(1.4, -8), stop(1.6, -4.4), stop(0.7, -1.4, 'walk', 'sit', 45, 105), stop(1.6, -4.4), stop(1.4, -8)] },
  thatch: { paces: { walk: 0.36, run: 0.7 }, round: [stop(7.1, 17.1, 'walk', 'tend', 34, 170), stop(5.6, 17.4, 'walk', 'hum', 24, 20), stop(2.2, 14.5), stop(1.7, 8.6), stop(-1.2, 1.9, 'walk', 'sit', 40, 110), stop(1.7, 8.6), stop(2.2, 14.5)] },
  pip: { paces: { walk: 0.5, run: 0.95 }, round: [stop(-2.9, -12.8, 'walk', 'hum', 24, 20), stop(-1.6, -8), stop(-1.9, -0.3, 'walk', 'light', 12, 215), stop(-1.5, 3), stop(-0.2, 11, 'walk', 'light', 12, 215), stop(-0.2, 6.4, 'walk', 'look', 16, 60), stop(-1.5, 3), stop(-1.6, -8)] },
  bram: { paces: { walk: 0.5, run: 1.0 }, round: [stop(13.4, 13.4, 'walk', 'look', 22, 60), stop(10.2, 9.4), stop(8.2, 4.4, 'walk', 'boast', 10, 210), stop(4.9, 0.4, 'walk', 'sit', 50, 210), stop(8.2, 4.4), stop(17.5, 4.6, 'walk', 'look', 24, 90), stop(10.2, 9.4)] },
  tavi: { paces: { walk: 0.55, run: 1.1 }, round: [stop(-5.4, 19.6, 'walk', 'look', 26, 150), stop(-2.6, 17.4, 'walk', 'think', 22, 60), stop(0.4, 13.4), stop(1.2, 7.4), stop(2.4, 3.2, 'walk', 'look', 18, 170), stop(-1, 2.4, 'walk', 'sit', 40, 110), stop(1.2, 7.4), stop(0.4, 13.4)] },
};
const HURRY = { candela: 2.7, lilt: 2.4, umbel: 2.4, oddle: 1.9, thatch: 1.7, pip: 2.1, tavi: 2.2, bram: 2.1 }, LOST = 25, SEARCH = 0.5;   // walking along with Brim, who is faster than all of them: how fast they can get, from how far behind they're put beside it, and how many seconds there are between two searches for a way
const NEAR = 0.42, MOVING = /walk|run|fly/, CARRY = { stand: 'carry', walk: 'carry_walk', run: 'carry_run' };   // nobody comes nearer to anybody than this, and what Brim does instead while it has something in its hands
const LEGS = { walk: 1 / SPEED.walk, run: 0.36 / 0.86 };   // seconds of the move for each metre, so that its legs go as far as it goes. The one for running is the cave's
const spotOf = (at) => (Array.isArray(at) ? (at.length < 3 ? [at[0], 0, at[1]] : at) : at.at);

const DEN = (({ at: [x, , z] }) => [G.UNDER.x + x, G.UNDER.z + z])(PIECES.under_room.SPOTS.umbel);   // where Umbel is, under the town
export function makeWalker(ground, slab = null) {
  let now = 0, view = 0.62;   // view: which way the camera looks
  const brim = { ...person(1.6, 3, 20), lift: 0, holds: null }, candela = { ...person(HX, HZ, 36), i: 0, until: 4 }, lilt = { ...person(4.4, 5.2, 30), i: 0, until: 0 }, umbel = { ...person(...DEN, 15), move: 'bury', since: -60, calm: 0 };
  const others_ = Object.fromEntries(Object.entries(RESIDENTS).map(([name, { round: [s] }]) => [name, { ...person(s.x, s.z, s.turn), i: 0, until: 0 }]));
  const people = { brim, candela, lilt, umbel, ...others_ }, paces = new Map([[brim, BRIM], [candela, SPEED], [lilt, LILTS], [umbel, FLOATS], ...Object.entries(RESIDENTS).map(([name, r]) => [others_[name], r.paces])]), den = [umbel.at[0], umbel.at[2]], paths = makePaths(ground);
  const down = new Set(); let idle = 0, posed = false, quiet = false;   // quiet: the keyboard has no say, because of a scene

  // ---- not into each other ----
  const others = (who) => Object.values(people).filter((o) => o !== who && !(o === umbel && o.move === 'bury') && !o.falls);
  const apart = (who, list = others(who)) => (X, Z) => list.every((o) => { const d = Math.hypot(X - o.at[0], Z - o.at[2]); return d > NEAR || d > far(who.at, o.at); });
  const go = (who, move, at) => { if (who.move !== move) { who.move = move; who.since = at; } };

  // ---- going somewhere, along a list of spots. m: { way, n, how, stuck, look }. true once they're at the last one ----
  const route = (way, how) => ({ way, n: 0, how, stuck: 0, look: 0 });
  function inTheWay(who, m, ahead = 2.2) {   // whoever stands on the next two metres of it
    const list = others(who).filter((o) => !MOVING.test(o.move)); if (!list.length) return false; let [x, , z] = who.at, left = ahead;
    for (let n = m.n; n < m.way.length && left > 0; n++) {
      const dx = m.way[n][0] - x, dz = m.way[n][1] - z, l = Math.hypot(dx, dz) || 1e-6, to = Math.min(1, left / l);
      if (list.some((o) => { const t = Math.max(0, Math.min(to, ((o.at[0] - x) * dx + (o.at[2] - z) * dz) / (l * l))); return Math.hypot(x + dx * t - o.at[0], z + dz * t - o.at[2]) < NEAR + 0.05; })) return true; [x, z] = m.way[n]; left -= l;
    } return false;
  }
  function around(who, m) {   // another way for the next few metres, past whoever is there. After that it goes on as before
    let [x, , z] = who.at, left = 4, n = m.n, to = m.way[m.way.length - 1];
    for (; n < m.way.length; n++) { const [X, Z] = m.way[n], l = Math.hypot(X - x, Z - z); if (l > left) { const t = left / l, by = [x + (X - x) * t, z + (Z - z) * t]; if (ground.stand(...by)) { to = by; break; } } left -= l; [x, z] = [X, Z]; }
    const way = paths.find([who.at[0], who.at[2]], to, { avoid: others(who).filter((o) => far(o.at, who.at) < 6).map((o) => [o.at[0], o.at[2], NEAR + 0.16]) }); if (!way) return;
    m.way = [...way, ...m.way.slice(n)]; m.n = 0;
  }
  function nudge(who, dt) {   // Brim stands where somebody has to get past, and there's no other way: gently aside
    const dx = brim.at[0] - who.at[0], dz = brim.at[2] - who.at[2], l = Math.hypot(dx, dz) || 1; if (who === brim || l > NEAR + 0.2 || brim.falls) return;
    const to = ground.step(brim.at, dx / l, dz / l, 0.7 * dt, apart(brim, others(brim).filter((o) => o !== who)), true); if (to) { brim.at = [to[0], brim.at[1], to[1]]; idle = 0; }
  }
  // m.along: walking along with somebody. Then nobody is moved aside or walked through, and the next search for a way waits for its turn
  function travel(who, m, dt, fast) {
    const end = m.way.length - 1, close = G.indoors(who.at[0]) || m.stuck > 0.2 ? 0.03 : 0.12; let [X, Z] = m.way[m.n], d = Math.hypot(X - who.at[0], Z - who.at[2]);
    while (d < (m.n < end ? close : 0.02)) { if (m.n === end) return true; [X, Z] = m.way[++m.n]; d = Math.hypot(X - who.at[0], Z - who.at[2]); }   // around a corner a little early, but not between furniture, or where that got them stuck
    m.look -= dt; if (m.look <= 0 && (m.stuck > 0.25 || inTheWay(who, m))) { if (m.along) m.again = true; else around(who, m); m.look = m.stuck > 0.25 ? 0.8 : 0.4; [X, Z] = m.way[m.n]; d = Math.hypot(X - who.at[0], Z - who.at[2]) || 1e-6; }
    const long = Math.min(fast * dt, d), to = ground.step(who.at, (X - who.at[0]) / d, (Z - who.at[2]) / d, long, m.stuck > 3 && !m.along ? undefined : apart(who), who === brim), gone = to ? d - Math.hypot(X - to[0], Z - to[1]) : 0;   // whoever has been stood in the way of for three seconds goes past anyway: better than there for good
    m.stuck = gone > long * 0.25 ? Math.max(0, m.stuck - dt * 2) : m.stuck + dt; if (m.stuck > 0.6 && !m.along) nudge(who, dt);
    if (to) { if (Math.hypot(to[0] - who.at[0], to[1] - who.at[2]) > 1e-4) face(who, degrees(to[0] - who.at[0], to[1] - who.at[2]), dt); if (who === brim) legs(Math.hypot(to[0] - who.at[0], to[1] - who.at[2])); who.at = [to[0], who.at[1], to[1]]; }
    does(who, m.stuck > 0.4 && !to ? 'stand' : m.how); settle(who, dt); return false;
  }
  // a move, as this one does it
  function does(who, move) { go(who, who === umbel && MOVING.test(move) ? 'fly' : who === brim && brim.holds && CARRY[move] ? CARRY[move] : move, now); if (who === brim && MOVING.test(brim.move)) brim.since = now - stride; }

  // ---- the rounds, one stop after the other ----
  function follow(who, round, dt) {
    if (who.until) { if (now < who.until) { const { turn } = round[who.i]; if (turn !== undefined) face(who, turn, dt, 5); return; } who.until = 0; who.i = next(who, round); }
    const s = round[who.i]; if (who.m?.i !== who.i) who.m = { ...route([[s.x, s.z]], s.how), i: who.i, waits: 0 };
    const { m } = who, dx = m.way[m.n][0] - who.at[0], dz = m.way[m.n][1] - who.at[2], met = far(brim.at, who.at) < 0.75 && ((brim.at[0] - who.at[0]) * dx + (brim.at[2] - who.at[2]) * dz) > 0;
    m.waits = met ? m.waits + dt : 0; if (met && m.waits < 1.6) { go(who, 'stand', now); return; }   // Brim is in the way: waits a moment, and then goes around it
    if (!travel(who, m, dt, paces.get(who)[m.how])) return; who.m = null;
    if (s.what) { go(who, s.what, now); who.until = now + s.secs; } else who.i = next(who, round);
  }
  // whoever is on a trip already ends it, or they would go home through the walls
  function next(who, round) { let i = who.i; do { const on = round[i].trip; i = (i + 1) % round.length; if (!i) who.laps = (who.laps || 0) + 1; if (!round[i].trip || on || (who.laps || 0) % TRIPS === 1) return i; while (round[i + 1]?.trip) i++; } while (true); }

  // ---- being told what to do, by a scene ----
  // told: what the scene gets back. done: there, and turned. over: the move's seconds are over. off: something else has been told since, or
  // nothing any more. missed: how many metres away from the spot they ended up, because one can't get there
  const jobs = new Map(), drop = (who) => { const job = jobs.get(who); if (job) { job.told.off = true; jobs.delete(who); } };
  function direct(name, { to, how = 'walk', turn, move = 'stand', secs, straight = false } = {}) {   // straight: not around anything, for under the gate
    const who = people[name]; if (!who) throw new Error(`nobody here is called ${name}`);
    const was = jobs.get(who)?.look; walks.delete(who); who.stays = null; const told = { done: false, over: false, off: false, missed: 0 }, job = { told, turn, move, secs, look: to || turn !== undefined ? null : was ?? null, m: null, came: !!to }; drop(who); jobs.set(who, job);   // whoever is only told to do something keeps looking where they looked
    if (to) { if (to.length > 2) to = [to[0], to[2]]; const at = [who.at[0], who.at[2]], way = straight ? [at, [...to]] : paths.find(at, to, { near: true }) ?? [at], end = way[way.length - 1]; told.missed = +Math.hypot(end[0] - to[0], end[1] - to[1]).toFixed(2); job.m = route(way, how); }
    if (who === brim) { posed = false; idle = 0; } else { who.until = 0; who.m = null; }
    told.done = !to && turn === undefined && !job.look && !(who === brim ? b.up !== null : who === umbel && /bury|emerge/.test(umbel.move)); return told;
  }
  function obey(who, job, dt) {
    if (who === umbel) { if (umbel.move === 'bury') { go(umbel, 'emerge', now); return; } if (umbel.move === 'emerge' && now - umbel.since < 2.7) return; umbel.ease = 0.5; }   // out of the ground first
    if (job.m) { if (!travel(who, job.m, dt, paces.get(who)[job.m.how] * (umbel.move === 'fly' && who === umbel ? Math.min(1, (now - umbel.since) / 1.1) : 1))) return; job.m = null; }
    const to = job.look ? toward(who, job.look) : job.turn; if (to !== undefined) face(who, to, dt, 6); settle(who, dt);
    if (!job.told.done && (to === undefined || off(who, to) < 3)) job.told.done = true;
    if (job.came && !job.told.done) { does(who, 'stand'); return; }   // it turns first, and then does it
    if (job.secs !== undefined) { job.since ??= now; if (now - job.since >= job.secs) { job.move = 'stand'; job.secs = undefined; job.told.over = true; } } does(who, job.move);
  }
  const off = (who, to) => Math.abs(((((to - who.turn) % 360) + 540) % 360) - 180), toward = (who, at) => { const [x, , z] = spotOf(at), dx = x - who.at[0], dz = z - who.at[2]; return Math.hypot(dx, dz) < 0.05 ? undefined : degrees(dx, dz); };
  function look(name, at) {   // whoever is on the way turns when they're there. Without being told anything else, they stop where they are
    const who = people[name]; if (!jobs.has(who)) direct(name); const job = jobs.get(who); job.look = at; return { get done() { const to = toward(who, at); return !job.m && (to === undefined || off(who, to) < 3); } };
  }
  // back to what they do by themselves, from where they are: to the stop that's nearest on foot, or one a little further where there's something to do
  function release(name) {
    const who = people[name], job = jobs.get(who); if (!job && !walks.has(who)) return; drop(who); walks.delete(who); if (who === brim) { idle = 0; return; }
    if (walker.waits(name)) return; if (who !== umbel && G.indoors(who.at[0])) { who.stays = job && { ...job, told: {} }; return; }   // there's no way out of the room on foot: they go on with what they were told last
    rejoin(name);
  }
  function rejoin(name) {
    const who = people[name], at = [who.at[0], who.at[2]]; who.stays = null; if (who === umbel) { if (Math.hypot(at[0] - den[0], at[1] - den[1]) > 0.3) direct(name, { to: den }); if (jobs.has(who)) jobs.get(who).home = true; umbel.calm = 0; return; }
    const round = ROUNDS[name], tries = round.map((s, i) => ({ s, i, by: Math.hypot(s.x - at[0], s.z - at[1]) + (s.what ? 0 : 3) })).sort((a, b) => a.by - b.by || b.i - a.i).filter((a, n, all) => all.findIndex((b) => b.s.x === a.s.x && b.s.z === a.s.z) === n).slice(0, 3);
    let best = null; for (const { s, i, by } of tries) { if (best && best.by <= by) break; const way = paths.find(at, [s.x, s.z]); if (!way) continue; const long = paths.long(at, way), cost = long + (s.what ? 0 : 3); if (!best || cost < best.by) best = { by: cost, i, way, long }; }
    who.until = 0; who.i = best?.i ?? tries[0].i; const s = round[who.i]; who.m = { ...route(best?.way ?? [[s.x, s.z]], best?.long > 12 ? 'run' : 'walk'), i: who.i, waits: 0 };
  }
  // in Candela's room, and nobody has said anything new. Whoever has been put back into the town goes on from there
  function stay(who, dt) { obey(who, (who.stays ??= { told: {}, move: 'stand', look: null, m: null }), dt); }

  // ---- walking along with somebody: a little behind them and to the side. It ends when they're told something else, or let go ----
  // w: whom. gap: how near. move: what they do while they stand. m: the way they're on. wait: seconds until they may look for another one.
  // pace: how fast whoever they follow is, and dx, dz: which way
  const walks = new Map(), nameOf = (who) => Object.keys(people).find((k) => people[k] === who), SLOPE = Math.tan(PLAY);
  function along(name, whom = 'brim', { gap = 1.1, move = 'stand' } = {}) {
    const who = people[name], o = people[whom]; if (!who || who === brim || o === who || (whom && !o)) throw new Error(`${name} can't walk along with ${whom}`);
    if (!whom) { if (walks.has(who)) release(name); return; } const was = walks.get(who); if (was?.whom === o) { was.gap = gap; was.move = move; return; }   // told the same again: they just go on
    drop(who); who.stays = who.m = null; who.until = 0; walks.set(who, { whom: o, gap, move, m: null, how: 'walk', wait: 0, going: false, began: 0, moves: false, aside: 0, side: 1, on: -9, lost: 0, pace: 0, dx: 0, dz: 0, was: [...o.at], phase: 0 });
  }
  const DOORWAYS = [...Object.values(G.DOORS), [G.ROOM.x, G.ROOM.z + 2.4], [G.UNDER.x - 3.02, G.UNDER.z - 2.7]], byDoor = (x, z) => DOORWAYS.some(([X, Z]) => Math.hypot(X - x, Z - z) < 1);
  const between = (a, x, z) => { const l = Math.hypot(x - a[0], z - a[2]), n = Math.ceil(l / 0.2); for (let i = 1; i < n; i++) if (!ground.free(a[0] + ((x - a[0]) * i) / n, a[2] + ((z - a[2]) * i) / n)) return false; return true; };
  const goodSpot = (who, x, z) => ground.stand(x, z) && !byDoor(x, z) && others(who).every((o) => Math.hypot(o.at[0] - x, o.at[2] - z) > NEAR + 0.15);
  const roomy = (x, z) => ground.stand(x + 0.3, z) && ground.stand(x - 0.3, z) && ground.stand(x, z + 0.3) && ground.stand(x, z - 0.3);
  // where to stand beside somebody: behind them, on the side one comes from. Never in a doorway, not behind a wall, and in a corner only if there's nothing else. ahead: how many seconds they're ahead of where they are now
  function post(who, { whom: o, gap, dx, dz, pace }, ahead = 0) {
    const at = [o.at[0] + dx * pace * ahead, 0, o.at[2] + dz * pace * ahead], back = o.turn + 180, px = who.at[0] - o.at[0], pz = who.at[2] - o.at[2], side = Math.sin((degrees(px, pz) - back) * G.DEG) < 0 ? -1 : 1;
    for (const any of [false, true]) for (const r of [gap, gap * 1.35, Math.max(0.62, gap * 0.75), gap * 1.8]) for (const off of [35, -35, 70, -70, 0, 105, -105, 140, -140, 180]) { const a = (back + off * side) * G.DEG, x = at[0] + Math.sin(a) * r, z = at[2] + Math.cos(a) * r; if (goodSpot(who, x, z) && (any || roomy(x, z)) && between(o.at, x, z)) return [x, z]; } return null;
  }
  // near somebody, but behind a house for the camera, so that nobody sees them turn up there
  function unseen(who, o) {
    const ux = Math.sin(view), uz = Math.cos(view); let best = null; if (G.indoors(o.at[0])) return null;
    for (const h of G.STUFF) if (h.house && !h.open && Math.hypot(h.x - o.at[0], h.z - o.at[2]) < 13) for (const off of [0, 0.8, -0.8]) for (let out = h.r * 0.8; 0.7 + out * SLOPE < h.tall * 0.7; out += 0.3) {
      const x = h.x - ux * out + uz * off, z = h.z - uz * out - ux * off, d = Math.hypot(x - o.at[0], z - o.at[2]); if (d < 1.1 || d > 13 || !goodSpot(who, x, z)) continue; if (!best || d < best.d) best = { d, at: [x, z] }; break;
    } return best?.at ?? null;
  }
  function accompany(who, w, dt) {
    const o = w.whom, d = far(o.at, who.at), pace = paces.get(who); if (!dt) { settle(who, 0); return; } if (ground.behind(o.at) !== ground.behind(who.at)) { face(who, degrees(o.at[0] - who.at[0], o.at[2] - who.at[2]), dt, 6); settle(who, dt); does(who, 'stand'); w.was = [...o.at]; w.m = null; w.lost = 0; return; }   // only Brim gets through under the gate
    const vx = (o.at[0] - w.was[0]) / dt, vz = (o.at[2] - w.was[2]) / dt, v = Math.hypot(vx, vz), jumped = v * dt > 1.5; w.was = [...o.at]; w.pace += ((jumped ? 0 : v) - w.pace) * Math.min(1, dt * 8); if (!jumped && v > 0.05) { w.dx = vx / v; w.dz = vz / v; } w.wait -= dt;
    // far behind, or no way there: beside them again. Out of sight if there's such a spot and a way from it, and otherwise simply there
    // A door is a jump like any other: then it's done at once, while the page is dark, and the next search waits twice as long for it
    const inside = G.indoors(o.at[0]) !== G.indoors(who.at[0]); if ((d > LOST || inside || w.lost > 4) && !o.falls && (w.wait <= 0 || jumped)) {
      w.wait = jumped ? SEARCH * 2 : SEARCH; const dark = unseen(who, o), way = dark && paths.find(dark, [o.at[0], o.at[2]]), to = way && paths.long(dark, way) < 18 ? dark : post(who, w); if (to) { who.at = [to[0], G.surface(...to), to[1]]; who.turn = degrees(o.at[0] - to[0], o.at[2] - to[1]); w.m = null; w.lost = 0; if (who !== umbel || umbel.move !== 'bury') go(who, 'stand', now); settle(who, 0); return; }
    }
    if (who === umbel) { if (umbel.move === 'bury') { go(umbel, 'emerge', now); return; } if (umbel.move === 'emerge' && now - umbel.since < 2.7) return; umbel.ease = 0.5; }   // out of the ground first
    // out of the way of whoever comes right at them, for a moment and always to the same side
    const px = who.at[0] - o.at[0], pz = who.at[2] - o.at[2], l = d || 1e-6, pushes = o === brim && b.against > 0.08 && d < 0.7; if (pushes) { w.dx = Math.sin(brim.turn * G.DEG); w.dz = Math.cos(brim.turn * G.DEG); }   // pushes: Brim has a key down and doesn't get past
    const comes = (w.pace > 0.15 || pushes) && d < 0.95 && (w.dx * px + w.dz * pz) / l > 0.1, was = MOVING.test(who.move); if (comes && now > w.aside) w.side = w.dx * pz - w.dz * px < 0 ? 1 : -1; if (comes) w.aside = now + 0.3;
    if (now < w.aside && d < 1.15) {
      const fast = Math.max(pace.walk, Math.min(w.pace, 1.8) * 1.1, pushes ? 0.9 : 0), aside = (k, on) => stepTo(who, w.dz * w.side * k + w.dx * on, -w.dx * w.side * k + w.dz * on, fast * dt, dt); w.m = null; if (aside(1, 0.5) || aside(0, 1) || aside(-1, 0.5) || aside(1, -0.6) || aside(-1, -0.6)) { does(who, 'walk'); strides(who, w, fast, dt, was); return; }   // in a corner, whichever way there is
    }
    // when it's time to go: they've moved on, or one stands in a doorway
    const moves = w.pace > (w.moves ? 0.1 : 0.3); w.moves = moves; if (!w.going && (d > w.gap + 0.7 || (d > w.gap + 0.3 && moves) || (!moves && byDoor(who.at[0], who.at[2])))) { w.going = true; w.began = now; w.m = null; }
    if (w.going && !o.falls) {
      if (w.wait <= 0 && (!w.m || w.m.again || w.m.done || Math.hypot(o.at[0] - w.m.whom[0], o.at[2] - w.m.whom[2]) > 0.5)) {
        w.wait = SEARCH; const to = post(who, w, moves ? 0.6 : 0), way = to && paths.find([who.at[0], who.at[2]], to, { near: true, avoid: others(who).filter((p) => (p === o ? !moves : !MOVING.test(p.move)) && far(p.at, who.at) < 8).map((p) => [p.at[0], p.at[2], NEAR + 0.16]) });
        if (way) w.m = { ...route(way), along: true, whom: [...o.at], stuck: w.m?.stuck ?? 0 }; else if (d > w.gap + 1.5) w.lost += SEARCH;
      }
      if (!moves && (w.m?.done || (d < w.gap + 0.12 && d > 0.6 && !byDoor(who.at[0], who.at[2])))) { w.going = false; w.m = null; w.lost = 0; }
      else {
        w.how = d > 3 || (w.how === 'run' && d > 2.2) ? 'run' : 'walk'; const near = Math.max(0, Math.min(1, (d - 3) / 4)), slow = who === umbel ? Math.min(1, (now - w.began) / 1.1) : 1;   // the further behind, the faster
        const fast = slow * (w.how === 'run' ? pace.run + (HURRY[nameOf(who)] - pace.run) * near : Math.max(pace.walk, Math.min(pace.walk * 1.75, w.pace * (0.5 + (0.5 * d) / w.gap)))), from = who.at; let on = false;
        if (w.m && !w.m.done) { w.m.how = w.how; if (travel(who, w.m, dt, fast)) w.m.done = true; else on = true; w.lost = far(who.at, from) < fast * dt * 0.2 ? w.lost + dt : 0; }
        if (!on && d > w.gap * 0.8) { const to = post(who, w, moves ? 0.6 : 0); if (to && between(who.at, ...to)) { const x = to[0] - who.at[0], z = to[1] - who.at[2], long = Math.hypot(x, z); if (long > 0.03) on = stepTo(who, x, z, Math.min(long, fast * dt), dt); if (on) does(who, w.how); } }   // until the next search: straight on, if nothing's in between
        if (on) { strides(who, w, fast, dt, was); return; }
      }
    }
    if (was && now - w.on < 0.12) { settle(who, dt); who.since = now - w.phase; return; }   // a step that didn't work out isn't a stop yet
    // there: turned to them, and then what they do while they stand
    const to = degrees(o.at[0] - who.at[0], o.at[2] - who.at[2]); face(who, to, dt, 6); settle(who, dt); does(who, off(who, to) < 12 && !moves ? w.move : 'stand');
  }
  // the legs go as far as the feet do, however fast that is
  function stepTo(who, x, z, long, dt) { const l = Math.hypot(x, z) || 1, to = ground.step(who.at, x / l, z / l, long, apart(who)); if (!to || Math.hypot(to[0] - who.at[0], to[1] - who.at[2]) < long * 0.2) return false; face(who, degrees(to[0] - who.at[0], to[1] - who.at[2]), dt); who.at = [to[0], who.at[1], to[1]]; settle(who, dt); return true; }
  function strides(who, w, fast, dt, was) { w.on = now; if (!MOVING.test(who.move)) return; w.phase = was ? w.phase + (dt * fast) / paces.get(who)[who.move === 'run' ? 'run' : 'walk'] : 0; who.since = now - w.phase; }

  // ---- Umbel: in the ground under the town, with only small caps to see. He comes up when Lilt's chime has called him, and nobody else can do that ----
  function rare(u, dt) {
    const d = Math.min(far(brim.at, u.at), far(candela.at, u.at) + 1), t = now - u.since; u.calm = d < 6 ? 0 : u.calm + dt;
    if (u.move === 'bury') { if (walker.called() && t > 0.2) go(u, 'emerge', now); return; }
    if (u.move === 'emerge') { if (t > 2.7) go(u, 'stand', now); return; }
    if (!walker.called()) { go(u, 'bury', now); return; }
    face(u, d < 6 ? degrees(brim.at[0] - u.at[0], brim.at[2] - u.at[2]) : u.turn, dt, 2); if (t > 5) go(u, { stand: 'speak', speak: 'look', look: 'stand' }[u.move], now);
  }

  // ---- Brim ----
  // how fast it goes, and how it is in the air. up: how high it is, or null on the ground. wanted: seconds since the key for a jump went down
  const BLOW = { lands: 0.2, over: 0.5 }, n = START, b = { vx: 0, vz: 0, up: null, vy: 0, wanted: 9, rising: false, fell: 0, landed: 9, against: 0 }, acts = []; let stride = 0;   // BLOW: seconds, as in Brim's model
  const calm = () => { Object.assign(b, { vx: 0, vz: 0, up: null, vy: 0, wanted: 9, rising: false, landed: 9, against: 0 }); brim.lift = 0; }, legs = (long) => { stride += long * LEGS[/run/.test(brim.move) ? 'run' : 'walk']; };
  function small(dt, dx, dz, fast, jump, near) {   // a moment of it. Along the ground and over it are the same: what stops it on foot stops it in the air
    b.wanted += dt; b.landed += dt; const under = ground.low(brim.at[0], brim.at[2]), may = b.up === null ? (X, Z) => near(X, Z) && (!walker.push || walker.push(brim.at, X, Z)) : (X, Z) => near(X, Z) && !ground.low(X, Z) && !(walker.stones?.(X, Z)); if (under) b.wanted = 9;   // no jumping under the gate, nor into it
    const most = (n.run / (b.up === null ? n.grip : n.air)) * dt, ex = dx * fast - b.vx, ez = dz * fast - b.vz, e = Math.hypot(ex, ez), k = e > most ? most / e : 1; b.vx += ex * k; b.vz += ez * k; const v = Math.hypot(b.vx, b.vz);
    if (v > 1e-3) { const to = ground.step(brim.at, b.vx / v, b.vz / v, v * dt, may, true); if (to) brim.at = [to[0], brim.at[1], to[1]]; else b.vx = b.vz = 0; } settle(brim, dt * 2);
    if (b.wanted <= n.early && b.up === null) { b.vy = (2 * n.high) / n.up; b.up = brim.at[1]; b.wanted = 9; b.rising = true; }
    if (b.rising && !jump && b.vy > 0) { b.vy *= n.cut; b.rising = false; } if (b.up === null) return;
    const vy = b.vy - ((2 * n.high) / (n.up * n.up)) * (b.vy > 0 ? 1 : n.fall) * dt; b.up += ((b.vy + vy) / 2) * dt; b.vy = vy; if (b.vy <= 0) { b.rising = false; if (b.up <= brim.at[1]) { b.up = null; b.fell = -b.vy; b.vy = 0; b.landed = 0; } }
  }
  function lead(dt, yaw) {   // by the keyboard, if nobody has told it anything
    if (brim.falls) {   // down the hole of the shortcut. Where that ends is the page's to say
      const t = now - brim.falls.since, out = Math.min(0.5, t * 1.4), [x, y, z] = brim.falls.from; brim.at = [x + brim.falls.dx * out, y - brim.falls.v * t - 7 * t * t, z + brim.falls.dz * out]; return;
    }
    if (brim.move === 'strike') { const t = now - brim.since; if (!brim.hit && t >= BLOW.lands) { brim.hit = true; brim.struck = slab?.strike(brim.at, now) ?? 'missed'; } if (t < BLOW.over) { settle(brim, dt); return; } go(brim, 'stand', now); }
    let x = 0, z = 0; for (const k of down) if (KEYS[k]) { x += KEYS[k][0]; z += KEYS[k][1]; }
    if (quiet) { x = z = 0; b.wanted = 9; idle = 0; } const asks = x || z || b.wanted < 1; if (asks) { posed = false; if (jobs.get(brim)?.told.done) drop(brim); } if (posed) return;   // a key ends what it was told, once it has done it and the scene is over
    const job = jobs.get(brim); if (job || acts.length) { x = z = 0; b.wanted = 9; if (acts.length || quiet || brim.holds || !job.told.done || job.move !== 'stand') idle = 0; else if ((idle += dt) > 7) drop(brim); }   // outside of a scene it gets bored of looking at the same thing
    if ((jobs.has(brim) || acts.length) && b.up === null) {   // lands first
      b.vx = b.vz = 0; brim.lift = 0; brim.ease = 0.15;
      while (acts.length) {   // a move, once. What it calls may ask for the next one
        const a = acts[0]; if (a.since === undefined) { a.since = now; brim.move = a.move; brim.since = now; } const t = now - a.since, over = t >= a.secs; while (a.at.length && (over || a.at[0][0] <= t)) a.at.shift()[1]();
        if (!over) { const to = job?.look && toward(brim, job.look); if (to !== null && to !== undefined) face(brim, to, dt, 14); settle(brim, dt); return; } if (acts[0] === a) acts.shift(); a.told.done = true; a.then?.();
      }
      if (jobs.has(brim)) { obey(brim, jobs.get(brim), dt); return; }
    }
    const l = Math.hypot(x, z), c = Math.cos(yaw), s = Math.sin(yaw), dx = l ? (x * c + z * s) / l : 0, dz = l ? (-x * s + z * c) / l : 0, slow = down.has('Shift'), was = brim.at;   // up on the keyboard is away from the camera
    if (l && ground.opened && b.vy <= 0 && G.hatch(brim.at[0] + dx * 0.1, brim.at[2] + dz * 0.1) < 0.12 && G.hatch(brim.at[0] + dx * 0.4, brim.at[2] + dz * 0.4) < 0) { brim.falls = { since: now, from: [...brim.at], dx, dz, v: -b.vy }; brim.ease = 0.1; go(brim, 'fall', now); b.up = null; b.vx = b.vz = b.vy = 0; return; }   // out of the air, too: then lift stays, and it all goes down together
    if (l) face(brim, degrees(dx, dz), dt, 16); const many = Math.max(1, Math.ceil(dt / (1 / 120) - 1e-6)), may = apart(brim); for (let i = 0; i < many; i++) small(dt / many, dx, dz, (slow ? BRIM.walk : BRIM.run) * (walker.leaning?.() ? 0.42 : 1), down.has(' ') && !quiet, may);
    const long = Math.hypot(brim.at[0] - was[0], brim.at[2] - was[2]), pace = dt ? long / dt : 0; brim.lift = b.up === null ? 0 : Math.max(0, b.up - brim.at[1]); if (l || b.up !== null || quiet || brim.holds) idle = 0; else if (!job) idle += dt;
    b.against = l && pace < 0.5 * (slow ? BRIM.walk : BRIM.run) ? b.against + dt : 0; brim.ease = b.up !== null || b.landed < 0.05 ? 0.06 : l || b.landed < 0.3 ? 0.1 : 0.2;
    if (b.up !== null) go(brim, b.vy > 0 ? 'rise' : 'fall', now); else if (l) { legs(long); does(brim, b.against < 0.12 ? (slow ? 'walk' : 'run') : pace > 0.15 ? 'walk' : 'stand'); }   // against a wall it doesn't run on the spot
    else if (b.landed < 0.2 && b.fell > 2.5) go(brim, 'land', now); else does(brim, idle > 14 ? 'sit' : idle > 7 ? 'look' : 'stand');
  }
  const walker = {
    brim, candela, lilt, umbel, ...others_, ground, paths,
    push: null, stones: null, leaning: null,   // for the page to set: Brim walks against something that can be pushed (from, x, z), what of it is in the way, and whether it's pushing right now
    called: () => false,   // for the page to set: has Umbel been called, and not left again?
    waits: () => null,   // for the page to set: where somebody is who hasn't come home yet, by name: { at, turn, move }, or null once they live in the town
    lit: () => [], saw: () => {},   // for the page to set: which doors have a lamp on because somebody has come home ('house_3', ...), and who wants to know what a skrill did because of Brim ('6.1' to '6.4', the options of interaction 6)
    key(k, on) { const n = k.length === 1 ? k.toLowerCase() : k; if (on) { if (n === ' ' && !down.has(n)) b.wanted = 0; down.add(n); } else down.delete(n); return !!KEYS[n] || n === ' '; }, still() { down.clear(); },   // holding the key is one jump, not one after the other
    put(who, x, z, turn) {
      const job = jobs.get(who); if (G.indoors(x) !== G.indoors(who.at[0])) { if (job) job.m = null; if (who !== brim) who.until = 0; }   // into the room or out of it: the way they were on ends here
      who.at = [x, G.surface(x, z), z]; if (turn !== undefined) who.turn = turn; if (who === brim) calm(); else who.m = null;
    },
    strike() { if (brim.falls || posed || quiet || brim.holds || acts.length || jobs.get(brim)?.told.done === false || brim.move === 'strike' || b.up !== null) return; drop(brim); const { far, dx, dz } = beside(brim.at[0], brim.at[2]); if (!slab?.broken() && far > 0 && far < 1.4) brim.turn = degrees(dx, dz); b.vx = b.vz = 0; brim.move = 'strike'; brim.since = now; brim.hit = false; brim.struck = null; idle = 0; },   // it turns to the slab by itself when that's near
    // down into the hole, from its edge
    drop() { const [x, y, z] = brim.at, dx = G.SHORT.x - x, dz = G.SHORT.z - z, l = Math.hypot(dx, dz) || 1; drop(brim); acts.length = 0; brim.falls = { since: now, from: [x, y, z], dx: (dx / l) * 2.2, dz: (dz / l) * 2.2, v: -2.4 }; brim.ease = 0.1; go(brim, 'fall', now); calm(); },
    visit(name) { const [x, z, turn] = name === 'shortcut' ? [G.SHORT.x, G.SHORT.z - 1.6, 180] : PLACES[name]; brim.falls = null; drop(brim); this.put(brim, x, z, turn); idle = 0; posed = false; go(brim, 'stand', now); },
    pose(move) { posed = true; calm(); go(brim, move, now); },   // stays like this, for pictures and for the speed tests
    skip(n) { const s = ROUND[n]; drop(candela); walks.delete(candela); this.put(candela, s.x, s.z); candela.i = n; candela.until = 0; },
    resume() { posed = false; },
    // ---- for scenes ----
    hold(on = true) { quiet = !!on; idle = 0; b.wanted = 9; if (on) posed = false; }, get held() { return quiet; },   // Brim stands, whatever keys are pressed. Whoever holds one down goes on when it's over
    // Brim does a move once and stands still for it. at: [[seconds, function], ...]. One after the other, if there are several. It gives back { done }
    act(move, { secs = 0.9, at = [], then } = {}) { const told = { done: false }; acts.push({ move, secs, at: [...at].sort((p, q) => p[0] - q[0]), then, told }); posed = false; return told; }, get acting() { return acts.length > 0; },
    direct, look, release, along, directed: (name) => jobs.get(people[name])?.told ?? null,
    get with() { return Object.fromEntries([...walks].map(([who, w]) => [nameOf(who), nameOf(w.whom)])); },   // who walks along with whom: { lilt: 'brim' }
    // what Lilt is doing, in a word. Singing and napping are that whoever asked for it. 'walking' is all the rest of his round: on the way, waving, looking about
    get lilts() { const { move } = lilt; return walks.has(lilt) ? 'along' : move === 'nap' ? 'napping' : move === 'sing' ? 'singing' : jobs.has(lilt) || lilt.stays ? 'told' : far(lilt.at, [G.RUIN.x, 0, G.RUIN.z]) < 3.4 ? 'at the ruin' : 'walking'; },
    update(t, dt, yaw) {
      now = t; if (yaw !== undefined) view = yaw; ground.opened = !!slab?.open(t); if (dt) paths.learn(0.4); lead(dt, yaw);
      for (const [who, round] of [[candela, ROUND], [lilt, LILT]]) if (jobs.has(who)) obey(who, jobs.get(who), dt); else if (walks.has(who)) accompany(who, walks.get(who), dt); else if (G.indoors(who.at[0])) stay(who, dt); else { if (who.stays) rejoin(nameOf(who)); follow(who, round, dt); }
      for (const name in others_) {
        const who = others_[name], spot = walker.waits(name); if (jobs.has(who)) { obey(who, jobs.get(who), dt); if (spot && far(who.at, spot.at) < 0.1) who.at = [...spot.at]; continue; } if (walks.has(who)) { accompany(who, walks.get(who), dt); continue; }   // at: still on the seat they were found on
        if (spot) { who.at = [...spot.at]; who.turn = spot.turn; go(who, spot.move, now); who.waited = true; } else { if (who.waited) { who.waited = false; rejoin(name); } follow(who, RESIDENTS[name].round, dt); }
      }
      const told = jobs.get(umbel); if (told) { obey(umbel, told, dt); if (told.home && told.told.done) { drop(umbel); umbel.calm = 0; } } else if (walks.has(umbel)) accompany(umbel, walks.get(umbel), dt); else { umbel.ease = undefined; rare(umbel, dt); }
      animals.update(t, dt);
    },
  };
  const animals = makeAnimals({ ground, brim, others: [candela, lilt], page: walker }); walker.skrills = animals.skrills; walker.imobas = animals.imobas;
  return walker;
}
export const ROUNDS = { candela: ROUND, lilt: LILT, ...Object.fromEntries(Object.entries(RESIDENTS).map(([name, r]) => [name, r.round])) };
