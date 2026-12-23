// Pip, who keeps the lamps lit: a small round bug in a hard shell in plates, like a beetle curled into a ball, with a lit globe on top and
// a short pickaxe across the front. The build, the sizes and the props come from Yoo Sung's sheet. Our own: the colours, the wide face with
// rosy cheeks, soot, freckles and a smile, the copper notches along each plate, the strap in a groove with a saucer and three bent claws
// that hold the globe, and the pickaxe, a horn tied to its handle with cord. 0.65 m tall to the top of the lamp, faces +z, metres, Y up.
const { SHADE } = require('../palette.cjs');
// every ramp changes its hue from shadow to light: green out of deep blue, which makes teal, copper out of plum, peach out of rose.
// WARMED: what the lamp makes of things next to it
const WARMED = [54, 55, 56], SHELL = [32, 33, 34, 34, 14, 14, 12, 35], LIP = [34, 14, 14, 12, 35], BAND = [50, 51, 51], NOTCH = [54, 55, 56], BELLY = { r: [50, 50, 51, 51] }, LIMB = { r: [3, 3, 44, 50] }, FACE = [42, 43, 49, 49, 59], SOOT = { r: [41, 42], line: false }, BLUSH = { r: [31], line: false }, SMILE = { r: [30], line: false };
const INK = { r: [3], line: false }, EYE = { r: [3, 47], line: false }, GLOBE = { r: [2], em: true }, WARM = { r: [59], em: true }, PALE = { r: [49], em: true }, CLAW = { r: [54, 55, 56, 57] }, STRAP = { r: [54, 55, 56, 57] }, HANDLE = { r: [20, 21, 21, 43] }, WRAP = { r: [29, 30, 31] }, HORN = { r: [47, 63, 48, 49] }, CORD = { r: [29, 30, 30] };

// what can be changed without touching the shapes: 1 is as drawn, and all is how tall Pip is next to Candela (she is 1.0 m)
const SIZES = { all: 0.65, face: 1, lamp: 1, pick: 1 };
const SLIDERS = { all: ['how tall', 0.45, 0.9], face: ['face', 0.8, 1.2], lamp: ['lamp, how big', 0.7, 1.3], pick: ['pickaxe, its head', 0.7, 1.3] };

// ---- the shape, in parts of the whole height ----
const RAD = Math.PI / 180, add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const BALL = { c: [0, 0.345, -0.05], r: [0.385, 0.395, 0.37] }, HINGE = [0.05, 0.1], RIM = 53, GROOVES = [70, 90, 113, 140, 169, 199], STRAPPED = 1;   // the shell: a ball, open in front from RIM degrees down. Its plates open like a fan around a line through HINGE (y and z)
const middle = (a) => [0, BALL.c[1] + BALL.r[1] * Math.sin(a * RAD), BALL.c[2] + BALL.r[2] * Math.cos(a * RAD)];   // on the shell, halfway between left and right
// one line over the shell from side to side, through middle(a): where it is at f degrees (0 on his left, 90 on top), and which way is out
function over(a) {
  const m = middle(a), [dy, dz] = unit([m[1] - HINGE[0], m[2] - HINGE[1]]), [rx, ry, rz] = BALL.r, y = HINGE[0] - BALL.c[1], z = HINGE[1] - BALL.c[2];
  const A = (dy / ry) ** 2 + (dz / rz) ** 2, B = (dy * y) / ry ** 2 + (dz * z) / rz ** 2, K = B * B / A - ((y / ry) ** 2 + (z / rz) ** 2 - 1), mid = -B / A, half = Math.sqrt(K / A), wide = rx * Math.sqrt(K);
  const out = (p) => unit(sub(p, BALL.c).map((v, i) => v / BALL.r[i] ** 2)), at = (f, up = 0) => { const s = mid + half * Math.sin(f * RAD), p = [wide * Math.cos(f * RAD), HINGE[0] + dy * s, HINGE[1] + dz * s]; return add(p, out(p), up); };
  return { at, out: (f) => out(at(f)), dy, dz, line: (from, n, up) => Array.from({ length: n }, (_, i) => at(from + ((180 - 2 * from) * i) / (n - 1), up)) };
}
const LAMP_AT = add(middle(GROOVES[STRAPPED]), [0, 0.01, 0]), SHOULDER = [0.21, 0.31, 0.14], ELBOW = [0.305, 0.165, 0.25], HAND = [0.19, 0.23, 0.385], HIP = 0.12;
const BUTT = [0.2, 0.06, 0.37], HEAD = [-0.355, 0.37, 0.26], ALONG = unit(sub(HEAD, BUTT)), BEAK = unit(add([-0.5, -0.85, 0.1], ALONG, -dot([-0.5, -0.85, 0.1], ALONG))), GRIP = add(BUTT, sub(HEAD, BUTT), 0.45), LONG = Math.hypot(...sub(HEAD, BUTT));   // the pickaxe as Pip holds it: from the end of the handle to its head, and which way the long point goes

