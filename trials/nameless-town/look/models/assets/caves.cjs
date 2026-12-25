// The caves below the town, in slices that are open towards the camera (+z), because down there she's seen from the side. Everything is
// made of the same thing, shell plates in layers, and what a thing is for shows in how light it is: the rock around the way is nearly
// black, the wall behind it dark blue, what can be stood on has a light lip and a flat top, and what hurts is pale tan.
const { LIT, LAMP, RAMP } = require('../palette.cjs'), { plate } = require('../plate.cjs');
const noise = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, wrap = (i, n) => ((i % n) + n) % n;
const DOWN = [-0.2, 0.86, 0.47], RAKE = [-0.42, 0.68, 0.6];   // light from an opening above, and light that brings out the wall behind
const SOFT = [13, 22, 23];                                    // what the lamp by the bench makes of dark rock
const ROCK = { r: [3, 3, 4, 4, 5] }, CORE = { r: [3] }, UNDER = { r: [3, 4, 5, 6] }, TOP = { r: [5, 6, 6, 8], g: [22, 22, 23] }, PEBBLE = { r: [4, 5, 6], g: [22, 22, 23] };
const WARM = [22, 22, 23, 23, 24], BENCH = { r: [4, 5, 6, 8], g: WARM }, HUSK = { r: [44, 62, 62, 63], g: LIT }, VINE = { r: [44, 62, 62, 63] }, SPIKE = { r: [19, 62, 21] }, THORN = { r: [57, 57, 57, 59] }, CURL = { r: [13, 14, 15] }, BUD = { r: [14, 15, 16, 16], b: 0.08 }, BLOOM = { r: [48, 49, 49] };
const turnZ = (a) => [[Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1]], turnX = (a) => [[1, 0, 0], [0, Math.cos(a), Math.sin(a)], [0, -Math.sin(a), Math.cos(a)]];
// everything drawn by draw() is lit from there, in a bake of its own: what it hides from the light is only itself
function lit(S, sun, draw) { S.bake(); const was = S.sun, wob = S.wob; S.sun = sun; S.wob = 0; draw(); S.bake(); S.sun = was; S.wob = wob; }

const oblong = (hx, hz, R, wave = 0) => (x, z) => { const a = Math.abs(x) - hx + R, b = Math.abs(z) - hz + R; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - R + (wave ? wave * (0.5 + 0.5 * Math.cos(x * 15)) : 0); };
// the lines a shell grows in: rings around where it began, and ribs that run out from there
const grown = (x0, y0, ring = 0.15, ribs = 9, k = 1) => (x, y) => { const d = Math.hypot(x - x0, y - y0), a = Math.atan2(x - x0, y0 - y); return k * ((Math.floor(d / ring) & 1 ? 0.07 : -0.05) + Math.cos(a * ribs) * 0.06); };

// the lower half of a flattened ball, flat on top
const half = (S, c, [rx, ry, rz], mat, o) => S.solid(c, Math.max(rx, ry, rz), (x, y, z) => { const a = Math.hypot(x / rx, y / ry, z / rz), b = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz)); return Math.max(b > 1e-9 ? (a * (a - 1)) / b : -Math.min(rx, ry, rz), y); }, (res, f) => {
  const n = Math.ceil((9 * (rx * ry + rx * rz + ry * rz)) / (res * res)), g = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) { const v = (i + 0.5) / n, r = Math.sqrt(1 - v * v); f(Math.cos(i * g) * r * rx, -v * ry, Math.sin(i * g) * r * rz); }
  for (let x = -rx; x <= rx; x += res) for (let z = -rz; z <= rz; z += res) if ((x / rx) ** 2 + (z / rz) ** 2 < 1) f(x, 0, z);
}, mat, o);

