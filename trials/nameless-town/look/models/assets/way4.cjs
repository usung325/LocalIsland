// Under the town (way 4), seen from above like the town: the old steps behind Candela's house, the room they lead down to, where Umbel is
// called, and the stone that closes the passage, with an empty groove on the floor in front of it. The groove winds inward like a shell,
// and the word for "the palm-wine gatherer" has its place in it. Metres, Y up, the front to +z.
const { LIT, RAMP, GLOW } = require('../palette.cjs'), { plate } = require('../plate.cjs'), { KIT: { write, lay } } = require('./writing.cjs'), { KIT: { noise, lit, within, rubble, turnZ, DOWN } } = require('./way5.cjs');
const SHEET = 'nameless-town-storyline-v6.md', KEY = 'madhavi', { sin, cos, exp, log, hypot, min, max, abs, PI } = Math, TAU = PI * 2, clamp = (v) => max(0, min(1, v)), rise = (a, b, t) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
const COOL = [33, 34, 34, 61], CORE = { r: [3] }, OLD = { r: [3, 4, 5, 6], g: COOL }, STONE = { r: RAMP.stone.slice(0, 4), g: LIT };   // COOL: what the light of the mushrooms makes of stone
const curl = (x0, y0, r0, tight = 1.75) => (x, y) => { const d = hypot(x - x0, y - y0) / r0, turn = log(max(d, 0.03)) / log(tight) + Math.atan2(y - y0, x - x0) / TAU; return d < 1 && d > 0.1 && turn - Math.floor(turn) < 0.2; };   // a line that winds in, as on the houses

