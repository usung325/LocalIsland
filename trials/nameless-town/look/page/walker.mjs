// Who is where, and what everyone does. Brim goes by the keyboard, and runs and jumps with the cave's numbers (START in body.mjs). Candela
// walks around by herself, on a round through the town, to the decaying house and to the cave mouth. Lilt has a small round of his own.
// Umbel, the skrills and the imobas follow their sheets. A scene can tell Brim, Candela, Lilt and Umbel where to go, what to do and what to
// look at: hold(), direct(), look(), act() and release() at the bottom.
// It's only walking about: what she really does with her day comes with the brain (PLAN.md, step 5). No page is needed for this file.
import * as G from './geo.mjs';
import { covers } from './pieces.mjs';
import { beside } from './slab.mjs';
import { START } from './body.mjs';
import { makePaths } from './paths.mjs';

export const SPEED = { walk: 0.69, run: 1.78 };   // metres a second: Candela's. The others have theirs further down
export const BRIM = { walk: 0.9, get run() { return START.run; } };   // Brim's: it runs, and walks while Shift is held
const KEYS = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] }, degrees = (dx, dz) => (Math.atan2(dx, dz) * 180) / Math.PI, far = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

// ---- where one can walk ----
export function makeGround(solids) {
  const masks = Object.fromEntries(Object.entries(solids).map(([k, m]) => [k, { ...m, on: Uint8Array.from(atob(m.on), (c) => c.charCodeAt(0)) }]));
  const things = [...G.STUFF, ...G.OPENED].filter((s) => s.solid && masks[s.model.split('--')[0]]).map((s) => ({ ...s, mask: masks[s.model.split('--')[0]], c: Math.cos(s.way * G.DEG), q: Math.sin(s.way * G.DEG), out: s.lean ? s.r * 0.75 : s.r * 1.6 + 1.5 }));
  let opened = false;   // is the hole of the shortcut free?
  const blocked = (x, z) => Math.hypot(x - G.FIRE.x, z - G.FIRE.z) < 0.42 || things.some((s) => {
    if (s.id === (opened ? 'closed_1' : 'open_1')) return false; const a = x - s.x, b = z - s.z; if (Math.abs(a) > s.out || Math.abs(b) > s.out || Math.hypot(a, b) >= s.out) return false; return s.lean || covers(s.mask, (a * s.c - b * s.q) / s.size, (a * s.q + b * s.c) / s.size);
  });
  const free = (x, z) => G.rimBody(x, z) > 0.45 && G.pit(x, z) > 0.12 && G.hatch(x, z) > 0.12 && !blocked(x, z);   // nobody steps into a hole by themselves
  // the cliffs beside the gate. How steep the spot itself is has to count, or many small steps would add up to a way over them
  const cliff = (x, z) => G.AREA.ridge(x, z) > -4 && Math.hypot(G.surface(x + 0.12, z) - G.surface(x - 0.12, z), G.surface(x, z + 0.12) - G.surface(x, z - 0.12)) > 0.24 * 1.5;
  const stand = (x, z) => free(x, z) && !cliff(x, z);
  // from one spot to the next: free, and not too steep. Whoever stands where nobody can stand may always get out, and down from a cliff
  const may = (x, z, X, Z) => { if (!free(X, Z)) return !free(x, z); const up = G.surface(X, Z) - G.surface(x, z); return Math.abs(up) < 0.1 + Math.hypot(X - x, Z - z) * 1.25 && (!cliff(X, Z) || (up <= 0 && cliff(x, z))); };
  // a step. If something is in the way, along it: the first of these turns that works
  const TURNS = [0, 18, -18, 36, -36, 54, -54, 72, -72, 86, -86].map((d) => d * G.DEG);
  function step([x, , z], dx, dz, long, also = () => true) {
    for (const t of TURNS) { const c = Math.cos(t), s = Math.sin(t), l = long * Math.max(0.12, c), X = x + (dx * c + dz * s) * l, Z = z + (dz * c - dx * s) * l; if (may(x, z, X, Z) && also(X, Z)) return [X, Z]; }
    return null;
  }
  return { free, stand, may, step, blocked, height: G.surface, get opened() { return opened; }, set opened(on) { opened = on; } };
}

