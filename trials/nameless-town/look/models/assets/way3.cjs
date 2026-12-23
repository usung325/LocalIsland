// Way 3, the hollow: the scratched stones that make the third word when they lie in their places, the rubble once the way is open, what
// grows down there (tall grass, flowers higher than a door, ferns, slim palms, soft thorns in bloom), and what belongs to Thatch: the wild
// garden, the seed and the patch by the door. There's no sheet for any of it: what they look like is Claude's. Metres, Y up, front to +z.
// Hundreds of the plants stand in the hollow, so they have as few dots as they can. far: true makes them coarser still, for far away.
const { RAMP, LIT } = require('../palette.cjs'), { KIT } = require('./writing.cjs');
const SHEET = 'nameless-town-storyline-v6.md (way 3)', TAU = Math.PI * 2, { sin, cos, hypot, min, max, abs, PI } = Math;
const chance = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, rise = (a, b, t) => { const u = max(0, min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };

// ---- the scratched stones: the word broken into seven, one stroke on each, and a piece of the line on top ----
// The line curves around a middle that lies R to the south. s: how far along it, 0 is the middle of the word. d: how far down from it.
// The word is spread out to 5.1 m, so that each stone is broad enough to be pushed. x of the letters goes to s piece by piece, so what
// crosses a break still meets on the other side
const WORD = 'tavat', SIZE = 1.1, R = 8, CUTS = [0, 0.52, 0.92, 1.3, 1.82, 2.2, 2.7, 3.1], WIDE = [0.76, 0.71, 0.71, 0.76, 0.71, 0.76, 0.72], MID = 0.55, NORTH = -0.62;
const LONG = WIDE.reduce((a, b) => a + b), ENDS = WIDE.reduce((list, w) => [...list, list[list.length - 1] + w], [-LONG / 2]);
const along = (x) => { let i = 0; while (i < WIDE.length - 1 && x > CUTS[i + 1]) i++; return ENDS[i] + ((x - CUTS[i]) / (CUTS[i + 1] - CUTS[i])) * WIDE[i]; };
const crack = (i, d) => (i && i < WIDE.length ? 0.035 * sin(d * 5.2 + i * 2.1) + 0.022 * sin(d * 13 + i * 4.4) : 0.05 * sin(d * 4 + i));   // both stones at a break have the same edge
const GAP = 0.024, HIGH = 0.43, LOW = 0.2, face = (d) => HIGH + ((LOW - HIGH) * (d + 0.2)) / 1.6;   // their faces lean to the south, so that the word can be read
const BELONGS = WIDE.map((w, i) => { const a = (ENDS[i] + w / 2) / R, r = R - MID; return { x: +(r * sin(a)).toFixed(4), z: +(NORTH + R - r * cos(a)).toFixed(4), turn: +((-a * 180) / PI).toFixed(3) }; });
// the line on top, where Candela's thread goes: [x, height, z] from left to right
const THREAD = Array.from({ length: 33 }, (_, i) => { const a = ((i / 32 - 0.5) * LONG) / R; return [R * sin(a), face(0), NORTH + R - R * cos(a)].map((v) => +v.toFixed(3)); });
const SCRATCH = { r: [3, 4] }, SHINE = { r: [2], em: true };
// (the stones, the wild garden and the patch have a coarsest size, or nothing would be left of what's on them)
const scratched = (n) => (S, { res = 0.03, lit = false } = {}) => {
  res = min(res, 0.08);
  const mid = ENDS[n] + WIDE[n] / 2, foot = R - MID, top = 0.19 + 0.05 * chance(n, 1), end = n === 6 ? 1.58 : 1.27 + 0.09 * chance(n, 2), E = 0.035;
  const where = (x, z) => { const r = hypot(x, foot - z); return [Math.atan2(x, foot - z) * R, R - r, r / R]; };   // [s from its middle, d, how much narrower it is here]
  const out = (x, z) => { const [s, d, k] = where(x, z), l = ENDS[n] - mid + crack(n, d) + GAP - s, r = s - (ENDS[n + 1] - mid + crack(n + 1, d) - GAP), u = -top - 0.03 * sin(s * 7 + n) - d, b = d - end - 0.04 * sin(s * 6 + n * 2), side = max(l, r) * k, ends = max(u, b); return max(side, ends, (side + ends) * 0.7 + 0.065); };   // the last one takes the corners off
  const tall = (x, z) => face(where(x, z)[1]), slope = 0.98;
  S.solid([0, 0, 0], 1.2, (x, y, z) => { const a = out(x, z) + E, b = (y - tall(x, z)) * slope + E; return hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - E; }, (r, f) => {
    for (let x = -0.5; x <= 0.5; x += r) for (let z = -0.95; z <= 1.2; z += r) if (out(x, z) < -E * 0.4) f(x, tall(x, z), z);
    let last = null; for (let i = 0; i <= 720; i++) { const t = (i / 720) * TAU, ca = cos(t) * 0.45, sa = sin(t), l = hypot(ca, sa); let lo = 0, hi = 1.4; for (let k = 0; k < 16; k++) { const m = (lo + hi) / 2; if (out((ca / l) * m, (sa / l) * m) < 0) lo = m; else hi = m; } const x = (ca / l) * lo, z = (sa / l) * lo; if (last && hypot(x - last[0], z - last[1]) < r) continue; last = [x, z]; for (let y = -0.02; y < tall(x, z); y += r) f(x, y, z); }   // evenly around its edge
  }, { r: [4, 5, 6, 7, 7, 8], g: LIT, mod: (x, y, z, ny) => (ny > 0.8 ? 0.06 + 0.07 * sin(x * 9 + z * 5 + n) * sin(z * 7 - n) : -0.12 + (chance(Math.round(x * 7), Math.round(y * 9 + z * 6)) - 0.5) * 0.2) }, { res });
  S.bake();
  const thick = SIZE * 0.06, mat = lit ? SHINE : SCRATCH, word = KIT.lay(WORD), at = ([s, d]) => { const a = s / R, r = R - d; return [r * sin(a), face(d) - thick * 0.4, foot - r * cos(a)]; };
  const fill = (p) => p.slice(1).flatMap((q, i) => { const m = max(1, Math.ceil(hypot(q[0] - p[i][0], q[1] - p[i][1]) / 0.05)); return Array.from({ length: m }, (_, k) => [0, 1].map((c) => p[i][c] + ((q[c] - p[i][c]) * k) / m)); }).concat([p[p.length - 1]]), IN = GAP + thick * 0.8;
  for (const p of [...word.strokes, ...word.lines.map(([a, b]) => [[a, 0], [b, 0]])]) {
    let run = []; const draw = () => { if (run.length > 1) S.tube(run.map(at), thick, thick, mat, { res: thick * 0.5 }); run = []; };
    for (const [x, y] of fill(p)) { const s = along(x) - mid, d = y * SIZE; if (s > ENDS[n] - mid + crack(n, d) + IN && s < ENDS[n + 1] - mid + crack(n + 1, d) - IN) run.push([s, d]); else draw(); } draw();
  }
};

// ---- the rubble when it has settled aside: the same stones as in closed.cjs, on both sides, and nothing between them ----
const FREE = 1.3, STONE = { r: RAMP.stone.slice(0, 4), g: LIT }, SHELL = { r: RAMP.shell.slice(1), g: LIT };   // FREE: how far the way is free on each side of the middle
const HEAP = [[-3.1, 0.5, -1.5, 1.3], [-2.65, 0.35, 0.15, 0.95], [-3.35, 0.5, 1.5, 1.15], [-3.55, 1.35, -0.1, 1.05], [-2.3, 0.2, -2.45, 0.62], [3.2, 0.55, 0.9, 1.35], [2.6, 0.3, -0.75, 0.9], [3.1, 0.4, -2.0, 1.05], [3.7, 1.3, -0.75, 1.05], [2.3, 0.2, 2.2, 0.6]];   // across the way, how high, along it, how big
function settled(S, { res = 0.085 } = {}) {
  HEAP.forEach(([x0, h, z0, r], i) => {
    const a = i * 2.3 + 0.9, b = 0.2 + chance(i, 1) * 0.4, c = cos(a), s = sin(a), d = cos(b), e = sin(b);
    S.ball([x0, h, z0], [r, r * 0.78, r * 0.88], { ...STONE, mod: (x, y, z) => (sin((y * d + x * e) * 3.4 + i) > 0.8 ? -0.24 : 0) + (chance(Math.round(x * 2.2), Math.round(z * 2.2 + y * 2)) - 0.5) * 0.16 }, { res, bump: [r * 0.17, 2.6 / r], ax: [[c, e * s, d * s], [0, d, -e], [-s, e * c, d * c]] });
  });
  S.bake();
  for (let i = 0; i < 20; i++) { const side = i % 2 ? 1 : -1, r = 0.12 + chance(i, 3) * 0.24, x = side * (FREE + r * 1.25 + 0.04 + chance(i, 4) ** 2 * 1.6), z = (i / 19 - 0.5) * 5.6; S.ball([x, r * 0.4, z], [r, r * 0.7, r * 0.85], i % 3 ? STONE : SHELL, { res: res * 0.8, bump: [r * 0.14, 6] }); }
}

// ---- shapes for what grows, with as few dots as possible ----
const BARE = { nd: true };   // no outline on leaves and blades: they'd be all black specks
// a blade or a stalk: one row of dots along a line, on the side that's lit and that the camera sees. wide: how wide it's drawn
function strand(S, pts, wide, mat, { step = 0.07, tip = 1 } = {}) {
  const r = 0.012, segs = pts.slice(1).map((q, i) => { const p = pts[i], v = q.map((n, k) => n - p[k]); return [p, v, v.reduce((n, k) => n + k * k, 0)]; }), mid = [0, 1, 2].map((k) => pts.reduce((n, p) => n + p[k], 0) / pts.length), far = max(...pts.map((p) => hypot(...p.map((n, k) => n - mid[k])))), long = segs.reduce((n, s) => n + Math.sqrt(s[2]), 0);
  const near = (x, y, z) => { let d = 1e9; for (const [p, v, l] of segs) { const a = x + mid[0] - p[0], b = y + mid[1] - p[1], c = z + mid[2] - p[2], t = max(0, min(1, (a * v[0] + b * v[1] + c * v[2]) / l)); d = min(d, hypot(a - v[0] * t, b - v[1] * t, c - v[2] * t)); } return d - r; };
  const many = max(2, Math.round(long / step)), part = (from, to, w) => S.solid(mid, far + r, near, (res, f) => { for (let i = from; i < to; i++) { let go = ((i + 0.5) / many) * long, k = 0; while (k < segs.length - 1 && go > Math.sqrt(segs[k][2])) go -= Math.sqrt(segs[k++][2]); const [p, v, l] = segs[k], t = go / Math.sqrt(l); f(p[0] + v[0] * t - mid[0], p[1] + v[1] * t - mid[1] + r * 0.55, p[2] + v[2] * t - mid[2] + r * 0.83); } }, { fl: BARE, ...mat, fat: (w * 0.42) / step }, { res: step });
  if (tip >= 1) return part(0, many, wide); const cut = Math.ceil(many * 0.62); part(0, cut, wide); S.bake(); part(cut, many, wide * tip);
}
// a leaf or a petal: it goes out from p in a direction, up by an angle, and bends down on its way. Only its upper side has dots.
// shape(t): how wide it is there, 0 to 1 of `wide`. notch: how many pairs of leaflets it's cut into
const LEAF = (t) => Math.pow(sin(PI * min(1, 0.06 + t * 0.94)), 0.75), PETAL = (t) => Math.pow(sin(PI * Math.pow(min(1, 0.05 + t * 0.9), 1.5)), 0.6);
function leaf(S, p, way, up, long, wide, mat, { res = 0.05, bend = 0.8, shape = LEAF, notch = 0 } = {}) {
  const N = 10, line = [[0, 0]], T = 0.012; for (let i = 0; i < N; i++) { const a = up - bend * ((i + 0.5) / N), q = line[i]; line.push([q[0] + (cos(a) * long) / N, q[1] + (sin(a) * long) / N]); }
  const os = sin(way), oc = cos(way), w = (t) => wide * shape(t) * (notch ? 0.3 + 0.7 * Math.sqrt(abs(sin(t * PI * notch))) : 1);
  return S.solid(p, long + wide, (x, y, z) => {
    const u = x * os + z * oc, s = x * oc - z * os; let best = 1e9, at = 0; for (let i = 0; i < N; i++) { const a = line[i], b = line[i + 1], vx = b[0] - a[0], vy = b[1] - a[1], t = max(0, min(1, ((u - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy))), d = hypot(u - a[0] - vx * t, y - a[1] - vy * t); if (d < best) { best = d; at = (i + t) / N; } }
    return max(best - T, abs(s) - w(at));
  }, (r, f) => {
    const n = max(3, Math.round(long / r)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, k = min(N - 1, Math.floor(t * N)), v = t * N - k, a = line[k], b = line[k + 1], u = a[0] + (b[0] - a[0]) * v, y = a[1] + (b[1] - a[1]) * v, l = hypot(b[0] - a[0], b[1] - a[1]), nu = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, half = max(0, w(t) - r * 0.3), m = Math.round(half / r); for (let j = -m; j <= m; j++) { const s = m ? (j / m) * half : 0; f((u + nu * T) * os + s * oc, y + ny * T, (u + nu * T) * oc - s * os); } }
  }, { fl: BARE, ...mat }, { res });
}
const arch = (from, to, up, n = 9) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return from.map((v, k) => v + (to[k] - v) * t + (k === 1 ? up * sin(t * PI) : 0)); });
// (15, the middle green, is what a meadow is drawn in: a leaf of that colour would be gone, so it's left out everywhere)
const high = (r, tall, by = 0.8, b = 0) => ({ r, g: LIT, b, mod: (x, y) => (y / tall - 0.5) * by });   // dark at the foot, light at the top