// ---- the old steps: a hole in the ground, and steps that go down in it towards the front, into the dark ----
const HOLE = { x: 1.1, z: [-1.75, 1.75] }, STEP = { long: 0.36, high: 0.25, n: 9 };
function steps(S, { res = 0.058, apron = false } = {}) {   // apron: some ground around it, only for looking at it by itself
  const { x: X, z: [Z0, Z1] } = HOLE, dark = (y) => -max(0, -y - 0.2) * 0.62, mat = (seed) => ({ r: [3, 4, 5, 6, 7], g: LIT, mod: (x, y, z, ny) => dark(y) + (ny > 0.5 ? 0.12 : -0.16) + (noise(seed, 3) - 0.5) * 0.08 + sin(x * 6 + seed * 2 + sin(z * 9)) * 0.03 });
  lit(S, [-0.3, 0.8, 0.52], () => {
    for (let i = 0; i < STEP.n; i++) { const y = -0.14 - i * STEP.high, z = Z0 + 0.1 + (i + 0.5) * STEP.long; S.box([0.03 * sin(i * 2.3), y - 0.2, z], [X + 0.04, 0.2, STEP.long / 2 + 0.05], mat(i), { res: i > 5 ? res * 2 : res, rd: 0.035, bump: [0.02, 3], target: { castsShadow: false } }); }
    for (const s of [-1, 1]) for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) { const y = -0.16 - j * 0.32, z = Z0 + (i + 0.5 + (j & 1) * 0.4) * 0.6; if (z < Z1 + 0.1) S.box([s * (X + 0.14), y, z], [0.13 + noise(i, j) * 0.03, 0.15, 0.285], mat(i + j * 3), { res: j > 3 ? res * 2 : res * 1.2, rd: 0.05 }); }
    S.box([0, -1.3, Z1 + 0.14], [X + 0.2, 1.2, 0.1], CORE, { res: res * 2 }); S.box([0, -2.5, 0], [X + 0.2, 0.08, Z1], CORE, { res: res * 2 });
  });
  lit(S, [-0.5, 0.75, 0.42], () => {   // worn stones around it. It's open to the back, where one goes in
    const kerb = (x, z, along, i) => S.box([x, 0.02 + noise(i, 3) * 0.03, z], along ? [0.17, 0.12, 0.27 + noise(i, 1) * 0.05] : [0.27 + noise(i, 1) * 0.05, 0.12, 0.17], { ...STONE, r: [4, 5, 6, 7], mod: () => (noise(i, 7) - 0.5) * 0.16 }, { res, rd: 0.07, bump: [0.025, 4], ax: (() => { const a = (noise(i, 5) - 0.5) * 0.16; return [[cos(a), 0, sin(a)], [0, 1, 0], [-sin(a), 0, cos(a)]]; })() });
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) kerb(s * (X + 0.17), Z0 + 0.35 + i * 0.6, true, i + (s > 0 ? 10 : 0)); for (let i = 0; i < 4; i++) kerb((i - 1.5) * 0.62, Z1 + 0.16, false, i + 20);
    for (const s of [-1, 1]) { const x = s * (X + 0.2), z = Z0 - 0.02, mark = curl(x, 0.4, 0.17); S.lathe([x, -0.1, z], 0.72, (t) => 0.2 - 0.05 * t, { r: [4, 5, 6, 7], g: LIT, mod: (a, b, c) => (c > z && mark(a, b) ? -0.45 : 0) }, { res: res * 0.8 }); S.ball([x, 0.62, z], [0.19, 0.09, 0.19], { r: [5, 6, 7, 8], g: LIT }, { res: res * 0.8 }); }   // two short posts, one on each side
    // the earth that was dug off them, in low heaps on both sides
    for (const [x, z, a, l] of [[-1.75, 0.3, 0.12, 0.55], [1.76, -0.35, -0.2, 0.46]]) { const o = { res, ax: [[cos(a), 0, sin(a)], [0, 1, 0], [-sin(a), 0, cos(a)]] }; S.ball([x, 0.02, z], [0.24, 0.15, l], { r: [19, 20, 20, 21] }, { ...o, bump: [0.04, 7] }); for (let i = 0; i < 5; i++) S.rock([x + (noise(i, 31) - 0.5) * 0.5, 0.03, z + (noise(i, 33) - 0.5) * l * 2.4], 0.05 + noise(i, 35) * 0.04, { r: [19, 20, 21] }, { res }); }
  });
  for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, front = i % 5 === 0, x = front ? (noise(i, 1) - 0.5) * 2.6 : s * (X + 0.4 + noise(i, 2) * 0.28), z = front ? Z1 + 0.42 + noise(i, 3) * 0.12 : Z0 + 0.2 + noise(i, 4) * 3.4, h = 0.14 + noise(i, 5) * 0.16; S.tube([[x, -0.02, z], [x + (noise(i, 6) - 0.5) * 0.08, h * 0.6, z], [x + (noise(i, 6) - 0.5) * 0.24, h, z + 0.03]], 0.026, 0.012, { r: [14, 15, 16], fl: { nd: true } }, { res: 0.03 }); }
  S.bake(); if (apron) { const o = apron === true ? { r: [13, 14, 15], mod: () => 0.02 } : apron; for (const [x, z, hx, hz] of [[-2.5, 0, 1.2, 3.4], [2.5, 0, 1.2, 3.4], [0, -2.6, 1.32, 0.86], [0, 2.7, 1.32, 0.72]]) S.box([x, -0.1, z], [hx, 0.1, hz], o, { res: 0.05 }); S.bake(); }
}