// the wall behind: shell plates in rows, each row hanging over the one below it, with wide fans and coils among them ([x, y, size]).
// The same rows come again after `rows` of them, so pieces of it can stand on top of each other
const WALL = { r: [32, 32, 13, 13, 13, 13, 10, 11], g: SOFT };
function lining(S, { x: [x0, x1], y: [y0, y1], z = -1.45, rows, seed = 1, res = 0.07, light = () => 0, fans = [], coils = [], open = 1e9, through = () => false }) {
  const step = (y1 - y0) / rows, wide = 0.95, n = Math.ceil((x1 - x0) / wide) + 1, o = { res, ax: turnX(-0.2) };
  S.box([(x0 + x1) / 2, (y0 + y1) / 2, z - 0.16], [(x1 - x0) / 2, (y1 - y0) / 2 + 1, 0.06], { r: [32] }, { res: res * 1.5 });
  for (let j = -2; j <= rows + 2; j++) { const k = wrap(j, rows); for (let i = 0; i <= n; i++) {
    const s = 0.85 + noise(i * 1.3 + seed, k * 3.1) * 0.5, x = x0 + (i - 0.5 + (k & 1) * 0.5) * wide + (noise(k, i + seed) - 0.5) * 0.4, y = y0 + (j + 0.5) * step + (noise(i, k + seed) - 0.5) * 0.26, tone = (noise(i * 1.7 + seed, k) - 0.5) * 0.1 - 0.16, edge = (a, b) => (b < open && (a < x0 + 0.12 || a > x1 - 0.12) && !through(a, b) ? -1 : 0);   // dark at its ends, where the rock is, up to `open`, and not where one goes through
    S.ball([x, y, z + 0.03 * noise(k, i)], [wide * 0.6 * s, step * 0.92 * s, 0.11], { ...WALL, mod: (a, b, c) => tone + edge(a, b) + light(a, b, c) }, o);
  } }
  relief(S, { z, res, light, fans, coils });
}
// wide fans and coils that stand out from the wall: [x, y, size] each
function relief(S, { fans = [], coils = [], z = -1.45, res = 0.07, light = () => 0, mat = WALL }) {
  const o = { res: res * 0.8 };
  for (const [x, y, r] of fans) { const at = y - r * 0.75; S.ball([x, y, z + 0.09], [r, r * 0.82, 0.12], { ...mat, mod: (a, b, c) => { const u = Math.atan2(a - x, b - at), d = Math.hypot(a - x, b - at) / r; return (d > 0.3 && Math.cos(u * 8) > 0.6 ? -0.42 : 0) - 0.12 + light(a, b, c); } }, o); }
  for (const [x, y, r] of coils) S.ball([x, y, z + 0.1], [r, r, 0.14], { ...mat, mod: (a, b, c) => { const d = Math.hypot(a - x, b - y) / r, turn = Math.log(Math.max(d, 0.03)) / Math.log(2) + Math.atan2(b - y, a - x) / (Math.PI * 2); return (d > 0.13 && turn - Math.floor(turn) < 0.22 ? -0.42 : 0) - 0.1 + light(a, b, c); } }, o);
}
// the rock beside the way: plates stacked up, with their rims towards it, big and small ones. side: 1 is the right. inner(y): how far in from the edge it comes
function stack(S, { side, edge, inner, y: [y0, y1], n, seed = 1, z = [-1.5, 0.9], res = 0.06 }) {
  const step = (y1 - y0) / n, mid = (z[0] + z[1]) / 2, deep = (z[1] - z[0]) / 2;
  for (let i = -3; i <= n + 2; i++) {
    const k = wrap(i, n), y = y0 + (i + 0.5 + (noise(k, seed) - 0.5) * 0.4) * step, big = noise(seed * 1.7, k) > 0.66, by = inner(y) * (big ? 1.3 : 0.8 + noise(seed, k) * 0.3), lean = 0.32 + noise(k, seed + 2) * 0.22;
    S.ball([side * edge, y + by * lean * 0.6, mid], [by * 1.12, big ? 0.17 : 0.11, deep * (0.86 + noise(k, seed + 5) * 0.14)], { ...ROCK, mod: (a, b, c, ny) => (ny > 0.2 ? 0.26 - Math.max(0, Math.abs(a) - edge + by * 0.6) * 1.2 : -0.12) }, { res, ax: turnZ(side * lean) });
  }
  S.box([side * (edge - 0.1), (y0 + y1) / 2, mid + 0.06], [0.11, (y1 - y0) / 2 + 1, deep], CORE, { res: res * 1.4 });
}
// a ledge: a flat plate with a light lip, on half a shell that grows out of the wall. y is where she stands. x: from, to
function ledge(S, [x0, x1, y], { z = [-1.5, 0.62], res = 0.05, wave = 0.05, flat = false } = {}) {
  const hx = (x1 - x0) / 2, mid = (x0 + x1) / 2, hz = (z[1] - z[0]) / 2, cz = (z[0] + z[1]) / 2, o = { res, target: { castsShadow: false } }, tall = 0.2 + hx * 0.3;
  plate(S, [mid, y - 0.06, cz], [hx, 0.06, hz], oblong(hx, hz, Math.min(hx, 0.42), wave), { ...TOP, mod: (x, yy, zz, ny) => (ny > 0.5 ? (zz < z[0] + 0.7 ? -0.6 : -0.4) : 0.5) }, o);
  if (flat) return;
  const ribs = grown(mid, y - 0.1 - tall * 1.15, 9, 9, 3);
  half(S, [mid, y - 0.1, cz], [hx * 0.9, tall, hz * 0.94], { ...UNDER, b: 0.42, mod: (a, b) => ribs(-a + 2 * mid, 2 * (y - 0.1 - tall * 1.15) - b) + (b - y) * 0.35 }, o);
}
// loose stones and bits of shell, low enough to walk over
function rubble(S, [x0, x1, y], n, { seed = 1, z = [-1.1, 0.55], big = 0.09, res = 0.04 } = {}) {
  for (let i = 0; i < n; i++) { const r = big * (0.5 + noise(i, seed) * 0.6), x = x0 + ((i + noise(seed, i)) / n) * (x1 - x0), zz = z[0] + noise(i + 3, seed * 2) * (z[1] - z[0]); if (i % 3) S.ball([x, y + r * 0.2, zz], [r, r * 0.62, r * 0.8], PEBBLE, { res }); else S.ball([x, y + r * 0.35, zz], [r * 1.1, r * 0.3, r], { ...PEBBLE, b: 0.15 }, { res, ax: turnZ((noise(i, 9) - 0.5) * 0.9) }); }
}
const without = (S, gone, draw) => { const keep = kept; S.bake(); S.clip = (x, y, z) => !gone(x, y, z) && (!keep || keep(x, y, z)); draw(); S.bake(); S.clip = keep; };   // everything drawn by draw(), but not there
const lintel = (S, [x0, x1], y, { res, seed = 1 }) => { const n = Math.max(2, Math.round((x1 - x0) / 0.36)); for (let i = 0; i <= n; i++) { const h = 0.1 + noise(i, seed) * 0.09; S.ball([x0 + (i / n) * (x1 - x0), y + 0.1, -0.3], [0.26 + noise(i, seed + 2) * 0.12, h, 1.14], ROCK, { res, ax: turnZ((noise(i, seed + 1) - 0.5) * 0.36) }); } S.box([(x0 + x1) / 2, y + 0.3, -0.28], [(x1 - x0) / 2, 0.22, 1.2], CORE, { res: res * 1.4 }); };   // plates that hang from a low roof
let kept = null; const inside = (S, keep, draw) => { S.bake(); S.clip = kept = keep; draw(); S.bake(); S.clip = kept = null; };