// ---- the plants ----
// a blade of tall grass: up from its foot, and over to one side near the top
const reed = (x, z, way, out, tall) => [0, 0.25, 0.5, 0.72, 0.88, 1].map((t) => [x + sin(way) * out * t ** 2.4, tall * (t - 0.16 * t ** 4) / 0.84 - 0.01, z + cos(way) * out * t ** 2.4]);
const GRASS = {   // how high it is, its colours, and its blades: [x, z, which way, how far over, how high]
  a: [1.2, [13, 14, 14, 16, 16], [[0, 0, 0.6, 0.16, 1.2], [-0.09, 0.02, -1.4, 0.3, 1.05], [0.09, 0.01, 1.5, 0.34, 1.0], [-0.04, 0.08, -0.7, 0.3, 0.86], [0.05, 0.09, 0.9, 0.28, 0.78], [-0.15, 0, -1.7, 0.34, 0.72], [0.16, -0.02, 1.8, 0.3, 0.7], [-0.02, -0.08, 2.9, 0.2, 1.08], [-0.1, 0.1, -1, 0.3, 0.52], [0.12, 0.1, 1.1, 0.3, 0.48]]],
  b: [0.95, [13, 14, 14, 14, 16], [[0, 0, 1.3, 0.42, 0.95], [-0.07, 0.03, 1.5, 0.4, 0.84], [-0.14, 0, 1.2, 0.36, 0.76], [0.08, 0.02, 1.6, 0.44, 0.78], [-0.2, 0.05, 1.4, 0.3, 0.6], [0.15, 0.05, 1.3, 0.38, 0.6], [-0.03, 0.1, 0.8, 0.3, 0.55], [-0.17, 0.09, -1.2, 0.24, 0.5], [0.05, 0.12, 0.6, 0.24, 0.42]]],
  c: [1.1, [13, 14, 14, 17, 18], [[0, 0, -0.9, 0.18, 1.1], [0.08, 0.02, 1.3, 0.24, 1.0], [-0.09, 0.03, -1.5, 0.28, 0.92], [0.02, 0.08, 0.5, 0.22, 0.8], [0.15, 0.05, 1.5, 0.3, 0.7], [-0.15, 0.07, -1.3, 0.3, 0.62]]],
};
function grass(kind, S, { far = false } = {}) {
  const [tall, r, blades] = GRASS[kind], mat = (i, h) => high(r, h, 0.9, [0.1, -0.16, 0, -0.08][i % 4] - 0.05);   // each blade a little lighter or darker than the next
  if (far) { blades.slice(0, 7).forEach(([x, z, way, out, h], i) => strand(S, reed(x * 1.2, z, way, out, h), 0.085, mat(i, h), { step: 0.12 })); return; }
  blades.forEach(([x, z, way, out, h], i) => strand(S, reed(x * 1.3, z, way, out, h), 0.052, mat(i, h), { step: 0.05, tip: 0.7 }));
  if (kind === 'c') for (const [x, z, way, out, h] of blades.slice(0, 4)) { const [a, b] = reed(x * 1.3, z, way, out, h).slice(-2); S.ball(b, [0.045, 0.085, 0.045], { r: [17, 18, 49], fl: BARE }, { res: 0.055, ax: [[1, 0, 0], [(b[0] - a[0]) * 2, 0.8, (b[2] - a[2]) * 2], [0, 0, 1]].map((v) => { const l = hypot(...v); return v.map((n) => n / l); }) }); }   // ears
}
const GREEN = { r: [13, 14, 14, 16, 16], g: LIT }, STALK = { r: [13, 14, 14, 16], g: LIT };
// a cup with six broad petals on a bent stalk, turned to the south: 1.7 m
function flower_cup(S, { far = false, res = far ? 0.12 : 0.05, tall = 1.7 } = {}) {
  const k = tall / 1.7, top = [0.07 * k, tall - 0.12, 0.1 * k];
  strand(S, [[0, 0, 0], [0.03, 0.45, 0], [0.01, 0.9, 0.01], [0.02, 1.3, 0.04], [0.05, 1.5, 0.07]].map((p) => p.map((v) => v * k)).concat([top]), 0.065, STALK, { step: far ? 0.16 : 0.06 });
  for (const [y, way, long, wide] of far ? [[0.1, 1.4, 0.6, 0.12], [0.1, -1.4, 0.6, 0.12]] : [[0.05, 1.2, 0.62, 0.11], [0.08, -1.3, 0.66, 0.12], [0.1, 0.1, 0.5, 0.1], [0.5, 2.0, 0.42, 0.08], [0.72, -1.7, 0.4, 0.075]]) leaf(S, [0, y * k, 0], way, 1.0, long * k, wide, { ...GREEN, b: 0.05 }, { res: res * 1.15, bend: 1.5 });
  S.bake();
  for (let i = 0; i < 7; i++) { const way = (i / 7) * TAU + 0.45, up = 0.42 - 0.5 * cos(way); leaf(S, top, way, up + 0.35, 0.34, 0.1, { r: [41, 42, 43, 49, 49], g: LIT, fl: undefined, b: i % 2 ? 0.05 : -0.12, mod: (x, y, z) => (hypot(x - top[0], y - top[1], z - top[2]) - 0.2) * 2.4 }, { res: res * 0.95, bend: 0.7, shape: PETAL }); }
  S.ball([top[0], top[1] + 0.08, top[2] + 0.05], [0.07, 0.06, 0.07], { r: [51, 52, 52], g: LIT }, { res: res * 0.9 });
}
// an arched stalk with four bells that hang down, and something pale in them that shines at night: 2.1 m
function flower_bells(S, { far = false, res = far ? 0.11 : 0.05, tall = 2.1 } = {}) {
  const k = tall / 2.1, line = [[-0.12, 0, 0], [-0.14, 0.6, 0], [-0.1, 1.2, 0.02], [-0.02, 1.7, 0.04], [0.14, 2.0, 0.06], [0.36, 2.08, 0.08], [0.58, 1.98, 0.1], [0.7, 1.8, 0.11]].map((p) => p.map((v) => v * k));
  strand(S, line, 0.062, STALK, { step: far ? 0.16 : 0.06 });
  for (const [y, way, long, wide] of far ? [[0.1, 1.5, 0.7, 0.13], [0.1, -1.5, 0.7, 0.13]] : [[0.05, 1.5, 0.75, 0.12], [0.05, -1.2, 0.7, 0.12], [0.08, 0.3, 0.55, 0.1], [0.45, -1.8, 0.45, 0.08]]) leaf(S, [-0.12 * k, y * k, 0], way, 1.15, long * k, wide, { ...GREEN, b: 0.02 }, { res: res * 1.15, bend: 1.6 });
  S.bake();
  for (const [x, y, z, r] of [[0.7, 1.78, 0.12, 0.105], [0.42, 1.98, 0.13, 0.1], [0.14, 1.88, 0.13, 0.09], [-0.09, 1.5, 0.12, 0.08]]) {
    const h = r * 2.1, p = [x * k, y * k - h, z * k]; S.ball([p[0], p[1] - r * 0.4, p[2] + r * 0.2], [r * 0.5, r * 0.62, r * 0.5], SHINE, { res: res * 0.8 });
    S.lathe(p, h, (t) => r * (t < 0.18 ? 1.25 - t * 1.6 : 0.98 - 0.75 * ((t - 0.18) / 0.82) ** 2), { r: [50, 51, 52, 53, 53], g: LIT, mod: (a, b) => (p[1] + h * 0.35 - b) * 2.2 }, { res });
  }
}
function fern(S, { far = false, res = far ? 0.12 : 0.052 } = {}) {   // fronds cut into leaflets, out to all sides
  const many = far ? 5 : 9; for (let i = 0; i < many; i++) { const way = (i / many) * TAU + chance(i, 5) * 0.4, k = 0.85 + chance(i, 6) * 0.3; leaf(S, [sin(way) * 0.03, 0.02, cos(way) * 0.03], way, 1.4 - (i % 2) * 0.35, 0.86 * k, 0.15, { ...GREEN, b: [0.08, -0.1, 0][i % 3], mod: (x, y, z) => (hypot(x, z) - 0.32) * 0.8 + (sin((hypot(x, z) + (hypot(x, z) < 0.36 ? y : 0.9 - y)) * 34) > 0 ? 0.08 : -0.26) }, { res, bend: 1.9, notch: far ? 0 : 6 }); }
  if (!far) strand(S, [[0.02, 0.02, 0.04], [0.05, 0.3, 0.07], [0.09, 0.48, 0.09], [0.16, 0.52, 0.1], [0.18, 0.45, 0.11], [0.13, 0.43, 0.11]], 0.06, { r: [16], g: LIT }, { step: 0.045 });   // a young one, still rolled up
}
// a slim palm. The old rings around its trunk are what one climbs on. Under the crown a stem has been cut, long ago, and a drop still hangs there
const LEAN = (y) => [0.34 * (y / 4.6) ** 2, y, 0.1 * sin((y / 4.6) * PI)], RING = 0.3;
function palm(S, { far = false, res = far ? 0.13 : 0.055 } = {}) {
  const ring = (y) => y / RING - Math.floor(y / RING), top = LEAN(4.6), N = 24;
  S.tube(Array.from({ length: N }, (_, i) => LEAN(-0.1 + (4.7 * i) / (N - 1))), (t) => 0.098 - 0.03 * t + 0.07 * (1 - rise(0, 0.08, t)) , 0, { r: [19, 20, 62, 21, 63], g: LIT, mod: (x, y) => (ring(y) < 0.24 ? -0.42 : (ring(y) - 0.6) * 0.3) }, { res });
  S.ball([top[0], top[1] + 0.02, top[2]], [0.125, 0.19, 0.125], { r: [19, 20, 14], g: LIT }, { res }); S.bake();
  const many = far ? 7 : 10; for (let i = 0; i < many; i++) { const way = 0.68 + ((i + 0.5) / many) * TAU + (chance(i, 8) - 0.5) * 0.12, k = 0.88 + chance(i, 9) * 0.24; leaf(S, [top[0], top[1] + 0.1, top[2]], way, i % 2 ? 0.95 : 0.55, 1.55 * k, 0.15, { ...GREEN, r: [13, 14, 14, 15, 16], fl: undefined, b: i % 2 ? 0.08 : -0.06, mod: (x, y, z) => (y - top[1]) * 0.35 + (sin(hypot(x - top[0], z - top[2]) * 34) > 0.3 ? 0.08 : -0.08) }, { res: res * 1.12, bend: i % 2 ? 2.1 : 1.8, notch: far ? 0 : 8 }); }
  if (far) return;
  strand(S, arch([top[0] + 0.1, 4.52, top[2] + 0.08], [top[0] + 0.42, 4.02, top[2] + 0.4], 0.12), 0.06, { r: [16, 16, 18], g: LIT, fl: undefined }, { step: 0.05 }); S.ball([top[0] + 0.42, 3.95, top[2] + 0.41], [0.05, 0.065, 0.05], { r: [24, 25], em: true }, { res: 0.045 });
  for (const [x, y, z] of [[0.05, 4.34, 0.17], [0.16, 4.27, 0.12], [-0.05, 4.24, 0.17], [0.08, 4.17, 0.17]]) S.ball([top[0] + x, y, top[2] + z], 0.07, { r: [54, 55, 56], g: LIT }, { res: 0.055 });
}
// soft thorns that creep along the ground: the vine of the caves, whose thorns are drooping stalks with a round bud, and here most are in bloom
function creeper(S, { far = false, res = far ? 0.12 : 0.05 } = {}) {
  const lines = [[[-0.75, 0, 0.1], [-0.5, 0.26, 0.14], [-0.2, 0.3, 0.05], [0.05, 0.08, -0.02], [0.3, 0.2, 0.02], [0.55, 0.32, 0.1], [0.78, 0.02, 0.16]], [[-0.3, 0, -0.2], [-0.1, 0.32, -0.18], [0.2, 0.42, -0.14], [0.45, 0.2, -0.2], [0.6, 0, -0.24]]], P = (l, i) => l[max(0, min(l.length - 1, i))];
  lines.forEach((l, q) => {
    const pts = []; for (let i = 0; i < l.length - 1; i++) for (let k = 0; k < 5; k++) { const t = k / 5; pts.push([0, 1, 2].map((n) => { const [a, b, c, d] = [P(l, i - 1)[n], P(l, i)[n], P(l, i + 1)[n], P(l, i + 2)[n]]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3); })); } pts.push(l[l.length - 1]);
    if (far) strand(S, pts, 0.11, { r: [44, 62, 63], g: LIT }, { step: 0.13 }); else S.tube(pts, 0.036, 0.026, { r: [44, 62, 62, 63], g: LIT, fl: BARE }, { res: res * 1.1 });
    pts.forEach((p, i) => {
      if (i % (far ? 6 : 3) !== 1) return; const s = chance(i, q + 5) < 0.5 ? 1 : -1, end = [p[0] + s * 0.1, p[1] + 0.06 + chance(i, q) * 0.14, p[2] + 0.1], open = chance(i, q + 3) < 0.6;
      if (far) { S.ball(end, 0.07, { r: open ? [49] : [16], fl: BARE }, { res: 0.12 }); return; }
      strand(S, arch(p, end, 0.09, 6), 0.042, { r: [16], g: LIT }, { step: 0.05 });
      if (open) for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + i; S.ball([end[0] + cos(a) * 0.045, end[1] - 0.02 + sin(a) * 0.03, end[2] + 0.02 - sin(a) * 0.03], [0.03, 0.027, 0.027], { r: [48, 49, 49], g: LIT, fl: BARE }, { res: 0.05 }); }
      S.ball([end[0], end[1] - (open ? 0.005 : 0.03), end[2] + (open ? 0.035 : 0)], open ? 0.028 : 0.052, open ? { r: [52, 53], fl: BARE } : { r: [14, 14, 16, 16], g: LIT, fl: BARE }, { res: open ? 0.035 : 0.045 });
    });
  });
}

