// The small things of a household, and what gets picked up and made into something: thread, shards, wood, stones, a jug, a fire, a bench
// to work at. Sizes and colours come from Yoo Sung's sheet, the shapes are our own. In the game a metre is 30 pixels, so most of these are
// 3 to 9 pixels high: each is a few bold parts of different brightness, and nothing that matters is thinner than about a pixel.
const W = require('../palette.cjs'), { RAMP, LIT } = W;
const SHEET = 'props-household-and-materials-spec.md', TAU = Math.PI * 2;
const noise = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const WOOD = { r: [19, 20, 21, 21], g: LIT }, DARK_WOOD = { r: [19, 20, 20], g: LIT }, CUT_END = { r: [21, 63, 48], g: LIT }, HOLE = { r: RAMP.black }, SILK = { r: RAMP.pale, g: LIT }, BONE = { r: [63, 48, 49, 49], g: LIT }, ROCK = { r: [5, 6, 7, 7, 8], g: LIT };
const BARK = { r: [20, 62, 63, 63], g: LIT, mod: (x, y, z) => (Math.sin(z * 150 + Math.sin(x * 14) * 2.5) > 0.72 ? -0.28 : 0) };
const FLAT = [[1, 0, 0], [0, 0, 1], [0, 1, 0]];   // for an outline drawn on the ground: its x is x, its y is z, and it's as thick as it's high

// ---- materials ----
function spool(S, { res = 0.007 } = {}) {   // on its side, so that the thread shows from above too
  const ax = [[0, 1, 0], [1, 0, 0], [0, 0, 1]];
  for (const x of [-0.05, 0.034]) S.lathe([x, 0.047, 0], 0.016, 0.047, WOOD, { res, ax });
  S.lathe([-0.035, 0.047, 0], 0.07, (t) => 0.034 + 0.012 * Math.sin(t * Math.PI), { ...SILK, b: 0.12, mod: (x, y, z) => Math.sin(x * 420 + Math.atan2(y - 0.047, z)) * 0.07 }, { res, ax });
}
// a piece broken out of something round: outline is what's left of it, drawn from above, and it lies on its back like a bowl. back: how
// far up the round it was broken out (0 is the very bottom), so that its points stand up
function broken(S, round, thick, outline, mat, res, back = 0) {
  const held = { hold: true, r: 0, res }, s = Math.sin(back), k = Math.cos(back), c = [0, round, s * round * 0.8], sheet = S.join('cut', S.ball(c, round, mat, held), S.ball(c, round - thick, mat, held), { ...held, mask: true });
  S.join('common', sheet, S.extrude([outline], [0, round * (1 - k * 0.55), s * round * 0.25], round, mat, { ...held, ax: [[1, 0, 0], [0, -s, k], [0, k, s]] }), { res, r: 0, mask: true });
}
const shards = {
  a: (S, { res = 0.005 } = {}) => broken(S, 0.085, 0.016, [[-0.05, 0.014], [-0.046, -0.03], [-0.024, -0.008], [-0.004, -0.056], [0.012, -0.018], [0.042, -0.04], [0.036, -0.002], [0.05, 0.018], [0.02, 0.024], [0.004, 0.044], [-0.014, 0.024]], BONE, res, 0.6),
  b: (S, { res = 0.005 } = {}) => broken(S, 0.11, 0.017, [[-0.05, -0.016], [-0.016, -0.012], [0.022, -0.05], [0.024, -0.014], [0.05, -0.006], [0.018, 0.01], [0.006, 0.044], [-0.01, 0.012], [-0.03, 0.016]], { r: [62, 63, 48], g: LIT, b: 0.06, mod: (x, y, z) => (Math.hypot(x, y - 0.11, z - 0.042) < 0.101 ? 0.05 : -0.2) }, res, 0.5),
  c(S, { res = 0.006 } = {}) {   // the end of a bone
    S.tube([[0.042, 0.03, -0.006], [-0.02, 0.019, 0.004]], 0.013, 0.015, BONE, { res }); S.ball([-0.03, 0.022, -0.012], 0.021, BONE, { res }); S.ball([-0.026, 0.019, 0.02], 0.018, BONE, { res });
  },
};
const shell_piece = (S, { res = 0.012 } = {}) => broken(S, 0.2, 0.03, [[-0.17, 0.05], [-0.15, -0.06], [-0.1, -0.09], [-0.06, -0.15], [0.02, -0.14], [0.06, -0.17], [0.12, -0.12], [0.17, -0.02], [0.13, 0.03], [0.14, 0.09], [0.07, 0.1], [0.02, 0.14], [-0.05, 0.1], [-0.11, 0.11]],
  { ...ROCK, r: RAMP.shell, mod: (x, y, z) => (Math.hypot(x, y - 0.2, z) < 0.183 ? 0.1 : -0.12) + Math.sin(Math.atan2(x, z - 0.3) * 40) * 0.09 }, res);
