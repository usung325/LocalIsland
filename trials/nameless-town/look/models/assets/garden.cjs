// Candela's small garden: two low beds with an edge of old shell and stones, and over the back one a cloth on a frame of thin wood. The
// second wind comes out of the cave mouth, in the west, and pulls at the front left corner of that cloth, where she stands and mends it.
// Also a wild flower to pick for her, growing and cut. There's no sheet for any of it: what they look like is Claude's.
// The garden and its cloth have the same middle, so both are put at the same place. The cloth is made of panels, and each is a part that
// follows a net of heights, so the wind can go through it without opening gaps. Metres, Y up, front to +z, the cave mouth is to -x.
const W = require('../palette.cjs'), { RAMP, LIT, SHADE, SUN } = W;
const SHEET = 'nameless-town-interactions.md (the torn cloth)', TAU = Math.PI * 2, DEG = Math.PI / 180;
const wave = (t, every, by, late = 0) => Math.sin((t / every + late) * TAU) * by, rise = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
const chance = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---- the frame, and how the cloth lies on it ----
const POST = 1.25, FRONT = 0.2, BACK = -0.86, LOW = 0.62, HIGH = 0.95, STEEP = (HIGH - LOW) / (FRONT - BACK);   // the rails: how far out to each side, front and back, and how high
const EDGE = 1.3, NEAR = 0.225, FAR = -0.89, THICK = 0.028;   // the cloth goes a little past them
const rail = (z) => LOW + (FRONT - z) * STEEP;
// how high the cloth is at a spot when no wind blows: it rests on the rails, sags between them, and has soft folds from front to back
const fold = (x, z) => x * 16.4 + Math.sin(z * 4 + x) * 0.9;
const lies = (x, z) => {
  const u = Math.max(0, Math.min(1, (x + POST) / (2 * POST))), v = Math.max(0, Math.min(1, (FRONT - z) / (FRONT - BACK))), mid = Math.sin(v * Math.PI);
  return rail(z) + 0.034 - 0.07 * Math.pow(Math.sin(u * Math.PI), 0.7) * mid + 0.014 * Math.sin(fold(x, z)) * (0.35 + 0.65 * mid) - Math.max(0, Math.abs(x) - POST) * 0.5;
};