// ---- the groove: a band that winds inward, seen from above. s: how far along the word's line, y: how far in from it. The word lies in its first part ----
const LETTER = 1.0, R = 2.7, TIGHT = 0.24, LENGTH = lay(KEY).w * LETTER, turnOf = (s) => -log(max(0.02, 1 - (s * TIGHT) / R)) / TIGHT, FROM = -turnOf(LENGTH) / 2 - 0.02, MIDDLE = [0, 3.72];   // R: how far the line is from the middle where it begins, TIGHT: how fast it comes closer, MIDDLE: x and z, from the foot of the stone
const place = (s, y) => { const a = turnOf(s), r = R * exp(-TIGHT * a) - y; return [MIDDLE[0] + r * sin(FROM + a), MIDDLE[1] - r * cos(FROM + a)]; };
const UP = 0.05, WORD = { size: LETTER, thick: 0.055, map: (x, y) => place(x * LETTER, y * LETTER), on: (x, z) => [x, UP, z] };   // for KIT.write(S, 'madhavi', { ...WORD, lit })
const HALF_BAND = 0.86, TAIL = 5.4, BAND = Array.from({ length: 150 }, (_, i) => { const s = 0.5 + (i / 149) * (LENGTH + TAIL - 0.5), k = clamp((s - LENGTH + 0.6) / (TAIL + 0.6)); return { p: place(s, 0.32 - 0.2 * k), r: HALF_BAND * Math.pow(1 - k, 1.25) + 0.13 * k, s }; });
const inBand = (x, z) => { let d = 1e9; for (const { p, r } of BAND) d = min(d, hypot(x - p[0], z - p[1]) - r); return d; };   // below 0 in it
const WALK = Array.from({ length: 14 }, (_, i) => { const [x, z] = place((i / 13) * LENGTH, 0.5); return [x, 0, z].map((v) => Math.round(v * 1000) / 1000); });
function groove(S, { res = 0.045, tag } = {}) {
  const o = { tag, target: { castsShadow: false } }, side = (x, z) => { const e = 0.03; return -(inBand(x, z + e) - inBand(x, z - e)) / (2 * e); };   // which edge is near: above 0 at the back, which lies in shadow, below 0 in front, which catches the light
  S.solid([0, 0, 0], 7, (x, y, z) => max(inBand(x, z) * 0.9, abs(y) - 0.03), (r, f) => { for (let x = -3; x <= 2.6; x += r) for (let z = 0; z <= 6; z += r) if (inBand(x, z) < -0.01) f(x, 0.03, z); },
    { r: [3, 4, 4, 5, 5], g: COOL, mod: (x, y, z) => { const d = inBand(x, z), rim = clamp(1 + d / 0.2); return rim * side(x, z) * -0.34 - 0.1 + 0.04 * sin(d * 34) + (noise(Math.round(x * 9), Math.round(z * 9)) - 0.5) * 0.05; } }, { ...o, res });
  S.bake();
  // its rim: flat stones, one after the other, all the way around
  const line = []; for (const e of [-1, 1]) { const row = BAND.map(({ p, r }, i) => { const a = BAND[max(0, i - 1)].p, b = BAND[min(BAND.length - 1, i + 1)].p, l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] + ((b[1] - a[1]) / l) * r * e, p[1] - ((b[0] - a[0]) / l) * r * e]; }); line.push(e < 0 ? row.reverse() : row); }
  const cap = (at, from, r) => Array.from({ length: 9 }, (_, i) => { const a = from + ((i + 1) / 10) * PI; return [at[0] + cos(a) * r, at[1] + sin(a) * r]; }), first = BAND[0], a0 = Math.atan2(line[0][line[0].length - 1][1] - first.p[1], line[0][line[0].length - 1][0] - first.p[0]);
  const all = [...line[0], ...cap(first.p, a0, first.r), ...line[1], line[0][0]]; let far = 0, n = 0;
  for (let i = 1; i < all.length; i++) {
    const [a, b] = [all[i - 1], all[i]], l = hypot(b[0] - a[0], b[1] - a[1]); far += l; const long = 0.2 + noise(n, 21) * 0.1; if (far < long * 1.7) continue; far = 0; n++;
    if (inBand(b[0], b[1]) < -0.06) continue; const u = [(b[0] - a[0]) / (l || 1), (b[1] - a[1]) / (l || 1)];
    S.ball([b[0], 0.035, b[1]], [long, 0.05 + noise(n, 23) * 0.015, 0.075], { r: [6, 7, 7, 8], g: COOL, b: (noise(n, 25) - 0.5) * 0.14 }, { ...o, res: res * 0.8, ax: [[u[0], 0, u[1]], [0, 1, 0], [-u[1], 0, u[0]]] });
  }
}
// the stone: wide and round-shouldered, worn, with one line on it that winds in and has nothing written on it either
const SLAB = { wide: 1.52, high: 2.35, thick: 0.3 }, DOWN_IN = 3;
function slab(S, { res = 0.05, tag } = {}) {
  const { wide, high, thick } = SLAB, mid = high / 2 - 0.1, h = high / 2 + 0.1, line = curl(0.05, 1.12, 0.95, 1.9), foot = (a, b) => { const up = -b, n = up > 0 ? 2.6 : 6; return (Math.pow(Math.pow(abs(a) / wide, n) + Math.pow(abs(up) / h, n), 1 / n) - 1) * h + 0.02 * sin(a * 7 + b * 5); };
  plate(S, [0, mid, 0], [wide * 1.05, thick, h * 1.05], foot, { r: [4, 5, 6, 7], g: COOL, b: 0.1, mod: (x, y, z, ny) => (z > thick * 0.6 && line(x, y) ? -0.5 : 0) + (ny > 0.5 ? 0.12 : 0) + 0.05 * sin(y * 13 + sin(x * 4)) + (noise(Math.round(x * 2.1), Math.round(y * 2.4)) - 0.5) * 0.1 - 0.5 * clamp(0.45 - y) }, { res, tag, edge: 0.12, ax: [[1, 0, 0], [0, 0, 1], [0, -1, 0]] });
}
function grooveStone(S, { res = 0.045, word = 0 } = {}) {   // word: how much of the word is lit, 0 to 1, only for looking at it: the game draws it by itself
  res = max(0.04, res);   // what moves is asked for as fine as a figure, and this is too big for that
  const was = S.sunK; S.sunK = 0.55; S.bake(); S.lights.push({ p: [-3.0, 0.7, 1.4], r: 2.4, s: 0.9, sh: false }, { p: [2.7, 0.6, 3.4], r: 2.2, s: 0.8, sh: false });
  lit(S, DOWN, () => slab(S, { res, tag: 'stone' })); lit(S, DOWN, () => groove(S, { res, tag: 'root' })); S.lights.length -= 2; S.sunK = was;
  if (word) { const mine = (o) => ({ ...o, tag: 'root' }); write({ tube: (p, a, b, m, o) => S.tube(p, a, b, m, mine(o)), ball: (c, q, m, o) => S.ball(c, q, m, mine(o)) }, KEY, { ...WORD, lit: word, dark: null }); S.bake(); }
}
const MOVES = {
  stand: () => ({ stone: { pos: [0, 0, 0] } }),
  sink: (t) => { if (t >= DOWN_IN) return { stone: { pos: [0, -60, 0] } }; const k = rise(0.35, DOWN_IN, t), shake = t < DOWN_IN - 0.2 ? 0.018 * min(1, t * 4) : 0; return { stone: { pos: [sin(t * 41) * shake, -(SLAB.high + 0.25) * k, 0], rot: [0, 0, sin(t * 33) * shake * 14] } }; },   // it trembles, and goes down into the ground
};