// ---- the climb: 7 m wide, 6 m high. In through a gap in the floor on the left, out through one at the top right. The next piece on top
// of it is the same one mirrored, so the way winds. LEDGES: from, to, height
const FLOOR = 0.3, LEDGES = [[-1.35, -0.1, 1.15], [-3.2, -1.75, 2.1], [-0.95, 0.4, 2.95], [1.15, 3.2, 3.4], [0.6, 1.9, 4.3], [2.3, 3.2, 5.25]];   // the fifth has to reach out from under the roof, or one hits one's head there
const DOOR = 2.35;   // how high the way out to the shortcut is, and the tunnel behind it
function climb(S, { res = 0.07, mirror = false, last = false, door = false, dim } = {}) {   // last: the shaft comes next, so its roof is a floor. door: there's a way out at the bottom, on the right. dim(x, y, z): how much of the light from above gets there
  const m = mirror ? -1 : 1, across = (a, b, y) => (mirror ? [-b, -a, y] : [a, b, y]); S.bake(); if (dim) S.mask = dim;
  inside(S, (x, y, z) => Math.abs(x) <= (z < -1.2 || (door && y < DOOR) ? 3.5 : 3.46) && y >= 0 && y < 6, () => {
    const day = (x, y) => 0.8 * Math.max(0, 1 - Math.hypot(x - m * 2.25, (y - 6.1) * 0.75) / 2.9) - 0.04;
    lit(S, RAKE, () => lining(S, { x: [-3.5, 3.5], y: [0, 6], rows: 13, seed: 4, res, light: day, through: (x, y) => door && x > 0 && y < DOOR, fans: [[m * -1.9, 1.1, 0.62], [m * 1.9, 4.45, 0.6], [m * -0.35, 5.0, 0.5], [m * -2.3, 3.1, 0.5], [m * 0.75, 3.55, 0.45]], coils: [[m * -1.75, 4.45, 0.72], [m * 0.5, 2.05, 0.5]] }));
    lit(S, DOWN, () => {
      stack(S, { side: -m, edge: 3.5, inner: (y) => 0.5 + 0.14 * Math.sin(y * 1.9), y: [0, 6], n: 19, seed: 2, res });
      if (door) without(S, (x, y) => x > 2.4 && y > FLOOR - 0.1 && y < DOOR, () => stack(S, { side: m, edge: 3.5, inner: (y) => 0.46 + 0.12 * Math.sin(y * 1.5 + 2), y: [0, 6], n: 18, seed: 7, res })); else stack(S, { side: m, edge: 3.5, inner: (y) => 0.46 + 0.12 * Math.sin(y * 1.5 + 2), y: [0, 6], n: 18, seed: 7, res });
      if (door) lintel(S, [3.12, 3.7], DOOR, { res, seed: 5 });
      for (let i = 0; i < 11; i++) { const x = -3.3 + i * 0.47, h = 0.16 + noise(i, 3) * 0.22; S.ball([m * x, 5.8, -0.3], [0.17 + noise(i, 5) * 0.16, h, 1.15], ROCK, { res, ax: turnZ((noise(i, 4) - 0.5) * 0.5) }); }
      S.box([m * -1.0, 5.93, -0.3], [2.5, 0.16, 1.2], CORE, { res: res * 1.4, rd: 0.05 }); S.box([m * 1.0, 0.03, -0.35], [2.5, 0.2, 1.0], CORE, { res: res * 1.4 });
      for (let i = 0; i < 7; i++) S.ball([m * (-1.0 + i * 0.7), 0.1, -0.35], [0.3 + noise(i, 8) * 0.2, 0.06, 1.1], ROCK, { res });
    });
    lit(S, DOWN, () => {
      const [a, b] = across(-1.5, door ? 3.9 : 3.4); plate(S, [(a + b) / 2, FLOOR - 0.06, -0.35], [(b - a) / 2, 0.06, 1.18], oblong((b - a) / 2, 1.18, 0.3, 0.04), { ...TOP, mod: (x, y, z, ny) => (ny > 0.5 ? (z < -0.8 ? -0.6 : -0.4) : 0.5) }, { res: res * 0.72 });
      const [c, d] = across(-1.4, 3.1); rubble(S, [c, d, FLOOR], 13, { seed: 3, big: 0.17, z: [-1.2, -0.7] }); rubble(S, [c, d, FLOOR], 7, { seed: 6, big: 0.1, z: [0.5, 0.7] });
      if (last) { const [e, f] = across(-0.45, 1.5); ledge(S, [e, f, 5.99], { res: res * 0.9, flat: true }); S.box([m * -1.95, 5.97, -0.35], [1.5, 0.02, 1.25], CORE, { res }); }   // and beside the shaft it's shut
      LEDGES.forEach((l, i) => { const at = across(...l); ledge(S, at, { res: res * 0.72 }); rubble(S, [at[0] + 0.15, at[1] - 0.15, at[2]], 3, { seed: i + 11, big: 0.07 }); });
    });
  });
  S.mask = null;
}

// ---- the shaft: 4 m wide, 8 m high, and the same again on top of itself. Its ledges are about 1 m apart, on one side and then on the other,
// and the middle stays open. LANDINGS: how far in from the wall, height, side
const LANDINGS = [[1.3, 0.6, -1], [1.15, 1.6, 1], [1.05, 2.65, -1], [1.35, 3.65, 1], [1.2, 4.6, -1], [1.0, 5.6, 1], [1.35, 6.65, -1], [1.1, 7.6, 1]];
const SHAFT = { x: [-2, 2], y: [0, 8], rows: 17, seed: 9, fans: [[-0.75, 1.45, 0.55], [0.5, 2.6, 0.5], [-0.2, 4.0, 0.42], [-0.65, 5.6, 0.5], [0.75, 6.6, 0.5], [0.1, 7.5, 0.42]], coils: [[0.35, 0.75, 0.4], [0.3, 5.0, 0.62], [-0.8, 3.6, 0.36]] };
function shaftSides(S, res, [a, b] = [5, 12]) { const inner = (h) => 0.4 + 0.09 * Math.sin((h / 8) * Math.PI * 6); stack(S, { side: -1, edge: 2, inner, y: [0, 8], n: 26, seed: a, res }); stack(S, { side: 1, edge: 2, inner: (h) => inner(h + 3), y: [0, 8], n: 26, seed: b, res }); }
// the shortcut's shaft: the same one with longer ledges, exactly 1 m apart, so that nearly every spot on one is good enough for the next jump.
// foot: the lowest piece, with a floor and the way in from the tunnel on the left
const EASY = Array.from({ length: 8 }, (_, i) => [1.46 + 0.08 * noise(i, 6), i + 0.3, i % 2 ? 1 : -1]);
const SHORT = { x: [-2, 2], y: [0, 8], rows: 17, seed: 21, fans: [[0.6, 0.85, 0.5], [-0.55, 1.9, 0.52], [0.2, 3.1, 0.46], [0.7, 4.5, 0.44], [-0.7, 5.3, 0.55], [-0.1, 7.3, 0.5]], coils: [[-0.6, 3.7, 0.5], [0.45, 5.9, 0.6], [0.5, 2.2, 0.34]] };
function shortcut(S, { res = 0.07, foot = false } = {}) {
  const door = (x, y) => foot && x < -1.2 && y > FLOOR - 0.1 && y < DOOR;
  inside(S, (x, y, z) => Math.abs(x) <= (z < -1.2 || (foot && y < DOOR) ? 2 : 1.96) && y >= 0 && y < 8, () => {
    lit(S, RAKE, () => lining(S, { ...SHORT, res, through: (x, y) => door(x, y) }));
    lit(S, DOWN, () => { without(S, door, () => shaftSides(S, res, [15, 22])); if (foot) lintel(S, [-2.1, -1.7], DOOR, { res, seed: 8 }); });
    lit(S, DOWN, () => {
      for (const up of [-8, 0, 8]) EASY.forEach((l, i) => { const at = landing(l, up); if (at[2] < (foot ? 1 : -1) || at[2] > 9) return; ledge(S, at, { res: res * 0.72 }); rubble(S, [at[0] + 0.3, at[1] - 0.3, at[2]], 2, { seed: i + 41, big: 0.07 }); });
      if (foot) { S.box([0, 0.03, -0.35], [2, 0.2, 1.0], CORE, { res: res * 1.4 }); for (const x of [-1, 1]) floor(S, x, 1.01, { res }); rubble(S, [-1.7, 1.7, FLOOR], 9, { seed: 51, big: 0.17, z: [-1.2, -0.7] }); rubble(S, [-1.7, 1.7, FLOOR], 5, { seed: 53, big: 0.1, z: [0.5, 0.7] }); }
    });
  });
}
const floor = (S, x, half, { res }) => plate(S, [x, FLOOR - 0.06, -0.35], [half, 0.06, 1.18], oblong(half, 1.18, 0.02), { ...TOP, mod: (a, b, z, ny) => (ny > 0.5 ? (z < -0.8 ? -0.6 : -0.4) : 0.5) }, { res: res * 0.72 });   // a short piece of floor, for one after the other
// ---- the tunnel from the bench cave to the foot of the shortcut: low and empty ----
const WAY = 8.5;
function tunnel(S, { res = 0.07 } = {}) {
  inside(S, (x, y, z) => x >= -0.02 && x <= WAY + 0.02 && y >= 0 && y < DOOR + (z < -1.2 ? 0.06 : 0.3), () => {
    lit(S, RAKE, () => lining(S, { x: [0, WAY], y: [0, 2.8], rows: 6, seed: 33, res, through: () => true, fans: [[1.6, 1.3, 0.55], [4.3, 1.0, 0.6], [5.5, 1.75, 0.44], [7.5, 1.2, 0.56]], coils: [[2.9, 1.5, 0.52], [6.5, 1.35, 0.42]] }));
    lit(S, DOWN, () => {
      lintel(S, [0, WAY], DOOR, { res, seed: 61 });
      S.box([WAY / 2, 0.03, -0.35], [WAY / 2, 0.2, 1.0], CORE, { res: res * 1.4 }); const n = 4, half = WAY / n / 2; for (let i = 0; i < n; i++) floor(S, (i * 2 + 1) * half, half + 0.01, { res });
      rubble(S, [0.2, WAY - 0.2, FLOOR], 17, { seed: 63, big: 0.17, z: [-1.2, -0.7] }); rubble(S, [0.2, WAY - 0.2, FLOOR], 9, { seed: 67, big: 0.1, z: [0.5, 0.7] });
    });
  });
}
const landing = ([far, h, side], up = 0) => (side < 0 ? [-1.85, -1.85 + far, h + up] : [1.85 - far, 1.85, h + up]);
function shaft(S, { res = 0.07 } = {}) {
  inside(S, (x, y, z) => Math.abs(x) <= (z < -1.2 ? 2 : 1.96) && y >= 0 && y < 8, () => {
    lit(S, RAKE, () => lining(S, { ...SHAFT, res }));
    lit(S, DOWN, () => shaftSides(S, res));
    lit(S, DOWN, () => { for (const up of [-8, 0, 8]) LANDINGS.forEach((l, i) => { const at = landing(l, up); if (at[2] < -1 || at[2] > 9) return; ledge(S, at, { res: res * 0.72 }); rubble(S, [at[0] + 0.3, at[1] - 0.3, at[2]], 2, { seed: i + 21, big: 0.07 }); }); });
  });
}

