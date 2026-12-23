// The green things and the water: three tufts of grass, two small flowers, a piece of meadow with a path, the spring in a cracked piece
// of an old shell, and its water, which drips every four seconds. Sheets: bc8fc4fc (grass) and 419fe8b2 (spring and puddle).
const W = require('../palette.cjs'), { RAMP, SHADE } = W;
const TAU = Math.PI * 2, wave = (t, every, by, late = 0) => Math.sin((t / every + late) * TAU) * by, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const chance = (a, b = 0, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
const soft = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, s = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v), m = (a, b, k) => a + (b - a) * k; return m(m(chance(i, j), chance(i + 1, j), s), m(chance(i, j + 1), chance(i + 1, j + 1), s), q); };
const GRASSES = 'bc8fc4fc-env-grass-spec.md', WATERS = '419fe8b2-env-spring-puddle-spec.md';

// ---- grass and flowers ----
// The dark outline is one pixel, and a tuft is only two to five of them, so with it a meadow is all black specks. Tufts and flowers do
// without (nd), and are dark at the foot instead. line: true puts the outline back
const bare = (line) => (line ? {} : { fl: { nd: true } });
// a blade: from its foot, out in a direction, up to a height, bent over a little, and pointed
const blade = (S, [x, z], way, out, high, wide, mat, o, tip = 0.1) => { const at = (t) => [x + Math.sin(way) * out * t * t, high * (t - 0.12 * t * t) / 0.88 - 0.004, z + Math.cos(way) * out * t * t]; S.tube([0, 0.4, 0.75, 1].map(at), (t) => wide * (1 - (1 - tip) * t * t), 0, mat, o); };
const green = (r, high, look, by = 0.9) => ({ r, ...look, mod: (x, y) => (y / high - 0.45) * by });   // dark at the foot, light at the tip, and nothing in the colour of the ground between them, or the tips float
const PALE = [14, 14, 14, 16, 16], DEEP = [14, 14, 14, 16], GOLD = [14, 14, 14, 17, 18];
const TUFTS = {
  // a: a little fan, the tallest in the middle. b: a low round cushion. c: golden stalks that all lean one way
  tuft_a: (S, res, look) => { const m = green(PALE, 0.15, look); for (const [x, way, out, h, tag] of [[0, 0.4, 0.012, 0.15, 'body'], [-0.02, -1.5, 0.046, 0.125, 'body'], [0.022, 1.7, 0.05, 0.13, 'late'], [-0.03, -1.6, 0.055, 0.07, 'late'], [0.034, 1.5, 0.055, 0.065, 'body']]) blade(S, [x, 0], way, out, h, 0.0125, m, { tag, res }); },
  tuft_b: (S, res, look) => { const m = green(DEEP, 0.08, look); for (const [x, z, way, out, h, tag] of [[0, 0, 0, 0.01, 0.09, 'body'], [-0.042, 0.012, -1.3, 0.035, 0.065, 'body'], [0.044, 0.01, 1.2, 0.035, 0.07, 'late'], [-0.018, 0.035, -0.4, 0.035, 0.06, 'late'], [0.022, 0.035, 0.5, 0.035, 0.05, 'body']]) blade(S, [x, z], way, out, h, 0.016, m, { tag, res }, 0.25); },
  tuft_c: (S, res, look) => { const m = green(GOLD, 0.14, look); for (const [x, z, way, out, h, tag] of [[-0.045, 0, 1.4, 0.05, 0.14, 'body'], [-0.01, 0.01, 1.7, 0.085, 0.12, 'late'], [-0.05, 0.01, -1.4, 0.03, 0.08, 'late'], [0.035, -0.005, 1.5, 0.1, 0.085, 'body']]) blade(S, [x, z], way, out, h, 0.012, m, { tag, res }, 0.3); },
};
const FLOWERS = {
  // a: a pale star with a golden heart. b: two small bells, plum, on a stalk that bends over
  flower_a: (S, res, look) => {
    const o = { tag: 'body', res }, p = (a, r) => [0.006 + Math.sin(a) * r, 0.15 - 0.35 * Math.cos(a) * r, 0.012 + Math.cos(a) * r];
    blade(S, [0, 0], 0.5, 0.012, 0.135, 0.007, { r: [14], ...look }, o, 0.8); for (const s of [1, -1]) blade(S, [s * 0.01, 0], s * 1.5, 0.045, 0.04, 0.01, { r: [16], ...look }, o);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; S.tube([p(a, 0.012), p(a, 0.029)], 0.008, 0.012, { r: [36], ...look }, { tag: 'body', res: res * 1.1 }); }
    S.ball([0.006, 0.156, 0.018], [0.015, 0.012, 0.015], { r: [17], ...look }, o);
  },
  flower_b: (S, res, look) => {
    const o = { tag: 'body', res }, stalk = { r: [14, 16], mod: (x, y) => (y < 0.075 ? -1 : 1), ...look };
    S.tube([[0, 0, 0], [-0.006, 0.05, 0], [-0.002, 0.1, 0], [0.012, 0.13, 0], [0.032, 0.139, 0.002], [0.046, 0.13, 0.004]], 0.0075, 0.006, stalk, o); for (const s of [1, -1]) blade(S, [s * 0.012, 0], s * 1.4, 0.045, 0.045 + s * 0.01, 0.01, { r: [16], ...look }, o);
    for (const [x, y, r] of [[0.048, 0.098, 0.023], [-0.03, 0.074, 0.019]]) S.lathe([x, y - r * 1.3, 0.014], r * 2.5, (t) => r * (t < 0.2 ? 1.45 - t * 2 : 1.05 - 0.9 * (t - 0.2) * t), { r: [51, 52, 53, 53], b: 0.1, mod: (X, Y) => (y - Y) * 6, ...look }, o);
  },
};
const foot = (S, res, r, look) => { S.ground({ ...SHADE, ...look }, { rad: r, zs: 1.8, edge: 0, y: 0.008, tag: 'root', res, target: { castsShadow: false } }); S.bake(); };
const FEET = { tuft_a: 0.08, tuft_b: 0.075, tuft_c: 0.07, flower_a: 0.04, flower_b: 0.04 };
// a gust comes from the west, bends it over, and lets it swing back. The late blades follow a moment after
const bend = (t, by, late) => -by * 0.35 + wave(t, 2.4, by, late) + wave(t, 1.2, by * 0.25, late * 2);
const SWAY = { stand: () => ({}), sway: (t) => ({ body: { rot: [wave(t, 2.4, 4, 0.2), 0, bend(t, 13, 0)] }, late: { rot: [wave(t, 2.4, 5, 0.1), 0, bend(t, 15, -0.12)] } }) };
const small = (key, name, build, parts, fine = 1.22) => ({ name, sheet: GRASSES, NEEDED: ['root', ...parts], PARTS: { root: { pivot: [0, 0, 0] }, ...Object.fromEntries(parts.map((p) => [p, { pivot: [0, 0, 0], parent: 'root' }])) }, MOVES: SWAY,
  sculpt(S, { res = 0.012, line = false } = {}) { const sun = S.sun, look = bare(line); S.sun = [-0.33, 0.88, 0.34]; foot(S, res * 2.2, FEET[key], look); build(S, res * fine, look); S.bake(); S.sun = sun; } });