// ---- turns: a move says where the pickaxe and the hands are, and this works out the arms, so that a hand never leaves the handle ----
const turn = (r, v) => { const [a, b, c] = r.map((q) => q * RAD); let [x, y, z] = v; [x, y] = [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c)]; [x, z] = [x * Math.cos(b) + z * Math.sin(b), z * Math.cos(b) - x * Math.sin(b)]; [y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]; return [x, y, z]; };
const turns = (X, Y, Z) => [Math.atan2(-Z[1], Z[2]) / RAD, Math.asin(Math.max(-1, Math.min(1, Z[0]))) / RAD, Math.atan2(-Y[0], X[0]) / RAD];   // from where the three axes end up
const onto = (a, b) => { const u = unit(a), v = unit(b), n = cross(u, v), c = dot(u, v), q = 1 / (1 + Math.max(c, -0.999)), one = (e) => add(add(e.map((w) => w * c), cross(n, e)), n, dot(n, e) * q); return turns(one([1, 0, 0]), one([0, 1, 0]), one([0, 0, 1])); };   // the shortest turn from one direction to another
const back = (r, v) => [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((e) => dot(turn(r, e), v));
function reach(s, to, out = [0.7, -0.7, 0.2]) {   // brings a hand to a place. s: 1 for his left, -1 for his right. out: where the elbow goes
  const side = (p) => [p[0] * s, p[1], p[2]], from = side(SHOULDER), a = sub(side(ELBOW), from), b = sub(side(HAND), side(ELBOW)), la = Math.hypot(...a), lb = Math.hypot(...b), d = sub(to, from), l = Math.min(la + lb - 0.002, Math.max(0.05, Math.hypot(...d))), n = unit(d), pole = side(out), w = unit(add(pole, n, -dot(pole, n)));
  const along = (la * la + l * l - lb * lb) / (2 * l), elbow = add(n.map((v) => v * along), w, Math.sqrt(Math.max(0, la * la - along * along))), arm = onto(a, elbow), fore = onto(b, back(arm, sub(n.map((v) => v * l), elbow))), L = s > 0 ? 'L' : 'R';
  return { [`arm${L}`]: { rot: arm }, [`fore${L}`]: { rot: fore } };
}
// the pickaxe: where it is at `by` of the handle, which way its head points, and which way the long point does. left, right: how far up the handle
// each hand is. free: where the left hand is instead
function hold(k, at = GRIP, along = ALONG, beak = BEAK, { left = 0.2, right = 0.62, by = 0.45, free, outL, outR } = {}) {
  const u = unit(along), p = unit(add(beak, u, -dot(beak, u))), w = cross(u, p), w0 = cross(ALONG, BEAK), one = (e) => add(add(u.map((v) => v * dot(e, ALONG)), p, dot(e, BEAK)), w, dot(e, w0)), rot = turns(one([1, 0, 0]), one([0, 1, 0]), one([0, 0, 1])), on = (f) => add(at, u, (f - by) * LONG);
  return { held: { pos: sub(on(0.45), GRIP).map((v) => v * k), rot }, ...reach(-1, on(right), outR), ...(free ? reach(1, free, outL) : reach(1, on(left), outL)) };
}

// ---- how Pip moves. Turns are in degrees: a leg goes forward below 0, and what leans forward turns above 0. k: how tall Pip is ----
const wave = (t, every, by, late = 0) => Math.sin((t / every + late) * Math.PI * 2) * by, rise = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); }, mix = (a, b, q) => a.map((v, i) => v + (b[i] - v) * q);
const shut = (t, ...when) => (when.some((at) => t % 5.6 > at && t % 5.6 < at + 0.12) ? 1 : 0);
const moves = (k) => {
  const up = (x, y, z) => [x * k, y * k, z * k];
  // the face: open eyes or happy closed ones, a smile or an open mouth. What isn't shown goes into the head. aside, down: where Pip looks
  const face = (closed = 0, open = 0, aside = 0, down = 0) => { const at = (shown) => [0, 0, -0.1 * k * (1 - shown)]; return { eyes: { pos: at(1 - closed), rot: [down, aside, 0] }, lids: { pos: at(closed), rot: [down, aside, 0] }, smile: { pos: at(1 - open), rot: [down * 0.6, aside * 0.7, 0] }, mouth: { pos: at(open), rot: [down * 0.6, aside * 0.7, 0] } }; };
  const near = (x, y, z) => add(GRIP, [x, y, z]), feet = (y, x = 0) => ({ legL: { pos: up(0, y, 0), rot: [x, 0, 0] }, legR: { pos: up(0, y, 0), rot: [x, 0, 0] } });
  const stand = (t, more = {}) => ({ body: { pos: up(0, wave(t, 2.2, 0.006), 0), rot: [0, 0, wave(t, 4.4, 1.6)] }, head: { rot: [wave(t, 2.2, 1.6, 0.1), wave(t, 4.4, 5, 0.1), 0] }, lamp: { rot: [0, 0, wave(t, 4.4, 2, 0.2)] }, ...hold(k, near(0, wave(t, 2.2, 0.006, 0.15), 0)), ...face(shut(t, 1.2, 3.4, 3.62)), ...more });
  // the swing of the pickaxe, as the body sees it: over his right shoulder, and down into the rock in front. q: 0 is down, 1 is up
  const swing = (q) => hold(k, mix([-0.08, 0.27, 0.49], [-0.19, 0.49, 0.28], q), unit(mix([-0.28, 0.42, 0.9], [-0.3, 0.93, -0.2], q)), unit(mix([0, -1, 0.3], [0.1, 0.25, 1], q)), { left: 0.1, right: 0.34, by: 0.34 });
  return {
    stand,
    walk: (t) => {   // quick, with short steps: a round body on two short legs rolls from side to side
      const every = 0.42, step = Math.abs(wave(t, every, 1)), foot = (s) => ({ pos: up(0, Math.max(0, wave(t, every, 0.045 * s, 0.25)), wave(t, every, 0.07 * s)), rot: [-Math.max(0, wave(t, every, 14 * s)) - 2, 0, 0] });
      return { body: { pos: up(0, 0.012 + step * 0.02, 0), rot: [4, wave(t, every, 6), wave(t, every, 5, 0.25)] }, head: { rot: [-3 + wave(t, every / 2, 2, 0.2), -wave(t, every, 5), -wave(t, every, 4, 0.2)] }, lamp: { rot: [wave(t, every / 2, 3, 0.3), 0, -wave(t, every, 5, 0.12)] }, legL: foot(1), legR: foot(-1), ...hold(k, near(0.01, step * 0.012, 0.01), add(ALONG, [0, wave(t, every, 0.08, 0.1), 0])), ...face(shut(t, 1.6, 4.1)) };
    },
    sit: (t) => {   // leans back on the shell, the pickaxe across the lap, and the feet can't keep still
      const kick = (late) => Math.max(0, wave(t, 1.9, 1, late)) * 9, rest = t % 7.6 > 4.6 && t % 7.6 < 6.7 ? 1 : 0;
      return { body: { pos: up(0, 0.018 + wave(t, 2.8, 0.004), -0.03), rot: [-11, 0, wave(t, 7.6, 1.5)] }, head: { rot: [5 + wave(t, 2.8, 1.6, 0.1), wave(t, 7.6, 9), wave(t, 3.8, 3)] }, lamp: { rot: [2, 0, wave(t, 3.8, 1.5, 0.2)] }, legL: { pos: up(0.01, -0.03, 0), rot: [-52 - kick(0), 16, 0] }, legR: { pos: up(-0.01, -0.03, 0), rot: [-52 - kick(0.5), -16, 0] },
        ...hold(k, [-0.03, 0.17 + wave(t, 2.8, 0.004), 0.36], [-1, 0.16, -0.05], [-0.1, -0.35, 1]), ...face(rest || shut(t, 1.4, 3.1)) };
    },
    look: (t) => {   // eager: the eyes first, then the whole round body with the lamp, and a tilt at what's new
      const spots = [[0, 0, 0], [44, -6, 0], [44, 5, 9], [-40, -4, 0], [-40, 7, -9], [0, -16, 0]], u = (t / 0.95) % spots.length, i = Math.floor(u), a = spots[(i + spots.length - 1) % spots.length], b = spots[i], now = mix(a, b, rise(0.1, 0.34, u - i)), first = mix(a, b, rise(0, 0.1, u - i)), ahead = (n, most) => Math.max(-most, Math.min(most, (first[n] - now[n]) * 0.5 + first[n] * 0.12));
      return stand(t, { body: { pos: up(0, 0.004 + wave(t, 1.9, 0.005) + 0.014 * Math.sin(Math.PI * rise(0.1, 0.34, u - i)), 0), rot: [now[1] * 0.4, now[0] * 0.62, now[2] * 0.6] }, head: { rot: [now[1] * 0.8, now[0] * 0.34, now[2] * 0.6] }, lamp: { rot: [0, 0, (first[0] - now[0]) * 0.12] }, legL: { rot: [0, now[0] * 0.4, 0] }, legR: { rot: [0, now[0] * 0.4, 0] }, ...face(u - i > 0.04 && u - i < 0.13 && i % 2 ? 1 : 0, 0, ahead(0, 9), ahead(1, 6)) });
    },
    talk: (t) => {   // eager, with a small stutter: the first sound comes three times, each with a jolt, and then the rest all at once
      const u = t % 4.4, said = [[0, 0.09], [0.2, 0.29], [0.4, 0.62], [0.74, 0.86], [0.98, 1.16], [1.28, 1.4], [1.54, 1.86], [2.4, 2.49], [2.6, 2.86], [2.98, 3.1], [3.22, 3.4], [3.52, 3.86]], open = said.some(([a, b]) => u >= a && u < b) ? 1 : 0, jolt = [0, 0.2, 0.4, 2.4, 2.6].reduce((n, a) => n + (u >= a && u < a + 0.2 ? Math.sin(((u - a) / 0.2) * Math.PI) : 0), 0), tell = rise(0.4, 0.7, u) * (1 - rise(1.7, 2.1, u)) + rise(2.6, 2.9, u) * (1 - rise(3.7, 4.1, u)), nod = Math.sin(u * 12) * tell;
      return stand(t, { body: { pos: up(0, 0.005 + 0.012 * jolt, 0), rot: [3 + 2 * tell + 2 * jolt, wave(t, 4.4, 5), nod * 0.8] }, head: { pos: up(0, 0, 0.012 * jolt), rot: [2 - 4 * jolt + nod * 2.6, wave(t, 4.4, 6, 0.1), wave(t, 2.2, 3)] }, lamp: { rot: [-2 * jolt - nod, 0, nod * 1.2] }, ...hold(k, near(0, 0.004, 0), ALONG, BEAK, { free: mix([0.25, 0.17, 0.34], [0.4, 0.33 + 0.05 * Math.sin(u * 9), 0.34], tell) }), ...face(u > 2.02 && u < 2.16 ? 1 : 0, open) });
    },
    hum: (t) => {   // a tune while working: from side to side on each beat, the head hops, a foot taps, and the eyes are closed for half of it
      const beat = 0.56, side = wave(t, beat * 2, 1), hop = Math.abs(wave(t, beat * 2, 1, 0.25)), late = wave(t, beat * 2, 1, -0.07), u = (t / beat) % 8;
      return { body: { pos: up(side * 0.012, 0.012 * hop, 0), rot: [0, side * 5, -side * 7] }, head: { pos: up(0, 0.024 * hop, 0.006 * hop), rot: [-3 - 3 * hop, side * 5, -side * 5] }, lamp: { rot: [0, 0, late * 5] }, legL: { rot: [-14 * Math.max(0, side), 0, 0] }, legR: { rot: [-14 * Math.max(0, -side), 0, 0] }, ...hold(k, near(-side * 0.012, 0.012 + 0.014 * hop, 0.012), add(ALONG, [0, late * 0.1, 0])), ...face(u > 3.5 && u < 7.5 ? 1 : 0) };
    },
    mine: (t) => {   // both hands: up over the right shoulder, down with a jolt, and it sticks for a moment
      const u = (t % 1.2) / 1.2, q = rise(0.1, 0.52, u) * (1 - rise(0.62, 0.73, u) ** 2), hit = u > 0.73 ? Math.exp(-(u - 0.73) * 22) * Math.sin((u - 0.73) * 90) : 0, toes = rise(0.3, 0.52, u) * (1 - rise(0.6, 0.7, u));
      return { body: { pos: up(0, 0.03 * toes + 0.008 * hit, -0.01 - 0.03 * q), rot: [9 - 15 * q - hit * 2, 6 - 26 * q, 2 * q] }, head: { rot: [-4 + 6 * q + hit * 3, -4 + 18 * q, 0] }, lamp: { rot: [4 * (1 - q) - hit * 7, 0, -3 * q] }, ...feet(0.03 * toes, 12 * toes), ...swing(q), ...face(u > 0.66 && u < 0.86 ? 1 : 0) };
    },
    light: (t) => {   // up on the toes, the lamp held up to one that's 1.1 m up at a door. At 2.2 s a spark is over there, and then down again, pleased
      const u = t % 5.4, dip = rise(0.3, 0.55, u) * (1 - rise(0.55, 0.75, u)), high = rise(0.55, 1.05, u) * (1 - rise(3.4, 3.9, u)), shake = high * Math.sin(t * 23) * 0.8, fly = u > 1.5 && u < 2.2 ? (u - 1.5) / 0.7 : 0, pleased = u > 4.1 && u < 5 ? 1 : 0, bounce = pleased * Math.abs(Math.sin(((u - 4.1) / 0.45) * Math.PI)), way = fly * fly * (3 - 2 * fly);
      return { body: { pos: up(0, 0.004 - 0.012 * dip + 0.2 * high + 0.02 * bounce, 0.03 * high), rot: [5 * dip + 7 * high, 0, shake * 0.7] }, head: { pos: up(0, 0.01 * high, 0), rot: [4 * dip - 15 * high - 3 * bounce, 0, shake] }, lamp: { rot: [6 * high, 0, shake] }, spark: { pos: up(Math.sin(fly * Math.PI * 2) * 0.05, way * 0.5 + Math.sin(fly * Math.PI) * 0.06, way * 0.24) }, ...feet(0.1 * high + 0.02 * bounce, 35 * high),
        ...hold(k, near(-0.03 * high, -0.01 * high, 0), ALONG, BEAK, { free: mix([0.02, 0.13, 0.37], [0.4, 0.61, 0.2], high), outL: mix([0.7, -0.7, 0.2], [1, 0, -0.1], high) }), ...face(pleased || (u > 2.5 && u < 2.62) ? 1 : 0, 0, 0, -7 * high) };
    },
    glad: (t) => {   // little jumps with one arm up
      const every = 0.52, u = (t / every) % 1, on = Math.min(1, u / 0.78), air = 4 * on * (1 - on), land = u > 0.78 ? Math.sin(((u - 0.78) / 0.22) * Math.PI) : 0, side = wave(t, every * 4, 1), i = Math.floor(t / every) % 4;
      return { body: { pos: up(0, 0.17 * air - 0.008 * land, 0), rot: [-3 * air + 4 * land, side * 9, side * 4] }, head: { rot: [-6 * air + 4 * land, 0, -side * 5] }, lamp: { rot: [5 * land - 3 * air, 0, -side * 4] }, legL: { pos: up(0, 0.17 * air, 0), rot: [20 * air, 8 * air, 0] }, legR: { pos: up(0, 0.17 * air, 0), rot: [20 * air, -8 * air, 0] },
        ...hold(k, near(-0.01, 0.02 * air, 0.01), add(ALONG, [0, 0.12 * air, 0]), BEAK, { free: [0.43 + 0.03 * wave(t, every / 2, 1), 0.6, 0.19], outL: [1, 0, -0.1] }), ...face(i > 1 ? 1 : 0, 1) };
    },
  };
};

