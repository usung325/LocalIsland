// Way 7, the wasteland edge: the heap that closes it, eight stones around a middle that open like a flower, the stone Bram kept, which goes
// into the middle, and what's on the bare land and along the road down. All of it is Claude's, in the look of the town. Metres, Y up.
// The whole name winds over the heap. It's laid on it from where the town's camera looks, so it's only whole from there, and the heap must
// not be turned. At the edge the way goes through it along x, from the town in the west to the open land in the east.
const W = require('../palette.cjs'), { RAMP, LIT, LAMP } = W, { KIT } = require('./writing.cjs'), { crust, paved, chance, wave, clamp, ease, mix } = require('./way6.cjs').KIT;
const SHEET = 'nameless-town-storyline-v6.md', { sin, cos, abs, max, min, hypot, floor, sqrt, PI } = Math, TAU = PI * 2, RAD = PI / 180;
const STONE = { r: RAMP.stone.slice(0, 4), g: LIT }, OLD = { r: RAMP.shell, g: LIT }, WOOD = { r: [19, 20, 21, 21], g: LIT };
const soft = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * k * 0.25; };   // the larger of the two, with a round edge between them

// ---- the heap's own shape: highest a little behind the middle, and flatter to the south, where one looks at it from ----
const TOP = 2.6, PEAK = -0.45, WIDE = 4.7, NORTH = -3.7, SOUTH = 4.3, HEART = [0, 1.0], ROUND = 0.92, POW = 1.55;   // HEART: the middle of the flower, x and z. ROUND: how big its middle is
const body = (x, y, z) => {   // 1 on its surface, less inside
  const c = (NORTH + SOUTH) / 2, h = (SOUTH - NORTH) / 2, dz = z - PEAK, p = PEAK - c, a = (x / WIDE) ** 2 + (dz / h) ** 2, b = (p * dz) / h ** 2, k = (p / h) ** 2 - 1, far = a < 1e-9 ? 0 : a / (-b + sqrt(b * b - a * k));
  return Math.pow(Math.pow(far, POW) + Math.pow(max(y, 0) / TOP, POW), 1 / POW);
};
const EDGES = [6, 40, 76, 142, 186, 214, 242, 312, 366], TUNNEL = { wide: 0.44, high: 0.78, at: [142, 40] };   // where one stone ends and the next begins, in degrees from +x to +z. TUNNEL: the gap that Brim slips through, in at the one side of the front and out at the other
const mids = EDGES.slice(1).map((b, i) => (b + EDGES[i]) / 2), dir = (deg) => [cos(deg * RAD), sin(deg * RAD)];
const FOOT = mids.map((m) => { const [a, b] = dir(m); let far = 0.5; while (body(HEART[0] + a * far, 0, HEART[1] + b * far) < 0.86) far += 0.02; return [HEART[0] + a * far, 0.2, HEART[1] + b * far]; });   // what each one turns on
const uneven = (x, y, z, i) => 0.075 * sin(x * 1.9 + i * 2.1 + y) * sin(z * 2.1 - i + y * 1.6) + 0.035 * sin(x * 4.3 - z * 3.1 + i) + 0.02 * sin(y * 7 + x * 3 + i * 1.3);
const KNOCKED = mids.map((m, i) => [0, 1, 2].map((n) => { const [a, b] = dir(m + (chance(i, 70 + n) - 0.5) * 80), up = 0.5 + chance(i, 73 + n) * 0.7, l = hypot(1, up), at = [1.7 + chance(i, 76 + n) * 1.5]; const x = HEART[0] + a * at[0], z = HEART[1] + b * at[0]; let y = 3; while (y > 0.2 && body(x, y, z) > 1) y -= 0.02; return { n: [a / l, up / l, b / l], d: (a * x + up * y + b * z) / l - 0.0 - 0.09 * chance(i, 79 + n) }; }));   // corners that are knocked off
const stoneSd = (i) => { const [a, b] = [EDGES[i], EDGES[i + 1]].map(dir), grown = 1 + (chance(i, 81) - 0.4) * 0.07; return (x, y, z) => {
  const X = x - HEART[0], Z = z - HEART[1], F = body(x, y, z) / grown, far = hypot(x, y, z - PEAK), out = far * (1 - 1 / max(F, 0.05)) * 0.8, sides = max(a[1] * X - a[0] * Z, -b[1] * X + b[0] * Z) + 0.045;
  let d = max(out, min(max(...KNOCKED[i].map(({ n, d: e }) => n[0] * x + n[1] * y + n[2] * z - e)), (F - 0.82) * far / max(F, 0.05))); d = soft(d + uneven(x, y, z, i), soft(sides, ROUND + 0.05 - hypot(X, Z), 0.2), 0.36);
  d = soft(d, (0.66 - F) * min(far / max(F, 0.05), 3), 0.25); d = max(d, -y - 0.12);
  for (const g of TUNNEL.at) { const [p, q] = dir(g), on = X * p + Z * q, off = abs(X * q - Z * p); if (on > 0) d = max(d, 0.42 - hypot(max(off - 0.02, 0) * (0.42 / TUNNEL.wide), max(y - TUNNEL.high + 0.42, 0))); }
  return d;
}; };
const STONES = mids.map((_, i) => stoneSd(i));