// many of them in one piece, each a copy. sway: they move by themselves where Ink Studio draws them (k: 14), in three groups that
// don't move together. It only looks right for what stands at height 0, because a dab moves by how high it is
function planter(S, { line = false, sway = false, res = 0.0165 } = {}) {
  const kinds = {};
  return (k, x, z, n, y = 0) => {
    const g = n % 3, id = `${k}${g}`, f = TUFTS[k] || FLOWERS[k];
    kinds[id] ||= S.template((T) => { foot(T, 0.03, FEET[k], bare(line)); f(T, res, sway ? { fl: { k: 14, nd: !line, ph: g * 2.1 + 0.4, sp: 1.7, rg: 0.16, ex: 0 } } : bare(line)); }, { res });
    S.place(kinds[id], [x, y, z], { yaw: (chance(n, 7) - 0.5) * 1.1, scale: 0.8 + chance(n, 8) * 0.35, solid: false });
  };
}

// ---- the meadow: 6 x 6 m, with a path across it that stays clear ----
const HALF = 3, along = (z) => Math.sin(z * 0.75 + 0.5) * 0.55 - 0.15 + z * 0.12, PATH = 0.42;   // the middle of the path, and half of its width
const onPath = (x, z) => PATH + (soft(x * 2.3 + 9, z * 2.3) - 0.5) * 0.18 + (soft(x * 9, z * 9 + 4) - 0.5) * 0.14 - Math.abs(x - along(z)) * 0.96;   // above 0: on it
// spare: [[x, z, how far]] stays free of tufts and flowers, for what stands on it
function meadow(S, { res = 0.05, line = false, sway = true, path = [21, 63], spare = [] } = {}) {
  const square = { rad: HALF * 1.42, edge: 0, res }, lay = (r, keep) => { S.ground({ r, line: false }, { ...square, keep: (x, z) => Math.max(Math.abs(x), Math.abs(z)) < HALF && keep(x, z, onPath(x, z)) }); S.bake(); };
  const worn = (x, z) => soft(x * 1.6 + 3, z * 2.2) > 0.64;
  lay([15], (x, z, p) => p <= 0); lay([path[0]], (x, z, p) => p > 0 && !worn(x, z)); lay([path[1]], (x, z, p) => p > 0 && worn(x, z));
  for (let i = 0; i < 15; i++) { const z = -2.7 + i * 0.4, x = along(z) + (chance(i, 3) - 0.5) * 0.36, r = 0.13 + chance(i, 4) * 0.08; if (chance(i, 6) < 0.2) continue; S.ball([x, 0, z], [r, 0.025, r * (0.65 + chance(i, 5) * 0.25)], { r: [6, 7], line: false }, { res: 0.035, bump: [0.012, 9] }); }
  S.bake();
  const put = planter(S, { line, sway }), there = [], taken = (x, z) => spare.some(([a, b, far]) => Math.hypot(a - x, b - z) < far); let n = 0;
  // tufts stand in loose families, each mostly of one kind: many where the grass is thick, few along the path, and calm places between
  for (let i = 0; i < 27; i++) {
    const cx = (chance(i, 11) * 2 - 1) * (HALF - 0.2), cz = (chance(i, 12) * 2 - 1) * (HALF - 0.2), golden = soft(cx * 0.5 + 20, cz * 0.5 + 7) > 0.6, many = 3 + Math.floor(chance(i, 13) * 8);
    for (let k = 0; k < many; k++) { const a = k * 2.4 + i, r = 0.17 * Math.sqrt(k) * (0.85 + chance(i, k, 14) * 0.5), x = cx + Math.sin(a) * r * 1.3, z = cz + Math.cos(a) * r; n++; if (Math.max(Math.abs(x), Math.abs(z)) > HALF - 0.12 || onPath(x, z) > -0.1 || taken(x, z) || there.some(([a, b]) => Math.hypot(a - x, (b - z) * 0.85) < 0.16)) continue; there.push([x, z]); const pick = chance(n, 15); put(golden && pick < 0.6 ? 'tuft_c' : pick < 0.62 ? 'tuft_b' : 'tuft_a', x, z, n); }
  }
  for (const [x, z, k] of [[-1.9, -1.2, 'flower_a'], [-1.7, -1.03, 'flower_a'], [-2.08, -0.95, 'flower_a'], [1.5, 0.9, 'flower_a'], [1.74, 1.04, 'flower_a'], [-1.2, 1.9, 'flower_b'], [-1.42, 2.04, 'flower_b'], [-1.02, 2.14, 'flower_b'], [1.9, -1.8, 'flower_b'], [2.1, -1.6, 'flower_b'], [2.35, 2.3, 'flower_a'], [-2.6, 2.5, 'flower_a']]) if (!taken(x, z)) put(k, x, z, ++n);
}

