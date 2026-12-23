// Oddle, who keeps the lookout: an old beetle standing on end, tall, thin and hunched, with a pale egg of a face, two slim horns and long
// dark wing cases that hang down to the ground like a coat, open in front. The build, the sizes and the parts come from Yoo Sung's
// sheet. Our own: the colours; the long grey brows that hang down past the sides of the face, and the lined forehead; the rings on the horns, and the
// tip that broke off one of them, which is now the pin that holds the coat together; the rows of pits in the wing cases, and their worn hem.
// 0.95 m tall to the tips of the horns, faces +z, metres, Y up.
const { SHADE } = require('../palette.cjs');
const FACE = { r: [42, 43, 49, 49, 49, 49], b: 0.1 }, INK = { r: [3], line: false }, EYE = { r: [3, 48], line: false }, LID = { r: [42, 43], line: false }, LINE = { r: [43], line: false }, HAIR = { r: [62, 63, 63, 48, 49], fl: { nd: true } };
const HORN = [44, 54, 55, 42, 43, 49], SHELL = [33, 34, 34, 61, 61], COAT = [44, 44, 33, 33, 46, 61], RIM = { r: [29, 30, 30, 31] }, BELLY = [29, 29, 30, 30, 31], LIMB = { r: [50, 50, 51, 51] }, CORD = { r: [22, 23] }, PIN = { r: [21, 17, 17, 18] };

// what can be changed without touching the shapes: 1 is as drawn, and all is how tall Oddle is next to Candela (she is 1.0 m)
const SIZES = { all: 0.95, head: 1, horns: 1, brows: 1, coat: 1 };
const SLIDERS = { all: ['how tall', 0.7, 1.2], head: ['head', 0.85, 1.2], horns: ['horns, how long', 0.6, 1.3], brows: ['brows, how long', 0.5, 1.3], coat: ['coat, how wide', 0.85, 1.2] };