// ---- Bram's stone. Its face leans back like the town's word stones. It stands at 0, 0, 0 by itself, and at CENTRE in the heap ----
const LEAN = 0.78, LC = cos(LEAN), LS = sin(LEAN), HX = 0.35, HZ = 0.31, FLAT = 0.1, UP = HZ * LS + 0.06, FACE = [0, 1.5, 1.0], CENTRE = [FACE[0], FACE[1] - UP, FACE[2]];
const leaning = (x, y, z) => [x, y * LC + z * LS, -y * LS + z * LC];   // from the middle of the stone: right, out of its face, down its face
const kept = (x, y, z, more = 0) => { const [a, h, b] = leaning(x, y, z), t = Math.atan2(a, b), rim = Math.pow(Math.pow(abs(a) / HX, 2.7) + Math.pow(abs(b) / HZ, 2.7), 1 / 2.7) * (1 - 0.035 * sin(t * 5 + 0.6) - 0.02 * sin(t * 8)); return soft((rim - 1) * 0.3 - more, abs(h) - FLAT - more, 0.06); };
const middleSd = (x, y, z) => { const X = x - HEART[0], Z = z - HEART[1], h = leaning(x - FACE[0], y - FACE[1], z - FACE[2])[1]; return max(soft(soft(hypot(X, Z) - ROUND + 0.02 + uneven(x * 1.6, y, z * 1.6, 9), h - 0.03 + uneven(x * 2, y * 2, z * 2, 5) * 0.5, 0.3), y - 2.15, 0.3), -kept(x - FACE[0], y - FACE[1], z - FACE[2], 0.045), -y - 0.12); };