// ---- the garden ----
const EARTH = { r: [19, 20, 20, 21], g: LIT, fl: { nd: true } }, WOOD = { r: [20, 21, 21, 17], g: LIT }, OLD = { r: [6, 7, 7, 8], g: LIT, fl: { nd: true } }, STONE = { r: [5, 6, 7], g: LIT, fl: { nd: true } }, HOLE = { r: RAMP.black };
const BEDS = [[-1.22, 1.22, 0.36, 0.84], [-1.22, 1.22, -0.82, 0.08]], TOP = 0.075;   // from, to (x), from, to (z), and how high the earth is
const NO_LINE = { nd: true };   // no outline on what grows, because from the game's camera it would be black specks. The earth and the edges have none either: a line further back is drawn over what has none
const GREEN = { r: [14, 15, 16], g: LIT, fl: NO_LINE }, DEEP = { r: [13, 14, 15, 15], g: LIT, fl: NO_LINE }, BRIGHT = { r: [15, 16, 16], g: LIT, fl: NO_LINE };
// a leaf: a flat, pointed drop that starts at p and goes out in a direction, up by an angle
const leaf = (S, p, way, up, long, wide, mat, o) => {
  const c = Math.cos(up), out = [Math.sin(way) * c, Math.sin(up), Math.cos(way) * c], side = [Math.cos(way), 0, -Math.sin(way)], top = [-Math.sin(way) * Math.sin(up), c, -Math.cos(way) * Math.sin(up)];
  S.ball(p.map((v, a) => v + out[a] * long * 0.5), [wide, 0.012, long * 0.55], mat, { ...o, ax: [side, top, out] });
};
const PLANTS = {
  head(S, o) {   // a round head: dark leaves spread out under it, and light ones closed around the middle
    for (let i = 0; i < 6; i++) leaf(S, [0, 0.012, 0], i * (TAU / 6), 0.3, 0.125, 0.05, DEEP, o);
    for (let i = 0; i < 3; i++) leaf(S, [0, 0.03, 0], i * (TAU / 3) + 0.4, 0.85, 0.095, 0.048, GREEN, o);
    S.ball([0, 0.075, 0], [0.045, 0.036, 0.045], BRIGHT, o);
  },
  shoots(S, o) {   // straight blades out of a pale bulb, dark at the foot and light at the tip
    S.ball([0, 0.012, 0], [0.03, 0.028, 0.03], { r: [63, 48, 49], g: LIT, fl: NO_LINE }, o);
    for (let i = 0; i < 4; i++) { const a = i * 1.7, k = 0.03 + chance(i, 1) * 0.04, h = 0.17 + chance(i, 2) * 0.07; S.tube([0, 0.35, 0.7, 1].map((t) => [Math.sin(a) * k * t * t, 0.02 + h * t, Math.cos(a) * k * t * t]), (t) => 0.015 - 0.007 * t * t, 0, { ...DEEP, r: [13, 14, 15, 16], mod: (x, y) => (y / h - 0.75) * 1.1 - 0.1 }, o); }
  },
  broad(S, o) {   // a bushy one, the tallest, with a few red fruits
    for (let i = 0; i < 9; i++) leaf(S, [0, 0.03 + i * 0.026, 0], i * 2.4, 0.3 + i * 0.09, 0.15 - i * 0.006, 0.042, { ...GREEN, b: 0.06 + i * 0.02 }, o);
    for (const [a, y] of [[0.9, 0.14], [-0.6, 0.2], [2.6, 0.17]]) S.ball([Math.sin(a) * 0.085, y, Math.cos(a) * 0.085], 0.024, { r: [30, 31, 31], g: LIT, b: 0.1, fl: NO_LINE }, o);
  },
  young: (S, o) => { for (const s of [1, -1]) leaf(S, [0, 0.01, 0], s * 1.57 + 0.3, 0.5, 0.06, 0.02, BRIGHT, o); },
};
// low flowers: a cushion of leaves with open blooms on it
const cushion = (petal, heart) => (S, o) => {
  S.ball([0, 0.02, 0], [0.09, 0.05, 0.085], DEEP, { ...o, bump: [0.018, 26] });
  for (const [x, z, y] of [[-0.045, 0.03, 0.075], [0.05, 0.035, 0.07], [0.005, -0.04, 0.095]]) { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; S.ball([x + Math.sin(a) * 0.022, y - Math.cos(a) * 0.006, z + Math.cos(a) * 0.022], [0.016, 0.01, 0.016], { r: petal, fl: NO_LINE }, o); } S.ball([x, y + 0.008, z + 0.002], [0.011, 0.01, 0.011], { r: heart, fl: NO_LINE }, o); }
};
PLANTS.pale = cushion([48, 49, 49], [18]); PLANTS.plum = cushion([52, 53, 53], [49]);
// what grows where: the kind, the row (z), and where in it (x). Neat rows, a patch of each kind, and one row that's only just come up
const row = (kind, z, from, to, n) => Array.from({ length: n }, (_, i) => [kind, n > 1 ? from + ((to - from) * i) / (n - 1) : from, z]);
const ROWS = [
  ...row('pale', 0.71, -1.06, -0.58, 3), ...row('plum', 0.49, -0.95, -0.47, 3), ...row('head', 0.7, -0.24, 0.38, 3), ...row('head', 0.46, -0.08, 0.22, 2), ...row('shoots', 0.72, 0.68, 1.1, 4), ...row('shoots', 0.57, 0.62, 1.04, 4), ...row('young', 0.43, 0.54, 1.12, 5),
  ...row('broad', -0.06, -1.02, 1.02, 7), ...row('head', -0.36, -0.95, 0.95, 6), ...row('shoots', -0.64, -1.0, 1.0, 7),
];
const BASKET = [-1.62, 0.87], STANDS = [-1.56, 0.34];   // where her basket is, clear of the sword she plants at (-1.4, 0.7) while she mends, and where she stands (x, z)
function garden(S, { res = 0.022 } = {}) {
  const far = res > 0.1, o = (k) => ({ res: res * k }), wood = { res: Math.min(res, 0.09) };
  // the cloth gives shade in here, but it's a piece of its own: this is it as a shape without any dots
  S.solid([0, 0.8, -0.33], 1.5, (x, y, z) => Math.max(Math.abs(y + 0.8 - lies(x, z - 0.33)) * 0.9 - 0.02, Math.abs(x) - EDGE, Math.abs(z) - 0.55), () => {}, WOOD, o(1));
  // ---- the earth: two raised beds, raked, and a trodden path between them. It's the garden's own floor ----
  const bed = (x, z) => Math.max(...BEDS.map(([x0, x1, z0, z1]) => Math.min(x - x0, x1 - x, z - z0, z1 - z)));   // how far inside of one
  S.terrain({ ...EARTH, mod: (x, y, z) => (bed(x, z) < 0 ? 0.22 : Math.sin(z * 52 + Math.sin(x * 5) * 0.8) * 0.2) + (chance(Math.round(x * 22), Math.round(z * 22)) - 0.5) * 0.2 }, { h: (x, z) => 0.012 + (TOP - 0.012) * rise(-0.02, 0.05, bed(x, z)), x0: -1.25, x1: 1.25, z0: -0.86, z1: 0.88, res: Math.min(res * 1.7, 0.16) });
  // ---- the edges: pieces of old shell on end, with a stone here and there. None towards the path, or it would be all edges ----
  const sides = BEDS.flatMap(([x0, x1, z0, z1], n) => [[[x0, n ? z0 : z1], [x1, n ? z0 : z1]], [[x0, z0], [x0, z1]], [[x1, z0], [x1, z1]]]);
  if (far) for (const [a, b] of sides) S.tube([[a[0], 0.05, a[1]], [b[0], 0.05, b[1]]], 0.05, 0.05, OLD, { res: Math.min(res, 0.12) });
  else {
    const bits = [0.115, 0.13, 0.1].map((w, i) => S.template((T) => { T.ball([0, 0.03, 0], [w, 0.075 + i * 0.006, 0.026], { ...OLD, mod: (x, y) => Math.sin(Math.atan2(x, y + 0.08) * 11) * 0.07 + (y - 0.05) * 1.6 }, { res: res * 1.1 }); }, o(1.1))), stone = S.template((T) => { T.ball([0, 0.025, 0], [0.085, 0.055, 0.05], STONE, { res: res * 1.1, bump: [0.008, 18] }); }, o(1.1)); let n = 0;
    for (const [a, b] of sides) { const long = Math.hypot(b[0] - a[0], b[1] - a[1]), many = Math.round(long / 0.215), across = a[1] === b[1]; for (let i = 0; i < many; i++) { const k = (i + 0.5) / many; n++; S.place(chance(n, 3) > 0.84 ? stone : bits[n % 3], [a[0] + (b[0] - a[0]) * k + (chance(n, 4) - 0.5) * 0.012, -0.012 * chance(n, 5), a[1] + (b[1] - a[1]) * k + (chance(n, 6) - 0.5) * 0.012], { yaw: (across ? 0 : Math.PI / 2) + (chance(n, 7) - 0.5) * 0.24, scale: 0.92 + chance(n, 8) * 0.16 }); } }
  }
  // ---- what grows ----
  const kinds = {}; ROWS.forEach(([kind, x, z], i) => {
    if (far) { if (kind !== 'young') S.ball([x, TOP + 0.05, z], kind === 'broad' ? [0.11, 0.15, 0.1] : [0.11, 0.08, 0.1], kind === 'pale' ? { r: [48, 49] } : kind === 'plum' ? { r: [52, 53] } : GREEN, { res: Math.min(res, 0.16) }); return; }
    kinds[kind] ||= S.template((T) => PLANTS[kind](T, { res: res * (kind === 'pale' || kind === 'plum' ? 0.85 : kind === 'head' ? 1.08 : 0.95) }), o(0.95));
    S.place(kinds[kind], [x + (chance(i, 11) - 0.5) * 0.03, TOP - 0.012, z + (chance(i, 12) - 0.5) * 0.03], { yaw: chance(i, 13) * TAU, scale: 0.92 + chance(i, 14) * 0.2 });
  });
  // ---- the frame: four posts and four rails of thin wood that isn't quite straight, tied together ----
  const stick = (a, b, r, off) => S.tube(Array.from({ length: 9 }, (_, i) => { const t = i / 8, k = Math.sin(t * Math.PI) * off; return a.map((v, n) => v + (b[n] - v) * t + (n === 1 && a[1] === b[1] ? k * 0.6 : n === 0 && a[0] === b[0] && a[2] === b[2] ? k : 0)); }), r, r * 0.88, WOOD, wood);
  for (const s of [1, -1]) {
    stick([s * POST, -0.05, FRONT], [s * POST, LOW + 0.1, FRONT], 0.024, 0.012 * s); stick([s * POST, -0.05, BACK], [s * POST, HIGH + 0.1, BACK], 0.024, -0.014);
    stick([s * POST, LOW - 0.02, FRONT + 0.07], [s * POST, HIGH + 0.02, BACK - 0.06], 0.02, 0);
  }
  stick([-POST - 0.08, LOW, FRONT], [POST + 0.08, LOW, FRONT], 0.021, -0.02); stick([-POST - 0.08, HIGH, BACK], [POST + 0.08, HIGH, BACK], 0.021, -0.02);
  if (!far) for (const s of [1, -1]) for (const [y, z] of [[LOW, FRONT], [HIGH, BACK]]) for (const d of [-0.014, 0.014]) S.torus([s * POST, y + d, z], 0.03, 0.01, { r: [63, 48] }, { res: res * 0.6 });
  // ---- her basket, with a red cloth and thread in it, and a spool on the ground ----
  const [bx, bz] = BASKET, fine = { res: Math.min(res * 0.75, 0.05) };
  S.lathe([bx, 0, bz], 0.13, (t) => 0.082 + 0.03 * t, { r: [20, 21, 17], g: LIT, mod: (x, y, z) => (Math.sin(Math.atan2(x - bx, z - bz) * 12) * Math.sin(y * 150) > 0 ? 0.16 : -0.16) }, fine);
  S.torus([bx, 0.13, bz], 0.112, 0.014, { r: [20, 21, 21], g: LIT }, fine); S.lathe([bx, 0.05, bz], 0.12, (t) => 0.075 + 0.026 * t, HOLE, { ...fine, neg: true }); S.bake();
  if (far) return;
  S.ball([bx - 0.03, 0.115, bz - 0.01], [0.062, 0.035, 0.07], { r: [29, 30, 31], g: LIT }, { ...fine, bump: [0.012, 24] }); S.ball([bx + 0.055, 0.13, bz + 0.02], 0.035, { r: RAMP.pale, g: LIT, mod: (x, y, z) => Math.sin(y * 260 + x * 90) * 0.12 }, fine);
  const lying = [[0, 1, 0], [0.9, 0, 0.436], [-0.436, 0, 0.9]], at = (k) => [bx - 0.02 + lying[1][0] * k, 0.042, bz + 0.2 + lying[1][2] * k];   // the spool, on its side
  for (const k of [-0.052, 0.036]) S.lathe(at(k), 0.016, 0.042, WOOD, { res: res * 0.5, ax: lying }); S.lathe(at(-0.036), 0.072, 0.031, { r: RAMP.pale, g: LIT, b: 0.1 }, { res: res * 0.5, ax: lying });
  S.bake();
}