// ---- the room: a round-cornered hollow, 9 x 7 m, high at the back and open to the front. The old steps come down into it at the back left, the
// passage goes on at the back right, and Umbel's place is between them ----
const RX = 4.5, RZ = 3.5, ROUND = 4, WALL = 2.75, STAIR = { x: -3.02, half: 0.68, high: 2.05 }, WAY = { x: 1.95, half: 1.42, high: 2.2 }, UMBEL = [-0.95, -1.9];
const out = (a) => 1 / Math.pow(Math.pow(abs(sin(a)) / RX, ROUND) + Math.pow(abs(cos(a)) / RZ, ROUND), 1 / ROUND), edge = (a, more = 0) => { const r = out(a) + more; return [r * sin(a), -r * cos(a)]; };   // a: 0 is the back, above 0 to the right
const topAt = (z) => 0.3 + (WALL - 0.3) * (1 - rise(-2.6, 1.3, z)), open = (x, y, z, more = 0) => z < -2 && [STAIR, WAY].some((d) => abs(x - d.x) < d.half + more && y < d.high + more);
const paving = (x, y, z) => { const dx = x - UMBEL[0], dz = z - UMBEL[1], a = Math.atan2(dx, dz) / TAU + 0.5, r = hypot(dx, dz), n = r / 0.62 + a, row = Math.floor(n), long = max(3, Math.round(row * 3.1)), u = (a + noise(row, 4)) * long, i = Math.floor(u); return n - row < 0.075 || (u - i) * ((TAU * r) / long) < 0.05 ? -0.24 : (noise(row, i % long) - 0.5) * 0.13; };   // laid along a line that winds out from Umbel's place
const CLUMPS = [[-1.62, 1.1], [-1.35, 0.8], [-1.05, 1.0], [-0.16, 1.25], [0.02, 0.9], [-0.33, 0.7], [0.93, 1.0], [1.25, 1.15], [1.62, 0.8], [1.95, 1.0], [2.35, 0.75], [-1.95, 0.8], [-2.3, 1.0], [2.75, 0.7], [-2.75, 0.75]];   // where the small mushrooms are: how far around, and how big
function mushroom(S, [x, z], tall, r, lean, y = 0) {
  const top = [x + lean, y + tall, z + abs(lean) * 0.4]; S.tube([[x, y - 0.03, z], [x + lean * 0.35, y + tall * 0.55, z], top], r * 0.3, r * 0.24, { r: [62, 63, 48], g: [34, 35] }, { res: 0.022 });
  S.lathe([top[0], top[1] - r * 0.3, top[2]], r * 1.05, (t) => r * (0.1 + 0.9 * Math.pow(1 - t, 0.62)), GLOW, { res: 0.022 }); S.torus([top[0], top[1] - r * 0.26, top[2]], r * 0.84, r * 0.14, { r: [61, 35], em: true }, { res: 0.022 });
}
function clump(S, a, big, seed) {
  const [x, z] = edge(a, -0.42), n = big > 0.9 ? 5 : 3; for (let i = 0; i < n; i++) { const b = i * 2.4 + seed, d = i ? 0.13 + 0.09 * noise(i, seed) : 0; mushroom(S, [x + sin(b) * d * 1.2, z + cos(b) * d], (i ? 0.1 + 0.12 * noise(seed, i) : 0.34) * big, (i ? 0.055 + 0.03 * noise(i, seed + 3) : 0.115) * big, (noise(seed, i + 4) - 0.5) * 0.1); }
}
function room(S, { res = 0.06 } = {}) {
  S.bake(); const was = S.sunK, before = S.lights.length; S.sunK = 0.5;
  for (const [a, big] of CLUMPS) { const [x, z] = edge(a, -0.62); S.lights.push({ p: [x, 0.42 * big, z], r: 1.05 + 0.45 * big, s: 1.0 * big, sh: false }); }
  lit(S, DOWN, () => {
    plate(S, [0, -0.09, 0], [RX + 0.1, 0.09, RZ + 0.1], (x, z) => max((Math.pow(Math.pow(abs(x) / (RX + 0.08), ROUND) + Math.pow(abs(z) / (RZ + 0.08), ROUND), 1 / ROUND) - 1) * RZ, abs(x - STONE_AT[0]) < 3.2 && z > STONE_AT[2] + 0.4 ? -inBand(x - STONE_AT[0], z - STONE_AT[2]) : -9), { r: [3, 4, 5, 5, 6], g: COOL, mod: (x, y, z, ny) => (ny > 0.5 ? paving(x, y, z) - 0.12 : 0.3) }, { res: res * 0.8 });
    for (const d of [STAIR, WAY]) S.box([d.x, -0.09, -RZ - 0.35], [d.half + 0.1, 0.09, 0.75], { r: [3, 4, 5], g: COOL, mod: (x, y, z) => -0.1 - clamp((-RZ + 0.3 - z) / 0.9) * 0.6 }, { res: res * 0.9 });
  });
  // the wall: plates in rows, each row hanging a little over the one below it
  lit(S, [-0.35, 0.7, 0.62], () => {
    const rows = 11, high = WALL / (rows - 1); for (let j = 0; j < rows; j++) for (let i = 0; i < 52; i++) {
      const a = ((i + (j & 1) * 0.5) / 52) * TAU, y = 0.08 + j * high, big = 0.85 + noise(i, j) * 0.4, [x, z] = edge(a, 0.1 - 0.05 * j * (edge(a)[1] < -1 ? 1 : 0.4) + noise(j, i) * 0.06); if (y > topAt(z) || open(x, y, z, 0.16)) continue;
      const n = Math.atan2(sin(a) / RX, cos(a) / RZ), c = cos(n), s = sin(n), tone = (noise(i * 1.7, j) - 0.5) * 0.18; S.ball([x, y, z], [0.36 * big, high * 0.78 * big, 0.2], { r: [3, 4, 4, 5, 6], g: COOL, mod: (p, q, r) => tone - 0.08 + clamp((q - y) * 2) * 0.12 }, { res, ax: [[c, 0, s], [s * 0.3, 0.954, -c * 0.3], [-s * 0.954, 0.3, c * 0.954]] });
    }
    // and the dark rock around it, up to the same height
    for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU, [x, z] = edge(a, 0.42), h = topAt(z); if (open(x, 1, z, 0.1)) { S.ball([x, WALL - 0.1, z], [0.5, 0.36, 0.36], CORE, { res: res * 1.4 }); continue; } S.ball([x, h * 0.5 - 0.1, z], [0.5, h * 0.5 + 0.06, 0.34], { r: [3, 3, 4] }, { res: res * 1.4 }); }
  });
  lit(S, [-0.35, 0.7, 0.62], () => {   // around both ways: plates in an arch
    for (const { x: X, half, high } of [STAIR, WAY]) { const z = -RZ * Math.pow(1 - Math.pow(abs(X) / RX, ROUND), 1 / ROUND) + 0.02, flat = min(half, 0.62), n = Math.round((high * 2 + half * 2) / 0.27);
      for (let i = 0; i <= n; i++) { const t = (i / n) * (2 * (high - flat) + 2 * (half - flat) + PI * flat), up = high - flat, arc = (PI / 2) * flat, over = 2 * (half - flat); let p, a;
        if (t < up) { p = [-half, t]; a = PI / 2; } else if (t < up + arc) { a = PI / 2 - (t - up) / flat; p = [-half + flat - sin(a) * flat, up + cos(a) * flat]; } else if (t < up + arc + over) { a = 0; p = [-half + flat + t - up - arc, high]; } else if (t < up + 2 * arc + over) { a = -(t - up - arc - over) / flat; p = [half - flat - sin(a) * flat, up + cos(a) * flat]; } else { a = -PI / 2; p = [half, up - (t - up - 2 * arc - over)]; }
        S.ball([X + p[0], max(0.05, p[1]) + 0.02, z], [0.24, 0.1, 0.3], { r: [4, 5, 6, 7], g: COOL, b: (noise(i, X) - 0.5) * 0.12 }, { res: res * 0.85, ax: turnZ(a + 0.3) }); }
      S.box([X, high / 2, -RZ - 1.1], [half + 0.3, high / 2 + 0.4, 0.06], CORE, { res: res * 1.5 }); for (const s of [-1, 1]) S.box([X + s * (half + 0.16), high / 2, -RZ - 0.45], [0.12, high / 2 + 0.2, 0.66], { r: [3, 3, 4] }, { res: res * 1.4 });
    }
    for (let i = 0; i < 6; i++) S.box([STAIR.x, 0.1 + i * 0.21, -3.12 - i * 0.3], [STAIR.half + 0.06, 0.11, 0.18], { r: [3, 4, 5, 6, 7], g: COOL, mod: (x, y, z, ny) => (ny > 0.5 ? 0.12 : -0.14) - i * 0.12 }, { res: res * 0.75, rd: 0.03 });   // the steps up to the town
  });
  lit(S, DOWN, () => {
    const [x, z] = UMBEL, bits = { mat: { r: [4, 5, 6], g: COOL } }; S.lathe([x, 0, z], 0.09, (t) => 0.86 - 0.05 * t, { r: [4, 5, 6, 7], g: COOL, mod: (p, q, r, ny) => (ny > 0.5 && curl(x, z, 0.84, 1.7)(p, r) ? -0.4 : -0.04) }, { res: res * 0.7 });   // Umbel's place: a low round stone, worn by whoever sat around it
    rubble(S, [-4.0, -1.9, 0], 7, { ...bits, seed: 5, big: 0.13, z: [1.6, 3.0] }); rubble(S, [1.2, 3.9, 0], 7, { ...bits, seed: 9, big: 0.12, z: [2.5, 3.1] }); rubble(S, [-1.8, 0.3, 0], 6, { ...bits, seed: 13, big: 0.12, z: [-3.1, -2.9] });
  });
  S.lights.length = before; S.sunK = was;
  CLUMPS.forEach(([a, big], i) => clump(S, a, big, i + 1)); for (const [x, z, h, r] of [[-1.75, -2.25, 0.2, 0.08], [-0.05, -2.35, 0.26, 0.09], [-1.85, -1.75, 0.12, 0.06], [-1.98, -1.4, 0.14, 0.06]]) mushroom(S, [x, z], h, r, 0.02); S.bake();
}
const STONE_AT = [WAY.x, 0, -3.02], SPOTS = {
  umbel: { at: [UMBEL[0], 0.09, UMBEL[1]], turn: 15 }, stone: { at: STONE_AT, turn: 0 }, in: { at: [STAIR.x, 0, -2.2], turn: 0 }, out: { at: [STAIR.x, 0.2, -3.1], turn: 180 },   // turn: 0 looks to the front
  on: { at: [WAY.x, 0, -3.7], turn: 180 }, candela: { at: [-1.35, 0, 0.9], turn: 60 }, lilt: { at: [-2.6, 0, 0.1], turn: 70 }, mushrooms: CLUMPS.map(([a]) => { const [x, z] = edge(a, -0.42); return [x, 0, z].map((v) => Math.round(v * 100) / 100); }),
};