// ---- small ones, for the garden and the patch ----
const bloom = (S, [x, y, z], r, petal, heart, res) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + x * 9; S.ball([x + sin(a) * r * 0.62, y - cos(a) * r * 0.25, z + cos(a) * r * 0.55], [r * 0.46, r * 0.28, r * 0.46], { r: petal, g: LIT, fl: BARE }, { res }); } S.ball([x, y + r * 0.2, z + r * 0.1], r * 0.32, { r: heart, fl: BARE }, { res }); };
const PALE = [[48, 49, 49], [18]], PLUM = [[52, 53, 53], [49]], PEACH = [[42, 43, 43], [17]];
const cushion = (S, [x, y, z], r, [petal, heart], res) => { S.ball([x, y + r * 0.2, z], [r, r * 0.6, r * 0.9], { r: [13, 14, 14], g: LIT, fl: BARE }, { res: res * 1.3, bump: [r * 0.16, 14] }); for (const [a, k] of [[0.3, 0.5], [2.3, 0.55], [4.2, 0.6]]) bloom(S, [x + sin(a) * r * k, y + r * 0.85, z + cos(a) * r * k], r * 0.42, petal, heart, res); };
const shoots = (S, [x, y, z], tall, res, n = 5) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + x * 5, h = tall * (0.7 + chance(i, x) * 0.3); strand(S, [0, 0.4, 0.75, 1].map((t) => [x + sin(a) * h * 0.32 * t * t, y + h * t, z + cos(a) * h * 0.32 * t * t]), 0.045, { r: [13, 14, 14, 16], g: LIT, mod: (p, q) => ((q - y) / tall - 0.5) * 0.9 }, { step: max(0.045, res) }); } };
const sprig = (S, [x, y, z], long, res, turn = 0) => { for (let i = 0; i < 5; i++) leaf(S, [x, y, z], i * (TAU / 5) + turn, 0.9, long, long * 0.24, { ...GREEN, b: 0.04 }, { res, bend: 1.5 }); };

