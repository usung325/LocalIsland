// Where she is and what she's doing: on her own tour through every layer, or led by the keyboard
import * as G from '/page/geo.mjs';

// a stop on the tour: where, on which layer, how she goes there, what she does there, and for how many seconds
const stop = (x, z, layer, how = 'walk', what, secs = 0) => ({ x, z, layer, how, what, secs }), line = (name, layer) => G.PATHS[name].line.map(([x, z]) => stop(x, z, layer, 'run'));
const TOUR = [
  stop(1.3, 2.5, 'surface', 'walk', 'look', 4), stop(2.5, 1.5, 'surface', 'walk', 'sit', 6), stop(0, 2.2, 'surface'), stop(-2.6, -1.4, 'surface', 'walk', 'look', 3), stop(1.5, 3.2, 'surface', 'run', 'jump', 1.2),
  ...line('stairs', 'surface').slice(1), stop(-46, 19, 'shelf', 'run', 'look', 3), ...line('shelf', 'shelf').slice(1),
  stop(-50, 4, 'cave'), stop(-48.5, -1.5, 'cave'), stop(-44, -5.5, 'cave'), stop(-38.4, -8.5, 'cave', 'walk', 'sit', 7), stop(-32, -8.4, 'cave'), stop(-27.6, -9, 'cave'), stop(-23.6, -7.2, 'cave', 'rise'),
  stop(-20, 1.6, 'surface', 'run'), stop(-8, 5, 'surface', 'run'), stop(1.5, 3.2, 'surface', 'run', 'stand', 1.5),
  ...line('climb', 'surface'), stop(20.5, -51, 'surface', 'run', 'look', 8), ...line('climb', 'surface').reverse(),
];
export const PLACES = { town: [1.3, 2.5, 'surface', 20], home: [-4.2, -2.6, 'surface', 215], stairs: [-14.5, 20.4, 'surface', 240], shelf: [-46, 19, 'shelf', 200], cave: [-38.4, -8.4, 'cave', 20], ridge: [20.5, -51, 'surface', 330], dunes: [-86, -1, 'surface', 270], 'broken house': [36.6, 7.4, 'surface', 100] };
const SPEED = { walk: 0.69, run: 1.78 }, KEYS = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] };
const height = (layer, x, z) => (layer === 'cave' || layer === 'shaft' ? G.cave(x, z) : G.LAYERS[layer].top(x, z)), toShaft = (x, z) => Math.hypot(x - G.SHAFT.x, z - G.SHAFT.z);