// ---- what grew over the old steps, until Brim clears it away: a low mound of grass and leaves, with a bit of the kerb showing ----
function overgrown(S, { res = 0.05 } = {}) {
  plate(S, [0, 0.02, 0], [1.72, 0.1, 2.2], (x, z) => (Math.pow(Math.pow(abs(x) / 1.7, 3) + Math.pow(abs(z) / 2.18, 3), 1 / 3) - 1) * 1.7 + (noise(Math.round(x * 5), Math.round(z * 5)) - 0.5) * 0.12, { r: [13, 14, 15, 16], mod: (x, y, z) => (noise(Math.round(x * 4), Math.round(z * 4)) - 0.5) * 0.3 + 0.12 }, { res });
  lit(S, [-0.5, 0.75, 0.42], () => { for (const [x, z, a] of [[-1.2, 1.72, 0.2], [-0.5, 1.9, -0.1], [1.3, 1.1, 1.4]]) S.box([x, 0.17, z], [0.29, 0.08, 0.17], { ...STONE, r: [4, 5, 6, 7] }, { res, rd: 0.06, bump: [0.025, 4], ax: [[cos(a), 0, sin(a)], [0, 1, 0], [-sin(a), 0, cos(a)]] }); });
  for (let i = 0; i < 190; i++) {   // long grass that leans over from both sides
    const x = (noise(i, 41) - 0.5) * 3.1, z = (noise(i, 42) - 0.5) * 4, h = 0.3 + noise(i, 43) * 0.36, l = (noise(i, 44) - 0.5) * 0.5; if (Math.pow(abs(x) / 1.6, 3) + Math.pow(abs(z) / 2.05, 3) > 1) continue;
    S.tube([[x, 0.1, z], [x + l * 0.3, 0.12 + h * 0.7, z + 0.04], [x + l, 0.12 + h, z + 0.12]], 0.034, 0.012, { r: i % 7 ? [14, 15, 16] : [15, 16, 18], fl: { nd: true } }, { res: res * 0.9 });
  }
  for (let i = 0; i < 16; i++) { const a = i * 2.4, x = sin(a) * (0.3 + noise(i, 51) * 1.1), z = cos(a) * (0.3 + noise(i, 52) * 1.4); S.ball([x, 0.24 + noise(i, 53) * 0.08, z], [0.24, 0.045, 0.13], { r: [13, 14, 15] }, { res, ax: [[cos(a), 0.2, sin(a)], [-0.2, 0.97, 0], [-sin(a), 0, cos(a)]].map((v) => { const l = hypot(...v); return v.map((q) => q / l); }) }); }
  S.bake();
}