// ---- the mouth: the last piece of the shaft, and the ground above it. Up out of the hole to the right, and on along a flat strip to the
// town. A hood of plates, each hanging over the next, keeps the hole covered from the left. OUT: how high the ground is
const OUT = 2.55, HOOD = [-0.35, OUT - 0.1, 2.15];
function mouth(S, { res = 0.065 } = {}) {
  const [hx, hy, R] = HOOD, hole = (x, y) => y < OUT && Math.abs(x) <= 2, day = (x, y) => 0.55 * Math.max(0, Math.min(1, (y - 0.5 + x * 0.3) / 2.6));
  inside(S, (x, y, z) => y >= 0 && (hole(x, y) || z < -1.2), () => lit(S, RAKE, () => { S.clip = (x, y) => y >= 0 && (hole(x, y) || (y >= OUT - 0.1 && Math.hypot(x - hx, y - hy) < R)); lining(S, { ...SHAFT, light: day, open: OUT - 0.1, res }); }));
  inside(S, (x, y, z) => Math.abs(x) <= 1.96 && y >= 0 && y < OUT - 0.13, () => lit(S, DOWN, () => shaftSides(S, res)));
  inside(S, (x, y) => y >= 0 && y < OUT - 0.05, () => lit(S, DOWN, () => {
    for (const [a, b] of [[-3.4, -1.75], [1.75, 4.6]]) S.box([(a + b) / 2, OUT / 2 - 0.2, -0.35], [(b - a) / 2, OUT / 2 + 0.08, 1.12], CORE, { res: res * 1.4 });
    LANDINGS.slice(0, 2).forEach((l) => ledge(S, landing(l), { res: res * 0.72 }));
  }));
  lit(S, DOWN, () => {
    for (const [a, b] of [[-3.4, -1.6], [1.5, 4.6]]) { plate(S, [(a + b) / 2, OUT - 0.07, -0.3], [(b - a) / 2, 0.07, 1.33], oblong((b - a) / 2, 1.33, 0.25, 0.04), { ...TOP, mod: (x, y, z, ny) => (ny > 0.5 ? -0.4 : 0.5) }, { res: res * 0.9 }); rubble(S, [a + 0.2, b - 0.1, OUT], Math.round((b - a) * 3), { seed: a + 7, big: 0.13, z: [-1.4, -0.8] }); rubble(S, [a + 0.2, b - 0.1, OUT], Math.round((b - a) * 2), { seed: a + 9, big: 0.09, z: [0.6, 0.8] }); }
    fan(S, [2.95, OUT + 0.02, -1.2], 0.62, { r: [4, 5, 6], g: LIT }, { res: res * 0.6 }, 0.28); fan(S, [3.85, OUT, -1.25], 0.4, { r: [4, 5, 6], g: LIT }, { res: res * 0.6 }, 0.2);
  });
  inside(S, (x, y) => y > OUT - 0.02, () => lit(S, DOWN, () => { for (let i = 0; i < 8; i++) {   // the hood: from the ground on the left, over the hole
    const a = -1.62 + i * 0.32, big = 1 - i * 0.02, r = R + 0.08; S.ball([hx + Math.sin(a) * r, hy + Math.cos(a) * r, -0.45], [0.7, 0.14, 1.4 * big], { r: [3, 4, 5, 6], g: LIT, mod: (x, y, z) => Math.cos(z * 14) * 0.07 }, { res: res * 0.85, ax: turnZ(-a + 0.27) });
  }
  // and its back, for whoever comes from behind: one big coil
  S.ball([hx, hy, -1.72], [R - 0.05, R - 0.05, 0.3], { r: [3, 4, 5, 6], g: LIT, b: 0.3, mod: (x, y, z) => { const d = Math.hypot(x - hx, y - hy) / R, turn = Math.log(Math.max(d, 0.03)) / Math.log(1.9) + Math.atan2(y - hy, x - hx) / (Math.PI * 2); return turn - Math.floor(turn) < 0.12 ? -0.35 : 0; } }, { res: res * 1.1 });
  }));
}