function grass_bundle(S, { res = 0.008 } = {}) {   // golden stalks below the tie, pale green blades and a few golden ones above it
  const gold = { r: [17, 18, 18], g: LIT }, green = { r: [15, 16, 16, 16], g: LIT };
  S.lathe([0, 0, 0], 0.075, (t) => 0.036 - 0.014 * t, gold, { res }); S.lathe([0, 0.075, 0], 0.085, (t) => 0.02 + 0.028 * t, green, { res });
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4, out = i > 11 ? 0.4 : 0.6 + noise(i, 1) * 0.4, s = Math.sin(a), c = Math.cos(a), high = i > 11 ? 0.19 : 0.145 + noise(i, 2) * 0.045, at = (r, y) => [s * r * out, y, c * r * out];
    if (i < 10) S.tube([at(0.06, 0.004), at(0.027, 0.08)], 0.01, 0.009, gold, { res });
    S.tube([at(0.026, 0.07), at(0.045, 0.12), at(0.08, high)], (t) => 0.012 - 0.01 * Math.pow(Math.abs(t - 0.3) / 0.7, 2), 0, i % 3 ? green : gold, { res });
  }
  S.torus([0, 0.075, 0], 0.031, 0.013, DARK_WOOD, { res });
}
function flowers(S, { res = 0.006 } = {}) {
  for (const [x, z, y, r] of [[-0.026, 0.01, 0.082, [52, 53, 53]], [0.027, -0.006, 0.084, [43, 49, 49]], [0.006, 0.03, 0.058, [8, 35, 35]]]) {
    S.tube([[0, 0.006, 0], [x * 0.6, y * 0.55, z * 0.6], [x, y, z]], 0.006, 0.005, { r: [14, 15] }, { res });
    for (let i = 0; i < 5; i++) S.ball([x + Math.sin((i / 5) * TAU) * 0.014, y, z + Math.cos((i / 5) * TAU) * 0.014], [0.011, 0.007, 0.011], { r }, { res });
    S.ball([x, y + 0.006, z], [0.008, 0.007, 0.008], { r: [18] }, { res: res * 0.8 });
  }
  for (const a of [0.5, 2.6, 4.4]) S.tube([[0, 0.009, 0], [Math.sin(a) * 0.025, 0.026, Math.cos(a) * 0.025], [Math.sin(a) * 0.045, 0.02, Math.cos(a) * 0.045]], 0.009, 0.004, { r: [14, 15] }, { res });
}
const leaf = (S, p, turn, res) => { const s = Math.sin(turn), c = Math.cos(turn); S.extrude([[[-0.05, 0], [-0.02, 0.022], [0.012, 0.02], [0.055, 0], [0.012, -0.02], [-0.02, -0.022]]], p, 0.014, { r: [14, 14, 16, 16], g: LIT }, { res, ax: [[c * 0.8, 0.6, s * 0.8], [-s, 0, c], [-c * 0.6, 0.8, -s * 0.6]] }); };
const bent = (from, to, up, side, n = 9) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), b = Math.sin(t * Math.PI); return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t + up * b, from[2] + (to[2] - from[2]) * t + side * b]; });
const woods = {
  a(S, { res = 0.011 } = {}) {   // a branch with two leaves left on it
    S.tube(bent([-0.27, 0.026, 0.02], [0.27, 0.02, -0.01], 0, 0.04), 0.026, 0.017, BARK, { res }); S.ball([-0.275, 0.026, 0.02], [0.006, 0.02, 0.02], CUT_END, { res: res * 0.7 });
    S.tube([[0.02, 0.03, 0.05], [0.09, 0.06, 0.09], [0.13, 0.1, 0.1]], 0.014, 0.01, BARK, { res }); leaf(S, [0.17, 0.115, 0.105], 0.15, res * 0.7); leaf(S, [0.085, 0.115, 0.14], 2.1, res * 0.7);
  },
  b(S, { res = 0.011 } = {}) {   // a short thick piece, cut at both ends
    const c = Math.cos(0.62), s = Math.sin(0.62), ax = [[-s, 0, c], [c, 0, s], [0, 1, 0]], end = { ...CUT_END, mod: (x, y, z) => (Math.abs(Math.hypot(y - 0.058, x * s - z * c) - 0.026) < 0.006 ? -0.3 : 0.1) };
    S.lathe([-0.165 * c, 0.058, -0.165 * s], 0.33, (t) => 0.058 - 0.005 * Math.sin(t * Math.PI), BARK, { res, ax });
    for (const k of [1, -1]) S.lathe([k * 0.166 * c - (k < 0 ? 0.008 * c : 0), 0.058, k * 0.166 * s - (k < 0 ? 0.008 * s : 0)], 0.008, 0.05, end, { res: res * 0.6, ax });
    S.tube([[0.0, 0.09, -0.02], [0.03, 0.14, -0.035]], 0.02, 0.017, BARK, { res });
  },
  c(S, { res = 0.011 } = {}) {   // a longer one that forks
    S.tube(bent([-0.35, 0.026, -0.03], [0.05, 0.026, 0.0], 0, -0.02), 0.026, 0.022, BARK, { res });
    S.tube(bent([0.05, 0.026, 0], [0.35, 0.03, -0.1], 0.02, 0.02), 0.02, 0.01, BARK, { res }); S.tube(bent([0.04, 0.026, 0], [0.3, 0.09, 0.13], 0, 0.02), 0.019, 0.01, BARK, { res });
    S.tube([[-0.16, 0.03, -0.04], [-0.1, 0.07, -0.1]], 0.014, 0.01, BARK, { res });
  },
};
const pebble = (rx, ry, rz, phase) => (S, { res = 0.011 } = {}) => S.ball([0, ry, 0], [rx, ry, rz], { ...ROCK, mod: (x, y, z, ny) => ny * 0.14 }, { res, bump: [ry * 0.16, 1.1 / ry], bumpPhase: phase });
const stones = { a: pebble(0.1, 0.066, 0.085, 1), b: pebble(0.072, 0.036, 0.062, 2.3), c: pebble(0.135, 0.1, 0.115, 4.1) };
function cloth_scrap(S, { res = 0.008 } = {}) {   // torn along one side, with a corner folded over
  const o = { res, ax: FLAT, rd: 0.004 };
  S.extrude([[[-0.075, -0.05], [0.075, -0.056], [0.07, 0.02], [0.03, 0.058], [0.012, 0.034], [-0.01, 0.06], [-0.034, 0.038], [-0.052, 0.06], [-0.07, 0.044]]], [0, 0.011, 0], 0.022, { r: [29, 30, 30, 31], g: LIT, b: -0.1 }, o);
  S.extrude([[[0.076, -0.056], [0.07, 0.02], [-0.004, -0.052]]], [0, 0.031, 0], 0.018, { r: [30, 31, 31], g: LIT }, o);
}

