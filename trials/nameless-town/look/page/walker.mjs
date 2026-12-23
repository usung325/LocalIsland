// Where she is and what she's doing: on her own tour through every layer, or led by the keyboard
import * as G from '/page/geo.mjs';

// [x, z, how she goes there, what she does there, for how many seconds]
const line = (name, how = 'run') => G.PATHS[name].line.map(([x, z]) => [x, z, how]), back = (l) => [...l].reverse();
const TOUR = [
  [1.3, 2.5, 'walk', 'look', 4], [2.5, 1.5, 'walk', 'sit', 6], [-2.9, -1.6, 'walk', 'look', 3], [1.5, 3.2, 'run', 'jump', 1.2],
  ...line('stairs').slice(1), [-46, 19, 'run', 'look', 3], ...line('shelf').slice(1), [-50, 4, 'walk'], [-48.5, -1.5, 'walk'], [-44, -5.5, 'walk'], [-38.4, -8.5, 'walk', 'sit', 7], [-32, -8.4, 'walk'], [-27.6, -9, 'walk'],
  [-24.2, -6.6, 'rise'], [-20, 1.6, 'run'], [-8, 5, 'run'], [1.5, 3.2, 'run', 'stand', 1.5],
  ...line('climb'), [20.5, -51, 'run', 'look', 8], ...back(line('climb')),
];
const SPEED = { walk: 0.69, run: 1.78 }, KEYS = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] };
const height = (layer, x, z) => (layer === 'cave' || layer === 'shaft' ? G.cave(x, z) : G.LAYERS[layer].top(x, z)), toShaft = (x, z) => Math.hypot(x - G.SHAFT.x, z - G.SHAFT.z);