// ---- the wild garden: everything stands along one curve, and in the middle of it Thatch has room. A thread lies at the end of the curve,
// rolled up, and the further one follows it, the more it's a vine ----
const SPOTS = { thatch: { at: [0.25, 0.06, 0.35], turn: 0 }, seed: [1.15, 0.05, 1.05], thread: [-1.2, 0.09, 0.78] };
const CURVE = (() => {   // from the right in front, around the back, to the left, and there it rolls up
  const out = []; for (let i = 0; i <= 40; i++) { const a = 1.95 - (i / 40) * 3.65; out.push([0.12 + sin(a) * 1.52, -0.02 - cos(a) * 1.08]); }
  const [x, z] = out[out.length - 1]; let px = x, pz = z, way = PI * 0.5 + 0.1, r = 0.5; for (let i = 0; i < 62; i++) { r = 0.5 * (1 - i / 62) + 0.075; const s = 0.055; px += cos(way) * s; pz += sin(way) * s; way -= s / r; out.push([px, pz]); } return out;
})();
const mound = (x, z) => { const e = 1 - hypot(x / (2.0 + 0.1 * sin(Math.atan2(z, x) * 5)), z / (1.5 + 0.08 * sin(Math.atan2(z, x) * 7 + 1))); return e < 0 ? -0.03 : 0.07 * rise(0, 0.25, e) + 0.012 * sin(x * 6) * sin(z * 7); };
function wild(S, { res = 0.045 } = {}) {
  res = min(res, 0.13);
  const far = res > 0.1, r = max(res, 0.04), on = ([x, z], up = 0) => [x, mound(x, z) + up, z];
  S.terrain({ r: [13, 13, 14, 14, 14], g: LIT, fl: BARE, mod: (x, y, z) => 0.12 * sin(x * 4 + z * 3) * sin(z * 5 - x) + (chance(Math.round(x * 9), Math.round(z * 9)) - 0.5) * 0.22 }, { h: mound, x0: -2.2, x1: 2.2, z0: -1.65, z1: 1.65, res: res * 1.5, keep: (x, z) => mound(x, z) > 0.004 }); S.bake();
  // the vine and the thread: green on the right, pale where it rolls up
  const line = CURVE.map((p, i) => on(p, 0.045 + (i < 60 ? 0.05 * abs(sin(i * 0.33)) : 0))), n = line.length - 1, turnsTo = 62;
  S.tube(line.slice(0, turnsTo), (t) => 0.05 - 0.012 * t, 0, { r: [13, 14, 16, 16], g: LIT, fl: BARE }, { res }); S.tube(line.slice(turnsTo - 8), (t) => 0.034 - 0.006 * t, 0, { r: [48, 49, 49], g: LIT }, { res: res * 0.8 }); S.bake();
  if (!far) strand(S, Array.from({ length: 90 }, (_, i) => { const u = 26 + (i / 89) * 29, k = Math.floor(u), p = line[k], q = line[k + 1], a = i * 0.7, l = hypot(q[0] - p[0], q[2] - p[2]); return [p[0] + (q[0] - p[0]) * (u - k) - ((q[2] - p[2]) / l) * cos(a) * 0.066, p[1] + sin(a) * 0.066, p[2] + (q[2] - p[2]) * (u - k) + ((q[0] - p[0]) / l) * cos(a) * 0.066]; }), 0.045, { r: [48, 49], g: LIT }, { step: 0.035 });   // before that it's wound around the vine
  for (let i = 2; i < turnsTo; i += far ? 6 : 3) { const p = line[i], q = line[i + 1], way = Math.atan2(q[0] - p[0], q[2] - p[2]) + (i % 2 ? 0.9 : -0.9); leaf(S, p, way, 0.7, 0.2, 0.06, { ...GREEN, r: [13, 14, 14, 16], b: i % 2 ? 0.05 : -0.1 }, { res, bend: 1 }); }
  if (!far) for (const [i, c] of [[5, PALE], [14, PEACH], [24, PALE], [33, PLUM], [42, PALE]]) bloom(S, [line[i][0], line[i][1] + 0.07, line[i][2] + 0.03], 0.085, ...c, res);
  // along the outside of it: high ones at the back, low ones in front
  S.bake(); const at = (x, z, f) => { const y = mound(x, z), T = new Proxy(S, { get: (s, k) => (k === 'ball' ? (c, ...m) => s.ball([c[0] + x, c[1] + y, c[2] + z], ...shift(m, x, y, z, 1)) : k === 'solid' ? (c, ...m) => s.solid([c[0] + x, c[1] + y, c[2] + z], ...shift(m, x, y, z, 3)) : k === 'lathe' ? (c, ...m) => s.lathe([c[0] + x, c[1] + y, c[2] + z], ...shift(m, x, y, z, 2)) : typeof s[k] === 'function' ? s[k].bind(s) : s[k]) }); f(T); S.bake(); };
  at(-0.95, -1.2, (T) => flower_bells(T, { res, tall: 1.75 })); at(0.95, -1.15, (T) => flower_cup(T, { res, tall: 1.5 })); at(1.5, -0.75, (T) => flower_cup(T, { res, tall: 1.05 }));
  for (const [x, z] of [[0.1, -1.45]]) at(x, z, (T) => fern(T, { res: res * 1.15 }));
  for (const [x, z, k] of [[-0.45, -1.36, 'a'], [0.5, -1.38, 'c'], [1.75, -0.2, 'c'], [-1.4, -0.9, 'b']]) at(x, z, (T) => grass(k, T, { far }));
  for (const [x, z, c, k] of [[1.62, 0.35, PLUM, 0.2], [1.72, 0.72, PALE, 0.16], [-1.8, -0.25, PEACH, 0.19], [-1.82, 0.35, PALE, 0.15], [-1.62, 1.0, PLUM, 0.15], [-0.62, 1.22, PALE, 0.14]]) cushion(S, on([x, z]), k, c, res);
  if (!far) { shoots(S, on([1.35, 0.8]), 0.32, res); shoots(S, on([-0.95, 1.3]), 0.26, res); }
  for (const [x, z, k] of [[0.55, 1.36, 0.12], [0.82, 1.3, 0.08], [-1.95, 0.7, 0.1], [1.95, 0.1, 0.09]]) S.ball([x, k * 0.3, z], [k, k * 0.65, k * 0.85], { r: [5, 6, 7], g: LIT }, { res, bump: [k * 0.14, 9] });
}
// what's made at 0, 0, 0 stands somewhere else then: its shading has to come along
function shift(m, x, y, z, i) { const mat = m[i]; if (mat?.mod) { m = [...m]; m[i] = { ...mat, mod: (a, b, c, ...more) => mat.mod(a - x, b - y, c - z, ...more) }; } return m; }