// ---- the top of the shortcut: the last ledges, and the ground on both sides of the hole. The slab lies on it until somebody breaks it from
// above (closed.cjs, where the town's is). open: daylight comes in. UP: how high the ground is in this piece ----
const UP = 6.55, STEPS = EASY.slice(0, 6), SLAB = { half: 2.9, low: -0.32, top: 0.88, left: -1.82, right: 1.86 };   // left, right: what's left of it when it's broken
function hatch(S, { res = 0.065, open = false } = {}) {
  const day = (x, y) => (open ? 0.6 * Math.max(0, Math.min(1, (y - UP + 3.4 - Math.abs(x) * 0.3) / 3)) : 0);
  inside(S, (x, y, z) => Math.abs(x) <= (z < -1.2 ? 2 : 1.96) && y >= 0 && y < UP - 0.1, () => { lit(S, RAKE, () => lining(S, { ...SHORT, light: day, res })); });
  inside(S, (x, y) => Math.abs(x) <= 1.96 && y >= 0 && y < UP - 0.13, () => lit(S, DOWN, () => shaftSides(S, res, [15, 22])));
  inside(S, (x, y) => y >= 0 && y < UP - 0.05, () => lit(S, DOWN, () => {
    for (const s of [-1, 1]) S.box([s * 2.38, UP / 2 - 0.2, -0.35], [0.63, UP / 2 + 0.08, 1.12], CORE, { res: res * 1.4 });
    STEPS.forEach((l, i) => { const at = landing(l); ledge(S, at, { res: res * 0.76 }); rubble(S, [at[0] + 0.3, at[1] - 0.3, at[2]], 2, { seed: i + 71, big: 0.07 }); });
  }));
  lit(S, DOWN, () => { for (const [a, b] of [[-3, -1.6], [1.6, 3]]) plate(S, [(a + b) / 2, UP - 0.07, -0.3], [(b - a) / 2, 0.07, 1.33], oblong((b - a) / 2, 1.33, 0.02), { ...TOP, mod: (x, y, z, ny) => (ny > 0.5 ? -0.4 : 0.5) }, { res: res * 0.9 });
    plate(S, [0, UP - 0.07, -1.72], [1.75, 0.07, 0.24], oblong(1.75, 0.24, 0.02), { ...TOP, mod: () => -0.3 }, { res: res * 0.9 }); });   // and behind it
}
// the slab from the side, cut open towards the camera like everything down here. Its ends stay when it's broken
function lid(S, { res = 0.07, open = false } = {}) {
  const { half, low, top, left, right } = SLAB, mid = (low + top) / 2, crack = (x, y) => Math.abs(x + 0.35 + (y - 0.3) * 0.55 + Math.sin(y * 9) * 0.07) < 0.045, line = (x, y) => y > top - 0.34 && y < top - 0.25;
  const block = (a, b) => S.box([(a + b) / 2, mid, -0.35], [(b - a) / 2, (top - low) / 2, 1.24], { r: RAMP.stone.slice(1), g: LIT, mod: (x, y, z, ny) => (ny > 0.7 ? 0 : line(x, y) ? -0.42 : !open && crack(x, y) ? -0.6 : -0.1 + (noise(Math.round(x * 1.3), Math.round(y * 2)) - 0.5) * 0.14) }, { res, rd: open ? 0.12 : 0.2, bump: [0.05, 1.6] });
  without(S, (x, y) => y < 0 && Math.abs(x) > (open ? 0 : 1.6), () => lit(S, DOWN, () => { if (open) { block(-half, left); block(right, half); } else block(-half, half); }));   // what's in the ground doesn't show
}

// ---- the bench, in its alcove, and its light ----
const LAMP_AT = [0.98, 1.02, 0.12], benchLight = (S, [x, y, z]) => { S.lights.push({ p: [x + 0.2, y + 1.0, z + 0.85], r: 2.3, s: 2.1, sh: false }, { p: [x + 0.1, y + 0.7, z + 1.75], r: 1.75, s: 2.4, sh: false }); };
// plates in a half circle around a hollow in the wall
function alcove(S, [x, y, z], { res = 0.045 } = {}) {
  const wide = 1.24, high = 1.95, n = 15;
  plate(S, [x, y + high / 2 - 0.1, z - 0.02], [wide, 0.03, high / 2 + 0.15], (a, b) => Math.max(Math.abs(a) - wide + 0.06, Math.hypot(a, Math.max(0, -b - high / 2 + wide - 0.1)) - wide, b - high / 2 - 0.1), { r: [32, 13, 13, 10], g: SOFT }, { res: res * 1.4, ax: [[1, 0, 0], [0, 0, 1], [0, -1, 0]] });
  for (let i = 0; i < n; i++) {
    const a = -1.95 + (i / (n - 1)) * 3.9, low = Math.max(0, Math.abs(a) - Math.PI / 2), out = Math.min(Math.abs(a), Math.PI / 2) * Math.sign(a), cx = x + Math.sin(out) * 1.24, cy = y + high - 1.22 + Math.cos(out) * 1.24 - low * 1.9;
    S.ball([cx, cy, z + 0.14], [0.25, 0.1, 0.27], { r: [3, 4, 5, 6], g: WARM }, { res, ax: turnZ(-out - 0.28) });
  }
}
// stacked shell pieces carry the seat, and a wide fan stands behind it as its back
function bench(S, [x, y, z], { res = 0.026 } = {}) {
  const o = { res };
  for (const s of [1, -1]) for (const [h, r, off] of [[0.09, 0.2, 0], [0.24, 0.165, 0.03], [0.385, 0.19, -0.02]]) S.ball([x + s * (0.42 + off), y + h, z], [r, 0.1, 0.2], { ...BENCH, b: -0.05 }, o);
  plate(S, [x, y + 0.54, z + 0.02], [0.74, 0.06, 0.27], oblong(0.74, 0.27, 0.2), { ...BENCH, mod: (a, b, c, ny) => (ny > 0.5 ? 0.02 : 0.2) }, o);
  fan(S, [x, y + 0.62, z - 0.24], 0.66, BENCH, o);
}
// a wide shell standing up, leaning back a little: the back of the bench, and a mark beside the way out
function fan(S, [x, y, z], R, mat, o, lean = 0.16) {
  const ribs = grown(x, y - 0.1, 9, 11, 2.2), c = Math.sqrt(1 - lean * lean);
  plate(S, [x, y, z], [R * 1.08, R * 0.09, R * 1.05], (a, b) => { const up = -b + 0.1, t = Math.atan2(a, up), r = Math.hypot(a * 0.92, up); return Math.max(r - R * 0.95 - R * 0.076 * Math.abs(Math.cos(t * 5.5)), -up + 0.02); }, { ...mat, mod: (a, b) => ribs(a, 2 * (y - 0.1) - b) }, { ...o, ax: [[1, 0, 0], [0, -lean, c], [0, -c, -lean]] });
}
// a small shell with a light in it, on a stalk
function shellLamp(S, [x, y, z], { res = 0.022 } = {}) {
  const [a, b, c] = LAMP_AT, X = x + a, Y = y + b, Z = z + c;
  S.tube([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => [X + 0.07 * Math.sin(i * 0.5), y + (b - 0.1) * (i / 8), Z]), 0.034, 0.026, { r: [4, 5, 6], g: LIT }, { res });
  half(S, [X, Y, Z], [0.15, 0.13, 0.13], { r: [5, 6, 6], g: LIT }, { res }); S.ball([X, Y + 0.03, Z], [0.1, 0.1, 0.09], LAMP, { res });
}
// the piece by itself: a floor for the light to fall on, the alcove, the bench and its lamp. floor: false leaves the floor away, where there is one
function resting(S, at = [0, 0, 0], { res = 0.026, floor = true } = {}) {
  const [x, y, z] = at, was = S.sunK; S.bake(); benchLight(S, at); S.sunK = 0.2;   // little light from above, so that the lamp's counts
  inside(S, (a, b) => b > y - 0.13, () => lit(S, DOWN, () => {
    if (floor) plate(S, [x, y - 0.06, z + 0.32], [1.6, 0.06, 0.95], oblong(1.6, 0.95, 0.5, 0.05), { ...TOP, mod: (a, b, c, ny) => (ny > 0.5 ? -0.4 : 0.5) }, { res: res * 1.7 });
    alcove(S, [x, y, z - 0.5]); bench(S, at, { res }); shellLamp(S, at);
  }));
  S.lights.length -= 2; S.sunK = was;
}