// ---- how Oddle moves: slowly. Turns are in degrees: a leg goes forward below 0, a knee bends above 0, what leans forward turns above 0 ----
const wave = (t, every, by, late = 0) => Math.sin((t / every + late) * Math.PI * 2) * by, rise = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
const shut = (t, ...when) => (when.some((at) => t % 7.2 > at && t % 7.2 < at + 0.2) ? 1 : 0);
const HIP = 0.36, FLOOR = 0.09;   // FLOOR: how high the hips are when sitting
const moves = (k) => {
  const SHADES = [[-37, 59, -112], [2, -78, 0]], TELL = [[-7, 33, 5], [42, 1, -40]];   // the arm turns for a hand over the eyes, and for an open hand
  const AWAY = { pos: [0, -60, 0] };
  // the face. mouth: 0 the frown, 1 the frown gives way, 2 it's open. glad: the brows lift. aside, down: where the eyes go
  const face = ({ closed = 0, mouth = 0, glad = 0, aside = 0, down = 0, sway = 0 } = {}) => { const to = (shown) => [0, 0, -0.1 * k * (1 - shown)], brow = (s) => ({ pos: [0, 0.01 * k * glad, 0], rot: [sway, 0, s * 9 * glad] }); return { eyes: { pos: to(1 - closed), rot: closed ? [0, 0, 0] : [down, aside, 0] }, lids: { pos: to(closed), rot: closed ? [down, aside, 0] : [0, 0, 0] }, frown: { pos: to(mouth === 0 ? 1 : 0) }, mild: { pos: to(mouth === 1 ? 1 : 0) }, open: { pos: to(mouth === 2 ? 1 : 0) }, browL: brow(1), browR: brow(-1) }; };
  const breath = (t, more = {}) => ({ body: { pos: [0, wave(t, 4.4, 0.004 * k), 0], rot: [wave(t, 4.4, 0.7), 0, 0] }, head: { rot: [wave(t, 4.4, 1.2, 0.15), 0, 0] }, caseL: { rot: [0, 0, wave(t, 4.4, 0.5) + 0.5] }, caseR: { rot: [0, 0, -wave(t, 4.4, 0.5) - 0.5] }, nest: AWAY, ...more });
  const down = (FLOOR - HIP) * k, LEGS = { legL: { pos: [0, down, 0], rot: [-97, 9, 0] }, legR: { pos: [0, down, 0], rot: [-97, -9, 0] }, shinL: { rot: [97, 0, 0] }, shinR: { rot: [97, 0, 0] } };
  return {
    stand: (t) => breath(t, { head: { rot: [2 + wave(t, 4.4, 1.2, 0.15), wave(t, 9.6, 6), wave(t, 9.6, 1.5, 0.2)] }, ...face({ closed: shut(t, 1.6, 5.1), sway: wave(t, 4.4, 2, 0.3) }) }),
    walk: (t) => {   // slow and careful, on small steps, with the hands folded in front
      const every = 1.5, s = wave(t, every, 1), step = Math.abs(s), foot = (n) => ({ pos: [0, Math.max(0, wave(t, every, 0.022 * k * n, 0.25)), -s * n * 0.062 * k], rot: [s * n * 4, 0, 0] });
      return { body: { pos: [0, step * 0.008 * k, 0], rot: [4 + wave(t, every / 2, 0.8), wave(t, every, 3), wave(t, every, 1.6, 0.25)] }, head: { rot: [wave(t, every / 2, 2, 0.2), -wave(t, every, 2.5), -wave(t, every, 1.4, 0.2)] }, ...face({ closed: shut(t, 2.2, 6), sway: wave(t, every / 2, 5, 0.35) }), nest: AWAY,
        legL: foot(1), legR: foot(-1), caseL: { rot: [-3 + s * 2.2, 0, 1.5 + step] }, caseR: { rot: [-3 - s * 2.2, 0, -1.5 - step] }, armL: { rot: [wave(t, every, 1.5), 0, 0] }, armR: { rot: [wave(t, every, 1.5), 0, 0] } };
    },
    sit: (t) => ({ ...breath(t), body: { pos: [0, down + wave(t, 4.4, 0.003 * k), 0], rot: [6, 0, 0] }, head: { rot: [-22 + wave(t, 4.4, 1.2, 0.15), wave(t, 12, 9), 0] }, ...face({ closed: shut(t, 1.9, 5.6), sway: -8 + wave(t, 1.9, 3) + wave(t, 1.1, 2) }), caseL: AWAY, caseR: AWAY, nest: {}, ...LEGS, armL: { rot: [-6, -43, 21] }, foreL: { rot: [40, 41, -77] }, armR: { rot: [-24, 1, 0] }, foreR: { rot: [23, -12, 32] } }),
    look: (t) => {   // something worries Oddle: the eyes first, and then slowly the head
      const spots = [[0, 0, 0], [32, 0, 0], [32, 10, 6], [-30, 2, 0], [-22, 13, -6], [0, -12, 0]], u = (t / 1.8) % spots.length, i = Math.floor(u), a = spots[(i + spots.length - 1) % spots.length], b = spots[i], to = (from, till) => { const j = rise(from, till, u - i); return a.map((v, n) => v + (b[n] - v) * j); }, now = to(0.1, 0.5), first = to(0, 0.08), ahead = (n, most) => Math.max(-most, Math.min(most, (first[n] - now[n]) * 0.5));
      return breath(t, { body: { pos: [0, wave(t, 4.4, 0.004 * k), 0], rot: [Math.max(0, now[1]) * 0.3, now[0] * 0.2, 0] }, head: { rot: [now[1], now[0] * 0.8, now[2]] }, ...face({ closed: i % 2 && u - i > 0.03 && u - i < 0.12 ? 1 : 0, aside: ahead(0, 9), down: ahead(1, 5), sway: (first[1] - now[1]) * 0.4 }) });
    },
    talk: (t) => {   // haltingly, with a slow shake of the head, and one hand that opens
      const says = Math.sin(t * Math.PI * 2 / 0.6) > 0.1 && t % 4.8 < 3.6, soft = rise(0.2, 1, t % 4.8) * (1 - rise(3.3, 4.4, t % 4.8));
      return breath(t, { head: { rot: [3 + wave(t, 1.2, 1.8), wave(t, 2.4, 6) * soft, wave(t, 4.8, 3)] }, ...face({ closed: shut(t, 1.3, 4.9), mouth: says ? 2 : 0, sway: wave(t, 1.2, 4, 0.2) }), armL: { rot: TELL[0].map((v) => v * soft) }, foreL: { rot: TELL[1].map((v, n) => v * soft + (n ? 0 : wave(t, 1.2, 4) * soft)) } });
    },
    watch: (t) => {   // a hand over the eyes, and slowly along the whole horizon and back
      const at = wave(t, 9, 1), turn = at * 26;
      return breath(t, { body: { pos: [0, wave(t, 4.5, 0.003 * k), 0], rot: [8, turn, 0] }, head: { rot: [-6, at * 5, 0] }, ...face({ closed: t % 9 > 4.4 && t % 9 < 4.6 ? 1 : 0, aside: Math.cos((t / 9) * Math.PI * 2) * 5, sway: wave(t, 4.5, 3) }), armR: { pos: [-0.012 * k, 0.04 * k, 0.03 * k], rot: SHADES[0] }, foreR: { rot: SHADES[1] } });
    },
    greet: (t) => {   // one hand comes up, a slow and deep nod, and the frown gives way: somebody came
      const u = t % 5, up = rise(0.1, 1, u) * (1 - rise(3.7, 4.8, u)), nod = rise(1, 1.7, u) * (1 - rise(2.1, 2.9, u));
      return breath(t, { body: { pos: [0, wave(t, 5, 0.004 * k), 0], rot: [5 * nod, 0, -2 * up] }, head: { rot: [15 * nod - 5 * up, 0, 5 * up] }, ...face({ closed: nod > 0.7 ? 1 : 0, mouth: up > 0.5 ? 1 : 0, glad: up, sway: -8 * nod }), armL: { rot: [-65 * up, 23 * up, 45 * up] }, foreL: { rot: [39 * up, 0, (-114 + wave(t, 1.25, 5)) * up] } });
    },
  };
};