// ---- the name: it comes in from the left, once around and a bit more, a little smaller on the way, and its last letter is on Bram's stone ----
const BIG = 0.62, SMALL = 0.48, R0 = 2.5, R1 = 1.2, SPACE = 0.55, FROM = KIT.WORDS.reduce((all, { key }) => [...all, all[all.length - 1] + KIT.lay(key).w + SPACE], [0]), LAST = KIT.lay('agacchati').w - 1.32, END = FROM[5] + LAST + 0.66;
const long = (x) => BIG * x - ((BIG - SMALL) * x * x) / (2 * END), TURNS = (2 * long(END)) / (R0 + R1), PITCH = 0.55, SEEN = [0, cos(PITCH), -sin(PITCH)], INTO = [0, -sin(PITCH), -cos(PITCH)];
const EYE_AT = FACE[1] * SEEN[1] + FACE[2] * SEEN[2], CURL = EYE_AT - R1 + SMALL * 0.5;   // how high in the picture Bram's stone is, and the middle of the curve
const spot = (x, y) => { const s = long(x), k = (R0 - R1) / (2 * TURNS), a = (R0 - sqrt(max(0, R0 * R0 - 4 * k * s))) / (2 * k), r = R0 - 2 * k * a - y * mix(BIG, SMALL, x / END); return [r * sin(a - TURNS), CURL + r * cos(a - TURNS)]; };
const MARK = { r: [3, 3, 4], fl: { nd: true } }, CUT = { r: [3, 4, 4] }, SHINE = { r: [2], em: true };
let written;   // [{ stone: 0 to 7, or 8 for the middle, p: points on it, at: how far along the name, 0 to 1 }]
function lines() {
  if (written) return written; written = [];
  const hit = ([u, v]) => { const from = [0, 1, 2].map((i) => (i ? 0 : u) + SEEN[i] * v - INTO[i] * 9); for (let t = 0; t < 16;) { const p = from.map((q, i) => q + INTO[i] * t); let d = 1e9, who = -1; [...STONES, middleSd].forEach((f, i) => { const e = f(...p); if (e < d) { d = e; who = i; } }); if (d < 0.006) return who < 8 && body(...p) < 0.82 ? null : { who, p }; if (p[1] < -0.2) return null; t += max(0.004, d * 0.6); } return null; };
  KIT.WORDS.forEach(({ key }, w) => { for (const s of KIT.drawn(key).all) {
    const raw = s.dot ? [s.dot] : s.p; if (w === 5 && raw.reduce((n, p) => n + p[0], 0) / raw.length > LAST) continue;
    const p = s.dot || raw.length > 2 ? raw : Array.from({ length: 14 }, (_, i) => [0, 1].map((k) => mix(raw[0][k], raw[1][k], i / 13))), at = (w + s.from) / 6; let run = null;
    for (const q of p) { const h = hit(spot(FROM[w] + q[0], q[1])), near = run && h && h.who === run.stone && hypot(...h.p.map((v, i) => v - run.p[run.p.length - 1][i])) < 0.2; if (h && !near) written.push(run = { stone: h.who, p: [], at, dot: !!s.dot }); if (h) run.p.push(h.p); else run = null; }
  } });
  return written;
}
// how far each opens, in degrees, and how far it's pushed out. They part along the way, so that one can walk through between them
const TIPS = [104, 90, 96, 100, 34, 36, 32, 38], AWAY = 0.3, PART = 0.95, SINK = [0.1, 0.2, 0.1, 0.1, -0.4, -0.1, -0.05, -0.3];
const turned = (deg, by) => { const [a, b] = dir(deg), t = by * RAD, c = cos(t), s = sin(t), k = 1 - c, x = b, z = -a; return [[c + x * x * k, -z * s, x * z * k], [z * s, c, -x * s], [x * z * k, x * s, c + z * z * k]]; };   // its top goes out, towards deg
const angles = (m) => [Math.atan2(-m[1][2], m[2][2]), Math.asin(clamp(m[0][2], -1, 1)), Math.atan2(-m[0][1], m[0][0])].map((v) => v / RAD);
const openAt = (i, k = 1) => { const [a, b] = dir(mids[i]); return [FOOT[i][0] + a * AWAY * k, FOOT[i][1] + SINK[i] * k, FOOT[i][2] + (b * AWAY + (mids[i] < 180 ? PART : -PART)) * k]; }, turnAt = (i, k = 1) => angles(turned(mids[i], TIPS[i] * k));
// the middle sinks, and lies back until its face is level with the ground, and Bram's stone goes with it. All of it turns around the middle of that face
const LEVEL = 0.1, sunk = (k) => ({ pos: [0, (LEVEL - FACE[1]) * k, 0], rot: [(-LEAN / RAD) * k, 0, 0] }), sinks = ([x, y, z]) => { const h = y - FACE[1], d = z - FACE[2]; return { x, y: LEVEL + h * LC - d * -LS, z: FACE[2] - h * LS + d * LC, turns: sunk(1).rot }; };