// everything Pip is made of, k times as big
function sized(S, k) {
  const v = (a) => a.map((n) => n * k), f = (r) => (typeof r === 'function' ? (t) => r(t) * k : Array.isArray(r) ? v(r) : r * k), m = (mat) => (mat.mod ? { ...mat, mod: (x, y, d, ...rest) => mat.mod(x / k, y / k, d / k, ...rest) } : mat);
  return { ball: (c, r, mat, o) => S.ball(v(c), f(r), m(mat), o), box: (c, h, mat, o) => S.box(v(c), v(h), m(mat), o), torus: (c, R, r, mat, o) => S.torus(v(c), R * k, r * k, m(mat), o), lathe: (c, h, r, mat, o) => S.lathe(v(c), h * k, f(r), m(mat), o), tube: (pts, a, b, mat, o) => S.tube(pts.map(v), f(a), b * k, m(mat), o), join: (...all) => S.join(...all), light: (at, r, s, sh = true) => S.lights.push({ p: v(at), r: r * k, s, sh }) };
}

function model(sizes = {}) {
  const z = { ...SIZES, ...sizes }, k = z.all, w = z.face, FACE_AT = [0, 0.46, 0.12], WIDE = [0.25 * w, 0.2 * w, 0.185 * w], GLOBE_R = 0.125 * z.lamp;
  const PARTS = {
    root: { pivot: [0, 0, 0] }, body: { pivot: [0, 0.06, 0], parent: 'root' }, head: { pivot: [0, 0.34, 0.08], parent: 'body' }, lamp: { pivot: LAMP_AT, parent: 'body' }, spark: { pivot: add(LAMP_AT, [0, GLOBE_R, 0]), parent: 'lamp' },
    eyes: { pivot: FACE_AT, parent: 'head' }, lids: { pivot: FACE_AT, parent: 'head' }, smile: { pivot: FACE_AT, parent: 'head' }, mouth: { pivot: FACE_AT, parent: 'head' }, held: { pivot: GRIP, parent: 'body' },
  };
  for (const [L, s] of [['L', 1], ['R', -1]]) { const side = ([x, y, d]) => [s * x, y, d]; PARTS[`arm${L}`] = { pivot: side(SHOULDER), parent: 'body' }; PARTS[`fore${L}`] = { pivot: side(ELBOW), parent: `arm${L}` }; PARTS[`leg${L}`] = { pivot: [s * 0.115, HIP, 0.16], parent: 'root' }; }
  for (const p of Object.values(PARTS)) p.pivot = p.pivot.map((v) => v * k);

  function sculpt(S0, { res = 0.0142 } = {}) {
    const S = sized(S0, k), part = (tag, fine = 1) => ({ tag, res: res * fine }), held = { hold: true, r: 0 }, light = { target: { castsShadow: false } }, sun = S0.sun, was = S0.lights.length;
    S0.sun = [-0.33, 0.88, 0.34];   // light from high up: it's baked in and turns with Pip, and light from one side would turn too
    const front = (x, y, out = 0) => { const a = (x / WIDE[0]) ** 2 + ((y - FACE_AT[1]) / WIDE[1]) ** 2; return [x, y, FACE_AT[2] + WIDE[2] * Math.sqrt(Math.max(0, 1 - a)) + out]; };
    const arc = (x, y, half, bend, out) => Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1; return front(x + u * half, y + bend * (1 - u * u), out); });

    // ---- what isn't always there is baked first, by itself ----
    for (const s of [1, -1]) S.tube(arc(s * 0.106 * w, 0.495, 0.056 * w, 0.066, 0.003), 0.0115, 0.0115, INK, part('lids', 0.5));   // closed eyes: two happy arches
    S.ball(front(0, 0.385, -0.003), [0.042, 0.034, 0.02], INK, part('mouth', 0.5)); S.ball(front(0, 0.374, 0.009), [0.024, 0.014, 0.01], { r: [30, 31], line: false }, part('mouth', 0.4)); S0.bake();   // and an open mouth
    S.ball(add(LAMP_AT, [0, GLOBE_R, 0]), 0.046, GLOBE, part('spark', 0.6)); S0.bake();   // a spark from the lamp, inside the globe until it flies to another lamp
    S0.lathe([0, -0.004, 0], 0.024, 0.34 * k, SHADE, { ...part('root', 1.4), ...light }); S0.bake();   // the shadow on the ground

    // ---- the lamp's light: it falls on the shell under it, and a little of it on the face ----
    S.light(add(LAMP_AT, [0, GLOBE_R, 0]), 0.5, 1.7); S.light([0, 0.84, 0.3], 0.34, 1, false); const mask = S0.mask; S0.mask = (x, y, d) => 1 - 0.7 * Math.max(0, 1 - Math.hypot(x / k, y / k - LAMP_AT[1], d / k - LAMP_AT[2]) / 0.5);   // next to the lamp the sun counts for less

    // ---- the shell: a ball, cut into plates along lines that meet at both sides. In the grooves the darker inside shows ----
    const flat = (l, m = 1) => ({ ax: [[1, 0, 0], [0, l.dy * m, l.dz * m], [0, -l.dz * m, l.dy * m]] }), rim = over(RIM), grooves = GROOVES.map(over), hinge = [0, ...HINGE], shell = { r: SHELL, g: WARMED, b: -0.1 };
    const opened = (body, mat) => { const n = [0, -rim.dz, rim.dy]; return S.join('cut', S.join('cut', body, S.box(add(hinge, n, 1), [1, 1, 1], mat, { ...held, ...flat(rim) }), held), S.box([0, -0.985, 0], [1, 1, 1], mat, held), held); };
    let plates = opened(S.ball(BALL.c, BALL.r, shell, held), shell);
    grooves.forEach((l, i) => { plates = S.join('cut', plates, S.box(add(hinge, [0, l.dy, l.dz], 0.5), [1, 0.5, i === STRAPPED ? 0.042 : 0.034], shell, { ...held, ...flat(l) }), i === grooves.length - 1 ? { ...part('body'), r: 0 } : held); });
    const inside = { r: BAND, g: [54, 54, 55] }; S.join('cut', opened(S.ball(BALL.c, BALL.r.map((r) => r * 0.955), inside, held), inside), S.box([0, -2, 0], [0.1, 0.1, 0.1], inside, held), { ...part('body', 1.1), r: 0 });
    S.tube(rim.line(-8, 25, -0.012), 0.024, 0.024, { r: LIP, g: WARMED }, part('body', 0.8));   // the rim over the face
    [RIM, ...GROOVES].slice(0, 6).forEach((a, i) => { const l = over((a + GROOVES[i]) / 2); for (const f of [90, 50, 130, 14, 166]) { if (i < 2 && f === 90) continue; const n = l.out(f), x = unit(cross(n, cross([1, 0, 0], n))), y = cross(n, x); S.ball(l.at(f, -0.006), [0.017, 0.03, 0.014], { r: NOTCH }, { ...part('body', 0.6), ax: [x, y.map((v) => -v), n.map((v) => v)] }); } });   // worn notches along each plate
    S.ball([0, 0.27, 0.05], [0.262, 0.255, 0.235], BELLY, part('body', 1.3));   // what the shell hides, all but the front

    // ---- the lamp: a strap in a groove, a saucer, three bent claws, and the globe in them ----
    S.tube(grooves[STRAPPED].line(4, 25, -0.006), 0.025, 0.025, STRAP, part('body', 0.8));
    const [, ly, lz] = LAMP_AT, gy = ly + GLOBE_R; S.ball([0, ly + 0.002, lz], [0.088, 0.024, 0.088], CLAW, part('lamp', 0.7));
    for (const a of [62, 180, 298]) S.tube(Array.from({ length: 9 }, (_, i) => { const q = (28 + i * 8.2) * RAD, r = GLOBE_R * 1.06 + (i > 6 ? (i - 6) * 0.007 : 0); return [Math.sin(a * RAD) * Math.sin(q) * r, gy - Math.cos(q) * r, lz + Math.cos(a * RAD) * Math.sin(q) * r]; }), 0.0185, 0.0165, CLAW, part('lamp', 0.55));
    S.ball([0, gy, lz], GLOBE_R, GLOBE, part('lamp', 0.8)); S.ball([0, gy - 0.017, lz - 0.004], GLOBE_R * 0.985, WARM, part('lamp', 0.8)); const hi = unit([-0.46, 0.62, 0.64]); S.ball(add([0, gy, lz], hi, GLOBE_R * 0.93), GLOBE_R * 0.27, PALE, part('lamp', 0.6));   // it shines by itself: warmer below, and palest at one spot

    // ---- the face, tucked under the rim: wide, with round cheeks, two big eyes close together, soot, freckles and a small smile ----
    S.ball(FACE_AT, WIDE, { r: FACE, b: 0.14, g: [57, 59, 59], mod: (x, y, d, ny) => (ny < 0 ? -ny * 0.4 : ny > 0.5 ? (ny - 0.5) * 0.5 : -0.05) }, part('head', 0.9)); S0.bake();   // baked before the eyes, or there'd be holes behind them when they close
    for (const s of [1, -1]) {
      const at = front(s * 0.106 * w, 0.515, -0.012), n = unit(sub(at, FACE_AT).map((v, i) => v / WIDE[i] ** 2)), x = unit(cross([0, 1, 0], n)), y = cross(n, x), spot = add(add(add(at, x, -0.02), y, 0.036), n, 0.027);
      S.ball(at, [0.064 * w, 0.07 * w, 0.034], { ...EYE, mod: (a, b, c) => (Math.hypot(a - spot[0], b - spot[1], c - spot[2]) < 0.0115 ? 1 : -1) }, { ...part('eyes', 0.5), ax: [x, y, n] });   // the light spot is painted on
    }
    for (const s of [1, -1]) S.ball(front(s * 0.176 * w, 0.44, -0.008), [0.037, 0.026, 0.016], BLUSH, part('head', 0.5));
    S.ball(front(-0.115 * w, 0.398, -0.008), [0.03, 0.015, 0.014], SOOT, part('head', 0.5)); for (const [x, y] of [[0.112, 0.408], [0.14, 0.392], [0.108, 0.38]]) S.ball(front(x * w, y, -0.004), 0.0115, SOOT, part('head', 0.4));
    S.tube(arc(0, 0.402, 0.05, -0.024, 0), 0.01, 0.01, SMILE, part('smile', 0.45));

    // ---- short legs with pointed feet, and short arms ----
    for (const [L, s] of [['L', 1], ['R', -1]]) {
      const side = ([x, y, d]) => [s * x, y, d], leg = part(`leg${L}`, 0.75);
      S.tube([[s * 0.115, 0.3, 0.1], [s * 0.115, 0.14, 0.15], [s * 0.118, 0.045, 0.19]], 0.036, 0.034, LIMB, leg); S.ball([s * 0.118, 0.04, 0.2], 0.038, LIMB, leg); S.tube([[s * 0.118, 0.036, 0.2], [s * 0.13, 0.032, 0.29], [s * 0.144, 0.02, 0.385]], 0.04, 0.012, LIMB, leg);
      S.tube([SHOULDER, ELBOW].map(side), 0.027, 0.026, LIMB, part(`arm${L}`, 0.7)); S.ball(side(ELBOW), 0.027, LIMB, part(`arm${L}`, 0.7)); S.tube([ELBOW, HAND].map(side), 0.026, 0.025, LIMB, part(`fore${L}`, 0.7)); S.ball(side(HAND), 0.04, LIMB, part(`fore${L}`, 0.65));
    }
    S0.bake();

    // ---- the pickaxe: a horn with one long curved point and one blunt end, tied to a worn handle with cord ----
    const at = (up, out, d = 0) => add(add(add(HEAD, ALONG, up), BEAK, out), cross(ALONG, BEAK), d), pick = (fine) => ({ ...part('held', fine), ...light }), big = z.pick;
    S.tube([BUTT, GRIP, at(0.045, 0)], 0.025, 0.025, HANDLE, pick(0.7)); S.ball(BUTT, 0.032, HANDLE, pick(0.7)); S.tube([add(BUTT, ALONG, 0.05), add(BUTT, ALONG, LONG * 0.42)], 0.029, 0.029, WRAP, pick(0.7));   // red cloth where the hands are
    S.tube(Array.from({ length: 15 }, (_, i) => { const q = -0.125 + i * 0.0295; return at(-q * q * 0.95, q * big); }), (t) => 0.034 * Math.pow(1 - Math.pow(Math.max(0, t - 0.2) / 0.8, 1.6), 0.8) + 0.006, 0.006, HORN, pick(0.6)); S.ball(at(-0.015, -0.125 * big), 0.038, HORN, pick(0.6));
    for (const s of [1, -1]) S.tube(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return at(Math.sin(a) * 0.036 * s, Math.sin(a) * 0.036, Math.cos(a) * 0.042); }), 0.0125, 0.0125, CORD, pick(0.5));
    S0.bake(); S0.lights.length = was; S0.mask = mask;
    S0.sun = sun;   // the light is worked out in the bake, so it has to come before the sun goes back
  }
  return { name: 'Pip, who keeps the lamps', sheet: 'npc-pip-spec.md', SIZES: z, SLIDERS, NEEDED: ['root', 'body', 'head', 'lamp', 'held', 'legL', 'legR'], PARTS, MOVES: moves(k), sculpt };
}
module.exports = { pip: { ...model(), model } };