// ---- the seed: a fat golden drop with a line that rolls up on it, and the first green at its tip. Twice as big as a real one ----
function seed(S, { res = 0.011 } = {}) {
  const ax = [[0.9, -0.43, 0], [0.43, 0.9, 0], [0, 0, 1]];
  S.ball([0, 0.075, 0], [0.078, 0.075, 0.072], { r: [21, 17, 18, 18], g: LIT }, { res }); S.lathe([0.024, 0.105, 0], 0.085, (t) => 0.056 * (1 - t) ** 0.8 + 0.008, { r: [21, 17, 18], g: LIT }, { res, ax }); S.bake();
  S.tube(Array.from({ length: 20 }, (_, i) => { const a = i * 0.36, r = 0.046 - i * 0.0019, x = -0.006 + cos(a) * r, y = 0.078 + sin(a) * r; return [x, y, 0.072 * Math.sqrt(max(0.05, 1 - (x / 0.078) ** 2 - ((y - 0.075) / 0.075) ** 2))]; }), 0.008, 0.008, { r: [19, 20], g: LIT }, { res: res * 0.7 });
  S.tube([[0.058, 0.175, 0], [0.07, 0.2, 0], [0.09, 0.212, 0.004], [0.106, 0.2, 0.008]], 0.012, 0.012, { r: [15, 16], g: LIT }, { res: res * 0.8 });
}