const seen = (i) => (x, y, z) => (abs(sin((y * 0.8 + x * 0.35 + z * 0.2) * 2.6 + i * 1.7)) > 0.985 ? -0.22 : 0) + (chance(Math.round(x * 1.7), Math.round(z * 1.7 + y * 2)) - 0.5) * 0.14 + (chance(i, 83) - 0.5) * 0.12;
// one stone. at: where its foot goes, m: how it's turned
function lay(S, i, { res, lit = false, tag, at = [0, 0, 0], m } = {}) {
  const c = [HEART[0] + dir(mids[i])[0] * 2.4, 1.15, HEART[1] + dir(mids[i])[1] * 2.4], foot = FOOT[i], o = { res, ...(tag && { tag }) }, go = (p) => { const q = p.map((v, k) => v - foot[k]); return [0, 1, 2].map((r) => at[r] + (m ? m[r][0] * q[0] + m[r][1] * q[1] + m[r][2] * q[2] : q[r])); };
  const back = (x, y, z) => { const q = [x - at[0], y - at[1], z - at[2]]; return [0, 1, 2].map((r) => foot[r] + (m ? m[0][r] * q[0] + m[1][r] * q[1] + m[2][r] * q[2] : q[r])); }, mod = seen(i);
  crust(S, c, [2.5, 1.7, 2.5], STONES[i], { ...STONE, mod: (x, y, z) => mod(...back(x, y, z)) }, { ...o, ...(m && { ax: [0, 1, 2].map((k) => m.map((row) => row[k])) }) }, go(c));
  write(S, i, { lit, go, res, tag });
}
function write(S, who, { lit, go = (p) => p, res, tag }) { const o = { res: min(res * 0.4, 0.06), ...(tag && { tag }) }, thick = 0.029; for (const l of lines()) if (l.stone === who) { const mat = l.at < Number(lit) ? SHINE : MARK; if (l.p.length === 1) { if (l.dot) S.ball(go(l.p[0]), thick * 1.45, mat, o); } else S.tube(l.p.map(go), thick, thick, mat, o); } }
const LYING = { go: ([x, y, z]) => { const p = sinks([x, y, z]); return [p.x, p.y, p.z]; }, back: (x, y, z) => { const h = y - LEVEL, d = z - FACE[2]; return [x, FACE[1] + h * LC + d * -LS, FACE[2] + h * LS + d * LC]; }, ax: [[1, 0, 0], [0, LC, -LS], [0, LS, LC]] };   // the middle as it lies in the end
function heart(S, { res, lit = false, tag, down = false } = {}) { const c = [HEART[0], 1.0, HEART[1]], mod = (x, y, z) => (kept(x - FACE[0], y - FACE[1], z - FACE[2], 0.045) < 0.03 ? -0.95 : seen(9)(x, y, z) - 0.1); crust(S, c, [1.05, 1.25, 1.05], middleSd, { ...STONE, mod: down ? (x, y, z) => mod(...LYING.back(x, y, z)) : mod }, { res: res * 0.8, ...(tag && { tag }), ...(down && { ax: LYING.ax }) }, down ? LYING.go(c) : c); write(S, 8, { lit, res, tag, ...(down && { go: LYING.go }) }); }
function pebbles(S, { res, tag } = {}) { for (let i = 0; i < 22; i++) { const a = i * 2.4, [x, z] = [cos(a), sin(a)], r = 0.1 + chance(i, 3) * 0.2, far = 0.98 + chance(i, 2) * 0.24 - r * 0.2; if (chance(i, 5) > 0.72) continue; S.ball([x * WIDE * far, r * 0.35, 0.1 + z * 3.8 * far], [r, r * 0.7, r * 0.85], i % 3 ? STONE : { r: RAMP.shell.slice(1), g: LIT }, { res: res * 0.75, bump: [r * 0.16, 6], ...(tag && { tag }) }); } }
const OPEN = mids.map((_, i) => { const [x, y, z] = openAt(i); return { x, y, z, turns: turnAt(i) }; }), CLOSED = FOOT.map(([x, y, z]) => ({ x, y, z, turns: [0, 0, 0] }));
function heap(S, { res = 0.085, lit = false, open = false, stone = false } = {}) {   // stone: with Bram's stone in it. open: the eight as they lie in the end, without the middle
  mids.forEach((_, i) => { lay(S, i, { res, lit, at: open ? openAt(i) : FOOT[i], m: open ? turned(mids[i], TIPS[i]) : undefined }); S.bake(); });
  heart(S, { res, lit, down: open }); pebbles(S, { res }); S.bake(); if (stone) centre(S, { lit, at: CENTRE, ...(open && { down: true }) });
}
// the same, as one piece that opens by itself
function opening(S, { res: fine = 0.014, lit = true } = {}) {
  const res = fine * 6; S.sun = W.SUN; mids.forEach((_, i) => { lay(S, i, { res, lit, at: FOOT[i], tag: `s${i}` }); S.bake(); }); heart(S, { res, lit, tag: 'middle' }); pebbles(S, { res, tag: 'root' }); S.bake(); centre(S, { lit, at: CENTRE, tag: 'middle' }); S.bake();
}
const ORDER = [0.35, 0, 0.1, 0.5, 0.75, 1.0, 0.95, 0.6], opens = (t) => ({ ...Object.fromEntries(ORDER.map((late, i) => {
  const u = clamp((t - 0.3 - late) / 2.4), k = u < 1 ? (u * u * (3 - 2 * u) + u * u * u) / 2 : 1, shiver = t < 0.3 + late ? sin(t * 40 + i) * 0.35 * ease(0, 0.4, t) : 0, at = openAt(i, ease(0, 1, u)), knock = u >= 1 ? sin(min(1, (t - 2.7 - late) / 0.35) * PI) * 1.6 : 0, turn = angles(turned(mids[i], TIPS[i] * k - knock + shiver));
  return [`s${i}`, { pos: at.map((v, q) => v - FOOT[i][q] + (q === 1 ? 0.25 * sin(u * PI) : 0)), rot: turn }];
})), middle: sunk(ease(0.5, 3, t)) });