// ---- tools and vessels ----
function whetstone(S, { res = 0.008 } = {}) {   // coarse and dark below, fine and pale above
  S.box([0, 0.014, 0], [0.075, 0.014, 0.032], { r: [19, 62, 62], g: LIT }, { res }); S.box([0, 0.036, 0], [0.073, 0.009, 0.03], { r: [62, 63, 48], g: LIT, mod: (x, y, z, ny) => (ny > 0.8 ? 0.2 : -0.1) }, { res });
}
function oil_flask(S, { res = 0.006 } = {}) {
  S.lathe([0, 0, 0], 0.055, (t) => 0.026 + 0.015 * Math.sin(Math.min(1, t * 1.15 + 0.1) * Math.PI), { r: [17, 18, 49], g: LIT, b: 0.1 }, { res });
  S.lathe([0, 0.054, 0], 0.028, (t) => 0.022 - 0.01 * Math.min(1, t * 1.6), { r: [48, 49], g: LIT }, { res }); S.lathe([0, 0.08, 0], 0.02, 0.014, DARK_WOOD, { res });
}
function jug(S, { res = 0.009 } = {}) {
  const clay = { r: RAMP.clay, g: LIT, b: -0.05, mod: (x, y) => (y > 0.14 && x < 0.05 ? 0.3 : 0) };
  S.lathe([0, 0, 0], 0.2, (t) => (t < 0.74 ? 0.041 + 0.039 * Math.pow(Math.max(0, 1 - Math.pow((t - 0.36) / 0.385, 2)), 0.7) : 0.041 + 0.02 * Math.pow((t - 0.74) / 0.26, 1.5)), clay, { res }); S.ball([-0.056, 0.186, 0], [0.024, 0.013, 0.024], clay, { res });
  S.lathe([0, 0.12, 0], 0.1, (t) => 0.02 + 0.04 * t, HOLE, { res, neg: true });
  S.tube(bent([0.04, 0.17, 0], [0.074, 0.065, 0], 0.012, 0, 13).map(([x, y, z], i) => [x + Math.sin((i / 12) * Math.PI) * 0.082, y, z]), 0.014, 0.014, clay, { res });
}
function bucket(S, { res = 0.011, full = false } = {}) {   // ribbed like the houses, and its handle hangs down at the front
  S.lathe([0, 0, 0], 0.185, (t) => 0.066 + 0.024 * t, { r: RAMP.shell, g: LIT, mod: (x, y, z) => Math.sin(Math.atan2(x, z) * 10) * 0.12 }, { res });
  S.lathe([0, 0.02, 0], 0.2, (t) => 0.056 + 0.028 * t, HOLE, { res, neg: true }); S.torus([0, 0.188, 0], 0.09, 0.011, { r: [7, 8, 8], g: LIT }, { res }); S.bake();
  S.tube(Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * Math.PI; return [Math.cos(a) * 0.104, 0.178 - Math.sin(a) * 0.09, 0.015 + Math.sin(a) * 0.085]; }), 0.011, 0.011, DARK_WOOD, { res });
  if (full) S.lathe([0, 0.15, 0], 0.012, 0.074, { r: RAMP.blue }, { res });
}