// ---- the patch by Thatch's door. grown: 0 just made, 1 the first green, 2 everything out ----
const BED = [0.74, 0.44], ROW = Array.from({ length: 7 }, (_, i) => { const a = (i / 6 - 0.5) * 2.1; return [sin(a) * 0.62, 0.3 - cos(a) * 0.5]; });   // it's planted along a curve, too
function patch(S, { res = 0.026, grown = 0 } = {}) {
  res = min(res, 0.08);
  const inside = (x, z) => 1 - Math.pow(Math.pow(abs(x) / BED[0], 3.2) + Math.pow(abs(z) / BED[1], 3.2), 1 / 3.2), hill = (x, z) => max(0, ...ROW.map(([a, b]) => 1 - hypot(x - a, z - b) / 0.085)), earth = (x, z) => 0.01 + 0.065 * rise(0, 0.12, inside(x, z)) + 0.03 * Math.sqrt(hill(x, z));
  S.terrain({ r: [19, 20, 20, 21], g: LIT, fl: BARE, mod: (x, y, z) => (hill(x, z) > 0 ? 0.22 : sin(hypot(x, z - 0.95) * 46) * 0.2) + (chance(Math.round(x * 22), Math.round(z * 22)) - 0.5) * 0.16 }, { h: earth, x0: -0.76, x1: 0.76, z0: -0.46, z1: 0.46, res: res * 1.5, keep: (x, z) => inside(x, z) > -0.02 });
  const many = 24; for (let i = 0; i < many; i++) { const a = (i / many) * TAU, c = cos(a), s = sin(a), k = 1 / Math.pow(Math.pow(abs(c) / BED[0], 3.2) + Math.pow(abs(s) / BED[1], 3.2), 1 / 3.2), big = 0.062 + chance(i, 21) * 0.03, moss = chance(i, 22) > 0.72; S.ball([c * k, 0.028, s * k], [big * 1.15, big * (moss ? 0.75 : 0.85), big * 0.85], moss ? { r: [13, 14, 15], g: LIT, fl: BARE } : { r: [5, 6, 7, 8], g: LIT, fl: BARE }, { res, bump: [big * 0.12, 12] }); }
  S.bake(); const on = ([x, z]) => [x, earth(x, z), z], fine = max(res, 0.03);
  if (!grown) { S.tube([[-0.02, 0.03, -0.24], [0.01, 0.2, -0.24], [0.0, 0.34, -0.235]], 0.02, 0.016, { r: [20, 21, 63], g: LIT }, { res: fine * 0.8 }); S.ball([0.005, 0.27, -0.235], [0.036, 0.026, 0.034], { r: [48, 49], g: LIT }, { res: fine * 0.8 }); }   // a stick with a bit of thread around it says where something will come up
  if (grown === 1) ROW.forEach((p, i) => (i === 3 ? strand(S, [[0, 0.09, -0.2], [0.005, 0.2, -0.2], [0.03, 0.27, -0.19], [0.07, 0.27, -0.18], [0.075, 0.23, -0.18]], 0.045, { r: [16], g: LIT }, { step: 0.03 }) : sprig(S, on(p), 0.085, fine * 0.8, i)));
  if (grown >= 2) {
    ROW.forEach((p, i) => { if (i === 3) return; const q = on(p); if (i % 3 === 0) cushion(S, q, 0.12, i ? PLUM : PEACH, fine); else if (i % 3 === 1) shoots(S, q, 0.34, fine, 6); else sprig(S, q, 0.24, fine, i); });
    cushion(S, on([0.02, 0.2]), 0.1, PALE, fine); cushion(S, on([-0.34, 0.26]), 0.075, PLUM, fine); cushion(S, on([0.36, 0.25]), 0.08, PALE, fine);
    S.bake(); const T = [0, 0.05, -0.2]; strand(S, [T, [0.02, 0.35, -0.2], [0.0, 0.62, -0.19], [0.02, 0.78, -0.16]], 0.06, STALK, { step: 0.045 }); for (const [y, way] of [[0.12, 1.3], [0.12, -1.3], [0.36, 1.9]]) leaf(S, [0, y, -0.2], way, 0.9, 0.3, 0.06, GREEN, { res: fine * 1.2, bend: 1.4 }); S.bake();
    for (let i = 0; i < 6; i++) { const way = (i / 6) * TAU + 0.5; leaf(S, [0.02, 0.78, -0.15], way, 0.77 - 0.5 * cos(way), 0.18, 0.062, { r: [41, 42, 43, 49, 49], g: LIT, fl: undefined, b: i % 2 ? 0.05 : -0.1, mod: (x, y, z) => (hypot(x - 0.02, y - 0.78, z + 0.15) - 0.1) * 3 }, { res: fine * 0.9, bend: 0.7, shape: PETAL }); } S.ball([0.02, 0.825, -0.12], 0.038, { r: [51, 52, 52], g: LIT }, { res: fine * 0.9 });
  }
}