export function makeWalker(solid) {
  const her = { at: [1.3, height('surface', 1.3, 2.5), 2.5], turn: 20, move: 'look', since: 0, led: false, layer: 'surface', climb: 0 }, down = new Set();
  let i = 0, until = 4, idle = 0;
  const go = (move, t) => { if (her.move !== move) { her.move = move; her.since = t; } };
  const face = (deg, dt) => { const d = ((deg - her.turn + 540) % 360) - 180; her.turn += d * Math.min(1, dt * 9); };
  function settle(dt) {   // which layer she's on now, and how high the ground is there
    const [x, , z] = her.at;
    if (her.layer === 'surface') { const s = G.along(G.PATHS.stairs, x, z); if (s.far < 1.8 && s.y < -11.5) her.layer = 'shelf'; }
    else if (her.layer === 'shelf') { const s = G.along(G.PATHS.stairs, x, z); if (s.far < 1.4 && s.y > -11.3) her.layer = 'surface'; else if (Math.abs(x - G.MOUTH.x) < 2 && z < 8.2) her.layer = 'cave'; }
    else if (her.layer === 'cave' && z > 9.1) her.layer = 'shelf';
    const y = height(her.layer, x, z); her.at = [x, dt ? her.at[1] + (y - her.at[1]) * Math.min(1, dt * 14) : y, z];
  }
  const may = (x, z) => {
    const [ox, , oz] = her.at;
    if (her.layer === 'cave') return G.rimCave(x, z) > 0.32;
    if (her.layer === 'shelf') return G.rimShelf(x, z) > 0.6 && (G.rimBody(x, z) < -0.3 || G.along(G.PATHS.stairs, x, z).far < 1.1 || (Math.abs(x - G.MOUTH.x) < 1.6 && z > 7));
    return (G.rimSurface(x, z) > 0.5 || G.along(G.PATHS.stairs, x, z).far < 1.1) && Math.abs(G.surface(x, z) - G.surface(ox, oz)) < 0.25 + Math.hypot(x - ox, z - oz) * 1.3;
  };
  const step = (dx, dz, speed, dt, free) => {
    let x = her.at[0] + dx * speed * dt, z = her.at[2] + dz * speed * dt;
    if (!free && !may(x, z)) { if (may(x, her.at[2])) z = her.at[2]; else if (may(her.at[0], z)) x = her.at[0]; else return; }
    if (!free) for (const b of solid()) {   // whatever stands there pushes her out
      if (!b.r || b.on !== (her.layer === 'shaft' ? 'cave' : her.layer)) continue; const X = x - b.x, Z = z - b.z, d = Math.hypot(X, Z), r = b.r * 0.93 + 0.22; if (d < r && d > 0.01) { x = b.x + (X / d) * r; z = b.z + (Z / d) * r; }
    }
    her.at = [x, her.at[1], z];
  };
  function rise(t, dt, way) {   // up or down the shaft, from ledge to ledge
    her.layer = 'shaft'; her.climb += dt * 1.9 * way; const a = 0.2 + her.climb * 0.67, r = 1.25;
    go('jump', t); if (t - her.since > 1.1) her.since = t; face((-a * 180) / Math.PI, dt);
    her.at = [G.SHAFT.x + Math.cos(a) * r, -12 + her.climb + 0.18 * Math.abs(Math.sin(her.climb * 2.2)), G.SHAFT.z + Math.sin(a) * r];
    if (her.climb >= 12.2) { her.at = [-23.6, height('surface', -23.6, -7.2), -7.2]; her.layer = 'surface'; her.climb = 0; return true; }
    if (her.climb <= 0) { her.at = [-29.6, -12, -9]; her.layer = 'cave'; her.climb = 0; return true; }
    return false;
  }
  return {
    her, TOUR, key(k, on) { const n = k.length === 1 ? k.toLowerCase() : k; if (on) down.add(n); else down.delete(n); return !!KEYS[n] || n === ' '; }, still() { down.clear(); },
    skip(n, layer = 'surface', t = 0) { i = n; until = 0; her.at = [TOUR[n][0], 0, TOUR[n][1]]; her.layer = layer; her.climb = 0; settle(0); if (TOUR[n][3]) { go(TOUR[n][3], t); until = t + TOUR[n][4]; } },   // for pictures and tests
    update(t, dt, yaw) {
      let x = 0, z = 0; for (const k of down) if (KEYS[k]) { x += KEYS[k][0]; z += KEYS[k][1]; }
      if (x || z || down.has(' ')) { her.led = true; idle = 0; } else idle += dt;
      if (her.led) {
        if (her.layer === 'shaft') { rise(t, dt, her.way || 1); return; }
        if (idle > 14) { her.led = false; until = 0; const here = TOUR.map((r, n) => [Math.hypot(r[0] - her.at[0], r[1] - her.at[2]) + (her.layer === 'surface' && n > 9 && n < 18 ? 200 : 0), n]); i = here.sort((a, b) => a[0] - b[0])[0][1]; }
        const jumping = her.move === 'jump' && t - her.since < 1.2;
        if (x || z) {   // up on the keyboard is away from the camera
          const l = Math.hypot(x, z), c = Math.cos(yaw), s = Math.sin(yaw), dx = (x * c + z * s) / l, dz = (-x * s + z * c) / l, run = down.has('Shift');
          if (!jumping) go(down.has(' ') ? 'jump' : run ? 'run' : 'walk', t);
          face((Math.atan2(dx, dz) * 180) / Math.PI, dt); step(dx, dz, SPEED[run || jumping ? 'run' : 'walk'] * (run ? 1.35 : 1.25), dt);
          const s2 = toShaft(her.at[0], her.at[2]); if (her.layer === 'cave' && s2 < 1.2) { her.climb = 0.01; her.way = 1; her.layer = 'shaft'; } else if (her.layer === 'surface' && s2 < G.SHAFT.r + 0.75) { her.climb = 12.1; her.way = -1; her.layer = 'shaft'; }
        } else if (!jumping) go(down.has(' ') ? 'jump' : idle > 6 ? 'sit' : 'stand', t);
        if (her.layer !== 'shaft') settle(dt); return;
      }
      if (until && t < until) return;
      if (until) { until = 0; i = (i + 1) % TOUR.length; return; }
      const [tx, tz, how, what, secs] = TOUR[i];
      if (how === 'rise') { if (her.layer !== 'shaft') her.climb = 0.01; if (rise(t, dt, 1)) i = (i + 1) % TOUR.length; return; }
      const dx = tx - her.at[0], dz = tz - her.at[2], far = Math.hypot(dx, dz);
      if (far > 0.14) { go(how, t); face((Math.atan2(dx, dz) * 180) / Math.PI, dt); step(dx / far, dz / far, Math.min(SPEED[how], far / dt), dt, true); settle(dt); }
      else if (what) { go(what, t); until = t + secs; } else i = (i + 1) % TOUR.length;
    },
  };
}
