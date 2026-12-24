// The deep gallery (way 5), seen from the side like the caves and made of the same shell plates (caves.cjs): a long hall with the word for
// "again" on its back wall, large and dark, six lamps along it, and at its far end the closed passage with Pip's lamp behind it. The ledges
// stand along the letters, so lighting the lamps in the order the word is written is running and jumping along the writing.
// Metres, Y up. The middle of the hall is x 0, and what stands in it is given in its own metres (SPOTS).
const { LIT, RAMP, LAMP } = require('../palette.cjs'), { plate } = require('../plate.cjs'), { KIT: { arc, drawn, write, lay } } = require('./writing.cjs');
const noise = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, wrap = (i, n) => ((i % n) + n) % n, clamp = (v) => Math.max(0, Math.min(1, v));
const SHEET = 'nameless-town-storyline-v6.md', KEY = 'punah';

// ---- the caves' rock, plates and ledges, as in caves.cjs ----
const DOWN = [-0.2, 0.86, 0.47], RAKE = [-0.42, 0.68, 0.6], SOFT = [13, 22, 23];
const ROCK = { r: [3, 3, 4, 4, 5] }, CORE = { r: [3] }, UNDER = { r: [3, 4, 5, 6] }, TOP = { r: [5, 6, 6, 8], g: [22, 22, 23] }, PEBBLE = { r: [4, 5, 6], g: [22, 22, 23] }, WALL = { r: [32, 32, 13, 13, 13, 13, 10, 11], g: SOFT };
const turnZ = (a) => [[Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1]], turnX = (a) => [[1, 0, 0], [0, Math.cos(a), Math.sin(a)], [0, -Math.sin(a), Math.cos(a)]];
function lit(S, sun, draw) { S.bake(); const was = S.sun, wob = S.wob; S.sun = sun; S.wob = 0; draw(); S.bake(); S.sun = was; S.wob = wob; }
let kept = null; const within = (S, keep, draw) => { S.bake(); const was = kept; S.clip = kept = was ? (x, y, z) => was(x, y, z) && keep(x, y, z) : keep; draw(); S.bake(); S.clip = kept = was; };   // only what's in there, also inside another one
const oblong = (hx, hz, R, wave = 0) => (x, z) => { const a = Math.abs(x) - hx + R, b = Math.abs(z) - hz + R; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - R + (wave ? wave * (0.5 + 0.5 * Math.cos(x * 15)) : 0); };
const grown = (x0, y0, ring = 0.15, ribs = 9, k = 1) => (x, y) => { const d = Math.hypot(x - x0, y - y0), a = Math.atan2(x - x0, y0 - y); return k * ((Math.floor(d / ring) & 1 ? 0.07 : -0.05) + Math.cos(a * ribs) * 0.06); };
const half = (S, c, [rx, ry, rz], mat, o, back = -9) => S.solid(c, Math.max(rx, ry, rz), (x, y, z) => { const a = Math.hypot(x / rx, y / ry, z / rz), b = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz)); return Math.max(b > 1e-9 ? (a * (a - 1)) / b : -Math.min(rx, ry, rz), y); }, (res, f) => {
  const n = Math.ceil((9 * (rx * ry + rx * rz + ry * rz)) / (res * res)), g = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) { const v = (i + 0.5) / n, r = Math.sqrt(1 - v * v); if (Math.sin(i * g) * r > back) f(Math.cos(i * g) * r * rx, -v * ry, Math.sin(i * g) * r * rz); }
  for (let x = -rx; x <= rx; x += res) for (let z = -rz; z <= rz; z += res) if ((x / rx) ** 2 + (z / rz) ** 2 < 1) f(x, 0, z);
}, mat, o);
// the wall behind, in rows of plates, with fans and coils standing out of it ([x, y, size])
function lining(S, { x: [x0, x1], y: [y0, y1], z = -1.45, rows, seed = 1, res, light = () => 0, fans = [], coils = [] }) {
  const step = (y1 - y0) / rows, wide = 0.95, n = Math.ceil((x1 - x0) / wide) + 1, o = { res, ax: turnX(-0.2) };
  S.box([(x0 + x1) / 2, (y0 + y1) / 2, z - 0.16], [(x1 - x0) / 2, (y1 - y0) / 2 + 1, 0.06], { r: [32] }, { res: res * 1.5 });
  for (let j = -1; j <= rows; j++) for (let i = 0; i <= n; i++) {
    const s = 0.85 + noise(i * 1.3 + seed, j * 3.1) * 0.5, x = x0 + (i - 0.5 + (j & 1) * 0.5) * wide + (noise(j, i + seed) - 0.5) * 0.4, y = y0 + (j + 0.5) * step + (noise(i, j + seed) - 0.5) * 0.26, tone = (noise(i * 1.7 + seed, j) - 0.5) * 0.1 - 0.16;
    S.ball([x, y, z + 0.03 * noise(j, i)], [wide * 0.6 * s, step * 0.92 * s, 0.11], { ...WALL, mod: (a, b, c) => tone + light(a, b, c) }, o);
  }
  const fine = { res: res * 0.8 };
  for (const [x, y, r] of fans) { const at = y - r * 0.75; S.ball([x, y, z + 0.09], [r, r * 0.82, 0.12], { ...WALL, mod: (a, b, c) => { const u = Math.atan2(a - x, b - at), d = Math.hypot(a - x, b - at) / r; return (d > 0.3 && Math.cos(u * 8) > 0.6 ? -0.42 : 0) - 0.12 + light(a, b, c); } }, fine); }
  for (const [x, y, r] of coils) S.ball([x, y, z + 0.1], [r, r, 0.14], { ...WALL, mod: (a, b, c) => { const d = Math.hypot(a - x, b - y) / r, turn = Math.log(Math.max(d, 0.03)) / Math.log(2) + Math.atan2(b - y, a - x) / (Math.PI * 2); return (d > 0.13 && turn - Math.floor(turn) < 0.22 ? -0.42 : 0) - 0.1 + light(a, b, c); } }, fine);
}
// the rock beside the way. side: 1 is the right. inner(y): how far in from the edge it comes
function stack(S, { side, edge, inner, y: [y0, y1], n, seed = 1, z = [-1.5, 0.9], res }) {
  const step = (y1 - y0) / n, mid = (z[0] + z[1]) / 2, deep = (z[1] - z[0]) / 2;
  for (let i = 0; i <= n; i++) {
    const y = y0 + (i + 0.5 + (noise(i, seed) - 0.5) * 0.4) * step, big = noise(seed * 1.7, i) > 0.66, by = inner(y) * (big ? 1.3 : 0.8 + noise(seed, i) * 0.3), lean = 0.32 + noise(i, seed + 2) * 0.22;
    S.ball([side * edge, y + by * lean * 0.6, mid], [by * 1.12, big ? 0.17 : 0.11, deep * (0.86 + noise(i, seed + 5) * 0.14)], { ...ROCK, mod: (a, b, c, ny) => (ny > 0.2 ? 0.26 - Math.max(0, Math.abs(a) - edge + by * 0.6) * 1.2 : -0.12) }, { res, ax: turnZ(side * lean) });
  }
  S.box([side * (edge - 0.1), (y0 + y1) / 2, mid + 0.06], [0.11, (y1 - y0) / 2, deep], CORE, { res: res * 1.4 });
}
// a ledge. y is where one stands. x: from, to. low: how much of the half shell hangs under it
function ledge(S, [x0, x1, y], { z = [-1.5, 0.62], res, low = 1 } = {}) {
  const hx = (x1 - x0) / 2, mid = (x0 + x1) / 2, hz = (z[1] - z[0]) / 2, cz = (z[0] + z[1]) / 2, o = { res, target: { castsShadow: false } }, tall = (0.2 + hx * 0.3) * low;
  plate(S, [mid, y - 0.06, cz], [hx, 0.06, hz], oblong(hx, hz, Math.min(hx, 0.42), 0.05), { ...TOP, mod: (x, yy, zz, ny) => (ny > 0.5 ? (zz < z[0] + 0.7 ? -0.6 : -0.4) : 0.5) }, o);
  const ribs = grown(mid, y - 0.1 - tall * 1.15, 9, 9, 3);
  half(S, [mid, y - 0.1, cz], [hx * 0.9, tall, hz * 0.94], { ...UNDER, b: 0.42, mod: (a, b) => ribs(-a + 2 * mid, 2 * (y - 0.1 - tall * 1.15) - b) + (b - y) * 0.35 }, o, -0.15);   // its back is never seen
}
function rubble(S, [x0, x1, y], n, { seed = 1, z = [-1.1, 0.55], big = 0.09, res = 0.04, mat = PEBBLE } = {}) {
  for (let i = 0; i < n; i++) { const r = big * (0.5 + noise(i, seed) * 0.6), x = x0 + ((i + noise(seed, i)) / n) * (x1 - x0), zz = z[0] + noise(i + 3, seed * 2) * (z[1] - z[0]); if (i % 3) S.ball([x, y + r * 0.2, zz], [r, r * 0.62, r * 0.8], mat, { res }); else S.ball([x, y + r * 0.35, zz], [r * 1.1, r * 0.3, r], { ...mat, b: 0.15 }, { res, ax: turnZ((noise(i, 9) - 0.5) * 0.9) }); }
}
const roof = (S, [x0, x1], y, { res, seed = 1, h = [0.1, 0.09], every = 0.36 }) => { const n = Math.max(2, Math.round((x1 - x0) / every)); for (let i = 0; i <= n; i++) { const tall = h[0] + noise(i, seed) * h[1]; S.ball([x0 + (i / n) * (x1 - x0), y + 0.1, -0.3], [every * 0.72 + noise(i, seed + 2) * 0.14, tall, 1.14], ROCK, { res, ax: turnZ((noise(i, seed + 1) - 0.5) * 0.4) }); } S.box([(x0 + x1) / 2, y + 0.3, -0.28], [(x1 - x0) / 2, 0.22, 1.2], CORE, { res: res * 1.4 }); };   // plates that hang down