// ---- thorns: a dark vine, and pale thorns on it, big enough to be seen from far away. soft: the same vine in the peaceful town, where every
// thorn is a drooping stalk with a round bud, and some are in bloom ----
function vine(S, pts, { r = 0.055, tip = 0.03, every = 0.2, long = 0.22, seed = 1, res = 0.026, soft = false } = {}) {
  const many = [], P = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];   // a smooth line through the points, in short pieces
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 8; k++) { const t = k / 8; many.push([0, 1, 2].map((q) => { const [a, b, c, d] = [P(i - 1)[q], P(i)[q], P(i + 1)[q], P(i + 2)[q]]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); })); }
  many.push(pts[pts.length - 1]); S.tube(many, r, tip, VINE, { res });
  let far = every * 0.6, n = 0;
  for (let i = 1; i < many.length; i++) {
    const a = many[i - 1], b = many[i], step = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); far += step; if (far < every) continue; far = 0; n++;
    const u = [(b[0] - a[0]) / step, (b[1] - a[1]) / step], s = n & 1 ? 1 : -1, l = long * (0.8 + noise(n, seed) * 0.45), lean = 0.3, d = [-u[1] * s + u[0] * lean, u[0] * s + u[1] * lean], k = 1 / Math.hypot(...d), at = (t, z) => [b[0] + d[0] * k * l * t, b[1] + d[1] * k * l * t, b[2] + z];
    if (soft) {
      const drop = l * 0.42, end = at(0.98, 0.06), stalk = Array.from({ length: 9 }, (_, q) => { const t = q / 8, p = at(0.1 + 0.88 * t, 0.03 + 0.03 * t); return [p[0], p[1] - drop * t * t, p[2]]; }), big = 0.054 + noise(n, seed + 7) * 0.014; end[1] -= drop + 0.02;
      S.tube(stalk, 0.03, 0.02, CURL, { res: res * 0.7 }); S.ball(end, [big, big * 0.95, big], BUD, { res: res * 0.6 });
      if (n % 3 === seed % 3) for (let q = 0; q < 5; q++) { const g = (q / 5) * Math.PI * 2; S.ball([end[0] + Math.cos(g) * big * 0.8, end[1] + Math.sin(g) * big * 0.8, end[2] + big * 0.55], [0.034, 0.034, 0.02], BLOOM, { res: res * 0.55 }); }
      continue;
    }
    S.tube([at(0.1, 0.03), at(0.62, 0.04)], 0.055, 0.036, SPIKE, { res: res * 0.8 }); S.tube([at(0.6, 0.04), at(1.3, 0.05)], 0.036, 0.008, THORN, { res: res * 0.55 });
  }
}
const THORNS = {
  a: [[[-0.1, 0, 0], [-0.22, 0.36, 0.1], [0.06, 0.68, 0.14], [0.26, 1.02, 0.12], [-0.02, 1.36, 0.1], [-0.3, 1.64, 0.12], [-0.22, 1.98, 0.14], [0.08, 2.08, 0.16]], [[0.2, 0.92, 0.1], [0.52, 1.1, 0.08], [0.6, 1.46, 0.1]]],
  b: [[[-0.95, -0.03, 0], [-0.78, 0.34, 0.06], [-0.36, 0.46, 0.1], [-0.04, 0.12, 0.1], [0.32, 0.14, 0.08], [0.5, 0.52, 0.06], [0.86, 0.52, 0.06], [0.92, 0.22, 0.08]]],
};
const vineLines = (which, [x, y, z] = [0, 0, 0], { mirror = false, tilt = 0, size = 1 } = {}) => THORNS[which].map((pts) => pts.map(([a, b, c]) => { const q = (mirror ? -a : a) * size, h = b * size; return [x + q * Math.cos(tilt) - h * Math.sin(tilt), y + q * Math.sin(tilt) + h * Math.cos(tilt), z + c]; }));   // the line of each vine
const thorns = (S, which, at, { res = 0.026, soft = false, ...how } = {}) => lit(S, DOWN, () => vineLines(which, at, how).forEach((pts, i) => vine(S, pts, { seed: i + 1, res, soft, r: i ? 0.055 : 0.066 })));

