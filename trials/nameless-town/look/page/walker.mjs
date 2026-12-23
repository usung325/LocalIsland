// Who is where, and what everyone does. Brim goes by the keyboard. Candela walks around by herself, on a round through the town, to the
// decaying house and to the cave mouth. Lilt has a small round of his own. Umbel, the skrills and the imobas follow their sheets.
// It's only walking about: what she really does with her day comes with the brain (PLAN.md, step 5). No page is needed for this file.
import * as G from './geo.mjs';
import { covers } from './pieces.mjs';
import { beside } from './slab.mjs';

export const SPEED = { walk: 0.69, run: 1.78 };
const KEYS = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] }, degrees = (dx, dz) => (Math.atan2(dx, dz) * 180) / Math.PI, far = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

// ---- where one can walk ----
export function makeGround(solids) {
  const masks = Object.fromEntries(Object.entries(solids).map(([k, m]) => [k, { ...m, on: Uint8Array.from(atob(m.on), (c) => c.charCodeAt(0)) }]));
  const things = [...G.STUFF, ...G.OPENED].filter((s) => s.solid && masks[s.model.split('--')[0]]).map((s) => ({ ...s, mask: masks[s.model.split('--')[0]], c: Math.cos(s.way * G.DEG), q: Math.sin(s.way * G.DEG) }));
  let opened = false;   // is the hole of the shortcut free?
  const blocked = (x, z) => Math.hypot(x - G.FIRE.x, z - G.FIRE.z) < 0.42 || things.some((s) => {
    if (s.id === (opened ? 'closed_1' : 'open_1')) return false; const a = x - s.x, b = z - s.z, d = Math.hypot(a, b); if (s.lean) return d < s.r * 0.75; return d < s.r * 1.6 + 1.5 && covers(s.mask, (a * s.c - b * s.q) / s.size, (a * s.q + b * s.c) / s.size);
  });
  const free = (x, z) => G.rimBody(x, z) > 0.45 && G.pit(x, z) > 0.12 && G.hatch(x, z) > 0.12 && !blocked(x, z);   // nobody steps into a hole by themselves
  // from one spot to the next: free, and not too steep. Whoever stands where nobody can stand may always get out
  const may = (x, z, X, Z) => (free(X, Z) ? Math.abs(G.surface(X, Z) - G.surface(x, z)) < 0.1 + Math.hypot(X - x, Z - z) * 1.25 : !free(x, z));
  // a step. If something is in the way, along it: the first of these turns that works
  const TURNS = [0, 18, -18, 36, -36, 54, -54, 72, -72, 86, -86].map((d) => d * G.DEG);
  function step([x, , z], dx, dz, long, also = () => true) {
    for (const t of TURNS) { const c = Math.cos(t), s = Math.sin(t), l = long * Math.max(0.12, c), X = x + (dx * c + dz * s) * l, Z = z + (dz * c - dx * s) * l; if (may(x, z, X, Z) && also(X, Z)) return [X, Z]; }
    return null;
  }
  return { free, may, step, blocked, height: G.surface, get opened() { return opened; }, set opened(on) { opened = on; } };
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

// somebody who walks. at: where the feet are
const person = (x, z, turn = 0) => ({ at: [x, G.surface(x, z), z], turn, move: 'stand', since: 0 });
const go = (who, move, now) => { if (who.move !== move) { who.move = move; who.since = now; } };
const face = (who, to, dt, fast = 9) => { const d = ((((to - who.turn) % 360) + 540) % 360) - 180; who.turn += d * Math.min(1, dt * fast); };
const settle = (who, dt) => { const [x, y, z] = who.at, to = G.surface(x, z); who.at = [x, dt ? y + (to - y) * Math.min(1, dt * 14) : to, z]; };

export function makeWalker(ground, slab = null) {
  let now = 0;
  const brim = person(1.6, 3, 20), candela = { ...person(HX, HZ, 36), i: 0, until: 4 }, lilt = { ...person(4.4, 5.2, 30), i: 0, until: 0 }, umbel = { ...person(-54.6, 12.6, 20), move: 'bury', since: -60, calm: 0 };
  const down = new Set(); let idle = 0, held = false;

  function follow(who, round, dt, speed, wait) {   // a round, one stop after the other
    if (who.until) { if (now < who.until) { const { turn } = round[who.i]; if (turn !== undefined) face(who, turn, dt, 5); return; } who.until = 0; who.i = (who.i + 1) % round.length; }
    const s = round[who.i], dx = s.x - who.at[0], dz = s.z - who.at[2], d = Math.hypot(dx, dz);
    if (d > 0.12) {
      if (wait && far(brim.at, who.at) < 0.75 && ((brim.at[0] - who.at[0]) * dx + (brim.at[2] - who.at[2]) * dz) > 0) { go(who, 'stand', now); return; }   // Brim is in the way: waits a moment
      go(who, s.how, now); const to = ground.step(who.at, dx / d, dz / d, Math.min(speed[s.how] * dt, d)); if (to) { face(who, degrees(to[0] - who.at[0], to[1] - who.at[2]), dt); who.at = [to[0], who.at[1], to[1]]; } settle(who, dt);
    } else if (s.what) { go(who, s.what, now); who.until = now + s.secs; } else who.i = (who.i + 1) % round.length;
  }

  // ---- skrills: they stand about, chitter and turn. When somebody comes near they run, and dig themselves in. A mound is left, and
  // when nobody is around any more, there's one somewhere else ----
  const HAUNTS = [[-33, 9.5], [-45, 8], [-47.5, -6.5], [-72, 7], [-83, -11.5], [-30, -8], [-66, -9.5], [-41, 12], [-92, 3.4], [22, 10.5]], near = (at) => Math.min(far(brim.at, at), far(candela.at, at));
  const haunt = (n, not) => HAUNTS.filter(([x, z]) => !not.some((s) => Math.hypot(s.at[0] - x, s.at[2] - z) < 6) && Math.hypot(brim.at[0] - x, brim.at[2] - z) > 9 && ground.free(x, z)).sort((a, b) => G.chance(a[0], n) - G.chance(b[0], n))[0];
  const skrills = Array.from({ length: 4 }, (_, i) => ({ ...person(...HAUNTS[i], 40 + i * 80), until: 2 + i * 1.7, n: i }));
  function skrill(s, dt) {
    const d = near(s.at), who = far(brim.at, s.at) < far(candela.at, s.at) ? brim : candela;
    if (s.move === 'burrow') { if (now - s.since > 14 && d > 15) { const to = haunt((s.n += 7), skrills.filter((o) => o !== s)); if (to) { s.at = [to[0], G.surface(...to), to[1]]; s.move = 'stand'; s.since = now; s.until = now + 3; } } return; }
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

  const others = () => [candela, lilt, ...(umbel.move === 'bury' ? [] : [umbel])];
  const BLOW = { lands: 0.2, over: 0.5 };   // seconds, as in Brim's model
  function lead(dt, yaw) {   // Brim, by the keyboard
    if (brim.falls) {   // down the hole of the shortcut. Where that ends is the page's to say
      const t = now - brim.falls.since, far = Math.min(0.5, t * 1.4), [a, b, c] = brim.falls.from; brim.at = [a + brim.falls.dx * far, b - 7 * t * t, c + brim.falls.dz * far]; return;
    }
    if (brim.move === 'strike') { const t = now - brim.since; if (!brim.hit && t >= BLOW.lands) { brim.hit = true; brim.struck = slab?.strike(brim.at, now) ?? 'missed'; } if (t < BLOW.over) { settle(brim, dt); return; } go(brim, 'stand', now); }
    let x = 0, z = 0; for (const k of down) if (KEYS[k]) { x += KEYS[k][0]; z += KEYS[k][1]; }
    const t = now - brim.since, jumping = brim.move === 'jump' && t < 1.15; if (x || z || down.has(' ')) { idle = 0; held = false; } else idle += dt; if (held) return;
    if (down.has(' ') && !jumping) { brim.move = 'jump'; brim.since = now; brim.fast = down.has('Shift'); }
    if (x || z) {   // up on the keyboard is away from the camera
      const l = Math.hypot(x, z), c = Math.cos(yaw), s = Math.sin(yaw), dx = (x * c + z * s) / l, dz = (-x * s + z * c) / l; if (ground.opened && G.hatch(brim.at[0] + dx * 0.1, brim.at[2] + dz * 0.1) < 0.12 && G.hatch(brim.at[0] + dx * 0.4, brim.at[2] + dz * 0.4) < 0) { brim.falls = { since: now, from: [...brim.at], dx, dz }; brim.move = 'fall'; brim.since = now; return; }
      const run = brim.move === 'jump' ? brim.fast || down.has('Shift') : down.has('Shift');
      if (brim.move !== 'jump' || t >= 1.15) go(brim, run ? 'run' : 'walk', now);
      face(brim, degrees(dx, dz), dt, 12); const to = ground.step(brim.at, dx, dz, SPEED[run ? 'run' : 'walk'] * dt, (X, Z) => others().every((o) => { const d = Math.hypot(X - o.at[0], Z - o.at[2]); return d > 0.42 || d > far(brim.at, o.at); })); if (to) brim.at = [to[0], brim.at[1], to[1]];
    } else if (!jumping && brim.move !== 'jump' || (brim.move === 'jump' && t >= 1.15)) go(brim, idle > 14 ? 'sit' : idle > 7 ? 'look' : 'stand', now);
    settle(brim, dt);
  }
  return {
    brim, candela, lilt, umbel, skrills, imobas, ground,
    key(k, on) { const n = k.length === 1 ? k.toLowerCase() : k; if (on) down.add(n); else down.delete(n); return !!KEYS[n] || n === ' '; }, still() { down.clear(); },
    put(who, x, z, turn) { who.at = [x, G.surface(x, z), z]; if (turn !== undefined) who.turn = turn; },
    strike() { if (brim.falls || held || brim.move === 'strike' || (brim.move === 'jump' && now - brim.since < 1.15)) return; const { far, dx, dz } = beside(brim.at[0], brim.at[2]); if (!slab?.broken() && far > 0 && far < 1.4) brim.turn = degrees(dx, dz); brim.move = 'strike'; brim.since = now; brim.hit = false; brim.struck = null; idle = 0; },   // it turns to the slab by itself when that's near
    visit(name) { const [x, z, turn] = name === 'shortcut' ? [G.SHORT.x, G.SHORT.z - 1.6, 180] : PLACES[name]; brim.falls = null; this.put(brim, x, z, turn); idle = 0; held = false; go(brim, 'stand', now); },
    pose(move) { held = true; go(brim, move, now); },   // stays like this, for pictures and for the speed tests
    skip(n) { const s = ROUND[n]; this.put(candela, s.x, s.z); candela.i = n; candela.until = 0; },
    resume() { held = false; },
    update(t, dt, yaw) { now = t; ground.opened = !!slab?.open(t); lead(dt, yaw); follow(candela, ROUND, dt, SPEED, true); follow(lilt, LILT, dt, { walk: 0.52, run: 1.05 }, true); rare(umbel, dt); for (const s of skrills) skrill(s, dt); for (const m of imobas) imoba(m, dt); },
  };
}
export const ROUNDS = { candela: ROUND, lilt: LILT };