function centre(S, { res = 0.022, lit = false, at = [0, 0, 0], tag, down = false } = {}) {   // down: as it lies in the middle of the open heap
  const to = down ? LYING.go : (p) => p;
  const c = [at[0], at[1] + UP, at[2]], thick = 0.024, on = (u, v) => { const h = FLAT - thick * 0.45, d = -v; return [c[0] + u, c[1] + h * LC - d * LS, c[2] + h * LS + d * LC]; }, mat = lit ? SHINE : CUT, o = { res: thick * 0.6, ...(tag && { tag }) };
  crust(S, c, [0.42, 0.34, 0.36], (x, y, z) => kept(x - c[0], y - c[1], z - c[2]), { r: RAMP.stone.slice(1), g: LIT, mod: (x, y, z) => 0.05 * sin((x - c[0]) * 9 + (z - c[2]) * 11) + 0.04 * sin((y - c[1]) * 23) }, { res, ...(tag && { tag }), ...(down && { ax: LYING.ax }) }, to(c)); S.bake();
  const key = 'agacchati', w = KIT.lay(key).w, put = (u, v) => on((u - 0.01) * 0.74, (v - EYE_AT - 0.075) * 0.74), face = (x, y) => put(...spot(FROM[5] + x, y));
  for (const s of KIT.drawn(key).all) { const p = s.dot ? [s.dot] : s.p; if (p.reduce((n, q) => n + q[0], 0) / p.length <= LAST) continue; S.tube((p.length > 2 ? p : Array.from({ length: 9 }, (_, i) => [0, 1].map((k) => mix(p[0][k], p[1][k], i / 8)))).map(([x, y]) => to(face(x, y))), thick, thick, mat, o); }
  const [eu, ev] = spot(FROM[5] + w, 0); S.tube(Array.from({ length: 14 }, (_, i) => { const t = i / 13, a = 0.5 + t * 3.6, r = 0.075 * (1 - 0.45 * t); return to(put(eu - 0.036 + r * sin(a), ev - 0.066 + r * cos(a))); }), thick, thick * 0.7, mat, o);   // where the line ends, curled in
}