// ---- where everything is ----
const LONG = 10, HIGH = 9, FLOOR = 0.3, DOOR = 2.35, GATE = 2.7, LEFT = -9.0, RIGHT = 6.9, END = 9.65, ROOF = 8.55;   // half its length, its height, the way in on the left, the passage, the walls, and the end of Pip's corner
// the word on the wall. The line on top is its middle, and it curves as the thread does
const SIZE = 4, WORD = { size: SIZE, at: [-0.9, 7.35, -1.4], R: 22, thick: 0.19 }, onWall = (more = 0) => ({ size: SIZE, map: arc(lay(KEY).w, SIZE, WORD.R), on: (u, v) => [WORD.at[0] + u, WORD.at[1] + v, WORD.at[2] + more], thick: WORD.thick });
// up on the left to where the word begins, along its line, down to its hook, and up again to its end
const LEDGES = [
  [-7.0, -5.5, 1.3], [-8.95, -7.5, 2.3], [-7.1, -5.9, 3.3], [-8.95, -7.6, 4.3], [-7.1, -5.1, 5.3],   // the last one: the first lamp
  [-4.35, -3.05, 6.3], [-2.0, -0.8, 1.3],                                                             // the second lamp, high up, and the third, low down
  [-0.3, 1.0, 2.3], [1.4, 2.6, 3.3], [-0.9, 0.7, 4.3], [-2.45, -1.55, 5.25], [-0.6, 0.65, 6.25],     // up to the fourth, and on to the fifth
  [3.1, 4.7, 4.25],                                                                                   // the sixth hangs over this one, too high for Brim
];
const LAMPS = [[-5.45, 6.05], [-3.4, 6.85], [-1.4, 2.1], [0.32, 4.96], [0.32, 6.86], [3.8, 6.85]], ON = [4, 5, 6, 9, 11, 12], LAMP_Z = -0.62;   // the middle of each light, and the ledge it belongs to
const PIP = [8.35, FLOOR, 0.1], PIPS = [9.1, FLOOR, -0.35], PASSAGE = [7.2, FLOOR, 0];
const SPOTS = {
  in: [-8.6, FLOOR], out: [-9.5, FLOOR], lamps: LAMPS.map(([x, y]) => [x, y, LAMP_Z]), from: LAMPS.map(([x], i) => [Math.max(LEDGES[ON[i]][0] + 0.2, Math.min(LEDGES[ON[i]][1] - 0.2, x)), LEDGES[ON[i]][2]]),   // from: where one stands to light it
  note: [-7.9, FLOOR, -0.3], passage: PASSAGE, before: [6.2, FLOOR], pip: PIP, pip_lamp: PIPS, word: WORD,
};
const solid = () => ({ ledges: LEDGES.map((l) => [...l]), blocks: [[-LONG, 13, -0.1, FLOOR], [-LONG, LEFT, DOOR, HIGH], [RIGHT, 13, GATE, HIGH], [END, 13, 0, HIGH], [-LONG, 13, ROOF, HIGH]] });