// ---- where the passage comes out: in the hollow, a low hill of rock with an arch in it, and in the cave, the same arch in the back wall ----
function arch(S, { half, high, z = 0, res, r = [4, 5, 6, 7], g = COOL }) {
  const flat = min(half, 0.62), all = 2 * (high - flat) + 2 * (half - flat) + PI * flat, n = Math.round(all / 0.25), up = high - flat, arc = (PI / 2) * flat, over = 2 * (half - flat);
  for (let i = 0; i <= n; i++) { const t = (i / n) * all; let p, a;
    if (t < up) { p = [-half, t]; a = PI / 2; } else if (t < up + arc) { a = PI / 2 - (t - up) / flat; p = [-half + flat - sin(a) * flat, up + cos(a) * flat]; } else if (t < up + arc + over) { a = 0; p = [-half + flat + t - up - arc, high]; } else if (t < up + 2 * arc + over) { a = -(t - up - arc - over) / flat; p = [half - flat - sin(a) * flat, up + cos(a) * flat]; } else { a = -PI / 2; p = [half, up - (t - up - 2 * arc - over)]; }
    S.ball([p[0], max(0.05, p[1]) + 0.02, z], [0.22, 0.1, 0.26], { r, g, b: (noise(i, 77) - 0.5) * 0.12 }, { res: res * 0.85, ax: turnZ(a + 0.3) }); }
}
const END = { half: 1.0, high: 1.95 };
function tunnelEnd(S, { res = 0.07 } = {}) {
  lit(S, [-0.5, 0.75, 0.42], () => {
    for (const [x, y, z, a, b, c] of [[-1.85, 0.9, -1.0, 0.95, 1.5, 1.3], [1.9, 0.8, -1.05, 1.0, 1.45, 1.3], [0, 2.75, -1.1, 1.9, 0.85, 1.25], [-2.7, 0.3, -0.7, 0.8, 0.8, 0.9], [2.75, 0.25, -0.75, 0.75, 0.75, 0.85], [0.7, 3.1, -1.6, 1.2, 0.75, 1.0]]) S.ball([x, y, z], [a, b, c], { r: [3, 4, 5, 6], g: LIT, mod: (p, q, r) => sin(q * 3.1 + noise(Math.round(p * 2), Math.round(r * 2)) * 1.4) * 0.16 }, { res, bump: [0.09, 1.7] });
    arch(S, { ...END, z: 0.02, res, g: LIT });
  });
  S.box([0, END.high / 2, -0.95], [END.half + 0.1, END.high / 2 + 0.1, 0.06], CORE, { res: res * 1.4 }); for (const s of [-1, 1]) S.box([s * (END.half + 0.02), END.high / 2, -0.5], [0.08, END.high / 2 + 0.05, 0.45], { r: [3, 3, 4] }, { res });
  S.bake(); for (const [x, z, h, r] of [[-0.72, -0.25, 0.24, 0.085], [-0.86, -0.02, 0.15, 0.065], [0.8, -0.2, 0.2, 0.075], [1.35, 0.42, 0.22, 0.08], [1.52, 0.55, 0.13, 0.055], [-1.4, 0.5, 0.18, 0.07]]) mushroom(S, [x, z], h, r, 0.02); S.bake();
}
const DOOR = { half: 0.72, high: 1.5 };
function tunnelDoor(S, { res = 0.05, open = false } = {}) {   // seen from the front: z 0 is the wall it's in
  S.box([0, DOOR.high / 2, -0.03], [DOOR.half, DOOR.high / 2 + 0.02, 0.03], CORE, { res }); lit(S, [-0.35, 0.7, 0.62], () => {
    arch(S, { ...DOOR, z: 0.06, res });
    if (!open) { const mark = curl(0, DOOR.high * 0.52, 0.42); S.box([0, DOOR.high / 2, 0.05], [DOOR.half - 0.05, DOOR.high / 2 - 0.02, 0.05], { r: [3, 4, 5, 6], g: COOL, mod: (x, y) => (mark(x, y) ? -0.5 : (noise(Math.round(x * 6), Math.round(y * 6)) - 0.5) * 0.16) }, { res: res * 0.7, rd: 0.05 }); }
  });
  S.bake(); if (open) for (const [x, h, r] of [[-0.48, 0.24, 0.08], [-0.3, 0.13, 0.055], [0.5, 0.18, 0.07]]) mushroom(S, [x, 0.14], h, r, 0.02); S.bake();
}

