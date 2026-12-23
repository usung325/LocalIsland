// The decaying house at the far eastern edge of the town, and what is in it: the tall pale shapes that stand inside, the ornament that
// hangs there until music is played, and the feathers that drift down then. From Yoo Sung's sheets, in our own lines.
// The house is one long spiral that winds up out of the ground, hollow, with a wall as thick as a hand is long. Its front is broken out,
// its tip has snapped off and lies beside it, and the biggest piece of its roof leans over the hole. Metres, Y up, front to +z.
const W = require('../palette.cjs'), { RAMP, LIT } = W, TURN = Math.PI * 2;
const { hypot, sin, cos, abs, min, max, floor, atan2 } = Math;
const noise = (a, b) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); }, clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const wave = (t, every, by, late = 0) => sin((t / every + late) * TURN) * by, rise = (a, b, t) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
const zig = (v) => { const f = v - floor(v); return f < 0.5 ? f * 4 - 1 : 3 - f * 4; };   // up and down in straight lines, from -1 to 1
const chips = (x, y, z, big = 1) => (zig((x * 0.62 + y * 0.35 - z * 0.3) / big) * 0.5 + zig((y * 0.83 - x * 0.41 + z * 0.55) / big + 0.3) * 0.34 + zig((x + y * 1.3 + z * 0.7) / (big * 0.45)) * 0.16);   // what a broken edge looks like

// ---- the shell: a tube wound around y that gets thinner as it climbs. shape: how wide the tube (r) and its winding (R) are where a turn
// begins, how high the tip would be (H), how far below it that turn is (C), and what's left of the width (q) and of the height (p) after each turn
function winding({ r, R, H, C, q, p, from, to, start = 0, ridge = 0.1, bands = 9 }) {
  const at = (u) => { const w = u > 0 ? Math.pow(q, u) : 1 + 0.14 * (1 - Math.exp(3.9 * u)); return [R * w, H - C * Math.pow(p, u), r * w]; };
  const lap = (b, r0) => { const f = (b / TURN + 0.5) * bands, s = f - floor(f); return ridge * (r0 / r) * 0.9 * (s < 0.86 ? s / 0.86 : 1 - (s - 0.86) / 0.14); };   // each band laps over the one above it
  const out = (x, y, z) => {   // how far outside the shell a place is, below 0 inside
    const a = atan2(x, z) / TURN - start, far = hypot(x, z); let d = 1e9;
    for (let u = a - floor(a - from); u <= to + 0.001; u++) { const [R0, y0, r0] = at(u), dx = far - R0, dy = y - y0, e = hypot(dx, dy) - r0; if (e < d) d = min(d, e + lap(atan2(dy, dx), r0)); }
    if (y < H) d = min(d, (far - at(Math.log((H - y) / C) / Math.log(p))[0] * 1.2) * 0.8);   // and the space that it winds around
    return d;
  };
  // places all over it, `deep` under its outside: in lines along the winding, an eighth of a turn at a time, because there's less room further in
  const over = (res, deep, f) => {
    for (let u0 = from; u0 < to; u0 += 0.125) {
      const [, , rm] = at(u0 + 0.06), n = Math.ceil((TURN * (rm - deep)) / res); if (rm - deep < 0.03) break;
      for (let i = 0; i < n; i++) {
        const b = ((i + 0.5) / n - 0.5) * TURN, inward = rm - deep - lap(b, rm), [Rm] = at(u0 + 0.06), wide = Rm + cos(b) * inward; if (wide < res * 0.4) continue;
        const m = Math.ceil((TURN * 0.125 * wide) / res);
        for (let k = 0; k < m; k++) { const u = u0 + ((k + (i & 1 ? 0.25 : 0.75)) / m) * 0.125, [R0, y0, r0] = at(u), rr = r0 - deep - lap(b, r0), far = R0 + cos(b) * rr, g = (u + start) * TURN; if (far > 0) f(sin(g) * far, y0 + sin(b) * rr, cos(g) * far); }
      }
    }
  };
  return { at, out, over };
}
// a hollow shell with pieces broken out of it, as three solids: its outside, its inside, and where it's broken. cut: below 0 where it's gone
function hollow(S, shell, { at = [0, 0, 0], ax, thick, cut, reach, res, outside, inside, edge, coarse = 1.35 }) {
  let k0, k1, k2, kd, kz;
  const field = (x, y, z) => {
    if (x === k0 && y === k1 && z === k2) return kd;
    const d = shell.out(x, y, z), i = -(d + thick), c = -cut(x, y, z); k0 = x; k1 = y; k2 = z;
    kd = max(d, i, c); kz = kd === c ? 2 : kd === d ? 0 : 1; return kd;
  };
  const solid = (zone, mat, fine, sample) => S.solid(at, reach, (x, y, z) => { const d = field(x, y, z); return kz === zone ? d : d + 0.004; }, sample, mat, { res: res * fine, ax, reach: 0.03 });
  const above = (x, y, z) => at[1] + (ax ? x * ax[0][1] + y * ax[1][1] + z * ax[2][1] : y) > -0.12, there = (f) => (x, y, z) => { if (above(x, y, z) && cut(x, y, z) > -0.12) f(x, y, z); };   // what's under the ground isn't drawn
  solid(0, outside, 1, (r, f) => shell.over(r, 0, there(f)));
  solid(1, inside, coarse, (r, f) => shell.over(r, thick, there(f)));
  solid(2, edge, 0.85, (r, f) => { for (let deep = 0.02; deep < thick; deep += r) shell.over(r, deep, (x, y, z) => { if (above(x, y, z) && abs(cut(x, y, z)) < r * 0.55) f(x, y, z); }); });
}