// ---- fire: the flames are four shapes that take turns ----
const HEART = { r: [25], em: true }, TONGUE = { r: [24], em: true };
const FLAMES = [   // of each tongue: where it stands, how high, how wide, and how far its tip leans
  [[0, 0, 0.265, 0.041, 0.02], [0.066, 0.008, 0.15, 0.024, 0.02], [-0.063, 0.01, 0.1, 0.025, -0.016], [0, -0.056, 0.13, 0.028, 0]],
  [[0.006, 0, 0.225, 0.043, -0.035], [0.064, 0.008, 0.09, 0.025, 0.024], [-0.066, 0.01, 0.17, 0.024, -0.016], [0.01, -0.056, 0.15, 0.028, 0.02]],
  [[-0.004, 0, 0.25, 0.039, -0.015], [0.063, 0.01, 0.12, 0.026, 0.03], [-0.062, 0.01, 0.125, 0.026, 0.01], [-0.01, -0.056, 0.11, 0.028, 0]],
  [[0, 0, 0.205, 0.045, 0.035], [0.068, 0.008, 0.17, 0.023, -0.01], [-0.064, 0.01, 0.085, 0.025, -0.024], [0, -0.056, 0.14, 0.028, -0.02]],
];
function flame(S, n, res) {
  const o = { res, tag: `flame${n}` }, tongue = ([x, z, high, wide, lean]) => S.tube(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [x + lean * t * t, 0.035 + high * t, z]; }), (t) => wide * Math.sin(Math.pow(1 - t, 0.75) * Math.PI * 0.8) + 0.004, 0, TONGUE, o);
  FLAMES[n].forEach(tongue); const [x, z, high, wide, lean] = FLAMES[n][0]; S.ball([x + lean * 0.12, 0.035 + high * 0.36, z], [wide * 1.02, high * 0.33, wide * 1.3], HEART, o);
}
function fire(S, { res = 0.012, still = false } = {}) {
  const sun = S.sun, o = { tag: 'root', res: res * 1.3 }; S.sun = W.SUN; S.lights.push({ p: [0, 0.13, 0], r: 1.1, s: 1.5, sh: true });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; S.ball([Math.sin(a) * 0.112, 0.03, Math.cos(a) * 0.112], [0.042 + noise(i, 4) * 0.004, 0.03 + noise(i, 5) * 0.01, 0.038], ROCK, o); }
  S.lathe([0, 0, 0], 0.022, 0.09, DARK_WOOD, o);
  for (const a of [0.5, 2.5, 4.5]) S.tube([[Math.sin(a) * 0.085, 0.022, Math.cos(a) * 0.085], [-Math.sin(a) * 0.02, 0.085, -Math.cos(a) * 0.02]], 0.015, 0.013, DARK_WOOD, o);
  S.bake(); S.sun = sun;
  for (let n = 0; n < (still ? 1 : 4); n++) { flame(S, n, res * 1.5); S.bake(); }
}
// (the first is held a little longer: while one move turns into another, for 0.2 s, a flame that came or went would be on its way up from y -60)
const ORDER = [0, 1, 2, 3, 1, 0, 3, 2], burn = (t) => { const now = ORDER[Math.max(0, Math.floor((t - 0.25) * 7) + 1) % 8]; return Object.fromEntries([0, 1, 2, 3].map((n) => [`flame${n}`, n === now ? { rot: [Math.sin(t * TAU * 1.75) * 4, 0, Math.sin(t * TAU * 0.875) * 5] } : { pos: [0, -60, 0] }])); };