// ---- for the bare land and the road down ----
const LIGHT = [0.3, 1.3, 0.05];
function lamp(S, { res = 0.024, lit = false } = {}) {   // a stalk that curls over at its tip, and a small shell hanging from it with the light in it
  const [x, y, z] = LIGHT, mod = (a, b) => (((b * 5.2) % 1) < 0.2 ? -0.3 : 0.04);
  if (lit) S.lights.push({ p: [x, y - 0.12, z + 0.12], r: 1.5, s: 1.5 });
  S.lathe([0, -0.1, 0], 1.25, (t) => 0.125 - 0.065 * t + 0.018 * (1 - ((t * 1.25 * 5.2 + 0.48) % 1)), { ...OLD, mod }, { res });
  S.tube(Array.from({ length: 16 }, (_, i) => { const a = PI - (i / 15) * PI * 0.9, r = 0.15; return [0.15 + r * cos(a), 1.13 + 0.42 * r + r * 2.1 * sin(a), z * (i / 15)]; }), 0.062, 0.036, OLD, { res });
  for (const [a, r] of [[0.4, 0.13], [2.5, 0.15], [4.4, 0.12]]) S.ball([sin(a) * 0.15, 0.03, cos(a) * 0.14], [r, r * 0.6, r * 0.85], STONE, { res, bump: [0.015, 9] }); S.bake();
  S.ball([x, y - 0.07, z], [0.125, 0.12, 0.125], lit ? LAMP : { r: [4, 5, 5] }, { res: res * 0.8 });   // the light, and the shell over it
  S.lathe([x, y - 0.02, z], 0.2, (t) => 0.175 * Math.pow(1 - t, 0.7) + 0.02, { r: [5, 6, 7, 8], g: LIT, mod: (a, b, c) => 0.16 * cos(Math.atan2(a - x, c - z) * 8) }, { res: res * 0.8 });
}
function tuft(S, { res = 0.014 } = {}) {   // dry grass, bent the way the wind goes
  for (let i = 0; i < 26; i++) { const a = i * 2.4, far = 0.03 + 0.11 * sqrt((i + 0.5) / 26), x = sin(a) * far, z = cos(a) * far * 0.8, high = 0.22 + chance(i, 91) * 0.26, lean = 0.12 + chance(i, 92) * 0.2; S.tube(Array.from({ length: 7 }, (_, k) => { const t = k / 6; return [x * (1 + t * 0.9) + lean * t * t, high * t * (1 - 0.18 * t), z * (1 + t * 0.9)]; }), (t) => 0.018 * (1 - t * 0.75), 0, { r: i % 4 === 0 ? [20, 21, 21] : i % 3 ? [21, 17, 17] : [17, 18, 18], g: LIT, fl: { nd: true } }, { res }); }
  S.ball([0, 0.0, 0], [0.15, 0.05, 0.12], { r: [20, 21, 21], g: LIT }, { res });
}
function worn(S, { res = 0.03 } = {}) {   // the wind has taken more of its soft layers than of its hard ones, and most of all on one side
  const band = (y) => 0.5 + 0.5 * sin(y * 25 + sin(y * 6) * 1.6), at = (y) => { const t = y / 1.15; return [0.24 * t * t + 0.05 * sin(y * 4), (0.34 + 0.2 * sin(clamp(t * 1.15) * PI * 0.72 + 0.5)) * sqrt(max(0, 1 - Math.pow(clamp(t), 5))) - 0.075 * band(y) - 0.13 * Math.exp(-(((t - 0.24) / 0.13) ** 2))]; };
  crust(S, [0.05, 0.55, 0], [0.75, 0.72, 0.6], (x, y, z) => { const [m, r] = at(y), a = Math.atan2(z, x - m); return max((hypot(x - m, z * 1.25) - r * (1 + 0.1 * sin(a * 3 + 1) + 0.05 * sin(a * 5 + y * 3))) * 0.6, y - 1.13, -y - 0.12); }, { r: RAMP.stone.slice(0, 5), g: LIT, mod: (x, y) => (band(y) - 0.5) * -0.5 }, { res });
  for (const [x, z, r] of [[0.52, 0.22, 0.12], [-0.42, 0.34, 0.09], [0.36, 0.42, 0.06]]) S.ball([x, r * 0.35, z], [r, r * 0.6, r * 0.8], STONE, { res: res * 0.8, bump: [r * 0.15, 8] });
}
function shell(S, { res = 0.026 } = {}) {   // a coiled one, leaning back, with its mouth and half of it in the ground
  const O = [0, 0.16, 0], tip = -0.6, yaw = 0.25, X = [cos(yaw), 0.1, -sin(yaw)], Y = [sin(tip) * sin(yaw), cos(tip), sin(tip) * cos(yaw)], Zed = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]], turns = 2.4, r = (t) => 0.58 * Math.pow(0.44, (1 - t) * turns), n = 110;
  const p = (t) => { const a = -0.55 + (1 - t) * turns * TAU, R = r(t); return O.map((o, i) => o + X[i] * R * cos(a) + Y[i] * R * sin(a) + Zed[i] * 0.1 * (1 - t)); };
  const ribs = (x, y, z) => { const q = [x - O[0], y - O[1], z - O[2]], u = q[0] * X[0] + q[1] * X[1] + q[2] * X[2], v = q[0] * Y[0] + q[1] * Y[1] + q[2] * Y[2]; return hypot(u, v) < 0.2 ? 0.05 : sin(Math.atan2(v, u) * 13 + hypot(u, v) * 9) > 0.72 ? -0.3 : 0.06; };
  S.tube(Array.from({ length: n }, (_, i) => p(i / (n - 1))), (t) => 0.37 * r(t) + 0.01, 0, { r: [4, 5, 6, 7, 8, 48], g: LIT, mod: ribs }, { res });
  S.bake(); for (const [x, z, a, b] of [[-0.42, 0.2, 0.4, 0.2], [0.34, 0.24, 0.45, 0.18]]) S.ball([x, -0.03, z], [a, 0.1, b], { r: [9, 10, 10, 11], g: LIT, b: -0.15 }, { res });
}
// only one of the six words, shining, to lie on the dark heap while it's being drawn. from, to: which part of it, 0 to 1
function shining(S, { word = 0 } = {}) { for (const l of lines()) if (Math.floor(Math.min(5.999, l.at * 6 + 1e-6)) === word) { const p = l.p.map(([x, y, z]) => [x - INTO[0] * 0.012, y - INTO[1] * 0.012, z - INTO[2] * 0.012]), o = { res: 0.03 }; if (p.length === 1) { if (l.dot) S.ball(p[0], 0.052, SHINE, o); } else S.tube(p, 0.037, 0.037, SHINE, o); } }
// Bram's club, leaning beside a door: a whole tooth, its root bound with cloth
function club(S, { res = 0.018 } = {}) {
  const lean = -0.2, c = cos(lean), s = sin(lean), put = (x, y, z) => [x * c - y * s, x * s + y * c, z - y * 0.12], BONE = { r: [6, 7, 8, 48], g: LIT, mod: (x, y) => 0.12 * sin(y * 21 + x * 9) }, CLOTH = { r: [19, 20, 21, 21], g: LIT, mod: (x, y) => (((y * 14) % 1) < 0.3 ? -0.3 : 0.05) };
  S.tube([[0, 0.1, 0], [0.01, 0.3, 0.005], [0.0, 0.46, 0]].map((p) => put(...p)), 0.13, 0.055, BONE, { res }); S.tube([[0, 0.42, 0], [0.012, 0.56, 0], [0.03, 0.7, 0]].map((p) => put(...p)), 0.058, 0.044, CLOTH, { res }); S.ball(put(0.034, 0.72, 0), [0.052, 0.045, 0.052], BONE, { res });
  for (const [x, z] of [[-0.075, -0.06], [0.08, -0.055], [-0.07, 0.07], [0.075, 0.075]]) S.ball(put(x, 0.055, z), [0.066, 0.082, 0.066], BONE, { res, bump: [0.008, 14] });
}
const PIECE = 4, ROAD_WIDE = 1.35;
function road(S, { res = 0.05, n = 0 } = {}) {   // 4 m of it, along z. n: another number, other stones. Its two ends fit each other, whatever n is
  const inner = (z) => clamp((PIECE / 2 - abs(z)) / 0.6), rim = (x, z) => ROAD_WIDE - abs(x) + (wave(z * 1.7 + (x > 0 ? 9 : 0), 95 + n) * 0.5 - 0.05) * inner(z), at = (x, z) => { const p = paved(x, z, 0.72, 0.5, 31 + n * 7), there = p.own > 0.12 && rim(x, z) > 0.1; return { ...p, there: there && p.in > 0.15 }; };
  crust(S, [0, -0.2, 0], [1.75, 0.3, PIECE / 2], (x, y, z) => { const p = at(x, z); return max((y - (p.there ? 0.02 + (p.own - 0.5) * 0.045 : -0.045)) * 0.7, -rim(x, z) + clamp(-y) * 0.4, abs(z) - PIECE / 2, -y - 0.32 + 0.1 * sin(x * 3) * sin(z * PI / 2)); }, { r: [5, 6, 7, 8], g: LIT, mod: (x, y, z, ny) => { const p = at(x, z); return p.there ? (p.own - 0.6) * 0.35 - 0.05 - (ny < 0.6 ? 0.2 : 0) : -0.62 + (chance(Math.round(x * 9), Math.round(z * 9)) - 0.5) * 0.14; } }, { res });
}