// ---- the lamps: a small husk with a light in it, under a cap wound like the roofs of the town, on a hook out of the wall. 0, 0, 0 is the middle of its light ----
const METAL = { r: [54, 55, 56], g: [55, 56, 57] }, SHELL = { r: [5, 6, 7, 8], g: [23, 24, 24] }, OUT_ = { r: [32, 33, 33, 34] };
function husk(S, [x, y, z], { res, lit: on = false, size = 1, free, dead }) {
  const o = { res, ...(free && { target: { castsShadow: false } }) }, k = size;
  S.ball([x, y, z], [0.125 * k, 0.145 * k, 0.125 * k], on ? { r: [25], em: true } : dead ? { r: [3, 9] } : OUT_, o);
  const ribs = dead ? { r: [44, 19, 40] } : METAL, cap = dead ? { r: [4, 4, 5, 6] } : SHELL;
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.63; S.tube(Array.from({ length: 11 }, (_, j) => { const b = (j / 10 - 0.5) * 2.9, r = 0.137 * k * Math.cos(b); return [x + Math.sin(a) * r, y + Math.sin(b) * 0.155 * k, z + Math.cos(a) * r]; }), 0.017 * k, 0.017 * k, ribs, { ...o, res: res * 0.7 }); }
  for (const [h, r] of [[0.13, 0.155], [0.185, 0.11], [0.235, 0.068]]) S.ball([x + (h - 0.13) * 0.2 * k, y + h * k, z], [r * k, 0.045 * k, r * k], { ...cap, b: on ? 0.12 : 0 }, o);
  S.ball([x, y - 0.165 * k, z], [0.045 * k, 0.04 * k, 0.045 * k], ribs, o);
}
function lamp(S, { res = 0.017, lit: on = false } = {}) {
  S.bake(); const was = [S.sunK, S.sun]; S.sun = DOWN;
  if (on) S.lights.push({ p: [0, 0, 0.5], r: 1.1, s: 1.3, sh: false }, { p: [0.1, 0.3, 0.2], r: 0.8, s: 0.8, sh: false });
  const back = WORD.at[2] - LAMP_Z - 0.05, hook = [[-0.2, 0.02, back], [-0.225, 0.1, back + 0.2], [-0.24, 0.22, back + 0.4], [-0.22, 0.34, back + 0.55], [-0.15, 0.42, back + 0.66], [-0.05, 0.43, -0.06], [0.015, 0.37, 0], [0.02, 0.29, 0]];
  const many = hook.flatMap((p, i) => (i === hook.length - 1 ? [p] : Array.from({ length: 5 }, (_, j) => { const P = (n) => hook[Math.max(0, Math.min(hook.length - 1, n))], t = j / 5, [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; return [0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)); })));
  S.tube(many, (t) => 0.036 - 0.012 * t, 0.024, { r: [5, 6, 7], g: LIT }, { res }); S.ball([-0.2, 0.02, back], [0.09, 0.12, 0.05], { r: [5, 6, 7], g: LIT }, { res });
  husk(S, [0, 0, 0], { res, lit: on, free: true }); S.bake(); if (on) S.lights.length -= 2; [S.sunK, S.sun] = was;
}
// Pip's own lamp: the same husk, larger, on a stand that Pip built out of three old handles
function pipLamp(S, { res = 0.017 } = {}) {
  S.bake(); const was = S.sun; S.sun = DOWN; S.lights.push({ p: [0, 0.62, 0.55], r: 1.3, s: 1.5, sh: false });
  for (const a of [0.5, 2.6, 4.7]) S.tube([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const t = i / 8, r = 0.25 * (1 - t) + 0.05 * Math.sin(t * 6); return [Math.sin(a) * r, t * 0.5, Math.cos(a) * r]; }), 0.032, 0.026, { r: RAMP.wood, g: LIT }, { res });
  S.ball([0, 0.2, 0], [0.13, 0.025, 0.13], { r: RAMP.wood, g: LIT }, { res }); S.ball([0, 0.5, 0], [0.12, 0.04, 0.12], METAL, { res });
  husk(S, [0, 0.76, 0], { res, lit: true, size: 1.35, free: true }); S.bake(); S.lights.length -= 1; S.sun = was;
}