// ---- husks: shells that somebody left behind ----
function huskCoil(S, [x, y, z] = [0, 0, 0], { res = 0.022 } = {}) {   // a coil, lying against the wall, open at its wide end
  const pts = [], turns = 1.75, N = 44, size = (t) => 0.024 + 0.088 * Math.pow(t, 1.4); for (let i = 0; i <= N; i++) { const t = i / N, a = -0.5 + (1 - t) * turns * Math.PI * 2, r = 0.02 + 0.2 * Math.pow(t, 1.25); pts.push([x - Math.cos(a) * r, y + 0.22 + Math.sin(a) * r, z + (1 - t) * 0.07]); }
  lit(S, DOWN, () => { S.tube(pts, size, 0, { ...HUSK, mod: (a, b) => { const t = Math.atan2(b - y - 0.22, a - x); return Math.cos(t * 13) * 0.07; } }, { res }); const e = pts[N]; S.ball([e[0] - 0.02, e[1] + 0.02, e[2] + 0.08], [0.07, 0.085, 0.05], CORE, { res }); });
}
function huskLong(S, [x, y, z] = [0, 0, 0], { res = 0.022 } = {}) {   // a long pointed one on its side, in rings, with its end broken open
  const lie = 0.2, yaw = 0.6, c = Math.cos(lie), s = Math.sin(lie), long = [c * Math.cos(yaw), s, c * Math.sin(yaw)], side = [Math.sin(yaw), 0, -Math.cos(yaw)], up = [-s * Math.cos(yaw), c, -s * Math.sin(yaw)];   // its wide end is turned towards us
  const from = [x - 0.46, y + 0.07, z - 0.25], ax = [up, long, side], rings = (t) => Math.abs(Math.sin(Math.pow(Math.max(0, t), 0.8) * Math.PI * 5)), wide = (t) => 0.03 + 0.17 * Math.pow(t, 0.85) + 0.028 * rings(t), at = (t) => from.map((v, i) => v + long[i] * 1.02 * t);
  lit(S, DOWN, () => {
    S.lathe(from, 1.02, wide, { ...HUSK, mod: (a, b, d) => rings(((a - from[0]) * long[0] + (b - from[1]) * long[1] + (d - from[2]) * long[2]) / 1.02) * 0.3 - 0.16 }, { res, ax });
    S.lathe(at(0.86), 0.4, (t) => 0.13 + t * 0.06, { r: [3] }, { res, ax, neg: true });
    S.ball(at(1.06).map((v, i) => v + up[i] * 0.2), 0.12, { r: [3, 44, 62] }, { res, neg: true });   // a piece is broken out of its rim
  });
}

// ---- the climb as somebody finds it: with the bench in it and two husks beside that, and the way to the shortcut at the right (Yoo Sung, 2026-12-24:
// "Bench, lamp and husks"). The soft vines are in the room above. hard: the same room with thorns on the way up, to practise ----
const ON_THE_WAY = [['a', [-2.8, 2.75, -0.9]], ['b', [2.5, 3.4, -0.1], { size: 0.72 }], ['a', [-1.5, 3.7, -1.1], { mirror: true, tilt: -0.35, size: 0.8 }]];
function scene(S, { res = 0.07, hard = false } = {}) {
  const seat = [1.5, FLOOR, -0.72]; S.bake(); benchLight(S, seat);
  climb(S, { res, door: true, dim: (x, y, z) => 1 - 0.85 * Math.max(0, Math.min(1, (2.5 - Math.hypot(x - seat[0], y - 1.1, z)) / 1.2)) }); S.lights.length -= 2;
  resting(S, seat, { floor: false }); huskLong(S, [-0.8, FLOOR, -0.5]); huskCoil(S, [2.86, FLOOR, 0.35]);
  if (hard) for (const [which, at, how] of ON_THE_WAY) thorns(S, which, at, how);
}
function overgrown(S, { res = 0.07 } = {}) {   // the second room, which is the first one mirrored, and so are the vines
  climb(S, { res, mirror: true, last: true }); for (const [which, [x, y, z], how = {}] of ON_THE_WAY) thorns(S, which, [-x, y, z], { ...how, mirror: !how.mirror, tilt: -(how.tilt || 0), soft: true });
}

// ---- the open strip above, from the side: bare ground with bits of shell on it, and rock below, for both sides of the mouth ----
const LONG = 12, DEEP = 8;   // long: in whole pieces of 2 m
function strip(S, { res = 0.07, long = LONG } = {}) {
  lit(S, DOWN, () => {
    S.box([long / 2, -DEEP / 2 - 0.13, -0.3], [long / 2, DEEP / 2, 1.2], CORE, { res: res * 2.4 });
    for (let i = 0; i < long / 2; i++) plate(S, [i * 2 + 1, -0.07, -0.3], [1.01, 0.07, 1.33], oblong(1.01, 1.33, 0.02),   // in pieces, because a long plate has gaps along its rim
      { ...TOP, mod: (x, y, z, ny) => (ny > 0.5 ? -0.4 : 0.5) }, { res: res * 0.7 });
    const many = long / LONG; rubble(S, [0.2, long - 0.2, 0], Math.round(22 * many), { seed: 31, big: 0.14, z: [-1.4, -0.7] }); rubble(S, [0.2, long - 0.2, 0], Math.round(12 * many), { seed: 37, big: 0.08, z: [0.85, 0.95] });
    for (const [x, r] of [[2.2, 0.5], [2.95, 0.34], [7.4, 0.62], [10.3, 0.4]]) if (x < long - 0.5) fan(S, [x, 0, -1.2], r, { r: [4, 5, 6], g: LIT }, { res: res * 0.6 }, 0.26);
  });
}

// the rock behind all of it, from the ground down, so that the sky doesn't show beside the shaft. Its edges are never in the picture:
// where they blend with what's behind them, they'd leave a line of grey specks
const BACK = [11, 9], backing = (S, { res = 0.25 } = {}) => S.box([0, -BACK[1], -2.4], [...BACK, 0.1], { ...CORE, fl: { nd: true } }, { res });