// ---- the cloth: 6 by 3 panels, and a hem that hangs down in front ----
const XS = [-EDGE, -0.6, -0.23, 0.15, 0.53, 0.91, EDGE], ZS = [NEAR, -0.28, -0.57, FAR];
const PATCH = [-1.12, -0.93, -0.4, -0.55];   // left, right, front, back
const PALE = [62, 63, 48, 48, 49, 49], RED = [29, 30, 31, 31];
// the tear: A to B is where the corner has come away, and from B a slit goes on into the cloth, to END
const A = [XS[0], ZS[1]], B = [XS[1], NEAR], END = [-0.31, -0.1], LONG = Math.hypot(B[0] - A[0], B[1] - A[1]), ALONG = [(B[0] - A[0]) / LONG, (B[1] - A[1]) / LONG], OUT = [-ALONG[1], ALONG[0]];
const off = (x, z) => (x - A[0]) * OUT[0] + (z - A[1]) * OUT[1], down = (x, z) => ((x - A[0]) * ALONG[0] + (z - A[1]) * ALONG[1]) / LONG;   // how far out towards the corner, and how far from A to B (0 to 1)
const jag = (q, n) => { const u = q * n, i = Math.floor(u), k = u - i; return (chance(i, n) * (1 - k) + chance(i + 1, n) * k - 0.5); };
const CORNER = off(-EDGE, NEAR), BANDS = [0, 0.14, 0.275, CORNER + 0.02];   // the loose corner is three bands, one hanging on the other
const slit = (x, z) => { const dx = END[0] - B[0], dz = END[1] - B[1], l = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - B[0]) * dx + (z - B[1]) * dz) / l)); return 0.05 * (1 - t) + 0.006 + jag(t, 7) * 0.03 - Math.hypot(x - B[0] - dx * t, z - B[1] - dz * t); };   // above 0: in it
// a piece of the cloth. out(x, z) is above 0 where there's none of it, and up is how far it lies over the rest
function sheet(S, [l, r, back, front], mat, o, out = () => -1, up = 0) {
  const GAP = 0.002, x0 = l + GAP, x1 = r - GAP, z0 = back + GAP, z1 = front - GAP;   // two that touched would each lose the dots along that line
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, cy = lies(cx, cz), T = (up ? 0.016 : THICK) / 2, high = (x, z) => lies(x, z) + up;
  return S.solid([cx, cy, cz], Math.hypot(x1 - x0, z1 - z0) / 2 + 0.12, (a, b, c) => { const x = a + cx, z = c + cz; return Math.max(Math.abs(b + cy - high(x, z)) * 0.9 - T, Math.abs(a) - (x1 - x0) / 2, Math.abs(c) - (z1 - z0) / 2, out(x, z)); }, (res, f) => {
    const n = Math.max(1, Math.ceil((x1 - x0) / res)), m = Math.max(1, Math.ceil((z1 - z0) / res));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * j) / m, d = out(x, z); if (d > 0) continue; const y = high(x, z) - cy; f(x - cx, y + T, z - cz); f(x - cx, y - T, z - cz); if (up || Math.abs(x) > EDGE - 0.01 || z > NEAR - 0.01 || z < FAR + 0.01 || d > -res) f(x - cx, y, z - cz); }   // a side only where the cloth ends: between two panels it would be a dark line
  }, mat, o);
}
const PART = (i, k) => `p${i}${k}`;
// ---- the wind. Each corner of a panel has a height, and the panel leans to meet its four ----
function net(up) {   // up(u, v): how much higher the cloth is, u from left to right and v from front to back
  const at = XS.map((x, i) => ZS.map((z, k) => (i && k && i < XS.length - 1 && k < ZS.length - 1 ? up((x + EDGE) / (2 * EDGE), (NEAR - z) / (NEAR - FAR)) : 0))), out = {};
  for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) {
    const [a, b, c, d] = [at[i][k], at[i + 1][k], at[i][k + 1], at[i + 1][k + 1]], pose = { pos: [0, (a + b + c + d) / 4, 0], rot: [-Math.atan((c + d - a - b) / 2 / (ZS[k + 1] - ZS[k])) / DEG, 0, Math.atan((b + d - a - c) / 2 / (XS[i + 1] - XS[i])) / DEG] };
    if (!k && i < 2) { out[`sewn${i}`] = pose; out[`torn${i}`] = pose; } else out[PART(i, k)] = pose;   // the two at the corner are there twice, whole and torn
  }
  return out;
}
const AWAY = { pos: [0, -60, 0] }, SEWN = ['sewn0', 'sewn1', 'hem0'], TORN = ['torn0', 'torn1', 'flap0', 'flap1', 'flap2', 'scrap'], hide = (names) => Object.fromEntries(names.map((n) => [n, AWAY]));
// a turn around the line from A to B, as the three angles a part takes. Above 0 it goes down
const HINGE = (() => { const a = [A[0], lies(...A), A[1]], b = [B[0], lies(...B), B[1]], l = Math.hypot(...a.map((v, i) => b[i] - v)); return a.map((v, i) => (b[i] - v) / l); })();
const around = (deg) => { const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG), k = 1 - c, [x, y, z] = HINGE; return [Math.atan2(-(y * z * k - x * s), c + z * z * k), Math.asin(x * z * k + y * s), Math.atan2(-(x * y * k - z * s), c + x * x * k)].map((v) => v / DEG); };
const hems = (f) => Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [`hem${i}`, { rot: [f(i), 0, 0] }]));
const GUSTS = 4.2, gust = (p) => { const u = p - Math.floor(p); return rise(0.08, 0.2, u) * (1 - rise(0.5, 0.68, u)) + 0.5 * rise(0.76, 0.82, u) * (1 - rise(0.86, 0.96, u)); };   // one long gust and a short one, and then again
const torn = (t) => {
  const p = t / GUSTS, g = (late) => gust(p - late), beat = (n, late) => Math.sin((p * n - late) * TAU);
  return {
    ...net((u, v) => Math.sin(u * Math.PI) ** 0.6 * Math.sin(v * Math.PI) * (0.055 * g(u * 0.12) + 0.014 * beat(5, u * 1.2) * (0.3 + g(u * 0.12)))), ...hems((i) => -10 * g(i * 0.02) - 7 * beat(9, i * 0.17) * (0.25 + g(i * 0.02))), ...hide(SEWN),
    flap0: { rot: around(70 - 108 * g(0) + 15 * beat(17, 0) * g(0) + 5 * beat(3, 0)) }, flap1: { rot: around(6 + 12 * g(0.012) + 24 * beat(17, 0.16) * g(0.012) + 5 * beat(3, 0.15)) }, flap2: { rot: around(6 + 18 * g(0.024) + 32 * beat(17, 0.34) * g(0.024) + 7 * beat(3, 0.3)) },
    scrap: { rot: [0, 14 * beat(17, 0.2) * g(0), -60 + 62 * g(0) + 8 * beat(5, 0)] },
  };
};
const whole = (every, by) => (t) => ({ ...net((u, v) => Math.sin(u * Math.PI) ** 0.6 * Math.sin(v * Math.PI) * by * (0.5 + 0.5 * Math.sin((t / every - u * 0.45) * TAU))), ...hems((i) => -by * 110 * (0.5 + Math.sin((t / every - i * 0.13) * TAU)) - wave(t, every / 3, by * 40, i * 0.2)), ...hide(TORN) });
const CLOTH_MOVES = {
  stand: torn, torn,
  // she has hold of the corner: it lies over the rails again, its tip hangs down into her hands (at 0.52 m), and the wind tugs at the rest
  held: (t) => { const p = t / GUSTS, g = gust(p), tug = Math.sin(p * 13 * TAU) * g; return { ...torn(t), flap0: { rot: around(-3 - 9 * g + 3 * tug) }, flap1: { rot: around(9 + 5 * g - 3 * tug) }, flap2: { rot: around(66 + 14 * g + 2 * tug) } }; },
  mended: whole(4.8, 0.026), calm: whole(6, 0.007),
};
const centre = (x, z) => [x, lies(x, z), z], on = (d) => centre(...A.map((v, a) => v + ALONG[a] * LONG * 0.4 + OUT[a] * d));
const garden_cloth = {
  name: 'The cloth over the garden', sheet: SHEET, NEEDED: ['root', 'p01', 'sewn0', 'torn0', 'flap0'], MOVES: CLOTH_MOVES,
  PARTS: {
    root: { pivot: [0, 0, 0] },
    ...Object.fromEntries(XS.slice(1).flatMap((x, i) => ZS.slice(1).flatMap((z, k) => { const part = { pivot: centre((x + XS[i]) / 2, (z + ZS[k]) / 2), parent: 'root' }; return !k && i < 2 ? [[`sewn${i}`, part], [`torn${i}`, part]] : [[PART(i, k), part]]; }))),
    ...Object.fromEntries(XS.slice(1).map((x, i) => [`hem${i}`, { pivot: [(x + XS[i]) / 2, LOW + 0.034, NEAR], parent: 'root' }])),
    flap0: { pivot: on(0), parent: 'root' }, flap1: { pivot: on(BANDS[1]), parent: 'flap0' }, flap2: { pivot: on(BANDS[2]), parent: 'flap1' }, scrap: { pivot: [-POST, LOW + 0.045, FRONT], parent: 'root' },
  },
  sculpt(S, { res = 0.012 } = {}) {
    const fine = (tag, k = 1) => ({ tag, res: res * 1.75 * k }), sun = S.sun;
    // its shadow on the ground: where the town's sun throws it, to the right and behind. The beds hide most of it
    const shade = (x, z, y) => [x - (SUN[0] / SUN[1]) * y, z - (SUN[2] / SUN[1]) * y], [fx, fz] = shade(0, NEAR, LOW), [gx, gz] = shade(0, FAR, HIGH);
    S.ground({ ...SHADE, line: false }, { cx: 0.9, cz: -0.8, rad: 1.9, edge: 0, y: 0.02, keep: (x, z) => { const k = (fz - z) / (fz - gz); return k > 0 && k < 1 && Math.abs(x - fx - (gx - fx) * k) < EDGE - Math.max(0, 0.06 - k, k - 0.94); }, ...fine('root', 1.5), target: { castsShadow: false } }); S.bake();
    S.sun = [-0.4, 0.84, 0.36];
    // ---- pale cloth in strips sewn together, with two red lines across it, and an older mend that stays ----
    // Wherever red meets pale there's a dark edge: red and pale mixed are nearest to colour 0, and that's drawn as the sky
    const LINES = [[0.055, -0.005], [-0.7, -0.765]];   // red from here to there (z)
    const seam = (x) => Math.min(...XS.slice(1, -1).map((s) => Math.abs(x - s - 0.07))), near = (x, z, lines) => [[NEAR], ...lines].flat().some((b) => Math.abs(z - b) < 0.021) || (x > PATCH[0] - 0.02 && x < PATCH[1] + 0.02 && z < PATCH[2] + 0.02 && z > PATCH[3] - 0.02);
    const pale = (lines) => ({ r: PALE, mod: (x, y, z) => (near(x, z, lines) ? -1 : Math.max(-0.26, (seam(x) < 0.0105 ? -0.2 : 0) + Math.cos(fold(x, z) + 0.6) * 0.12 + Math.sin(x * 9.1 + z * 2.3 + 1) * 0.09 - 0.07 + (chance(XS.findIndex((s) => x < s), 5) - 0.5) * 0.2)) }), red = { r: RED };
    const strip = (x0, x1, z0, z1, tag, out, lines = LINES) => {   // z0 is in front. The red lines cut it into pieces
      let z = z0; for (const [a, b] of [...lines, [-9, -9]]) { const to = Math.max(z1, Math.min(z, a)); if (to < z) sheet(S, [x0, x1, to, z], pale(lines), fine(tag), out); z = Math.min(z, to); const end = Math.max(z1, Math.min(z, b)); if (end < z && a > z1) { sheet(S, [x0, x1, end, z], red, fine(tag), out); z = end; } }
    };
    for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) strip(XS[i], XS[i + 1], ZS[k], ZS[k + 1], !k && i < 2 ? `sewn${i}` : PART(i, k));
    for (let i = 0; i < 6; i++) hem(S, XS[i], XS[i + 1], red, fine(`hem${i}`));
    S.bake();
    // ---- the corner, torn: what's left of it, the loose piece, and a scrap still tied to the post ----
    const ripped = (x, z) => { const q = down(x, z); return off(x, z) + Math.max(0, q - 0.42) * 0.07 + jag(q, 11) * 0.035; };
    strip(XS[0], XS[1], ZS[0], ZS[1], 'torn0', (x, z) => Math.max(ripped(x, z), slit(x, z))); strip(XS[1], XS[2], ZS[0], ZS[1], 'torn1', slit); S.bake();
    for (let n = 0; n < 3; n++) { strip(XS[0], XS[1], ZS[0], ZS[1], `flap${n}`, (x, z) => { const d = off(x, z), q = down(x, z); return Math.max(n ? BANDS[n] - 0.012 - d : Math.max(0, q - 0.42) * 0.12 + jag(q, 9) * 0.03 * (q > 0.42 ? 1 : 0) - d, d - BANDS[n + 1], slit(x, z)); }, [[NEAR, 0.145], ...LINES]); S.bake(); }   // it still has its hem, laid flat
    S.tube([[-POST, LOW + 0.045, FRONT], [-POST + 0.06, LOW + 0.05, FRONT + 0.005], [-POST + 0.13, LOW + 0.045, FRONT]], (t) => 0.026 - 0.016 * t, 0, red, fine('scrap', 0.7)); S.bake();
    // ---- the stitches: dark thread across the mended tear, and a patch where it had torn before ----
    const THREAD = { r: [19, 29], fl: NO_LINE }, cross = (a, b, tag, long = 0.024, up = 0.006, every = 0.062) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = Math.round(l / every); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k, p = (s) => { const X = x - d[1] * long * s + d[0] * 0.01 * s, Z = z + d[0] * long * s + d[1] * 0.01 * s; return [X, lies(X, Z) + THICK / 2 + up, Z]; }; S.tube([p(-1), p(1)], 0.008, 0.008, THREAD, { ...fine(typeof tag === 'function' ? tag(x) : tag, 0.45) }); } };
    cross(A, B, 'sewn0'); cross(B, END, (x) => 'sewn1');
    const [l, r, n, f] = PATCH; sheet(S, [l, r, f, n], red, fine('p01', 0.8), undefined, 0.022); S.bake();
    for (const [a, b] of [[[l, n], [r, n]], [[r, n], [r, f]], [[r, f], [l, f]], [[l, f], [l, n]]]) cross(a, b, 'p01', 0.015, 0.02, 0.085); S.bake();
    S.sun = sun;
  },
};
// the hem: hangs down in front of the rail, and its edge is a row of shallow curves
function hem(S, x0, x1, mat, o) {
  const cx = (x0 + x1) / 2, top = LOW + 0.045, w = (x1 - x0) / Math.round((x1 - x0) / 0.2), low = (x) => LOW - 0.055 - 0.035 * Math.sqrt(Math.max(0, 1 - ((((x - x0) / w) % 1) * 2 - 1) ** 2)), at = (x, y) => NEAR + 0.006 + 0.01 * Math.sin(x * 16.1) * (top - y) * 9, T = 0.013;
  S.solid([cx, LOW, NEAR], (x1 - x0) / 2 + 0.15, (a, b, c) => { const x = a + cx, y = b + LOW; return Math.max(Math.abs(c + NEAR - at(x, y)) * 0.9 - T, y - top, (low(x) - y) * 0.7, Math.abs(a) - (x1 - x0) / 2); }, (res, f) => {
    const n = Math.ceil((x1 - x0) / res), m = Math.ceil(0.15 / res); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, l = low(x); for (let j = 0; j <= m; j++) { const y = l + ((top - l) * j) / m, z = at(x, y) - NEAR; f(x - cx, y - LOW, z + T); f(x - cx, y - LOW, z - T); if (!j || j === m) f(x - cx, y - LOW, z); } }
  }, mat, o);
}