// everything Oddle is made of, k times as big
function sized(S, k) {
  const v = (a) => a.map((n) => n * k), f = (r) => (typeof r === 'function' ? (t) => r(t) * k : Array.isArray(r) ? v(r) : r * k), m = (mat) => (mat.mod ? { ...mat, mod: (x, y, d, ...rest) => mat.mod(x / k, y / k, d / k, ...rest) } : mat);
  return { ball: (c, r, mat, o) => S.ball(v(c), f(r), m(mat), o), box: (c, h, mat, o) => S.box(v(c), v(h), m(mat), o), torus: (c, R, r, mat, o) => S.torus(v(c), R * k, r * k, m(mat), o), lathe: (c, h, r, mat, o) => S.lathe(v(c), h * k, f(r), m(mat), o), tube: (pts, a, b, mat, o) => S.tube(pts.map(v), f(a), b * k, m(mat), o), join: (...all) => S.join(...all),
    solid: (c, br, sd, sample, mat, o) => S.solid(v(c), br * k, (x, y, d) => sd(x / k, y / k, d / k) * k, (res, to) => sample(res / k, (x, y, d) => to(x * k, y * k, d * k)), m(mat), o) };
}
// a smooth line through points [y, value], from the ground up
const curve = (pts) => (y) => { const n = pts.length - 1; let i = 0; while (i < n - 1 && y > pts[i + 1][0]) i++; const p = (j) => pts[Math.max(0, Math.min(n, j))][1], u = Math.max(0, Math.min(1, (y - pts[i][0]) / (pts[i + 1][0] - pts[i][0]))), [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)]; return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a))); };