const made = (name, sculpt, more) => ({ name, sheet: SHEET, sculpt, ...more });
module.exports = {
  ...Object.fromEntries(WIDE.map((_, i) => [`scratched_${i}`, made(`A scratched stone, ${i + 1} of ${WIDE.length}`, scratched(i), { ground: 'earth', BELONGS: BELONGS[i] })])),
  rubble_open: made('The rubble, settled aside', settled, { ground: 'earth', beside: [0, 0, 1.5], FREE }),
  grass_tall_a: made('Tall grass, a fan', (S, o) => grass('a', S, o)), grass_tall_b: made('Tall grass, leaning', (S, o) => grass('b', S, o)), grass_tall_c: made('Tall grass, with ears', (S, o) => grass('c', S, o)),
  flower_cup: made('A cup, higher than a door', flower_cup), flower_bells: made('Bells, higher than a door', flower_bells), fern: made('Fern', fern), palm: made('A slim palm', palm), thorns_creeping: made('Soft thorns in bloom, on the ground', creeper),
  thatch_garden: made("Thatch's wild garden", wild, { beside: [0.25, 0, 0.35], SPOTS }), seed: made('The seed', seed), garden_patch: made("The patch by Thatch's door", patch),
};
for (const [k, value] of Object.entries({ BELONGS, THREAD })) Object.defineProperty(module.exports, k, { enumerable: false, value });   // for the page: where each stone lies, and the line for the thread