// ---- the wild flower: twice as big as a real one, because it's there to be picked ----
const PETAL = { r: [51, 52, 53, 53] }, THROAT = { r: [49] }, HEART = { r: [25], em: true };   // its heart stays bright at night, so it can be found then too
function bloom(S, [x, y, z], r, lean, res) {   // five broad petals like a shallow cup, leaning a little to the front, and another colour further in
  const c = Math.cos(lean), s = Math.sin(lean), to = ([a, b, d]) => [a, b * c - d * s, b * s + d * c], at = (v, k, up = [0, 0, 0]) => [x, y, z].map((q, n) => q + v[n] * k + up[n]);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.3, up = 0.4, out = to([Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up)]), side = to([Math.cos(a), 0, -Math.sin(a)]), top = to([-Math.sin(a) * Math.sin(up), Math.cos(up), -Math.cos(a) * Math.sin(up)]), o = { res, ax: [side, top, out] };
    S.ball(at(out, r * 0.58), [r * 0.47, r * 0.13, r * 0.52], PETAL, o); S.ball(at(out, r * 0.4, top.map((v) => v * r * 0.09)), [r * 0.29, r * 0.11, r * 0.4], THROAT, o);
  }
  S.ball(at(to([0, 1, 0]), r * 0.24), r * 0.24, HEART, { res });
}
// low: how far the stem goes down from where it begins. The growing one has leaves at its foot
function stem(S, base, res, growing) {
  const up = (y) => y + base, line = [[0, 0, 0], [0.008, 0.07, 0.004], [0.004, 0.14, 0.004], [-0.008, 0.2, 0.01], [-0.012, 0.25, 0.022]].map(([x, y, z]) => [x, up(y), z]);
  S.tube(line, 0.013, 0.011, { r: [14, 15] }, { res }); S.tube([[0.005, up(0.08), 0.004], [0.05, up(0.1), 0.012], [0.085, up(0.135), 0.022]], 0.01, 0.009, { r: [14, 15] }, { res });
  bloom(S, [-0.012, up(0.25), 0.024], 0.092, 0.55, res); bloom(S, [0.09, up(0.14), 0.028], 0.055, 0.7, res);
  leaf(S, [0, up(0.075), 0.004], -1.4, 0.5, 0.1, 0.026, GREEN, { res }); if (growing) for (const a of [0.4, 2.2, 3.9, 5.2]) leaf(S, [0, up(0.005), 0], a, 0.35, 0.12, 0.03, GREEN, { res });
}
const HELD = 0.12;   // how far up the stem it's held
const flower = { name: 'Wild flower', sheet: SHEET, sculpt(S, { res = 0.011 } = {}) { stem(S, 0, res, true); } };
const flower_picked = { name: 'Wild flower, picked', sheet: SHEET, HELD, sculpt(S, { res = 0.011 } = {}) { const sun = S.sun; S.sun = [-0.33, 0.88, 0.34]; stem(S, -HELD, res, false); S.bake(); S.sun = sun; } };

// where one stands: Candela, who mends, next to the torn corner and outside the garden. The visitor, a metre from her
const corner = [-POST, +(LOW + 0.034).toFixed(3), FRONT], mend = { at: [STANDS[0], 0, STANDS[1]], turn: Math.round(Math.atan2(corner[0] - STANDS[0], corner[2] - STANDS[1]) / DEG) };
const SPOTS = { mend, visitor: { at: [-2.2, 0, 1.08], turn: 139 }, corner };
module.exports = { garden: { name: "Candela's garden", sheet: SHEET, beside: mend.at, SPOTS, sculpt: garden }, garden_cloth, flower, flower_picked };