// ---- what's solid, for whoever runs and jumps through it from the side (page/rooms.mjs). ledges: [from, to, height], which one can jump
// up through and stand on. blocks: [from, to, bottom, top], which let nothing through ----
const FAR = 9, TALL = 6, WALL_X = 3.05, SIDE_X = 1.6, UNDER_ROOF = 5.64;
const climbSolid = ({ mirror = false, door = false } = {}) => { const turn = ([a, b, ...rest]) => (mirror ? [-b, -a, ...rest] : [a, b, ...rest]); return { ledges: LEDGES.map(turn), blocks: [[-FAR, -WALL_X, 0, TALL], [WALL_X, FAR, door ? DOOR : 0, TALL], ...[[-1.5, 3.5, -0.1, FLOOR], [-3.5, 1.5, UNDER_ROOF, TALL - 0.01]].map(turn)] }; };
const shaftSolid = (n = LANDINGS.length, tall = 8) => ({ ledges: LANDINGS.slice(0, n).map((l) => landing(l)), blocks: [[-FAR, -SIDE_X, 0, tall], [SIDE_X, FAR, 0, tall]] });
// the shortcut: the tunnel, its shaft from the foot up, and the ground at the top. The slab is a block of its own, because it doesn't stay (page/rooms.mjs)
const tunnelSolid = () => ({ ledges: [], blocks: [[-0.45, WAY + 0.4, -0.1, FLOOR], [-0.45, WAY + 0.4, DOOR, TALL]] });
const shortSolid = ({ foot = false } = {}) => ({ ledges: EASY.filter(([, h]) => !foot || h > 1).map((l) => landing(l)), blocks: [[-SIDE_X - WAY + 0.4, -SIDE_X, foot ? DOOR : 0, 8], [SIDE_X, FAR, 0, 8], ...(foot ? [[-SIDE_X, SIDE_X, -0.1, FLOOR]] : [])] });
const hatchSolid = () => ({ ledges: STEPS.map((l) => landing(l)), blocks: [[-3, -SIDE_X, 0, UP], [SIDE_X, FAR, 0, UP]] });
const mouthSolid = () => { const [hx, hy, R] = HOOD, { ledges, blocks } = shaftSolid(2, OUT), roof = []; for (let x = hx - R; x < 0.9; x += 0.2) { const up = hy + Math.sqrt(Math.max(0, R * R - Math.min(Math.abs(x - hx), Math.abs(x + 0.2 - hx)) ** 2)); roof.push([x, x + 0.2, up, up + 0.3]); } return { ledges, blocks: [...blocks, [-FAR, hx - R + 0.1, OUT, OUT + 3], ...roof] }; };

const deep = { sheet: 'env-caves-spec.md', deep: 1, ground: false };
module.exports = {
  cave_climb: { ...deep, SOLID: climbSolid, beside: [0.6, 0.3, 0], name: 'Cave: the climb', sculpt: climb },
  cave_shaft: { ...deep, SOLID: () => shaftSolid(), beside: [-1.0, 6.65, 0], name: 'Cave: the shaft', sculpt: shaft },
  cave_mouth: { ...deep, deep: 0, SOLID: mouthSolid, beside: [2.2, 2.55, 0], name: 'Cave: the mouth', sculpt: mouth },
  cave_strip: { ...deep, deep: 0, ground: false, beside: [4, 0, 0], name: 'Above the cave, from the side', sculpt: strip, SOLID: ({ long = LONG } = {}) => ({ ledges: [], blocks: [[0, long, -DEEP, 0]] }) },
  cave_backing: { ...deep, name: 'Rock behind the shaft', sculpt: backing, SOLID: () => ({ ledges: [], blocks: [] }) },
  cave_scene: { ...deep, SOLID: () => climbSolid({ door: true }), SEAT: [1.5, FLOOR + 0.6, -0.6], beside: [1.6, 3.4, 0], name: 'Cave: the bench cave, with hard thorns', sculpt: (S, o) => scene(S, { ...o, hard: true }), THORNS: () => ON_THE_WAY.flatMap((one) => vineLines(...one)) },
  cave_scene_soft: { ...deep, SOLID: () => climbSolid({ door: true }), SEAT: [1.5, FLOOR + 0.6, -0.6], beside: [1.6, 3.4, 0], name: 'Cave: the bench cave', sculpt: scene },
  cave_climb_soft: { ...deep, SOLID: () => climbSolid({ mirror: true }), beside: [-0.6, 0.3, 0], name: 'Cave: the climb, with soft vines', sculpt: overgrown },
  cave_tunnel: { ...deep, SOLID: tunnelSolid, beside: [4, FLOOR, 0], name: 'Cave: the tunnel to the shortcut', sculpt: tunnel },
  cave_shortcut: { ...deep, SOLID: shortSolid, beside: [-1.0, 2.3, 0], name: "Cave: the shortcut's shaft", sculpt: shortcut },
  cave_hatch: { ...deep, SOLID: hatchSolid, beside: [-1.0, 4.3, 0], name: 'Cave: the top of the shortcut', sculpt: hatch },
  cave_lid: { ...deep, deep: 0, SLAB, SOLID: () => ({ ledges: [], blocks: [[-SLAB.half, SLAB.half, SLAB.low, SLAB.top]] }), beside: [0, SLAB.top, 0], name: 'The slab, from the side', sculpt: lid },
  shell_wall: { ...deep, name: 'Shells in a wall', sculpt: (S, { res = 0.05 } = {}) => lit(S, RAKE, () => relief(S, { z: 0, res, mat: { r: [32, 13, 10, 10, 11, 11], g: SOFT }, fans: [[-0.75, 0.45, 0.5], [0.1, 0.36, 0.44], [0.86, 0.5, 0.46], [0.8, 1.3, 0.52], [0.5, 2.0, 0.46], [-0.95, 1.95, 0.36], [0.4, 0.86, 0.42]], coils: [[-0.32, 1.38, 0.74]] })) },
  cave_bench: { ...deep, name: 'Cave: the bench', sculpt: (S, o) => resting(S, [0, 0, 0], o) },
  thorns_a: { ...deep, name: 'Thorns, up a wall', sculpt: (S, o) => thorns(S, 'a', [0, 0, 0], o), LINES: (how) => vineLines('a', [0, 0, 0], how) },
  thorns_b: { ...deep, name: 'Thorns, along a ledge', sculpt: (S, o) => thorns(S, 'b', [0, 0, 0], o), LINES: (how) => vineLines('b', [0, 0, 0], how) },
  thorns_a_soft: { ...deep, name: 'Soft vines, up a wall', sculpt: (S, o) => thorns(S, 'a', [0, 0, 0], { ...o, soft: true }) },
  thorns_b_soft: { ...deep, name: 'Soft vines, along a ledge', sculpt: (S, o) => thorns(S, 'b', [0, 0, 0], { ...o, soft: true }) },
  husk_a: { ...deep, name: 'Husk, a coil', sculpt: (S, o) => huskCoil(S, [0, 0, 0], o) },
  husk_b: { ...deep, name: 'Husk, a long one', sculpt: (S, o) => huskLong(S, [0, 0, 0], o) },
};