export function makeWalker(solid) {
  const her = { at: [1.3, height('surface', 1.3, 2.5), 2.5], turn: 20, move: 'look', since: 0, layer: 'surface', climb: 0, way: 1 }, down = new Set();
  let i = 0, until = 4, idle = 0, led = false, now = 0, leap = null;   // leap: a jump from one spot to another, into the shaft and out of it
  const go = (move) => { if (her.move !== move) { her.move = move; her.since = now; } };
  const face = (deg, dt) => { const d = ((((deg - her.turn) % 360) + 540) % 360) - 180; her.turn += d * Math.min(1, dt * 9); };
  function settle(dt) {   // which layer she's on now, and how high the ground is there
    const [x, , z] = her.at;
    if (her.layer === 'surface') { const s = G.along(G.PATHS.stairs, x, z); if (s.far < 1.8 && s.y < -11.5) her.layer = 'shelf'; }
    else if (her.layer === 'shelf') { const s = G.along(G.PATHS.stairs, x, z); if (s.far < 1.4 && s.y > -11.3) her.layer = 'surface'; else if (Math.abs(x - G.MOUTH.x) < 2 && z < 8.2) her.layer = 'cave'; }
    else if (her.layer === 'cave' && z > 9.1) her.layer = 'shelf';
    const y = height(her.layer, x, z); her.at = [x, dt ? her.at[1] + (y - her.at[1]) * Math.min(1, dt * 14) : y, z];
  }
  const may = (x, z) => {   // can she walk there
    const [ox, , oz] = her.at;
    if (her.layer === 'cave') return G.rimCave(x, z) > 0.32;
    if (her.layer === 'shelf') { const s = G.along(G.PATHS.stairs, x, z); return G.rimShelf(x, z) > 0.6 && (G.rimBody(x, z) < -0.3 || s.far < 1.1 || (s.far < 3 && s.y < -11.5) || (Math.abs(x - G.MOUTH.x) < 1.6 && z > 7)); }   // the foot of the stairs is as low as the shelf
    return (G.rimSurface(x, z) > 0.5 || G.along(G.PATHS.stairs, x, z).far < 1.1) && Math.abs(G.surface(x, z) - G.surface(ox, oz)) < 0.25 + Math.hypot(x - ox, z - oz) * 1.3;
  };
  const step = (dx, dz, speed, dt, free) => {
    let x = her.at[0] + dx * speed * dt, z = her.at[2] + dz * speed * dt;
    if (!free && !may(x, z)) { if (may(x, her.at[2])) z = her.at[2]; else if (may(her.at[0], z)) x = her.at[0]; else return; }
    if (!free) for (const b of solid()) {   // whatever stands there pushes her out
      if (!b.r || b.on !== her.layer) continue; const X = x - b.x, Z = z - b.z, d = Math.hypot(X, Z), r = b.r * 0.93 + 0.22; if (d < r && d > 0.01) { x = b.x + (X / d) * r; z = b.z + (Z / d) * r; }
    }
    her.at = [x, her.at[1], z];
  };
  const ledge = () => { const a = 0.2 + her.climb * 0.67; return [G.SHAFT.x + Math.cos(a) * 1.25, -12 + her.climb + 0.18 * Math.abs(Math.sin(her.climb * 2.2)), G.SHAFT.z + Math.sin(a) * 1.25]; };
  const hop = (to, layer, secs) => { leap = { from: [...her.at], to, layer, secs, k: 0 }; go('jump'); her.since = now; };
  const enter = (climb, way) => { Object.assign(her, { climb, way, layer: 'shaft' }); hop(ledge(), 'shaft', 0.5); };
  function rise(dt) {   // up or down the shaft, from ledge to ledge. Says when she's out of it
    go('jump'); if (now - her.since > 1.1) her.since = now;
    if (leap) {
      const { from, to } = leap, k = leap.k = Math.min(1, leap.k + dt / leap.secs); face((Math.atan2(to[0] - from[0], to[2] - from[2]) * 180) / Math.PI, dt);
      her.at = from.map((v, a) => v + (to[a] - v) * k + (a === 1 ? 0.7 * Math.sin(k * Math.PI) : 0)); if (k < 1) return false;
      her.layer = leap.layer; leap = null; if (her.layer !== 'shaft') her.climb = 0; return her.layer !== 'shaft';
    }
    her.climb += dt * 1.9 * her.way; face((-(0.2 + her.climb * 0.67) * 180) / Math.PI, dt); her.at = ledge();
    if (her.climb >= 12.2) hop([-23.6, height('surface', -23.6, -7.2), -7.2], 'surface', 0.7); else if (her.climb <= 0) hop([-29.6, height('cave', -29.6, -9), -9], 'cave', 0.5);
    return false;
  }
  function follow(dt) {   // the tour
    if (until) { if (now >= until) { until = 0; i = (i + 1) % TOUR.length; } return; }
    const s = TOUR[i];
    if (s.how === 'rise') { if (her.layer !== 'shaft') enter(0.01, 1); if (rise(dt)) i = (i + 1) % TOUR.length; return; }
    const dx = s.x - her.at[0], dz = s.z - her.at[2], far = Math.hypot(dx, dz);
    if (far > 0.14) { go(s.how); face((Math.atan2(dx, dz) * 180) / Math.PI, dt); step(dx / far, dz / far, Math.min(SPEED[s.how], far / dt), dt, true); settle(dt); }
    else if (s.what) { go(s.what); until = now + s.secs; } else i = (i + 1) % TOUR.length;
  }
  const put = (x, z, layer, turn) => { leap = null; Object.assign(her, { at: [x, height(layer, x, z), z], layer, climb: 0, ...(turn !== undefined && { turn }) }); };
  function resume() {   // back to the tour, from the stop that's nearest. If none is near, from its beginning
    const [far, n] = TOUR.map((s, k) => [s.layer === her.layer && s.how !== 'rise' ? Math.hypot(s.x - her.at[0], s.z - her.at[2]) : 1e9, k]).sort((a, b) => a[0] - b[0])[0];
    led = false; until = 0; i = far < 14 ? n : 0; if (far >= 14) put(TOUR[0].x, TOUR[0].z, TOUR[0].layer);
  }
  return {
    her, TOUR, solid,
    key(k, on) { const n = k.length === 1 ? k.toLowerCase() : k; if (on) down.add(n); else down.delete(n); return !!KEYS[n] || n === ' '; }, still() { down.clear(); },
    visit(name) { const [x, z, layer, turn] = PLACES[name]; put(x, z, layer, turn); led = true; idle = 0; go('look'); },
    pose(move) { led = true; idle = -1e9; go(move); },   // stays like this, for pictures and for the speed tests
    skip(n) { led = false; i = n; const s = TOUR[n]; put(s.x, s.z, s.layer); if (s.what) { go(s.what); until = now + s.secs; } else until = 0; },
    resume,
    update(t, dt, yaw) {
      now = t; let x = 0, z = 0; for (const k of down) if (KEYS[k]) { x += KEYS[k][0]; z += KEYS[k][1]; }
      const press = x || z || down.has(' '); if (press) { led = true; idle = 0; } else idle += dt;
      if (!led) return follow(dt);
      if (her.layer === 'shaft') { rise(dt); return; }
      if (idle > 20) return resume();
      const jumping = her.move === 'jump' && t - her.since < 1.2;
      if (x || z) {   // up on the keyboard is away from the camera
        const l = Math.hypot(x, z), c = Math.cos(yaw), s = Math.sin(yaw), dx = (x * c + z * s) / l, dz = (-x * s + z * c) / l, run = down.has('Shift');
        if (!jumping) go(down.has(' ') ? 'jump' : run ? 'run' : 'walk');
        face((Math.atan2(dx, dz) * 180) / Math.PI, dt); step(dx, dz, SPEED[run || jumping ? 'run' : 'walk'] * (run ? 1.35 : 1.25), dt);
        const hole = toShaft(her.at[0], her.at[2]);   // the shaft goes both ways
        if (her.layer === 'cave' && hole < 1.2) enter(0.01, 1); else if (her.layer === 'surface' && hole < G.SHAFT.r + 0.75) enter(12.1, -1);
      } else if (!jumping && idle >= 0) { if (down.has(' ')) go('jump'); else if (her.move !== 'look' || idle > 6) go(idle > 8 ? 'sit' : 'stand'); }
      if (her.layer !== 'shaft') settle(dt);
    },
  };
}