// a curved piece of a wall, lying flat with its outside up: long along x, wide along z, and bent both ways
const sheet = (long, wide, bendX, bendZ, ridge = 0, every = 0.6) => {
  const top = (x, z) => { const f = z / every + 40.2, s = f - floor(f); return bendX * (1 - (4 * x * x) / (long * long)) + bendZ * (1 - (4 * z * z) / (wide * wide)) + ridge * (s < 0.68 ? s / 0.68 : (1 - s) / 0.32); };
  return { out: (x, y, z) => (y - top(x, z)) * 0.8, over: (res, deep, f) => { for (let i = 0, x = -long * 0.56; x < long * 0.56; x += res * 0.87, i++) for (let z = -wide * 0.62 + (i & 1) * res * 0.5; z < wide * 0.62; z += res) f(x, top(x, z) - deep, z); } };
};
const unit = (v) => { const l = hypot(...v); return v.map((n) => n / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const frame = (along, up) => { const x = unit(along), z = unit(cross(x, up)); return [x, cross(z, x), z]; };   // axes with x along something and y as near to `up` as can be
// a mod that is seen from the piece itself, wherever it lies
const seen = (at, ax, f) => (x, y, z) => { const d = [x - at[0], y - at[1], z - at[2]]; return f(...ax.map((a) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2])); };

// ---- the house ----
const BIG = { r: 2.45, R: 1.85, H: 9.0, C: 7.0, q: 0.58, p: 0.66, from: -1.6, to: 3.2, start: 0.92, ridge: 0.2, bands: 8 }, WALL = 0.3;
// the hole in the front and the right, and the tip that snapped off
const hole = (x, y, z) => {
  const e = (cx, cy, cz, rx, ry, rz) => { const k = hypot((x - cx) / rx, (y - cy) / ry, (z - cz) / rz); return (k - 1) * min(rx, ry, rz); };
  return (min(e(1.0, 2.0, 3.9, 3.1, 3.5, 3.4), e(2.6, 3.6, 2.6, 2.1, 2.1, 2.2)) + chips(x, y, z, 1.5) * 0.42) * 0.8;
};
const gone = (x, y, z) => min(hole(x, y, z), hypot(x - 1.33, y - 4.3, z - 1.1) - 0.32, (6.5 - y - x * 0.42 + z * 0.12 + chips(x, y, z, 0.8) * 0.26) * 0.8);   // (the one in the middle: a crumb that would hang in the air)
// cracks run away from the hole: [how far around in degrees, how high] and so on, with 0 in front and 90 on the right
const CRACKS = [[[-34, 2.5], [-47, 2.9], [-52, 2.6], [-63, 3.0], [-69, 2.75], [-86, 3.2], [-92, 3.05], [-110, 3.4]], [[-63, 3.0], [-66, 3.6], [-74, 3.8], [-77, 4.2]], [[-52, 2.6], [-55, 1.9], [-61, 1.6], [-60, 1.0]], [[-14, 4.75], [-30, 5.0], [-44, 4.8], [-62, 5.1], [-70, 4.95], [-90, 5.3]], [[96, 2.8], [108, 3.2], [115, 2.8], [126, 3.05], [141, 2.8], [152, 3.0]], [[108, 3.2], [114, 3.8], [122, 4.0], [128, 4.5]], [[172, 5.5], [180, 4.8], [175, 4.2], [186, 3.5], [184, 2.9], [192, 2.2], [189, 1.5]], [[186, 3.5], [198, 3.2], [206, 3.4], [220, 3.1]]];
const crack = (x, y, z) => {
  const a = (atan2(x, z) / TURN) * 360, far = (hypot(x, z) * TURN) / 360; let d = 1e9;
  for (const line of CRACKS) for (let i = 1; i < line.length; i++) {
    const [a0, y0] = line[i - 1], [a1, y1] = line[i]; let da = a - a0; if (da > 180) da -= 360; else if (da < -180) da += 360;
    const px = da * far, py = y - y0, ex = (a1 - a0) * far, ey = y1 - y0, k = clamp((px * ex + py * ey) / (ex * ex + ey * ey)); const on = (i - 1 + k) / (line.length - 1); d = min(d, hypot(px - ex * k + zig(y * 2.7) * 0.03, py - ey * k + zig(a * 0.21) * 0.03) - 0.075 + 0.05 * on);   // widest where it starts
  }
  return d;
};
const lines = (x, y, z) => { const a = atan2(x, z); return sin(a * 34 + y * 2.2) * 0.04 + (noise(floor(a * 3.2 + y * 0.8), floor(y * 1.1)) - 0.5) * 0.14; };   // how a shell grows, and where it has paled
const flat = (x, y, z) => { const v = x / 1.3 + z * z * 0.3 + 40.3, f = v - floor(v); return (f < 0.08 ? -0.12 : f * 0.12 - 0.05) + sin(z * 13 + sin(x * 1.3)) * 0.03; };
const SHELL = { r: RAMP.shell, g: RAMP.shell }, WALLS = { ...SHELL, mod: (x, y, z) => lines(x, y, z) - 0.03 + (crack(x, y, z) < 0 ? -0.42 : 0) }, COLD = [4, 5, 6, 47], ROOM = { r: [3, 3, 4, 5], g: COLD, mod: (x, y, z) => 0.12 - y * 0.05 + sin(atan2(x, z) * 17 + y) * 0.05 }, BROKEN = { r: [6, 7, 8, 8], g: [6, 7, 8, 48], b: 0.12 }, HOLLOW = { r: [3, 4, 5], g: COLD };
const STONE = { r: [62, 63, 48, 48], g: LIT }, HUSK = { r: [62, 63, 48, 49], g: LIT };

function roofPiece(S, res) {
  const from = [0.0, 6.2, 1.15], to = [6.4, -0.35, 2.7], along = to.map((v, i) => v - from[i]), long = hypot(...along), ax = frame(along, [0.62, 0.7, 0.35]), at = from.map((v, i) => (v + to[i]) / 2);
  const cut = (x, y, z) => { const t = clamp(x / long + 0.5), wide = 1.15 + 0.3 * sin(t * 2.6) - 0.75 * Math.pow(1 - t, 4); return (min(long / 2 - abs(x), wide - abs(z)) + chips(x, y, z, 1.1) * 0.2) * 0.8; };
  hollow(S, sheet(long, 2.8, 0.75, 0.55, 0.13, 0.66), { at, ax, reach: long * 0.62, thick: 0.24, cut, res, outside: { ...SHELL, mod: seen(at, ax, (x, y, z) => flat(x, y, z) + (abs(z - 0.25 * zig(x * 0.5) - 0.1) < 0.05 && x > -0.5 ? -0.45 : 0)) }, inside: HOLLOW, edge: BROKEN });
}
// a broken piece on the ground. size: half its length. up: which way its outside looks
function shard(S, [x, y, z], size, turn, up, res) {
  const ax = frame([sin(turn), 0.05, cos(turn)], up), at = [x, y, z], n = x * 3.1 + z;
  const sides = Array.from({ length: 6 }, (_, i) => { const g = (i + noise(i, n) * 0.8) * 1.047; return [cos(g), sin(g), size * (0.62 + 0.36 * noise(n, i + 7)) * (abs(cos(g)) * 0.35 + 0.65)]; });
  const cut = (a, b, c) => { let d = 9; for (const [p, q, r] of sides) d = min(d, r - a * p - c * q); return (d + chips(a, b, c, size * 0.7) * size * 0.07) * 0.8; };
  hollow(S, sheet(size * 2, size * 1.9, size * 0.42, size * 0.42, size > 0.4 ? 0.1 : 0, 0.36), { at, ax, reach: size * 1.6, thick: max(0.12, size * 0.2), cut, res: min(res * 0.95, size * 0.16), outside: { ...SHELL, b: 0.05 }, inside: HOLLOW, edge: BROKEN });
}
function standingStone(S, [x, z], [wide, high, deep], lean, turn, res) {
  const up = unit([lean[0], 1, lean[1]]), ax = (() => { const f = unit(cross([cos(turn), 0, -sin(turn)], up)); return [cross(up, f), up, f]; })(), at = [x, 0, z].map((v, i) => v + up[i] * high * 0.46);
  // two lines that somebody scratched around it once, and years of rain
  const mod = seen(at, ax, (a, b, c) => (abs(b - high * (0.24 + 0.03 * a)) < 0.032 || abs(b - high * 0.24 + 0.15 + a * 0.08) < 0.032 ? -0.45 : sin(a * 23 + sin(b * 3) * 2) * 0.05 - clamp(-b / high) * 0.2));
  S.box(at, [wide, high * 0.54, deep], { ...STONE, mod }, { ax, res, rd: min(wide, deep) * 0.75, bump: [0.05, 3.2] });
}
// the empty skin of something that grew out of it: a pod that split open in front
function husk(S, [x, y, z], [wide, high], up, face, res) {
  const v = unit(up), side = unit(cross(v, face)), ax = [side, v, cross(side, v)], at = [x, y, z], half = high / 2, body = (b) => { const t = clamp(b / high + 0.5); return wide * Math.pow(sin(Math.PI * Math.pow(t, 0.8)), 0.7) * (1 - 0.25 * t); };
  const shell = { out: (a, b, c) => max((hypot(a, c) - body(b)) * 0.62, abs(b) - half), over: (r, deep, g) => { for (let b = -half; b < half; b += r * 0.8) { const w = body(b) - deep; if (w <= 0) continue; const n = Math.ceil((TURN * w) / r); for (let i = 0; i < n; i++) { const q = ((i + (Math.round(b / r) & 1) * 0.5) / n) * TURN; g(sin(q) * w, b, cos(q) * w); } } } };
  const cut = (a, b, c) => { const t = clamp(b / high + 0.5); return max(-c, abs(a - 0.05 * zig(b * 4)) - wide * 0.62 * sin(clamp((t - 0.12) / 0.8) * Math.PI)) * 0.8; };
  hollow(S, shell, { at, ax, reach: high * 0.75, thick: 0.07, cut, res, outside: { ...HUSK, mod: seen(at, ax, (a, b, c) => sin(b * 26) * 0.09) }, inside: HOLLOW, edge: { ...HUSK, b: 0.25 } });
}

// ---- where things belong in the house, for the page: the ornament's place on its thread, the pale shapes, and where feathers come down
const SPOTS = { ornament: [1.0, 0.11, 1.5], shapes: [0, 0.1, 0], feathers: [[-0.5, 0.11, 1.0], [1.7, 0.11, 0.8], [0.6, 0.11, 1.9]] }, HANGS = 2.3, TALL = 0.19;

// ---- the pale shapes: tall, thin, empty sheaths that taper to a tip, open down the front. [x, z, how tall, which way it looks, how far its tip leans] ----
const SHAPES = [[-1.15, 0.2, 1.8, 0.5, 0.1], [-0.5, -1.1, 2.0, 0.15, -0.12], [0.3, -0.5, 2.5, -0.1, 0.09], [1.4, -1.35, 2.2, -0.25, 0.13], [2.1, -0.2, 1.6, -0.5, -0.1]];
const DIM = { r: [32] };   // their shadows: a darker tone of the blue ground in there, because the usual one is made for grass
const PALE = { r: [46, 47, 48, 48, 49], g: LIT }, NAMES = ['a', 'b', 'c', 'd', 'e'];
const ease = (list, t) => { for (let i = 1; i < list.length; i++) if (t <= list[i][0]) { const [a, v] = list[i - 1], [b, w] = list[i], k = (t - a) / (b - a); return v + (w - v) * k * k * (3 - 2 * k); } return list.at(-1)[1]; };
// They stand still, or drift, or come down around the ornament. What they do is worked out as where each foot is, how high, which way it has
// turned, and how far its tip leans to the right and to the front, in degrees
const tilted = (turn, right, front) => {   // the three turns that a part takes, for one that has turned and then leans
  const k = Math.PI / 180, by = hypot(right, front) * k || 1e-9, x = (front * k) / by, z = (-right * k) / by, c = cos(by), s = sin(by), a = cos(turn * k), b = sin(turn * k), m = [[c + x * x * (1 - c), -z * s, x * z * (1 - c)], [z * s, c, -x * s], [x * z * (1 - c), x * s, c + z * z * (1 - c)]];
  const at = (r, q) => [m[r][0] * a - m[r][2] * b, m[r][1], m[r][0] * b + m[r][2] * a][q]; return [atan2(-at(1, 2), at(2, 2)), Math.asin(clamp(at(0, 2), -1, 1)), atan2(-at(0, 1), at(0, 0))].map((v) => v / k);
};
const still = (t, i) => [wave(t, 6, 1.1, i * 0.27), wave(t, 12, 5, i * 0.4), wave(t, 6, 1.7, i * 0.31 + 0.2)];
// loose from the ground: each on a slow round of its own, and its tip comes along late
const adrift = (t, i) => {
  const on = rise(0, 2.4, t), every = 7.5 + i * 0.8, late = i * 0.37, [a, b, c] = still(t, i), go = (q) => [wave(t, every, 0.098, late + q) - wave(0, every, 0.098, late) * (1 - on), wave(t, every * 1.5, 0.07, late * 1.7 + q)];
  const [x, z] = go(0), [fromX, fromZ] = go(-0.11); return { pos: [x * on, (0.055 + wave(t, every * 0.8, 0.04, late)) * on, z * on], rot: [a - (z - fromZ) * 42 * on, b + wave(t, every * 1.3, 9, late) * on, c + (x - fromX) * 42 * on] };
};
// around the ornament: how far around it each ends up (0 is in front), how far off, how deep it sinks, how far it leans in, and when it sets off
const AROUND = [[-90, 0.98, 0.3, 19, 0.12], [-148, 1.2, 0.46, 19, 0.28], [-174, 1.25, 0.8, 20, 0], [152, 1.15, 0.56, 18, 0.35], [102, 0.94, 0.16, 21, 0.2]], COMES = 2.75;
const gathered = (t, i) => {
  const [x, , z] = SPOTS.ornament, [deg, off, deep, over, wait] = AROUND[i], [X, Z, , look] = SHAPES[i], g = deg / 360, side = [sin(g * TURN), cos(g * TURN)], k = rise(wait, wait + COMES, t), lean = rise(wait + 0.5, wait + COMES + 0.1, t), late = i * 0.29, on = rise(0, 1.2, t) * (0.4 + 0.6 * k);
  const face = ((((deg + 180 - (look * 360) / TURN) % 360) + 540) % 360) - 180, there = [x + side[0] * off - X, z + side[1] * off - Z], in_ = over * lean + wave(t, 5.2, 1.6, late) * on, across = wave(t, 6.8, 1.9, late + 0.3) * on;
  const pos = [there[0] * k, 0.09 * sin(Math.PI * clamp((t - wait) / 1.5)) - deep * rise(wait + 0.7, wait + COMES, t) + wave(t, 4.4, 0.014, late) * on, there[1] * k];
  return { pos, rot: tilted(face * 0.75 * k + wave(t, 7.6, 3, late) * on, -side[0] * in_ + side[1] * across, -side[1] * in_ - side[0] * across), foot: -pos[1] * Math.tan((in_ * TURN) / 360), side };
};
// each with its shadow, which stays on the ground below it
const all = (how) => (t) => Object.fromEntries(NAMES.flatMap((n, i) => { const { pos, rot, foot = 0, side = [0, 0] } = how(t, i); return [[n, { pos, rot }], [`${n}_shade`, { pos: [pos[0] - side[0] * max(0, foot), 0, pos[2] - side[1] * max(0, foot)] }]]; }));
const FIGURE = [[0, 0.135], [0.12, 0.085], [0.38, 0.12], [0.6, 0.1], [0.84, 0.04], [1, 0.012]];   // how wide it is on the way up

// ---- the ornament ----
const DOME = { r: [32, 32, 9, 9, 10, 63], g: LIT }, SWIRL = { r: [62, 41, 41, 42], g: LIT, b: 0.1 }, SHINE = { r: [35, 36], em: true }, AWAY = { pos: [0, -60, 0] };
const around = (y) => (y < 0.055 ? 0.081 - 0.1 * y : 0.0755 * Math.sqrt(max(0, 1 - Math.pow((y - 0.055) / 0.075, 2.3))));   // how wide it is at a height

// ---- dust that comes loose from the broken edge over the hole, and falls inside. Seen from the house's middle, like the pale shapes ----
const EDGE = [[-1.35, 3.8, 2.3], [-0.6, 4.05, 2.15], [0.1, 4.2, 2.05], [0.7, 4.5, 1.9], [1.2, 4.55, 1.55], [1.65, 4.4, 1.15], [2.3, 4.3, 0.7]], SPECKS = 36, STREAKS = 5, GRAINS = ['core', 'around'];
// each: where it comes loose, when, how fast it ends up falling, and how far it's carried
const FALLS = Array.from({ length: SPECKS + STREAKS }, (_, i) => {
  const streak = i >= SPECKS, r = (k) => noise(i * 1.7 + 3, k), u = ((i * 0.618 + 0.13) % 1) * (EDGE.length - 1), n = min(EDGE.length - 2, floor(u)), at = EDGE[n].map((v, k) => v + (EDGE[n + 1][k] - v) * (u - n));
  return { at: [at[0] + (r(1) - 0.5) * 0.3, at[1] - r(2) * 0.15, at[2] - Math.pow(r(3), 1.5) * 1.3], from: streak ? 0.25 + (i - SPECKS) * 0.42 : 0.22 + 1.85 * Math.pow(r(4), 1.4), fast: streak ? 4.4 + r(5) : 1.95 + r(5) * 1.1, by: [(r(6) - 0.5) * 0.5, (r(7) - 0.5) * 0.4], size: streak ? 0.0075 : 0.014 + r(8) * 0.009, long: 0.18 + r(9) * 0.14, streak };
});
const FLOOR = -0.03, dustAt = (t) => Object.fromEntries(FALLS.flatMap((f, i) => {
  const u = t - f.from, soon = 0.3, y = f.at[1] - f.fast * (u - soon * (1 - Math.exp(-max(0, u) / soon))), gone = { [`core${i}`]: AWAY, ...(!f.streak && { [`around${i}`]: AWAY }) }; if (u < 0 || y < FLOOR - (f.streak ? f.long : 0.03)) return Object.entries(gone);
  const pos = [f.at[0] + f.by[0] * u * 0.5 + wave(u, 1.9, 0.05, i * 0.3) * min(1, u), y, f.at[2] + f.by[1] * u * 0.5];
  return f.streak ? [[`core${i}`, { pos }]] : [[`core${i}`, { pos }], [`around${i}`, y > 0.62 + f.size * 12 ? { pos } : AWAY]];   // the outside of it goes first, then the floor takes the rest
}));

module.exports = {
  decaying_house: { name: 'The decaying house', beside: [1, 0, 6.6], sheet: '1a237914-env-decaying-house-spec.md', SPOTS, sculpt(S, { res = 0.088, glow = true } = {}) {
    hollow(S, winding(BIG), { reach: 9, thick: WALL, cut: gone, coarse: 2.1, res, outside: WALLS, inside: ROOM, edge: BROKEN });
    // lumps of shell that still hang on along the broken edge
    const big = winding(BIG), lumps = []; big.over(0.16, WALL * 0.45, (x, y, z) => { if (y > 0.25 && abs(gone(x, y, z)) < 0.05 && abs(big.out(x, y, z) + WALL * 0.45) < 0.08 && lumps.every((l) => hypot(l[0] - x, l[1] - y, l[2] - z) > 0.75)) lumps.push([x, y, z]); });
    lumps.forEach((l, i) => { const r = 0.1 + noise(i, 3) * 0.1; S.box(l, [r * 1.3, r * 0.8, r], i % 3 ? SHELL : BROKEN, { res: res * 0.85, rd: 0.03, bump: [0.05, 6], ax: frame([sin(i * 2.4), 0.5 * cos(i), cos(i * 2.4)], [cos(i), 1, sin(i * 1.7)]) }); });
    // the ground inside: bare, uneven, and running out over the threshold
    const bare = (x, z) => min(max(big.out(x, 0.3, z) + 0.12, -9), hypot((x - 1.2) / 2.9, (z - 3.1) / 1.9) - 1 + 0.12 * zig(atan2(x - 1.2, z - 3.1) * 2.6));
    S.solid([0, 0, 0], 6.5, (x, y, z) => max(y - 0.06, bare(x, z)) * 0.8, (r, f) => { for (let i = 0, x = -5; x < 5; x += r * 0.8, i++) for (let z = -5 + (i & 1) * r * 0.46; z < 5.6; z += r * 0.92) if (bare(x, z) < 0.02) f(x, 0.06, z); }, { r: [3, 9, 9, 10], g: [9, 9, 10, 11], mod: (x, y, z) => sin(x * 2.3 + sin(z * 1.7) * 1.4) * sin(z * 3.1 + x) * 0.09 - 0.05 }, { res: res * 1.2 });   // (fine enough that it doesn't bulge over what lies on it)
    if (glow) S.lights.push({ p: [SPOTS.ornament[0], SPOTS.ornament[1] + HANGS + 0.05, SPOTS.ornament[2]], r: 4.6, s: 2.2, sh: true });   // the ornament's, as long as it's there
    roofPiece(S, res);
    hollow(S, winding({ r: 0.8, R: 0.5, H: 2.5, C: 2.0, q: 0.55, p: 0.6, from: -0.4, to: 3.3, ridge: 0.09, bands: 7 }), { at: [-4.6, 0.55, 3.6], ax: (() => { const y = unit([-0.62, 0.12, 0.55]), x = unit(cross(y, [0, 1, 0])); return [x, y, cross(x, y)]; })(), reach: 2.8, thick: 0.13, cut: (x, y, z) => (y - 0.15 + chips(x, y, z, 0.6) * 0.16) * 0.8, res: res * 0.95, outside: SHELL, inside: HOLLOW, edge: BROKEN });
    for (const [at, size, turn, up] of [[[2.7, 0.02, 4.6], 0.8, 1.1, [0.3, 1, 0.2]], [[0.6, 0, 4.9], 0.46, 2.2, [-0.2, 1, 0.3]], [[-1.5, 0.2, 4.95], 0.5, 1.2, [-0.45, 0.3, 0.8]], [[4.6, 0.1, 4.2], 0.5, 2.9, [0.7, 0.8, 0.5]], [[5.2, 0, -0.6], 0.55, 0.9, [0.4, 1, 0.1]], [[-5.0, 0, 0.6], 0.42, 0.2, [-0.3, 1, 0.3]], [[2.2, 0.06, 1.9], 0.36, 1.7, [0.2, 1, 0.5]], [[-0.7, 0.06, 1.9], 0.28, 0.6, [0, 1, 0.4]], [[1.7, 0, 5.7], 0.26, 0.4, [0.2, 1, 0]], [[-4.1, 0, 6.3], 0.24, 2.0, [0, 1, 0.3]]]) shard(S, at, size, turn, up, res);
    standingStone(S, [-6.1, 1.5], [0.36, 2.2, 0.2], [-0.1, 0.03], 0.35, res); standingStone(S, [-6.9, 2.9], [0.3, 1.5, 0.19], [0.12, 0.08], 0.5, res); standingStone(S, [6.7, 0.9], [0.34, 1.9, 0.2], [0.15, 0.02], -0.4, res);
    husk(S, [5.8, 0.55, 4.6], [0.36, 1.25], [0.12, 1, -0.1], [-0.3, 0, 1], res * 0.72); husk(S, [-3.2, 0.26, 6.2], [0.32, 1.3], [0.9, 0.12, 0.35], [-0.1, 0.8, 0.7], res * 0.72);
    const [x, y, z] = SPOTS.ornament; S.tube([[x, y + HANGS + TALL - 0.015, z], [x, 5.6, z]], 0.018, 0.018, { r: [47] }, { res: 0.03 });
  } },
  pale_shapes: { name: 'The pale shapes inside', sheet: '1a237914-env-decaying-house-spec.md', NEEDED: ['root', ...NAMES],
    PARTS: { root: { pivot: [0, 0, 0] }, ...Object.fromEntries(NAMES.flatMap((n, i) => [n, `${n}_shade`].map((k) => [k, { pivot: [SHAPES[i][0], 0, SHAPES[i][1]], parent: 'root' }]))) },
    // drift: goes on and on. gather: about 3 seconds, then they stay there. Drifting, they're up to 15 cm off their places, and by themselves they'd be back in 0.2 s: with `ease: 1` in what the page says they're doing, they take their time
    MOVES: { stand: (t) => Object.fromEntries(NAMES.map((n, i) => [n, { rot: still(t, i) }])), drift: all(adrift), gather: all(gathered) },
    sculpt(S, { res = 0.012 } = {}) {
      S.ball([0, -0.25, 0], 0.012, DIM, { tag: 'root', res }); S.bake();   // the root needs something, and their shadows go with them: a crumb under the floor
      SHAPES.forEach(([x, z, high, look, lean], i) => {
        S.lathe([x, -0.004, z], 0.024, 0.2, DIM, { tag: `${NAMES[i]}_shade`, res: res * 1.8, target: { castsShadow: false } });
        const mid = (t) => { const o = 0.045 * sin(t * 5 + i * 2) * t - lean * 0.3 * sin(t * Math.PI) + lean * Math.pow(t, 4); return [x + cos(look) * o, 0.01 + high * (t - 0.02 * Math.pow(t, 6)), z - sin(look) * o]; };
        const mod = (a, y, c) => {   // the opening, and the folds that run up to the tip
          const t = clamp(y / high), m = mid(t), g = atan2(a - m[0], c - m[2]) - look - 0.5 * (t - 0.5), slit = 0.42 * sin(clamp((t - 0.16) / 0.6) * Math.PI);
          return abs(g) < slit ? -0.9 : abs(g) < slit + 0.25 && slit > 0 ? 0.16 : sin(g * 5) * 0.07 - 0.16 * (1 - t);
        };
        S.tube(Array.from({ length: 33 }, (_, k) => mid(k / 32)), (t) => ease(FIGURE, t), 0.012, { ...PALE, mod }, { tag: NAMES[i], res: res * 1.7 });
      });
    } },
  ornament: { name: 'The ornament', sheet: '20ee2984-prop-surface-ornament-spec.md', NEEDED: ['root', 'body'], HANGS,
    PARTS: { root: { pivot: [0, 0, 0] }, body: { pivot: [0, TALL - 0.015, 0], parent: 'root' }, glow: { pivot: [0, 0, 0], parent: 'body' }, pool: { pivot: [0, 0, 0], parent: 'root' }, shade: { pivot: [0, 0, 0], parent: 'root' } },
    MOVES: {
      stand: (t) => ({ body: { pos: [0, HANGS, 0], rot: [wave(t, 3.1, 4), wave(t, 9.3, 40), wave(t, 4.65, 5, 0.2)] }, pool: AWAY }),   // on its thread
      drop: (t) => {   // the thread lets go: down, two small hops, and it rocks until it's still
        const fall = Math.sqrt((2 * HANGS) / 9.8), hops = [[0.36, 0.16], [0.2, 0.05]]; let y = 0, u = t - fall, k = 0;
        if (t < fall) y = HANGS - 4.9 * t * t; else for (const [long, high] of hops) { if (u < long) { y = high * 4 * (u / long) * (1 - u / long); break; } u -= long; k++; }
        const after = max(0, t - fall), rock = Math.exp(-after * 2.4) * min(1, after * 8) * (after < 2.2 ? 1 : max(0, 1 - (after - 2.2) / 0.4));
        return { body: { pos: [0, y, 0], rot: [sin(after * 13) * 15 * rock, min(t, 1.4) * 60, cos(after * 11) * 12 * rock] }, glow: { pos: [0, 0.009 * rise(0.3, 0.56, after), 0] }, pool: after > 0.56 ? {} : AWAY };
      },
      sit: () => ({ glow: AWAY, pool: AWAY }),   // on a shelf at home, where it doesn't glow any more
      held: () => ({ pool: AWAY, shade: AWAY }),   // in somebody's hands: it glows under its rim, as it did on its thread, and nothing of it lies on the floor
    },
    sculpt(S, { res: fine = 0.012 } = {}) {
      const res = fine * 0.62;
      S.ball([0, 0.002, 0], 0.005, DIM, { tag: 'root', res }); S.bake();   // a crumb under it, because the root needs something and in a hand there's no shadow
      S.lathe([0, -0.004, 0], 0.024, 0.09, DIM, { tag: 'shade', res: res * 1.6, target: { castsShadow: false } }); S.bake();
      const o = { tag: 'body', res }, sun = S.sun; S.sun = [-0.33, 0.88, 0.34];
      S.lathe([0, 0.006, 0], 0.122, (t) => max(0.004, around(t * 0.122 + 0.006)), { ...DOME, mod: (x, y, z) => { const n = noise(floor(atan2(x, z) * 3.5 + y * 30), floor(y * 45)); return y > 0.095 ? n * 0.2 : (n - 0.6) * 0.14; } }, o);
      S.torus([0, 0.009, 0], 0.0775, 0.006, { r: [9, 10, 63], g: LIT }, o);
      S.torus([0, 0.128, 0], 0.013, 0.007, { r: [10, 63, 48], g: LIT }, { ...o, res: res * 0.8 }); S.lathe([0, 0.128, 0], 0.062, (t) => 0.0135 * Math.pow(1 - t, 1.15) + 0.0006, { r: [9, 10, 63, 48], g: LIT }, { ...o, res: res * 0.42 });
      // four curls around the lower half: each comes along the rim, turns up and rolls in on itself
      for (let n = 0; n < 4; n++) {
        const mid = (n / 4) * TURN + 0.4, on = (u, y) => { const r = around(y) + 0.0015; return [sin(mid + u / 0.077) * r, y, cos(mid + u / 0.077) * r]; };
        const roll = Array.from({ length: 34 }, (_, k) => { const t = k / 33, g = Math.PI + t * 9.2, r = 0.031 * (1 - t * 0.8); return on(-sin(g) * r, 0.052 + cos(g) * r); }), run = Array.from({ length: 10 }, (_, k) => { const t = k / 9; return on(0.068 * (1 - t), 0.026 - 0.0045 * t + 0.012 * sin(t * Math.PI) * 0.4); });
        S.tube([...run.slice(0, -1), ...roll], 0.0034, 0.0028, SWIRL, { ...o, res: res * 0.52 }); S.ball(on(0.052, 0.052), 0.005, SWIRL, { ...o, res: res * 0.62 });
      }
      // the glow: it comes out from under the rim
      S.torus([0, 0.018, 0], 0.083, 0.0075, SHINE, { tag: 'glow', res: res * 1.1 }); S.ball([0, -0.002, 0], [0.066, 0.022, 0.066], SHINE, { tag: 'glow', res: res * 1.3 });
      S.bake(); for (const [h, r, c] of [[0.025, 0.165, 47], [0.029, 0.12, 48]]) { S.lathe([0, 0, 0], h, r, { r: [c], em: true }, { tag: 'pool', res: res * 2, target: { castsShadow: false } }); S.bake(); }   // and falls on the ground around it
      S.bake(); S.sun = sun;
    } },
  // stand: nothing there. fall: once, for 4.4 seconds, and nothing after it. Put it where the pale shapes are, at SPOTS.shapes
  falling_dust: { name: 'Falling dust', sheet: '1a237914-env-decaying-house-spec.md', NEEDED: ['root'], SECONDS: 4.4,
    PARTS: { root: { pivot: [0, 0, 0] }, ...Object.fromEntries(FALLS.flatMap((f, i) => (f.streak ? ['core'] : GRAINS).map((k) => [`${k}${i}`, { pivot: [0, 0, 0], parent: 'root' }]))) },
    MOVES: { stand: () => dustAt(-1), fall: dustAt },
    sculpt(S, { res = 0.012 } = {}) {
      S.ball([0, -0.25, 0], 0.012, DIM, { tag: 'root', res }); S.bake();   // a crumb under the floor: the root needs something
      FALLS.forEach((f, i) => {
        const mat = { r: [f.streak ? 47 : [48, 49, 48, 47][i % 4]], em: true, fl: { nd: true } }, o = { target: { castsShadow: false } };
        if (f.streak) { S.tube([[0, 0, 0], [0.004, f.long * 0.5, 0], [0, f.long, 0]], (q) => f.size * (0.45 + 0.55 * sin(q * Math.PI)), 0, mat, { ...o, tag: `core${i}`, res: res * 1.3 }); S.bake(); return; }
        S.ball([0, 0, 0], f.size * 0.55, mat, { ...o, tag: `core${i}`, res: res * 1.15 }); S.bake(); S.ball([0, 0, 0], [f.size * 1.15, f.size * 0.8, f.size], mat, { ...o, tag: `around${i}`, res: res * 1.25 }); S.bake();
      });
    } },
  feather: { name: 'A pale feather', sheet: '1a237914-env-decaying-house-spec.md', NEEDED: ['root', 'body'], PARTS: { root: { pivot: [0, 0, 0] }, body: { pivot: [0, 0.03, 0], parent: 'root' } },
    MOVES: {
      stand: () => ({}),
      fall: (t) => {   // from side to side on its way down, slower where it turns around. It lies there a moment, then the next one comes
        const u = t % 8, down = 6.4; if (u > 7.6) return { body: { pos: [0, -60, 0] } };
        const k = min(1, u / down), calm = 1 - rise(0.86, 1, k), swing = k * TURN * 3.25;
        return { body: { pos: [sin(swing) * 0.5 * calm, 3.7 * (1 - k) + (cos(swing * 2) * 0.09 - 0.09) * calm * min(1, k * 8), wave(k, 1, 0.22) * calm], rot: [wave(k, 0.43, 14) * calm, (1 - k) * 200 * 1, cos(swing) * 32 * calm] } };
      },
    },
    sculpt(S, { res: fine = 0.012 } = {}) {
      const res = fine * 0.75;
      S.lathe([0, -0.004, 0], 0.024, 0.13, DIM, { tag: 'root', res: res * 1.2, target: { castsShadow: false } }); S.bake();
      const sun = S.sun, L = 0.42, bow = (x) => 0.05 * (4 * x * x) / (L * L) + 0.016 + 0.02 * x, half = (x) => { const t = clamp(x / L + 0.5), n = t * 6.5 - floor(t * 6.5); return t < 0.16 ? 0 : 0.088 * Math.pow(sin(Math.PI * Math.pow((t - 0.16) / 0.84, 0.7)), 0.8) * (0.66 + 0.34 * n); }; S.sun = [-0.33, 0.88, 0.34];
      S.solid([0, 0, 0], 0.3, (x, y, z) => { const w = half(x); return max((0.16 - x / L - 0.5) * L, abs(y - bow(x) - abs(z) * 0.22) - 0.009, abs(z) - w, abs(x) - L / 2) * 0.7; }, (r, f) => { for (let x = -L / 2; x < L / 2; x += r) for (let z = -0.08; z < 0.08; z += r) if (abs(z) < half(x)) for (const s of [1, -1]) f(x, bow(x) + abs(z) * 0.22 + s * 0.009, z); }, { r: [47, 48, 49], g: LIT, mod: (x, y, z) => (abs(z) < 0.009 ? -0.4 : sin((x - abs(z) * 0.9) * 150) * 0.16 - 0.08) }, { tag: 'body', res, reach: 0.01 });
      S.tube(Array.from({ length: 12 }, (_, i) => { const x = -L * 0.56 + (i / 11) * L * 0.9; return [x, bow(x) - 0.003, 0]; }), 0.0085, 0.005, { r: [47, 48] }, { tag: 'body', res: res * 0.8 });
      S.bake(); S.sun = sun;
    } },
};