// a body that's oval all the way up. wide, back, front: how far it goes at each height. cut: { side, open, from }: only one half of it (side 1
// is Oddle's left), and in front of `from` it's open by so much on each side of the middle
function hull(S, { y0, y1, wide, back, front, cut }, mat, o) {
  const at = (y) => { const b = back(y), f = front(y); return [wide(y), (f - b) / 2, (f + b) / 2]; }, mid = (y0 + y1) / 2, high = y1 - y0;
  const sd = (x, h, d) => {
    const y = h + mid, [a, b, c] = at(Math.max(y0, Math.min(y1, y))), q = Math.hypot(x / a, (d - c) / b), round = (q - 1) * Math.min(a, b) * 0.85; let out = Math.max(round, y0 - y, y - y1);
    if (cut) out = Math.max(out, 0.001 - cut.side * x, Math.min(cut.open(y) - cut.side * x, d - cut.from));
    return out;
  };
  const sample = (res, to) => {
    const rows = Math.ceil((high / res) * 1.15);
    for (let j = 0; j < rows; j++) {
      const y = y0 + ((j + 0.5) / rows) * high, [a, b, c] = at(y), n = Math.ceil((Math.PI * 2 * Math.max(a, b)) / res);
      for (let i = 0; i < n; i++) { const q = ((i + j * 0.5) / n) * Math.PI * 2, x = Math.sin(q) * a, d = c + Math.cos(q) * b; if (!cut || (cut.side * x > 0 && (cut.side * x > cut.open(y) || d < cut.from))) to(x, y - mid, d); }
      if (cut) { const x = cut.side * cut.open(y), end = c + b * Math.sqrt(Math.max(0, 1 - (x / a) ** 2)); for (let d = cut.from; d < end; d += res) to(x, y - mid, d); }
    }
    for (const y of [y0, y1]) { const [a, b, c] = at(y); for (let x = -a; x < a; x += res) for (let d = -b; d < b; d += res) if (Math.hypot(x / a, d / b) < 1 && (!cut || (cut.side * x > 0 && (cut.side * x > cut.open(y) || c + d < cut.from)))) to(x, y - mid, c + d); }
  };
  S.solid([0, mid, 0], 0.45, sd, sample, mat, o);
}