const piece = (name, sculpt, more = {}) => ({ name, sheet: SHEET, ground: 'earth', sculpt, ...more });
const stones = Object.fromEntries(mids.map((m, i) => [`edge_stone_${i}`, piece(`A stone of the heap at the edge, ${i + 1} of 8`, (S, { res = 0.085, lit, open = false } = {}) => { lay(S, i, { res, lit, m: open ? turned(m, TIPS[i]) : undefined }); }, { CLOSED: CLOSED[i], OPEN: OPEN[i] })]));   // open: turned as in OPEN already, with the light right for it
module.exports = {
  edge_rubble: piece('The heap that closes the edge', heap, { beside: [0, 0, 5.2], SPOTS: { centre: CENTRE, gap: TUNNEL.at.map((g) => { const [a, b] = dir(g); let far = 1; while (body(HEART[0] + a * far, 0, HEART[1] + b * far) < 1) far += 0.05; return [HEART[0] + a * (far + 0.4), 0, HEART[1] + b * (far + 0.4)]; }) } }), ...stones,
  edge_middle: piece('The middle of the heap, with the hollow', (S, { res = 0.085, lit } = {}) => { heart(S, { res, lit }); pebbles(S, { res }); }, { CLOSED: { x: 0, y: 0, z: 0, turns: [0, 0, 0] }, OPEN: sinks([0, 0, 0]), SPOTS: { centre: CENTRE } }),
  edge_opening: piece('The heap at the edge, opening', opening, { beside: [0, 0, 6], NEEDED: ['root', 'middle', ...mids.map((_, i) => `s${i}`)], PARTS: { root: { pivot: [0, 0, 0] }, middle: { pivot: FACE, parent: 'root' }, ...Object.fromEntries(FOOT.map((p, i) => [`s${i}`, { pivot: p, parent: 'root' }])) }, MOVES: { stand: () => ({}), open: opens } }),
  centre_stone: piece('The stone Bram kept', centre, { CLOSED: { x: CENTRE[0], y: CENTRE[1], z: CENTRE[2], turns: [0, 0, 0] }, OPEN: sinks(CENTRE) }),
  road_lamp: piece('A lamp on the road down', lamp, { SPOTS: { light: [LIGHT[0], LIGHT[1] - 0.03, LIGHT[2]] } }),
  edge_word: piece('One word of the name on the heap, shining', shining), leaning_club: piece("Bram's club, by the door", club), dry_tuft: piece('Dry grass', tuft), worn_stone: piece('A stone worn by the wind', worn), sunk_shell: piece('A shell, half in the ground', shell),
  old_road: piece('A piece of old paved road', road, { beside: [0, 0, 0] }),
};