// ---- the hall. lit: which lamps shine on it (a list of numbers), for its surroundings ----
const nearWord = (x, y) => clamp(1.3 - Math.max(Math.abs(x + 0.9) - 4.6, Math.abs(y - 4.7) - 2.9) * 0.9);   // 1 around the word: the wall is a little lighter there, or the dark letters would be lost
const DEAD = [[-8.1, 1.1], [-6.6, 0.7], [-5.6, 1.5], [4.7, 0.8], [5.3, 1.9], [5.75, 1.15], [6.25, 2.6]];   // empty lamps that hang from the roof: where, and how far down
function room(S, { res = 0.09, lit: on = [] } = {}) {
  S.bake(); const before = S.lights.length, X = [-LONG, LONG];
  S.lights.push({ p: [PIPS[0] - 0.1, 1.35, 0.35], r: 2.3, s: 2.4, sh: false }, { p: [PIPS[0] - 0.4, 1.2, -0.75], r: 2.2, s: 1.9, sh: false }); for (const i of on) S.lights.push({ p: [LAMPS[i][0], LAMPS[i][1], -0.75], r: 2.0, s: 1.7, sh: false });
  within(S, (x, y) => Math.abs(x) <= LONG && y >= 0 && y < HIGH, () => {
    within(S, (x, y, z) => z > -1.5 && y < HIGH - 0.3, () => lit(S, RAKE, () => {
      lining(S, { x: X, y: [0, HIGH], rows: 19, seed: 14, res, light: (x, y) => 0.13 * nearWord(x, y) + (x > RIGHT && y < 3 ? 0.06 : 0) - 0.1 * clamp((y - 7.6) / 1.2),
        fans: [[-7.7, 6.6, 0.6], [-6.2, 7.5, 0.5], [5.9, 6.4, 0.62], [5.0, 7.7, 0.5], [6.0, 3.0, 0.55], [4.6, 1.5, 0.6], [-4.6, 1.2, 0.55], [8.3, 1.7, 0.5]], coils: [[-7.9, 3.7, 0.55], [-3.4, 0.95, 0.42], [5.9, 4.9, 0.6], [2.4, 1.25, 0.55]] });
    }));
    lit(S, RAKE, () => write(S, KEY, { ...onWall(), dark: { r: [32, 32, 9] }, res: 0.075 }));
    lit(S, DOWN, () => {
      const o = { res };
      within(S, (x, y, z) => z > -1.0 && y > DOOR, () => stack(S, { side: -1, edge: -LEFT + 0.45, inner: (y) => 0.5 + 0.13 * Math.sin(y * 1.7), y: [DOOR - 0.1, HIGH], n: 20, seed: 2, ...o }));
      within(S, (x, y, z) => z > -1.0 && y > GATE, () => stack(S, { side: 1, edge: RIGHT + 0.45, inner: (y) => 0.5 + 0.13 * Math.sin(y * 1.5 + 2), y: [GATE, HIGH], n: 19, seed: 7, ...o }));
      stack(S, { side: 1, edge: END + 0.35, inner: () => 0.4, y: [0, GATE], n: 8, seed: 11, ...o });
      S.box([-LONG + 0.2, (DOOR + HIGH) / 2 + 0.1, -0.24], [0.45, (HIGH - DOOR) / 2, 1.16], CORE, { res: res * 1.6 }); S.box([(RIGHT + LONG) / 2 + 0.2, (GATE + HIGH) / 2 + 0.1, -0.24], [(LONG - RIGHT) / 2 - 0.2, (HIGH - GATE) / 2, 1.16], CORE, { res: res * 1.8 });
      roof(S, [-LONG, LEFT], DOOR, { ...o, seed: 5 }); roof(S, [RIGHT + 0.05, LONG], GATE, { ...o, seed: 8 }); roof(S, [LEFT, RIGHT], ROOF + 0.06, { ...o, seed: 3, h: [0.16, 0.22], every: 0.5 });
      S.box([0, 0.03, -0.35], [LONG, 0.2, 1.0], CORE, { res });
    });
    lit(S, DOWN, () => {
      const fine = res * 0.64, n = 10, h = LONG / n; within(S, (x, y, z) => y > FLOOR - 0.115 && z > -1.45, () => { for (let i = 0; i < n; i++) plate(S, [-LONG + (i * 2 + 1) * h, FLOOR - 0.06, -0.35], [h + 0.01, 0.06, 1.18], oblong(h + 0.01, 1.18, 0.02), { ...TOP, mod: (a, b, z, ny) => (ny > 0.5 ? (z < -0.8 ? -0.6 : -0.4) : 0.5) }, { res: fine }); });
      rubble(S, [-9.6, 9.4, FLOOR], 32, { seed: 83, big: 0.17, z: [-1.2, -0.75] }); rubble(S, [-9.6, 9.4, FLOOR], 16, { seed: 87, big: 0.1, z: [0.5, 0.7] });
      LEDGES.forEach((l, i) => { ledge(S, l, { res: fine, low: 0.8 }); rubble(S, [l[0] + 0.15, l[1] - 0.15, l[2]], 2, { seed: i + 91, big: 0.07 }); });
    });
    lit(S, DOWN, () => {   // the lamps that nobody lights any more
      for (const [i, [x, down]] of DEAD.entries()) { const y = ROOF - down, z = -0.95 + 0.25 * noise(i, 4); S.tube([[x, ROOF + 0.2, z], [x + 0.02, (ROOF + y) / 2, z], [x, y + 0.2, z]], 0.022, 0.022, { r: [4, 5] }, { res: 0.03 }); husk(S, [x, y, z], { res: 0.044, size: 0.7 + 0.25 * noise(i, 6), dead: true }); }
      for (const [x, z, k] of [[5.2, -0.85, 1.05], [5.62, -0.95, 0.8], [-8.35, -0.95, 0.9]]) husk(S, [x, FLOOR + 0.2 * k, z], { res: 0.04, size: k, dead: true });
    });
  });
  S.lights.length = before;
}