// ---- the rounds. A stop: where, how to get there, what to do there and for how many seconds, and which way to look ----
const stop = (x, z, how = 'walk', what, secs = 0, turn) => ({ x, z, how, what, secs, turn }), [HX, HZ] = G.DOORS.home, EAST = [[9, 2.2], [20, 3.9], [30.5, 4.9]], WEST = [[-9, 2], [-24, 3.8], [-40, -0.6], [-54, 1.8], [-56.8, 1.6], [-56.2, 6.6], [-56.3, 9.6]];
export const ROUND = [
  stop(HX, HZ, 'walk', 'look', 4), stop(-5, 2, 'walk'), stop(-9.3, 1.5, 'walk', 'look', 7, 205), stop(-9.3, 1.5, 'walk', 'sit', 9, 205), stop(-5, 2.2, 'walk'), stop(1, 1.2, 'walk'), stop(2.4, -1.4, 'walk', 'sit', 12, 150),
  stop(1.1, -4, 'walk'), stop(1.2, -9, 'run'), stop(1.6, -14.4, 'walk', 'look', 5, 180), stop(1.1, -4, 'run'), stop(1.4, 1, 'run'),
  ...EAST.map(([x, z]) => stop(x, z, 'run')), stop(35.6, 5.6, 'walk', 'look', 8, 185), ...[...EAST].reverse().map(([x, z]) => stop(x, z, 'walk')), stop(1, 1.5, 'walk', 'stand', 3),
  ...WEST.map(([x, z]) => stop(x, z, 'run')), stop(-57.6, 10.9, 'walk', 'look', 7, 290), ...[...WEST].reverse().map(([x, z]) => stop(x, z, 'run')), stop(-5, 2, 'walk'),
];
const LILT = [stop(4.4, 5.2, 'walk', 'look', 5, 30), stop(4.4, 5.2, 'walk', 'sing', 14, 30), stop(-1.6, 4.4, 'walk', 'wave', 3, 30), stop(-1.6, 4.4, 'walk', 'sing', 10, 30), stop(-6.4, 4.8, 'walk', 'nap', 26, 60), stop(-6.4, 4.8, 'walk', 'look', 4, 200), stop(0.6, 6.2, 'run', 'stand', 4, 30)];
export const PLACES = { town: [1.6, 3, 20], home: [HX + 1.2, HZ + 1.4, 215], 'the gate': [2, -14.6, 180], 'cave mouth': [-57.6, 8.8, 270], dunes: [-88, -5.6, 270], 'closed passage': [-25.4, 5.4, 0], 'decaying house': [35.8, 5.2, 180], 'the rubble': [38.2, 4.4, 90] };

// somebody who walks. at: where the feet are, or the shadow while Brim is in the air
const person = (x, z, turn = 0) => ({ at: [x, G.surface(x, z), z], turn, move: 'stand', since: 0 });
const face = (who, to, dt, fast = 9) => { const d = ((((to - who.turn) % 360) + 540) % 360) - 180; who.turn += d * Math.min(1, dt * fast); };
const settle = (who, dt) => { const [x, y, z] = who.at, to = G.surface(x, z); who.at = [x, dt ? y + (to - y) * Math.min(1, dt * 14) : to, z]; };

const LILTS = { walk: 0.52, run: 1.05 }, FLOATS = { walk: 0.6, run: 1.2 };   // Lilt's metres a second, and Umbel's: he has no legs, so he floats
const NEAR = 0.42, MOVING = /walk|run|fly/, CARRY = { stand: 'carry', walk: 'carry_walk', run: 'carry_run' };   // nobody comes nearer to anybody than this, and what Brim does instead while it has something in its hands
const LEGS = { walk: 1 / SPEED.walk, run: 0.36 / 0.86 };   // seconds of the move for each metre, so that its legs go as far as it goes. The one for running is the cave's
const spotOf = (at) => (Array.isArray(at) ? (at.length < 3 ? [at[0], 0, at[1]] : at) : at.at);