// ---- to sit and to work at ----
function stool(S, { res = 0.013 } = {}) {
  S.lathe([0, 0.245, 0], 0.055, (t) => 0.128 + 0.012 * Math.sin(t * Math.PI), { r: [19, 20, 21], g: LIT }, { res });
  S.lathe([0, 0.294, 0], 0.008, 0.1, { ...CUT_END, r: [63, 48, 48] }, { res });
  for (const a of [0.55, 2.65, 4.75]) S.tube([[Math.sin(a) * 0.08, 0.25, Math.cos(a) * 0.08], [Math.sin(a) * 0.13, 0.019, Math.cos(a) * 0.13]], 0.022, 0.019, DARK_WOOD, { res });
}
function workbench(S, { res = 0.017 } = {}) {
  const board = (n) => ({ r: n === 1 ? [20, 62, 63, 63] : [19, 20, 21, 21], g: LIT });
  [-0.15, 0, 0.15].forEach((z, n) => S.box([[0, 0.02, -0.015][n], 0.37, z], [0.44, 0.03, 0.067], board(n), { res, rd: 0.006 }));
  S.box([0, 0.334, 0], [0.42, 0.01, 0.2], DARK_WOOD, { res });
  for (const x of [-1, 1]) { for (const z of [-1, 1]) S.tube([[x * 0.33, 0.33, z * 0.15], [x * 0.37, 0.034, z * 0.18]], 0.036, 0.034, DARK_WOOD, { res }); S.box([x * 0.35, 0.14, 0], [0.024, 0.026, 0.16], DARK_WOOD, { res }); }
  S.box([0, 0.14, 0], [0.36, 0.022, 0.04], DARK_WOOD, { res });
  // what makes it a workbench: a jaw at the front that holds things tight, with a bar to turn it, and a mallet with a head of stone
  S.box([0.26, 0.345, 0.258], [0.105, 0.05, 0.03], { ...CUT_END, r: [21, 63, 48, 48] }, { res: res * 0.8, rd: 0.008 }); S.tube([[0.26, 0.35, 0.28], [0.26, 0.35, 0.33]], 0.02, 0.02, DARK_WOOD, { res: res * 0.8 }); S.tube([[0.195, 0.34, 0.325], [0.325, 0.37, 0.325]], 0.014, 0.014, DARK_WOOD, { res: res * 0.8 });
  S.bake();
  S.box([-0.32, 0.435, -0.1], [0.036, 0.036, 0.06], ROCK, { res: res * 0.8, rd: 0.01 }); S.tube([[-0.3, 0.418, -0.1], [-0.08, 0.416, -0.06]], 0.017, 0.015, DARK_WOOD, { res: res * 0.8 });
}