// ---- the word in light, in six parts, one for each lamp. Each lies where it belongs when it's put where the hall is ----
const PART = [0, 1, 2, 3, 3, 4], STARTS = drawn(KEY).all.filter((s) => !s.dot && !s.line).map((s) => s.from), belongs = (s) => { if (s.dot) return 5; let i = 0; while (i < STARTS.length - 1 && STARTS[i + 1] <= s.from + 1e-9) i++; return PART[i]; };
const stroke = (n) => (S, { res = 0.05 } = {}) => write(S, KEY, { ...onWall(0.05), thick: WORD.thick + 0.012, lit: 2, res, only: (s) => belongs(s) === n });

// ---- the closed passage: two halves of a shell, one from above and one from below, whose rims lie in each other. 0, 0, 0 is its middle, on the
// floor. The rock beside it hides Pip's corner until it's open, and a little light comes through. cover: false leaves that rock away ----
const TALL = GATE - FLOOR, DOORS = 0.5;
function valve(S, y, up, { res }) {   // y: where its hinge is. up: 1 stands on the floor, -1 hangs from above
  const high = TALL / 2 + 0.07, wide = 0.6, body = { r: [3, 4, 5, 6], g: LIT }, face = { r: [4, 5, 6, 7], g: LIT };
  for (let i = 0; i < 5; i++) S.ball([0, y + up * (0.06 + i * 0.27), -0.42], [DOORS * (0.96 - i * 0.03), 0.21, 1.08 - i * 0.05], body, { res, ax: turnZ((i % 2 ? 0.1 : -0.1) * up) });   // the thick of it
  const mid = y + up * high * 0.5, spread = (x, t) => Math.atan2(x * 1.9, t + 0.12);   // its ribs run out from the hinge
  plate(S, [0, mid, 0.68], [wide * 1.1, 0.1, high * 0.62], (a, b) => { const t = high * 0.5 - up * b, d = Math.pow(Math.pow(Math.abs(a) / wide, 3) + Math.pow(Math.max(0, t) / high, 3), 1 / 3); return Math.max((d - 1) * wide + 0.022 * Math.cos(spread(a, t) * 11), -t - 0.03); },
    { ...face, mod: (x, h) => { const t = up * (h - y), rib = Math.cos(spread(x, t) * 11); return (rib < -0.35 ? -0.42 : 0.02) + (t > high - 0.16 ? 0.24 : 0) - (Math.abs((t * 3.4) % 1 - 0.5) < 0.09 ? 0.12 : 0); } }, { res: res * 0.8, ax: [[1, 0, 0], [0, 0, 1], [0, -1, 0]] });
}
function passage(S, { res = 0.05, cover = true } = {}) {
  within(S, (x, y) => y > -0.02 && y < TALL + 0.06, () => {
    lit(S, DOWN, () => { valve(S, 0, 1, { res }); valve(S, TALL, -1, { res }); });
    if (cover) lit(S, DOWN, () => { const w = LONG - PASSAGE[0]; S.box([w / 2 + 0.12, TALL / 2, 0.5], [w / 2 - 0.1, TALL / 2 + 0.1, 0.12], CORE, { res: res * 1.7 });
      for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) { const x = 0.42 + (i + (j & 1) * 0.5) * 0.56, y = TALL - 0.1 - j * 0.37 + (noise(i, j + 4) - 0.5) * 0.24; if (x < w) S.ball([x + (noise(i, j) - 0.5) * 0.16, y, 0.62], [0.38 + noise(j, i) * 0.1, 0.27, 0.1], { r: [3, 3, 4, 4] }, { res: res * 1.3, ax: turnZ((noise(i + 2, j) - 0.5) * 0.7) }); }
    });
  });
  if (cover) for (const [x, y, w, a] of [[0.86, 1.62, 0.13, 0.3], [1.2, 1.36, 0.09, -0.2], [0.92, 0.98, 0.1, 0.1]]) S.box([x, y, 0.75], [w, 0.022, 0.02], { r: [24], em: true }, { res: 0.018, ax: turnZ(a) });   // cracks with light in them
}
function opened(S, { res = 0.05 } = {}) {   // both halves drawn back into the rock, and only their rims are left
  within(S, (x, y) => (y > -0.02 && y < 0.16) || (y > TALL - 0.3 && y < TALL + 0.06), () => lit(S, DOWN, () => { valve(S, -1.1, 1, { res }); valve(S, TALL + 0.98, -1, { res }); }));
  lit(S, DOWN, () => rubble(S, [-0.7, 0.8, 0], 6, { seed: 5, big: 0.08, z: [-1.0, 0.6], res: 0.03 }));
}
// ---- what Brim leaves for Candela by the way in: a map, leaning on a stone, with the curve and the lamps on it, and a small note beside it ----
const leaf = (S, w, h, lines, { res = 0.014 } = {}) => lit(S, DOWN, () => {
  S.ball([0.02, 0.07, -0.13], [0.15, 0.09, 0.09], { r: [4, 5, 6] }, { res: res * 1.6 }); const ax = [[1, 0, 0], [0, 0.96, -0.28], [0, 0.28, 0.96]], at = (x, y, z = 0.012) => [x, 0.02 + (y + h) * 0.96 + z * 0.28, 0.04 - (y + h) * 0.28 + z * 0.96];
  S.box(at(0, 0, 0), [w, h, 0.008], { r: [27, 28, 28] }, { res, ax }); lines(S, at, { res: res * 0.8 });
});
const DOTS = [[-0.17, 0.06], [-0.1, 0.1], [-0.06, -0.08], [0.0, 0.02], [0.01, 0.1], [0.13, 0.08]];
const map = (S, o) => leaf(S, 0.23, 0.15, (T, at, r) => { T.tube(DOTS.map(([x, y]) => at(x, y)), 0.009, 0.009, { r: [9] }, r); for (const [x, y] of DOTS) T.ball(at(x, y, 0.02), 0.021, { r: [24], em: true }, r); }, o);
const note = (S, o) => leaf(S, 0.1, 0.08, (T, at, r) => { for (const y of [0.035, 0, -0.035]) T.tube([at(-0.06, y), at(-0.01, y + 0.008), at(0.05 - Math.abs(y), y)], 0.007, 0.007, { r: [9] }, r); }, o);