export function makeWalker(ground, slab = null) {
  let now = 0;
  const brim = { ...person(1.6, 3, 20), lift: 0, holds: null }, candela = { ...person(HX, HZ, 36), i: 0, until: 4 }, lilt = { ...person(4.4, 5.2, 30), i: 0, until: 0 }, umbel = { ...person(-54.6, 12.6, 20), move: 'bury', since: -60, calm: 0 };
  const people = { brim, candela, lilt, umbel }, paces = new Map([[brim, BRIM], [candela, SPEED], [lilt, LILTS], [umbel, FLOATS]]), den = [umbel.at[0], umbel.at[2]], paths = makePaths(ground);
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
    const to = ground.step(brim.at, dx / l, dz / l, 0.7 * dt, apart(brim, others(brim).filter((o) => o !== who))); if (to) { brim.at = [to[0], brim.at[1], to[1]]; idle = 0; }
  }
  function travel(who, m, dt, fast) {
    const end = m.way.length - 1; let [X, Z] = m.way[m.n], d = Math.hypot(X - who.at[0], Z - who.at[2]);
    while (d < (m.n < end ? 0.12 : 0.02)) { if (m.n === end) return true; [X, Z] = m.way[++m.n]; d = Math.hypot(X - who.at[0], Z - who.at[2]); }
    m.look -= dt; if (m.look <= 0 && (m.stuck > 0.25 || inTheWay(who, m))) { around(who, m); m.look = m.stuck > 0.25 ? 0.8 : 0.4; [X, Z] = m.way[m.n]; d = Math.hypot(X - who.at[0], Z - who.at[2]) || 1e-6; }
    const long = Math.min(fast * dt, d), to = ground.step(who.at, (X - who.at[0]) / d, (Z - who.at[2]) / d, long, m.stuck > 3 ? undefined : apart(who)), gone = to ? d - Math.hypot(X - to[0], Z - to[1]) : 0;   // whoever has been stood in the way of for three seconds goes past anyway: better than there for good
    m.stuck = gone > long * 0.25 ? Math.max(0, m.stuck - dt * 2) : m.stuck + dt; if (m.stuck > 0.6) nudge(who, dt);
    if (to) { if (Math.hypot(to[0] - who.at[0], to[1] - who.at[2]) > 1e-4) face(who, degrees(to[0] - who.at[0], to[1] - who.at[2]), dt); if (who === brim) legs(Math.hypot(to[0] - who.at[0], to[1] - who.at[2])); who.at = [to[0], who.at[1], to[1]]; }
    does(who, m.stuck > 0.4 && !to ? 'stand' : m.how); settle(who, dt); return false;
  }
  // a move, as this one does it
  function does(who, move) { go(who, who === umbel && MOVING.test(move) ? 'fly' : who === brim && brim.holds && CARRY[move] ? CARRY[move] : move, now); if (who === brim && MOVING.test(brim.move)) brim.since = now - stride; }

  // ---- the rounds, one stop after the other ----
  function follow(who, round, dt) {
    if (who.until) { if (now < who.until) { const { turn } = round[who.i]; if (turn !== undefined) face(who, turn, dt, 5); return; } who.until = 0; who.i = (who.i + 1) % round.length; }
    const s = round[who.i]; if (who.m?.i !== who.i) who.m = { ...route([[s.x, s.z]], s.how), i: who.i, waits: 0 };
    const { m } = who, dx = m.way[m.n][0] - who.at[0], dz = m.way[m.n][1] - who.at[2], met = far(brim.at, who.at) < 0.75 && ((brim.at[0] - who.at[0]) * dx + (brim.at[2] - who.at[2]) * dz) > 0;
    m.waits = met ? m.waits + dt : 0; if (met && m.waits < 1.6) { go(who, 'stand', now); return; }   // Brim is in the way: waits a moment, and then goes around it
    if (!travel(who, m, dt, paces.get(who)[m.how])) return; who.m = null;
    if (s.what) { go(who, s.what, now); who.until = now + s.secs; } else who.i = (who.i + 1) % round.length;
  }

  // ---- being told what to do, by a scene ----
  // told: what the scene gets back. done: there, and turned. over: the move's seconds are over. off: something else has been told since, or
  // nothing any more. missed: how many metres away from the spot they ended up, because one can't get there
  const jobs = new Map(), drop = (who) => { const job = jobs.get(who); if (job) { job.told.off = true; jobs.delete(who); } };
  function direct(name, { to, how = 'walk', turn, move = 'stand', secs } = {}) {
    const who = people[name]; if (!who) throw new Error(`nobody here is called ${name}`);
    const was = jobs.get(who)?.look, told = { done: false, over: false, off: false, missed: 0 }, job = { told, turn, move, secs, look: to || turn !== undefined ? null : was ?? null, m: null, came: !!to }; drop(who); jobs.set(who, job);   // whoever is only told to do something keeps looking where they looked
    if (to) { if (to.length > 2) to = [to[0], to[2]]; const at = [who.at[0], who.at[2]], way = paths.find(at, to, { near: true }) ?? [at], end = way[way.length - 1]; told.missed = +Math.hypot(end[0] - to[0], end[1] - to[1]).toFixed(2); job.m = route(way, how); }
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
    const who = people[name]; if (!jobs.has(who)) return; drop(who); if (who === brim) { idle = 0; return; }
    const at = [who.at[0], who.at[2]]; if (who === umbel) { if (Math.hypot(at[0] - den[0], at[1] - den[1]) > 0.3) direct(name, { to: den }); if (jobs.has(who)) jobs.get(who).home = true; umbel.calm = 0; return; }
    const round = ROUNDS[name], tries = round.map((s, i) => ({ s, i, by: Math.hypot(s.x - at[0], s.z - at[1]) + (s.what ? 0 : 3) })).sort((a, b) => a.by - b.by || b.i - a.i).filter((a, n, all) => all.findIndex((b) => b.s.x === a.s.x && b.s.z === a.s.z) === n).slice(0, 3);
    let best = null; for (const { s, i, by } of tries) { if (best && best.by <= by) break; const way = paths.find(at, [s.x, s.z]); if (!way) continue; const long = paths.long(at, way), cost = long + (s.what ? 0 : 3); if (!best || cost < best.by) best = { by: cost, i, way, long }; }
    who.until = 0; who.i = best?.i ?? tries[0].i; const s = round[who.i]; who.m = { ...route(best?.way ?? [[s.x, s.z]], best?.long > 12 ? 'run' : 'walk'), i: who.i, waits: 0 };
  }

  // ---- skrills: they stand about, chitter and turn. When somebody comes near they run, and dig themselves in. A mound is left, and
  // when nobody is around any more, there's one somewhere else ----
  const HAUNTS = [[-33, 9.5], [-45, 8], [-47.5, -6.5], [-72, 7], [-83, -11.5], [-30, -8], [-66, -9.5], [-41, 12], [-92, 3.4], [22, 10.5]], near = (at) => Math.min(far(brim.at, at), far(candela.at, at));
  const haunt = (n, not) => HAUNTS.filter(([x, z]) => !not.some((s) => Math.hypot(s.at[0] - x, s.at[2] - z) < 6) && Math.hypot(brim.at[0] - x, brim.at[2] - z) > 9 && ground.free(x, z)).sort((a, b) => G.chance(a[0], n) - G.chance(b[0], n))[0];
  const skrills = Array.from({ length: 4 }, (_, i) => ({ ...person(...HAUNTS[i], 40 + i * 80), until: 2 + i * 1.7, n: i, last: { at: [HAUNTS[i][0], 0, HAUNTS[i][1]] } }));
  function skrill(s, dt) {
    const d = near(s.at), who = far(brim.at, s.at) < far(candela.at, s.at) ? brim : candela;
    if (s.move === 'burrow') { if (now - s.since > 14 && d > 15) { const to = haunt((s.n += 7), [...skrills.filter((o) => o !== s), s.last]); if (to) { s.last = { at: [to[0], 0, to[1]] }; s.at = [to[0], G.surface(...to), to[1]]; s.move = 'stand'; s.since = now; s.until = now + 3; } } return; }
    if (s.move === 'flee') {
      const dx = s.at[0] - who.at[0], dz = s.at[2] - who.at[2], l = Math.hypot(dx, dz) || 1, to = now - s.since < 2.4 && d < 6 ? ground.step(s.at, dx / l, dz / l, 2.7 * dt) : null; if (!to) { go(s, 'burrow', now); return; }
      face(s, degrees(to[0] - s.at[0], to[1] - s.at[2]), dt, 14); s.at = [to[0], s.at[1], to[1]]; settle(s, dt); return;
    }
    if (d < 3) { go(s, 'flee', now); return; }
    if (now > s.until) { const pick = G.chance(++s.n, Math.round(s.at[0])); s.move = pick < 0.45 ? 'stand' : pick < 0.75 ? 'chitter' : 'turn'; s.since = now; s.until = now + (s.move === 'turn' ? 2.6 : 2.5 + pick * 6); }
  }

  // ---- Umbel: in the ground near the cave mouth, with only small caps to see. Comes up when somebody stands there, and goes back when they leave ----
  function rare(u, dt) {
    const d = Math.min(far(brim.at, u.at), far(candela.at, u.at) + 1), t = now - u.since; u.calm = d < 6 ? 0 : u.calm + dt;
    if (u.move === 'bury') { if (d < 2.6 && t > 3) go(u, 'emerge', now); return; }
    if (u.move === 'emerge') { if (t > 2.7) go(u, 'stand', now); return; }
    if (u.calm > 4) { go(u, 'bury', now); return; }
    face(u, d < 6 ? degrees(brim.at[0] - u.at[0], brim.at[2] - u.at[2]) : u.turn, dt, 2); if (t > 5) go(u, { stand: 'speak', speak: 'look', look: 'stand' }[u.move], now);
  }

  // ---- imobas: they drift in the shaft, so for now one sees them where it opens, in the hole of the cave mouth and over it ----
  const { x: MX, z: MZ } = G.MOUTH, imobas = [0, 1].map((i) => ({ at: [MX, -1, MZ], turn: 20, move: 'drift', since: 0, i }));
  function imoba(m, dt) {
    const t = now * 0.11 + m.i * 2.6, up = -1.1 + 1.5 * (0.5 + 0.5 * Math.sin(t)) * 1.3; m.at = [MX - 0.5 + m.i * 1.25 + Math.sin(now * 0.17 + m.i * 3) * 0.4, up, MZ + (up > -0.6 ? 0.35 : 0.1) + m.i * 0.25];
    const close = far(brim.at, m.at) < 2.6; go(m, close ? 'notice' : 'drift', now); face(m, close ? degrees(brim.at[0] - m.at[0], brim.at[2] - m.at[2]) : 20 + 50 * Math.sin(t * 1.7), dt, 1.5);
  }

  // ---- Brim ----
  // how fast it goes, and how it is in the air. up: how high it is, or null on the ground. wanted: seconds since the key for a jump went down
  const BLOW = { lands: 0.2, over: 0.5 }, n = START, b = { vx: 0, vz: 0, up: null, vy: 0, wanted: 9, rising: false, fell: 0, landed: 9, against: 0 }, acts = []; let stride = 0;   // BLOW: seconds, as in Brim's model
  const calm = () => { Object.assign(b, { vx: 0, vz: 0, up: null, vy: 0, wanted: 9, rising: false, landed: 9, against: 0 }); brim.lift = 0; }, legs = (long) => { stride += long * LEGS[/run/.test(brim.move) ? 'run' : 'walk']; };
  function small(dt, dx, dz, fast, jump, may) {   // a moment of it. Along the ground and over it are the same: what stops it on foot stops it in the air
    b.wanted += dt; b.landed += dt;
    const most = (n.run / (b.up === null ? n.grip : n.air)) * dt, ex = dx * fast - b.vx, ez = dz * fast - b.vz, e = Math.hypot(ex, ez), k = e > most ? most / e : 1; b.vx += ex * k; b.vz += ez * k; const v = Math.hypot(b.vx, b.vz);
    if (v > 1e-3) { const to = ground.step(brim.at, b.vx / v, b.vz / v, v * dt, may); if (to) brim.at = [to[0], brim.at[1], to[1]]; else b.vx = b.vz = 0; } settle(brim, dt * 2);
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
    if (l) face(brim, degrees(dx, dz), dt, 16); const many = Math.max(1, Math.ceil(dt / (1 / 120) - 1e-6)), may = apart(brim); for (let i = 0; i < many; i++) small(dt / many, dx, dz, slow ? BRIM.walk : BRIM.run, down.has(' ') && !quiet, may);
    const long = Math.hypot(brim.at[0] - was[0], brim.at[2] - was[2]), pace = dt ? long / dt : 0; brim.lift = b.up === null ? 0 : Math.max(0, b.up - brim.at[1]); if (l || b.up !== null || quiet || brim.holds) idle = 0; else if (!job) idle += dt;
    b.against = l && pace < 0.5 * (slow ? BRIM.walk : BRIM.run) ? b.against + dt : 0; brim.ease = b.up !== null || b.landed < 0.05 ? 0.06 : l || b.landed < 0.3 ? 0.1 : 0.2;
    if (b.up !== null) go(brim, b.vy > 0 ? 'rise' : 'fall', now); else if (l) { legs(long); does(brim, b.against < 0.12 ? (slow ? 'walk' : 'run') : pace > 0.15 ? 'walk' : 'stand'); }   // against a wall it doesn't run on the spot
    else if (b.landed < 0.2 && b.fell > 2.5) go(brim, 'land', now); else does(brim, idle > 14 ? 'sit' : idle > 7 ? 'look' : 'stand');
  }
  return {
    brim, candela, lilt, umbel, skrills, imobas, ground, paths,
    key(k, on) { const n = k.length === 1 ? k.toLowerCase() : k; if (on) { if (n === ' ' && !down.has(n)) b.wanted = 0; down.add(n); } else down.delete(n); return !!KEYS[n] || n === ' '; }, still() { down.clear(); },   // holding the key is one jump, not one after the other
    put(who, x, z, turn) { who.at = [x, G.surface(x, z), z]; if (turn !== undefined) who.turn = turn; if (who === brim) calm(); else who.m = null; },
    strike() { if (brim.falls || posed || quiet || brim.holds || acts.length || jobs.get(brim)?.told.done === false || brim.move === 'strike' || b.up !== null) return; drop(brim); const { far, dx, dz } = beside(brim.at[0], brim.at[2]); if (!slab?.broken() && far > 0 && far < 1.4) brim.turn = degrees(dx, dz); b.vx = b.vz = 0; brim.move = 'strike'; brim.since = now; brim.hit = false; brim.struck = null; idle = 0; },   // it turns to the slab by itself when that's near
    visit(name) { const [x, z, turn] = name === 'shortcut' ? [G.SHORT.x, G.SHORT.z - 1.6, 180] : PLACES[name]; brim.falls = null; drop(brim); this.put(brim, x, z, turn); idle = 0; posed = false; go(brim, 'stand', now); },
    pose(move) { posed = true; calm(); go(brim, move, now); },   // stays like this, for pictures and for the speed tests
    skip(n) { const s = ROUND[n]; drop(candela); this.put(candela, s.x, s.z); candela.i = n; candela.until = 0; },
    resume() { posed = false; },
    // ---- for scenes ----
    hold(on = true) { quiet = !!on; idle = 0; b.wanted = 9; if (on) posed = false; }, get held() { return quiet; },   // Brim stands, whatever keys are pressed. Whoever holds one down goes on when it's over
    // Brim does a move once and stands still for it. at: [[seconds, function], ...]. One after the other, if there are several. It gives back { done }
    act(move, { secs = 0.9, at = [], then } = {}) { const told = { done: false }; acts.push({ move, secs, at: [...at].sort((p, q) => p[0] - q[0]), then, told }); posed = false; return told; }, get acting() { return acts.length > 0; },
    direct, look, release, directed: (name) => jobs.get(people[name])?.told ?? null,
    update(t, dt, yaw) {
      now = t; ground.opened = !!slab?.open(t); if (dt) paths.learn(0.4); lead(dt, yaw);
      for (const [who, round] of [[candela, ROUND], [lilt, LILT]]) if (jobs.has(who)) obey(who, jobs.get(who), dt); else follow(who, round, dt);
      const told = jobs.get(umbel); if (told) { obey(umbel, told, dt); if (told.home && told.told.done) { drop(umbel); umbel.calm = 0; } } else { umbel.ease = undefined; rare(umbel, dt); }
      for (const s of skrills) skrill(s, dt); for (const m of imobas) imoba(m, dt);
    },
  };
}
export const ROUNDS = { candela: ROUND, lilt: LILT };