const deep = { sheet: SHEET, deep: 1 };
module.exports = {
  under_steps: { sheet: SHEET, ground: false, name: "The old steps behind Candela's house", beside: [0, 0, -2.4], SPOTS: { hole: [-HOLE.x - 0.12, HOLE.x + 0.12, HOLE.z[0] + 0.05, HOLE.z[1] + 0.1], before: { at: [0, 0, HOLE.z[0] - 0.6], turn: 0 }, in: [0, -0.64, HOLE.z[0] + 1.0] }, sculpt: steps },
  steps_cover: { sheet: SHEET, ground: false, name: 'What grew over the old steps', beside: [0, 0, -2.6], sculpt: overgrown },
  tunnel_end: { sheet: SHEET, ground: 'grass', name: 'Where the passage comes out in the hollow', beside: [1.9, 0, 1.3], sculpt: tunnelEnd },
  tunnel_door: { ...deep, ground: false, name: 'The passage, in the wall of the cave', beside: [1.3, 0, 0.4], sculpt: tunnelDoor },
  under_room: { ...deep, ground: false, name: "Umbel's room, under the town", beside: [-1.35, 0, 0.9], SPOTS, sculpt: room },
  groove_stone: { ...deep, ground: 'cave', name: 'The stone with the empty groove', beside: [-2.9, 0, 2.6], NEEDED: ['root', 'stone'], PARTS: { root: { pivot: [0, 0, 0] }, stone: { pivot: [0, 0, 0], parent: 'root' } }, MOVES, WORD,
    SPOTS: { word: { key: KEY, size: LETTER, long: LENGTH, up: UP }, walk: WALK, middle: [MIDDLE[0], 0, MIDDLE[1]], lit_until: 0.6 }, sculpt: grooveStone },
};