// The smallest things to pick up are drawn at twice the sheet's size (Yoo Sung, 2026-12-23): at their own size they'd be 2 to 6 pixels in the
// game. Wood, the biggest stone, the shell piece, the jug and the bucket are big enough to be seen as they are
const PICKUP = 2;
function larger(S, k) {
  const v = (a) => a.map((n) => n * k), f = (r) => (typeof r === 'function' ? (t) => r(t) * k : Array.isArray(r) ? v(r) : r * k), m = (mat) => (mat.mod ? { ...mat, mod: (x, y, z, ...more) => mat.mod(x / k, y / k, z / k, ...more) } : mat);
  const o = (q) => ({ ...q, ...(q.res && { res: q.res * k * 0.75 }), ...(q.rd && { rd: q.rd * k }), ...(q.bump && { bump: [q.bump[0] * k, q.bump[1] / k] }) });
  return { ball: (c, r, mat, q) => S.ball(v(c), f(r), m(mat), o(q)), box: (c, h, mat, q) => S.box(v(c), v(h), m(mat), o(q)), torus: (c, R, r, mat, q) => S.torus(v(c), R * k, r * k, m(mat), o(q)), lathe: (c, h, r, mat, q) => S.lathe(v(c), h * k, f(r), m(mat), o(q)),
    tube: (list, a, b, mat, q) => S.tube(list.map(v), f(a), f(b), m(mat), o(q)), extrude: (lines, c, d, mat, q) => S.extrude(lines.map((l) => l.map(v)), v(c), d * k, m(mat), o(q)), join: (how, a, b, q) => S.join(how, a, b, o(q)) };
}
const still = (name, sculpt) => ({ name, sheet: SHEET, sculpt }), small = (name, f) => still(name, (S, { res, size = PICKUP, ...more } = {}) => f(larger(S, size), { ...more, ...(res && { res: res / size / 0.75 }) }));
const three = (key, name, list, how = still) => Object.fromEntries(Object.entries(list).map(([n, f]) => [`${key}_${n}`, how(`${name} ${n.toUpperCase()}`, f)]));
const PROPS = {
  spool: small('Silk thread spool', spool), ...three('shell_shard', 'Shell shard', shards, small), shell_piece: still('Shell piece', shell_piece), grass_bundle: small('Grass bundle', grass_bundle), flowers: small('Flowers', flowers),
  ...three('wood', 'Wood', woods), ...three('stone', 'Stone', { a: stones.a, b: stones.b }, small), stone_c: still('Stone C', stones.c), cloth_scrap: small('Cloth scrap', cloth_scrap), whetstone: small('Whetstone', whetstone), oil_flask: small('Pale oil flask', oil_flask), jug: still('Jug', jug), bucket: still('Bucket', bucket),
  fire: { name: 'Small fire', sheet: SHEET, sculpt: fire, NEEDED: ['root', 'flame0', 'flame1', 'flame2', 'flame3'], MOVES: { stand: burn }, PARTS: { root: { pivot: [0, 0, 0] }, ...Object.fromEntries([0, 1, 2, 3].map((n) => [`flame${n}`, { pivot: [0, 0.035, 0], parent: 'root' }])) } },
  workbench: still('Workbench', workbench), stool: still('Stool', stool),
};

// all of them in rows, to look at in one picture. Each is made by its own function, a little further along
function aside(S, x, z) {
  const to = ([a, b, c]) => [a + x, b, c + z], mat = (m) => (m && m.mod ? { ...m, mod: (a, b, c, ...more) => m.mod(a - x, b, c - z, ...more) } : m), one = (key) => (c, a, m, ...more) => S[key](to(c), a, mat(m), ...more), two = (key) => (c, a, b, m, o) => S[key](to(c), a, b, mat(m), o);
  const own = { ball: one('ball'), box: one('box'), lathe: two('lathe'), torus: two('torus'), tube: (p, a, b, m, o) => S.tube(p.map(to), a, b, mat(m), o), extrude: (l, c, d, m, o) => S.extrude(l, to(c), d, mat(m), o), lights: { push: (l) => S.lights.push({ ...l, p: to(l.p) }) } };
  return new Proxy(S, { get: (s, key) => own[key] || s[key], set: (s, key, v) => { s[key] = v; return true; } });
}
const ROWS = [[-0.85, ['workbench', 'stool', 'fire', 'bucket', 'jug']], [-0.15, ['wood_a', 'wood_b', 'wood_c', 'shell_piece']], [0.42, ['stone_a', 'stone_b', 'stone_c', 'grass_bundle', 'flowers', 'cloth_scrap']], [0.9, ['shell_shard_a', 'shell_shard_b', 'shell_shard_c', 'spool', 'whetstone', 'oil_flask']]];
const WIDE = { workbench: 0.95, stool: 0.3, fire: 0.32, bucket: 0.2, jug: 0.2, wood_a: 0.56, wood_b: 0.34, wood_c: 0.7, shell_piece: 0.36, stone_a: 0.4, stone_b: 0.3, stone_c: 0.27, grass_bundle: 0.32, flowers: 0.2, cloth_scrap: 0.32, whetstone: 0.3, oil_flask: 0.17 };
const props_table = still('All the props', (S) => {
  for (const [z, keys] of ROWS) { const gap = 0.16; let x = -(keys.reduce((n, k) => n + (WIDE[k] || 0.21) + gap, -gap)) / 2; for (const k of keys) { const w = WIDE[k] || 0.21; PROPS[k].sculpt(aside(S, x + w / 2, z), { still: true }); S.bake(); S.lights.length = 0; x += w + gap; } }
});
module.exports = { ...PROPS, props_table };