function model(sizes = {}) {
  const z = { ...SIZES, ...sizes }, k = z.all, w = z.head, c = z.coat;
  // in parts of the whole height, from the ground up: the hips, the neck, the middle of the head, its top
  const NECK = 0.61, MID = 0.72, HZ = 0.095, HR = [0.107 * w, 0.126 * w, 0.103 * w], TIP = 1 * Math.PI / 180, EYES = MID + 0.018 * w, MOUTH = MID - 0.06 * w;
  const SHOULDER = [0.124, 0.53, 0.075], ELBOW = [0.156, 0.41, 0.108], HAND = [0.02, 0.335, 0.198], KNEE = [0.06, 0.19, 0.06], FOOT = [0.05, 0.03, 0.09];
  // the coat, standing and sitting: [height, how far] to the sides, to the back and to the front, and how far it's open
  const LONG = { y0: 0.026, y1: 0.6, wide: curve([[0, 0.236 * c], [0.08, 0.232 * c], [0.2, 0.21 * c], [0.33, 0.184 * c], [0.45, 0.156 * c], [0.55, 0.128 * c], [0.63, 0.09 * c]]), back: curve([[0, -0.162], [0.1, -0.178], [0.25, -0.196], [0.4, -0.195], [0.5, -0.168], [0.58, -0.11], [0.63, -0.06]]), front: curve([[0, 0.165], [0.1, 0.158], [0.25, 0.144], [0.4, 0.131], [0.5, 0.122], [0.58, 0.105], [0.63, 0.085]]) }, OPEN = curve([[0, 0.092], [0.2, 0.072], [0.4, 0.046], [0.52, 0.034], [0.62, 0.03]]);
  const LOW = { y0: 0.008, y1: 0.33, wide: curve([[0, 0.262 * c], [0.05, 0.256 * c], [0.13, 0.222 * c], [0.23, 0.178 * c], [0.3, 0.14 * c], [0.36, 0.1 * c]]), back: curve([[0, -0.25], [0.05, -0.245], [0.13, -0.222], [0.23, -0.18], [0.3, -0.12], [0.36, -0.06]]), front: curve([[0, 0.2], [0.05, 0.195], [0.13, 0.17], [0.23, 0.13], [0.3, 0.1], [0.36, 0.08]]) }, WIDE_OPEN = curve([[0, 0.125], [0.15, 0.11], [0.25, 0.07], [0.33, 0.04]]);
  const PARTS = {
    root: { pivot: [0, 0, 0] }, body: { pivot: [0, HIP, 0], parent: 'root' }, head: { pivot: [0, NECK, 0.05], parent: 'body' }, eyes: { pivot: [0, MID, HZ], parent: 'head' }, lids: { pivot: [0, MID, HZ], parent: 'head' }, frown: { pivot: [0, MID, HZ], parent: 'head' }, mild: { pivot: [0, MID, HZ], parent: 'head' }, open: { pivot: [0, MID, HZ], parent: 'head' },
    browL: { pivot: [0.05, MID + 0.06, HZ + 0.08], parent: 'head' }, browR: { pivot: [-0.05, MID + 0.06, HZ + 0.08], parent: 'head' },
    caseL: { pivot: [0.06, 0.58, 0], parent: 'body' }, caseR: { pivot: [-0.06, 0.58, 0], parent: 'body' }, nest: { pivot: [0, 0, 0], parent: 'root' },
  };
  for (const [L, s] of [['L', 1], ['R', -1]]) { const m = ([x, y, d]) => [s * x, y, d]; Object.assign(PARTS, { [`arm${L}`]: { pivot: m(SHOULDER), parent: 'body' }, [`fore${L}`]: { pivot: m(ELBOW), parent: `arm${L}` }, [`leg${L}`]: { pivot: m([0.045, HIP, -0.02]), parent: 'root' }, [`shin${L}`]: { pivot: m(KNEE), parent: `leg${L}` } }); }
  for (const p of Object.values(PARTS)) p.pivot = p.pivot.map((v) => v * k);

  function sculpt(S0, { res = 0.0135 } = {}) {
    const S = sized(S0, k), part = (tag, fine = 1) => ({ tag, res: res * fine }), sun = S0.sun, light = { target: { castsShadow: false } };
    S0.sun = [-0.33, 0.88, 0.34];   // light from high up: it's baked in and turns with Oddle, and light from one side would turn too
    // the face looks down a little: tip() turns a point of it, and front() is a point on it
    const cy = Math.cos(TIP), sy = Math.sin(TIP), tip = ([x, y, d]) => { const b = y - MID, q = d - HZ; return [x, MID + b * cy - q * sy, HZ + b * sy + q * cy]; }, tilt = [[1, 0, 0], [0, cy, sy], [0, -sy, cy]];
    const egg = (v) => 1 + 0.11 * v, front = (x, y, out = 0) => { const v = (y - MID) / HR[1], f = egg(v), a = v * v + (x / (HR[0] * f)) ** 2; return tip([x, y, HZ + HR[2] * f * Math.sqrt(Math.max(0, 1 - a)) + out]); };
    const arc = (x, y, half, bend, slope = 0, out = 0) => Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1; return front(x + u * half, y + bend * (1 - u * u) + slope * u, out); });

    // ---- the wing cases, one on each side: ridges from top to bottom, rows of small pits between them, and a worn hem ----
    const cases = (shape, open, tag, fine) => {
      const WORN = [[0.35, 0.05, 0.02], [0.8, 0.1, 0.014], [1.25, 0.03, 0.018], [1.75, 0.075, 0.013], [2.2, 0.035, 0.021], [2.75, 0.09, 0.014], [-0.55, 0.085, 0.015], [-1.0, 0.03, 0.02], [-1.5, 0.11, 0.013], [-1.95, 0.05, 0.016], [-2.5, 0.03, 0.02], [-2.95, 0.12, 0.012]];
      const look = (x, y, d) => {
        const f = shape.front(y), b = shape.back(y), a = Math.atan2(x / shape.wide(y), (d - (f + b) / 2) / ((f - b) / 2)), line = Math.cos(a * 16), round = shape.wide(y);
        if (Math.abs(x) < 0.007 && d < 0) return -0.5;   // where the two meet
        for (const [at, h, r] of WORN) if (Math.hypot((a - at) * round, (y - h) * 0.8) < r) return 0.34;
        if (line < -0.6) { const n = y / 0.038 + (Math.abs(Math.round((a * 16) / Math.PI)) % 4 === 1 ? 0.5 : 0); return Math.abs(n - Math.round(n)) < 0.18 ? -0.3 : -0.06; }
        return (line > 0.45 ? 0.3 : 0) + (y < 0.03 + 0.012 * Math.sin(a * 9) ? 0.12 : 0);
      };
      for (const [L, s] of [['L', 1], ['R', -1]]) {
        const t = tag || `case${L}`; hull(S, { ...shape, cut: { side: s, open, from: -0.02 } }, { r: COAT, b: 0.07, mod: look }, part(t, fine));
        const edge = Array.from({ length: 12 }, (_, i) => { const y = shape.y0 + 0.008 + (i / 11) * (shape.y1 - shape.y0 - 0.05), x = open(y) + 0.004, f = shape.front(y), b = shape.back(y); return [s * x, y, (f + b) / 2 + ((f - b) / 2) * Math.sqrt(1 - (x / shape.wide(y)) ** 2)]; });
        S.tube(edge, 0.0115, 0.0115, RIM, part(t, 0.75));   // the front edge is thicker, and catches the light
      }
    };
    // ---- what isn't always there is baked first, by itself, so that it leaves no shade on the rest: the coat for sitting, and other faces ----
    cases(LOW, WIDE_OPEN, 'nest', 1.15); S0.bake();
    for (const s of [1, -1]) S.tube(arc(s * 0.056 * w, EYES - 0.006, 0.031 * w, -0.008, -s * 0.008, 0.003), 0.0095, 0.0095, INK, part('lids', 0.5));
    S.tube(arc(0, MOUTH + 0.002, 0.022 * w, -0.006), 0.0085, 0.0085, INK, part('mild', 0.45)); S0.bake();
    S.ball(front(0, MOUTH - 0.002, -0.004), [0.017, 0.017, 0.012], INK, part('open', 0.45)); S0.bake();

    S0.lathe([0, -0.004, 0], 0.024, 0.215 * k, SHADE, { ...part('root', 1.4), ...light });   // Oddle's shadow on the ground
    for (const [L, s] of [['L', 1], ['R', -1]]) {
      const m = ([x, y, d]) => [s * x, y, d], joint = (p, r, tag) => S.ball(m(p), r, LIMB, part(tag, 0.75));
      S.tube([m([0.045, HIP, -0.02]), m(KNEE)], 0.022, 0.019, LIMB, part(`leg${L}`, 0.85)); joint(KNEE, 0.021, `leg${L}`);
      S.tube([m(KNEE), m(FOOT)], 0.019, 0.017, LIMB, part(`shin${L}`, 0.8)); S.ball(m([FOOT[0] + 0.006, 0.032, FOOT[2] + 0.06]), [0.03, 0.022, 0.064], LIMB, part(`shin${L}`, 0.8));
    }
    S0.bake();   // by themselves, because what's inside the coat gets no dots otherwise
    cases(LONG, OPEN, '', 1);

    // ---- inside the coat: the paler underside, in plates. And the thin arms, close to the body ----
    const plates = (x, y) => { const n = (y - 0.1 + x * x * 1.6) / 0.058, u = n - Math.floor(n); return u < 0.22 ? -0.3 : u > 0.75 ? 0.12 : 0; };
    hull(S, { y0: 0.125, y1: 0.57, wide: () => 0.105, back: () => -0.06, front: (y) => LONG.front(y) - 0.02 + Math.min(0, (y - 0.2) * 0.5) }, { r: BELLY, mod: plates }, part('body', 0.95));
    for (const [L, s] of [['L', 1], ['R', -1]]) {
      const m = ([x, y, d]) => [s * x, y, d], joint = (p, r, tag) => S.ball(m(p), r, LIMB, part(tag, 0.75));
      S.tube([m(SHOULDER), m(ELBOW)], 0.021, 0.019, LIMB, part(`arm${L}`, 0.8)); joint(ELBOW, 0.02, `arm${L}`);
      S.tube([m(ELBOW), m(HAND)], 0.019, 0.017, LIMB, part(`fore${L}`, 0.8)); joint(ELBOW, 0.02, `fore${L}`); S.ball(m(HAND), [0.03, 0.021, 0.024], LIMB, part(`fore${L}`, 0.7));
    }

    // ---- the round back shell, the neck, and the cord that holds the wing cases together ----
    const back = -12 * Math.PI / 180, cb = Math.cos(back), sb = Math.sin(back);
    S.ball([0, 0.545, -0.04], [0.152 * c, 0.122, 0.165], { r: SHELL, mod: (x, y, d) => { const r = Math.hypot(x / 0.152, (d + 0.04) / 0.165); return (r > 0.42 && r < 0.5) || (r > 0.72 && r < 0.8) ? -0.32 : 0; } }, { ...part('body'), ax: [[1, 0, 0], [0, cb, sb], [0, -sb, cb]] });
    S.tube([[0, 0.57, 0.02], [0, 0.66, 0.08]], 0.06, 0.055, LIMB, part('body'));
    for (const y of [0.488, 0.462]) S.tube([[-0.05, y, 0.126], [-0.025, y - 0.004, 0.138], [0, y - 0.006, 0.143], [0.025, y - 0.004, 0.138], [0.05, y, 0.126]], 0.0085, 0.0085, CORD, part('body', 0.55));
    S.tube([[-0.036, 0.456, 0.152], [-0.012, 0.469, 0.159], [0.012, 0.482, 0.16], [0.038, 0.501, 0.154]], 0.0125, 0.006, PIN, part('body', 0.55));

    // ---- the head: a pale egg that looks down a little, with lines on the forehead ----
    const [rx, ry, rz] = HR;
    S.solid([0, MID, HZ], 0.15 * w, (x, y, d) => { const f = egg(Math.max(-1, Math.min(1, y / ry))); return (Math.hypot(x / (rx * f), y / ry, d / (rz * f)) - 1) * rz * 0.9; }, (r, to) => { const n = Math.ceil((1.35 * 4 * Math.PI * rx * ry) / (r * r)); for (let i = 0; i < n; i++) { const v = 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - v * v), a = i * 2.399963, f = egg(v); to(Math.cos(a) * q * rx * f, v * ry, Math.sin(a) * q * rz * f); } }, FACE, { ...part('head', 0.9), ax: tilt });
    S.tube(arc(0, MID + 0.093 * w, 0.034 * w, 0.004), 0.006, 0.006, LINE, part('head', 0.45)); S.tube(arc(0, MID + 0.106 * w, 0.022 * w, 0.003), 0.006, 0.006, LINE, part('head', 0.45));
    for (const [L, s] of [['L', 1], ['R', -1]]) {
      const g = -s * 0.3, eye = { ...part('eyes', 0.5), ax: [[Math.cos(g), Math.sin(g), 0], [-Math.sin(g), Math.cos(g), 0], [0, 0, 1]] }, at = front(s * 0.056 * w, EYES, -0.002), up = (h, d = 0) => [at[0] - Math.sin(g) * h, at[1] + Math.cos(g) * h, at[2] + d], glint = [at[0] - 0.007, at[1] - 0.014, at[2] + 0.017];
      S.join('cut', S.ball(at, [0.031 * w, 0.035 * w, 0.02], { ...EYE, mod: (x, y, d) => (Math.hypot(x - glint[0], y - glint[1], d - glint[2]) < 0.006 ? 1 : -1) }, { ...eye, hold: true, r: 0 }), S.box(up(0.055), [0.06, 0.04, 0.06], EYE, { ...eye, hold: true, r: 0 }), { ...eye, r: 0 });   // small, dark, close together, and turned down at the outside
      S.tube(Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1, c = up(0.02 * w + 0.005 * (1 - u * u)); return [c[0] + Math.cos(g) * u * 0.036 * w, c[1] + Math.sin(g) * u * 0.036 * w, front(c[0] + Math.cos(g) * u * 0.036 * w, c[1])[2] + 0.004]; }), 0.0095, 0.0095, LID, part('eyes', 0.5));   // the heavy lid
      // a long brow of a few hairs, higher in the middle, that hangs down past the side of the face
      const b = z.brows, hairs = (from, tail, r0) => { const on = from.map(([x, y, out]) => front(s * x * w, MID + y * w, out)), end = on[on.length - 1], n = from.length; return S.tube([...on, ...tail.map(([x, y, d]) => [end[0] + s * x * b, end[1] + y * b, end[2] + d * b])], (t) => r0 * (t < 0.3 ? 0.65 + 0.35 * (t / 0.3) : 1 - 0.65 * ((t - 0.3) / 0.7)), 0, { ...HAIR, mod: (x) => Math.min(0.25, (Math.abs(x) - 0.08) * 4) }, part(`brow${L}`, 0.5)); };
      hairs([[0.02, 0.083, 0.003], [0.036, 0.082, 0.006], [0.056, 0.075, 0.009], [0.076, 0.062, 0.012]], [[0.022, -0.012, -0.002], [0.044, -0.031, -0.008], [0.06, -0.058, -0.014], [0.068, -0.09, -0.014], [0.066, -0.115, -0.006]], 0.0115);
      hairs([[0.034, 0.072, 0.004], [0.055, 0.064, 0.008], [0.074, 0.049, 0.012]], [[0.018, -0.016, -0.002], [0.032, -0.036, -0.004], [0.038, -0.056, -0.004]], 0.0095);

      // a slim horn, up, out and back: pale where it begins, darker at the tip, with rings. The right one is worn off
      const long = s > 0 ? 1 : 0.84, H = Array.from({ length: 15 }, (_, i) => { const t = (i / 14) * long; return [s * (0.045 * w + (0.112 * Math.sin(t * 1.45) / Math.sin(1.45)) * z.horns), MID + 0.108 * w + 0.163 * z.horns * Math.pow(t, 1.3), HZ - 0.012 - 0.09 * z.horns * Math.pow(t, 1.4)]; });
      const along = (x, y, d) => { let best = 1e9, at = 0; H.forEach((p, i) => { const q = Math.hypot(x - p[0], y - p[1], d - p[2]); if (q < best) { best = q; at = (i / 14) * long; } }); return at; }, ring = (t) => Math.cos(t * Math.PI * 2 * 5.5);
      S.tube(H, (t) => { const u = t * long; return (0.0215 - 0.0105 * u) * (1 + 0.1 * ring(u)); }, 0, { r: HORN, fl: { nd: true }, mod: (x, y, d) => { const u = along(x, y, d); return s < 0 && u > long - 0.035 ? 0.2 : 0.36 - 0.74 * u + (ring(u) < -0.3 ? -0.17 : 0); } }, part('head', 0.55));
    }
    S.tube(arc(0, MOUTH - 0.004, 0.019 * w, 0.01, 0, 0.003), 0.008, 0.008, INK, part('frown', 0.45));
    S0.bake(); S0.sun = sun;   // the light is worked out in the bake, so it has to come before the sun goes back
  }
  return { name: 'Oddle, who keeps the lookout', sheet: 'npc-oddle-spec.md', SIZES: z, SLIDERS, NEEDED: ['root', 'body', 'head', 'caseL', 'caseR', 'legL', 'legR'], PARTS, MOVES: moves(k), sculpt };
}
module.exports = { oddle: { ...model(), model } };