const shut = () => ({ ledges: [], blocks: [[-DOORS, DOORS, 0, TALL]] }), nothing = () => ({ ledges: [], blocks: [] });

const deep = { sheet: SHEET, deep: 1, ground: false };
module.exports = {
  gallery_room: { ...deep, name: 'The deep gallery', SOLID: solid, SPOTS, beside: [5.6, FLOOR, 0.3], sculpt: room },
  gallery_lamp: { ...deep, name: 'A lamp of the gallery', sculpt: lamp },
  ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((n) => [`gallery_stroke_${n}`, { ...deep, name: `The word in the gallery, in light, ${n + 1} of 6`, sculpt: stroke(n) }])),
  gallery_passage: { ...deep, name: 'The closed passage in the gallery', SOLID: shut, beside: [-1.2, 0, 0.3], sculpt: passage },
  gallery_passage_open: { ...deep, name: 'The passage in the gallery, open', SOLID: nothing, beside: [-1.2, 0, 0.3], sculpt: opened },
  gallery_map: { ...deep, name: "Brim's map of the gallery", beside: [0.6, 0, 0], sculpt: map }, gallery_note: { ...deep, name: "Brim's note", beside: [0.6, 0, 0], sculpt: note },
  pip_lamp: { ...deep, name: "Pip's own lamp", beside: [0.8, 0, 0], sculpt: pipLamp },
};
Object.defineProperty(module.exports, 'KIT', { enumerable: false, value: { noise, lit, within, rubble, oblong, half, turnZ, turnX, DOWN, RAKE } });   // for way4.cjs