// ---- the spring: what's left of an old shell. Water seeps out of its crack onto a lip, and drips into the puddle ----
const TIP = [0, 0.6, 0.62], POOL = { x: 0.03, z: 0.86, rx: 0.8, rz: 0.68, y: 0.04 };   // where the drops hang, and the puddle. It's 4 cm up because the ground under it is drawn a few cm thick
const shore = (x, z) => { const u = (x - POOL.x) / POOL.rx, v = (z - POOL.z) / POOL.rz, a = Math.atan2(v, u); return 1 - Math.hypot(u, v) + 0.045 * Math.sin(2 * a + 0.9) + 0.03 * Math.sin(3 * a + 1.6); };   // above 0: water
const round = (y) => 1.35 * Math.sqrt(Math.max(0.05, 1 - ((y - 0.25) / 2.1) ** 2)), wall = (a, y, out = 0) => [Math.sin(a) * (round(y) + out), y, -1.15 + Math.cos(a) * (round(y) + out)];
// what the puddle shows, a stripe at a time: the wall upside down at the back, the sky in front, and a little of the sun
const WET = { bed: 13, wall: 5, deep: 34, sky: 11, pebble: 6, pale: 12, sun: 8, spark: 18 }, SEEN = [[-0.32, 1.27, 0.07], [-0.2, 1.33, 0.045], [0.3, 1.3, 0.06], [0.44, 1.2, 0.05], [-0.5, 1.12, 0.05]];   // it's clear, so near its front edge there are pebbles to see
function shows(x, z) {
  const s = shore(x, z), row = Math.floor(z / 0.075), far = (z - 0.18) / 1.36 + (chance(row, 1) - 0.5) * 0.16 + (soft(x * 2.4 + row * 5.1, row * 3.3) - 0.5) * 0.3; if (s < 0) return ''; if (s < 0.06) return 'bed';
  if (SEEN.some(([a, b, r]) => Math.hypot(x - a, (z - b) * 1.6) < r)) return 'pebble';
  const shine = soft(x * 1.7 + row * 7.7, row * 1.9); if (s > 0.12 && far > 0.45 && shine > 0.7) return x > POOL.x ? 'pale' : shine > 0.9 ? 'spark' : 'sun';
  return far < 0.3 ? 'wall' : far < 0.5 ? 'deep' : 'sky';
}
// what's left of the shell, seen from the front: its broken edge, from the ground on the left over the top to the ground on the right
const BROKEN = [[-0.98, -0.1], [-0.9, 0.42], [-1.02, 0.74], [-0.9, 1.12], [-0.64, 1.24], [-0.5, 1.6], [-0.24, 1.52], [-0.06, 1.24], [0.06, 1.36], [0.3, 1.3], [0.42, 1.04], [0.66, 0.98], [0.76, 0.6], [0.94, 0.46], [1.0, -0.1]];
function spring(S, { res = 0.028, line = false } = {}) {
  for (const [k, c] of Object.entries(WET)) { S.ground({ r: [c], line: false }, { cx: POOL.x, cz: POOL.z, rad: 1, edge: 0, y: POOL.y, res, keep: (x, z) => shows(x, z) === k }); S.bake(); }
  const bank = (x, z) => 0.1 * Math.exp(-(((shore(x, z) + 0.09) / 0.08) ** 2)) - 0.012;   // a low bank, so that it lies in a dip
  S.terrain({ r: [14, 15], line: false, mod: (x, y, z) => (shore(x, z) > -0.075 ? -1 : 1) }, { h: bank, x0: -1.2, x1: 1.25, z0: 0, z1: 1.8, res, keep: (x, z) => bank(x, z) > 0 && shore(x, z) < 0.01 }); S.bake();
  // eight ridges that wind around it, and get narrower to the right, the way a shell grows
  const gap = (a) => 0.21 - 0.055 * a, ridge = (a, i) => (i + 0.35) * gap(a), SHELL = { r: RAMP.shell, mod: (x, y, z) => { const a = Math.atan2(x, z + 1.15), i = Math.floor(y / gap(a) + 0.15); return (chance(Math.floor(a * 8 + i * 0.37), i) - 0.5) * 0.14 - (Math.abs(a - 0.01) < 0.05 + y * 0.05 && y < 0.6 ? 0.24 : 0) - 0.04; } }, EDGE = { r: [6, 7, 8] }, gone = { neg: true, res };
  for (let i = 0; i < 8; i++) S.tube(Array.from({ length: 15 }, (_, k) => { const a = -0.98 + (k / 14) * 1.96; return wall(a, ridge(a, i)); }), (t) => gap(-0.98 + t * 1.96) * 0.61, 0, SHELL, { res });
  BROKEN.slice(1).forEach((q, i) => {   // cut along each piece of that edge, and past its end where the edge turns away from the cut
    const p = BROKEN[i], long = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / long, (q[1] - p[1]) / long], out = (j) => { const [a, b, c] = [BROKEN[j - 1], BROKEN[j], BROKEN[j + 1]]; return !a || !c || (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) < 0 ? 0.3 : 0; }, from = -out(i), to = long + out(i + 1), mid = (from + to) / 2;
    S.box([p[0] + d[0] * mid - d[1] * 0.9, p[1] + d[1] * mid + d[0] * 0.9, 0], [(to - from) / 2, 0.9, 1.4], EDGE, { ...gone, ax: [[d[0], d[1], 0], [-d[1], d[0], 0], [0, 0, 1]] });
  });
  const crack = (list, r) => S.tube(list.map(([a, y]) => wall(a, y, 0.1)), r, 0, { r: RAMP.black }, { ...gone, res: res * 0.8 });
  crack([[-0.05, 1.36], [0.03, 1.2], [-0.07, 1.08], [0.04, 0.95], [-0.02, 0.86], [0.01, 0.74]], (t) => 0.055 - 0.02 * t); crack([[-0.07, 1.08], [-0.19, 1.02], [-0.25, 0.9]], (t) => 0.045 - 0.018 * t); S.bake();
  // the lip: a curled bit of shell with water in it, and the water that runs down to it
  const hold = { hold: true, r: 0 }, lip = { r: RAMP.shell, b: 0.08 }, wet = { line: false, fl: { nd: true } };
  S.join('cut', S.ball([0, 0.68, 0.32], [0.15, 0.1, 0.32], lip, hold), S.ball([0, 0.76, 0.34], [0.12, 0.115, 0.3], lip, hold), { res: res * 0.75, r: 0 }); S.bake();
  S.ball([0, 0.672, 0.34], [0.1, 0.014, 0.25], { r: [34], ...wet }, { res: res * 0.75 }); S.tube([wall(0.012, 0.92, 0.075), wall(0.0, 0.84, 0.115), wall(0.01, 0.76, 0.12), [0.005, 0.68, 0.32]], 0.016, 0.02, { r: [34], ...wet }, { res: res * 0.6 }); S.bake();
  S.tube([wall(0.004, 0.83, 0.13), wall(0.012, 0.77, 0.137), [0.008, 0.7, 0.31]], 0.01, 0.012, { r: [35], ...wet }, { res: res * 0.5 }); S.ball([-0.03, 0.684, 0.42], [0.035, 0.008, 0.035], { r: [35], ...wet }, { res: res * 0.5 }); S.bake();
  for (const [a, i, w] of [[-0.62, 1, 0.1], [-0.5, 1, 0.07], [-0.2, 0, 0.08], [0.2, 1, 0.08], [0.31, 1, 0.055], [0.13, 2, 0.06], [-0.56, 3, 0.06]]) { const [x, y, z] = wall(a, ridge(a, i) + gap(a) * 0.42, gap(a) * 0.36); S.ball([x, y, z], [w, 0.028, 0.05], { r: [14, 15, 15], line: false }, { res: res * 0.8, bump: [0.015, 16] }); }   // moss
  // pieces of it that fell, and a flat one to sit on at the water's edge
  for (const [x, z, r, h, w] of [[0.99, 1.2, 0.25, 0.12, 0.2], [0.82, 0.2, 0.16, 0.13, 0.13], [1.02, 0.4, 0.09, 0.07, 0.08], [-0.9, 0.3, 0.13, 0.1, 0.11], [-1.0, 1.05, 0.09, 0.06, 0.08], [-0.6, 1.55, 0.1, 0.05, 0.08]]) S.ball([x, h * 0.35, z], [r, h, w], { r: RAMP.shell }, { res: res * 0.95, bump: [r * 0.12, 7] });
  S.bake();
  const put = planter(S, { line }), up = (x, z) => Math.max(0, bank(x, z));
  [[-0.95, 0.55, 'a'], [-1.04, 0.74, 'b'], [-0.94, 1.32, 'a'], [-0.8, 1.44, 'c'], [-0.36, 1.7, 'b'], [-0.16, 1.74, 'a'], [0.42, 1.68, 'b'], [0.58, 1.62, 'a'], [0.76, 1.52, 'c'], [1.04, 0.86, 'a'], [1.02, 0.66, 'b'], [-0.68, 0.2, 'a'], [0.6, 0.2, 'a'], [-1.02, 0.1, 'c'], [-1.14, 0.22, 'a'], [1.14, 0.12, 'b'], [1.27, 1.05, 'b']].forEach(([x, z, k], n) => put(`tuft_${k}`, x, z, n + 40, up(x, z)));
  [[-1.12, 1.2, 'a'], [-1.36, 0.92, 'a'], [1.26, 0.62, 'b']].forEach(([x, z, k], n) => put(`flower_${k}`, x, z, n + 70, up(x, z)));
}
// its water, at the same place as the spring. Every four seconds a drop falls, and its rings spread, break up and fade
const RINGS = [[0.07, 36, 1, 0], [0.14, 35, 1, 0], [0.22, 35, 3, 0.82], [0.31, 12, 5, 0.7], [0.4, 6, 6, 0.55]], GONE = { pos: [0, -60, 0] }, EVERY = 4, LANDS = Math.sqrt((TIP[1] - POOL.y - 0.03) / 4.9);
const SHOWN = [[0, 0.14], [0.14, 0.3, 0.5, 0.7], [0.3, 0.5, 0.7, 0.95], [0.5, 0.95], [0.72, 1.25]];   // when each ring is there, after a drop has landed: from, to, from, to
function drips(t) {
  const u = t % EVERY, on = u - LANDS, ring = (i) => SHOWN[i].some((v, k) => k % 2 === 0 && on >= v && on < SHOWN[i][k + 1]), out = {};
  out.drop = u < LANDS ? { pos: [0, -4.9 * u * u, 0] } : u > 1.7 ? { pos: [0, 0.05 * (1 - clamp((u - 1.7) / 2.1)), -0.01] } : GONE;
  out.splash = on >= 0 && on < 0.2 ? { pos: [0, 0.35 * on - 2.4 * on * on, 0] } : GONE; RINGS.forEach((_, i) => { out[`ring_${i + 1}`] = ring(i) ? {} : GONE; });
  return out;
}
const water = { name: 'Drops and rings of the spring', sheet: WATERS, NEEDED: ['root', 'drop'], PARTS: Object.fromEntries(['root', 'drop', 'splash', ...RINGS.map((_, i) => `ring_${i + 1}`)].map((k) => [k, { pivot: [0, 0, 0], ...(k !== 'root' && { parent: 'root' }) }])),
  MOVES: { stand: () => ({ drop: { pos: [0, 0.02, 0] }, splash: GONE, ...Object.fromEntries(RINGS.map((_, i) => [`ring_${i + 1}`, GONE])) }), drip: drips },
  sculpt(S, { res = 0.012 } = {}) {
    const [x, y, z] = TIP, flat = { line: false, fl: { nd: true } }; S.ball([0, y + 0.075, z - 0.03], [0.03, 0.018, 0.04], { r: [35], ...flat }, { tag: 'root', res });
    S.lathe([x, y - 0.045, z], 0.1, (t) => 0.03 * Math.sin(Math.PI * Math.pow(t, 0.62)) + 0.002, { r: [35, 36], ...flat }, { tag: 'drop', res });
    for (const [a, out] of [[0.6, 0.05], [2.7, 0.055], [4.5, 0.045]]) S.ball([Math.sin(a) * out, POOL.y + 0.03, z + Math.cos(a) * out], [0.014, 0.022, 0.014], { r: [36], ...flat }, { tag: 'splash', res });
    RINGS.forEach(([r, c, pieces, full], i) => { for (let p = 0; p < pieces; p++) { const from = (p / pieces) * TAU + i * 0.7, long = pieces === 1 ? TAU : (TAU / pieces) * full, many = Math.max(6, Math.ceil(long * 5)); S.tube(Array.from({ length: many + 1 }, (_, k) => { const a = from + (k / many) * long; return [Math.sin(a) * r, POOL.y + 0.012, z + Math.cos(a) * r]; }), 0.013, 0.013, { r: [c], ...flat }, { tag: `ring_${i + 1}`, res: res * 1.3 }); } });
  } };

module.exports = {
  tuft_a: small('tuft_a', 'Tuft, a fan', TUFTS.tuft_a, ['body', 'late']), tuft_b: small('tuft_b', 'Tuft, a cushion', TUFTS.tuft_b, ['body', 'late'], 1.32), tuft_c: small('tuft_c', 'Tuft, golden stalks', TUFTS.tuft_c, ['body', 'late']),
  flower_a: small('flower_a', 'Pale star flower', FLOWERS.flower_a, ['body']), flower_b: small('flower_b', 'Plum bells', FLOWERS.flower_b, ['body']),
  meadow: { name: 'A piece of meadow', sheet: GRASSES, ground: false, sculpt: meadow },
  spring: { name: 'The spring and its puddle', sheet: WATERS, sculpt: spring }, spring_water: water,
};
