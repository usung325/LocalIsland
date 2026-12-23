// Bram, who went to the edge to look for the ones who left: big, round and loud, and easily startled. A tall sack hood with a bent tip,
// two large eyes in it, a ragged collar, a string of beads with a ring, two broad wings folded on the back, and a heavy club over the
// shoulder. The build, the sizes and the props come from Yoo Sung's sheet. Our own: the colours (copper, deep blue, plum and gold,
// brighter than the sheet's, because Yoo Sung asked for that); the hood is sewn out of pieces of old
// sails, with a turned-over rim around holes of two sizes, and its front puffs out when Bram talks; the ring is two crescents tied
// together; the club is a whole tooth with cusps, held by its root. 0.85 m tall to the top of the hood, faces +z, metres, Y up.
const { SHADE } = require('../palette.cjs');
const SAIL = [50, 54, 55, 55, 55, 56], PATCH = { r: [29, 30, 30, 31] }, PALE_PATCH = { r: [41, 42, 43, 43] }, DARK_PATCH = { r: [29, 30, 30, 31] }, RIM = { r: [54, 55, 56, 56, 57] }, HOLE = { r: [3], line: false }, EYE = { r: [3, 46, 46, 49], line: false }, LID = { r: [33, 34, 61, 61], line: false }, CORD = { r: [29, 29, 50, 51] };
const COLLAR = { r: [44, 50, 29, 29] }, BODY = [44, 33, 33, 34], BAND = [34, 61, 61, 61], WING = [50, 51, 51, 52, 53, 53], BEAD = { r: [55, 58, 58, 18] }, RING = { r: [58, 18, 18, 49] }, LIMB = { r: [3, 44, 45, 33, 34] };
const CROWN = [63, 48, 49, 49, 49], ROOT = [62, 63, 48, 48, 36], WRAP = { r: [29, 29, 30, 30] };

// what can be changed without touching the shapes: 1 is as drawn, and all is how tall Bram is next to Candela (she is 1.0 m)
const SIZES = { all: 0.85, eyes: 1, body: 1, wings: 1, club: 1 };
const SLIDERS = { all: ['how tall', 0.6, 1.1], eyes: ['eyes', 0.7, 1.2], body: ['body, how round', 0.85, 1.15], wings: ['wings', 0.7, 1.15], club: ['club, how thick', 0.7, 1.2] };

// ---- how Bram moves. Turns are in degrees: a leg goes forward below 0, and what leans forward turns above 0. k: how tall Bram is ----
const wave = (t, every, by, late = 0) => Math.sin((t / every + late) * Math.PI * 2) * by, rise = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
const shut = (t, ...when) => (when.some((at) => t % 6.4 > at && t % 6.4 < at + 0.14) ? 1 : 0);
const moves = (k) => {
  const face = (closed = 0, aside = 0, down = 0) => { const to = (shown) => [0, 0, -0.1 * k * (1 - shown)]; return { eyes: { pos: to(1 - closed), rot: [down, aside, 0] }, lids: { pos: to(closed) } }; };
  const wings = (up = 0, out = 0) => ({ wingL: { rot: [up, 0, out] }, wingR: { rot: [up, 0, -out] } });   // up: off the back, out: to the sides
  const loose = (tip = 0, side = 0, puff = 0, ring = 0) => ({ tip: { rot: [tip, 0, side] }, flap: { rot: [-puff, 0, 0] }, ring: { rot: [ring, 0, -side * 0.5] } });
  const breath = (t, more = {}) => ({ body: { pos: [0, wave(t, 3.2, 0.006 * k), 0] }, ...loose(wave(t, 3.2, 3, 0.2), wave(t, 6.4, 4, 0.1), 2 + wave(t, 3.2, 2)), ...wings(wave(t, 3.2, 1.5, 0.3) + 1.5, 0), ...more });
  const arms = (a, b, u) => Object.fromEntries(Object.keys({ ...a, ...b }).map((n) => { const p = a[n]?.rot || [0, 0, 0], q = b[n]?.rot || [0, 0, 0]; return [n, { rot: p.map((v, i) => v + (q[i] - v) * u) }]; }));   // on the way from one pose of the arms to another
  const shake = (arm, joint, x = 0, y = 0, side = 0) => ({ ...arm, [joint]: { rot: [arm[joint].rot[0] + x, arm[joint].rot[1] + y, arm[joint].rot[2] + side] } });
  const HIGH = { armR: { rot: [-29, -39, -79] }, foreR: { rot: [-2, -21, 4] }, held: { rot: [74, 55, 2] } }, CLOSE = { armR: { rot: [-25, -40, 62] }, foreR: { rot: [54, -8, -76] }, held: { rot: [37, 16, -17] } }, RESTS = { armR: { rot: [2, 57, 0] }, foreR: { rot: [-82, -25, 66] }, held: { rot: [27, 5, 20] } };   // the club up in the air, in front of the face, and its crown on the ground
  const THUMP = { armL: { rot: [-25, -91, 10] }, foreL: { rot: [0, 68, 2] } }, HUG = { armL: { rot: [-67, 0, -72] }, foreL: { rot: [0, 50, 9] } }, WAVE = { armL: { rot: [-3, 2, 96] }, foreL: { rot: [0, 80, 0] } }, TELL = { armL: { rot: [5, -65, 47] }, foreL: { rot: [75, 58, 1] } }, DOWN = { armL: { rot: [0, 0, 0] }, foreL: { rot: [0, 0, 0] } };   // the free arm: a fist on the chest, pulled in, up in the air, and telling
  const feet = (l, r) => ({ legL: { pos: [0, l * k, 0] }, legR: { pos: [0, r * k, 0] } });
  return {
    stand: (t) => {   // breathes with the whole round body, and the weight goes from one foot to the other
      const side = wave(t, 6.4, 1.6);
      return breath(t, { body: { pos: [0, wave(t, 3.2, 0.006 * k), 0], rot: [0, 0, side] }, head: { rot: [wave(t, 3.2, 1.2), wave(t, 6.4, 6, 0.1), -side] }, ...face(shut(t, 1.4, 4.2, 4.45)), armL: { rot: [wave(t, 3.2, 3), 0, wave(t, 3.2, 2)] } });
    },
    walk: (t) => {   // heavy: from side to side, and a drop on every foot
      const every = 0.96, go = wave(t, every, 1), step = Math.abs(go), rock = wave(t, every, 6.5, 0.25), up = 0.016 * step, foot = (s) => ({ pos: [0, Math.max(0, wave(t, every, 0.045 * k * s, 0.25)), -wave(t, every, 0.075 * k * s)], rot: [wave(t, every, 12 * s), 0, 0] });
      return { body: { pos: [-rock * 0.0022 * k, up * k, 0], rot: [4, go * 5, rock] }, head: { rot: [-2 + wave(t, every / 2, 2, 0.2), -go * 4, -rock * 0.6] }, ...loose(wave(t, every / 2, 7, 0.35), wave(t, every, 9, 0.1), 3 + wave(t, every / 2, 2.5, 0.3), wave(t, every / 2, 7, 0.2)), ...wings(4 + wave(t, every / 2, 3, 0.3), 2 + step * 2), ...face(shut(t, 2.3, 5.2)),
        legL: foot(1), legR: foot(-1), armL: { rot: [-go * 24, 0, 6] }, foreL: { rot: [-12, 0, 0] }, armR: { rot: [go * 4, 0, 0] }, held: { rot: [wave(t, every / 2, 2.5, 0.3), 0, 0] } };
    },
    sit: (t) => {   // flat on the ground with both feet out, the crown of the club on the ground beside
      const leg = (s) => ({ pos: [0, -0.1 * k, 0.2 * k], rot: [-78 + wave(t, 3.4, 3, s * 0.25), s * 10, 0] });
      return { ...breath(t), body: { pos: [0, -0.078 * k + wave(t, 3.4, 0.004 * k), 0], rot: [-3, 0, 0] }, head: { rot: [2 + wave(t, 3.4, 1.4), wave(t, 10.2, 13), wave(t, 6.8, 2)] }, ...wings(12 + wave(t, 3.4, 1.5), 13), ...face(shut(t, 1.8, 5.1)), legL: leg(1), legR: leg(-1), ...RESTS, armL: { rot: [-24, -20, 0] }, foreL: { rot: [-10, 0, 0] } };
    },
    look: (t) => {   // eager: the whole of Bram turns along, leans in at what's new, and looks once more
      const spots = [[0, 0, 0], [34, 2, 0], [36, 9, 9], [-32, 2, 0], [-36, -8, -7], [0, -10, 0]], u = (t / 1.1) % spots.length, i = Math.floor(u), a = spots[(i + spots.length - 1) % spots.length], b = spots[i], to = (from, till) => { const j = rise(from, till, u - i); return a.map((v, n) => v + (b[n] - v) * j); }, now = to(0.06, 0.32), first = to(0, 0.08), late = to(0.15, 0.5), ahead = (n, most) => Math.max(-most, Math.min(most, (first[n] - now[n]) * 0.5));
      return breath(t, { body: { pos: [0, wave(t, 3.2, 0.005 * k), 0], rot: [Math.max(0, now[1]) * 0.7, now[0] * 0.4, 0] }, head: { rot: [now[1], now[0] * 0.7, now[2]] }, ...loose((now[1] - late[1]) * 1.5, (late[0] - now[0]) * 0.5, 3), ...face(u - i > 0.03 && u - i < 0.13 && i % 2 ? 1 : 0, ahead(0, 7), 0), ...wings(2 + Math.max(0, now[1]) * 0.6, 1) });
    },
    talk: (t) => {   // loud: the cloth before the mouth puffs with every word, and the free arm tells it too
      const word = Math.max(0, Math.sin(t * Math.PI * 5)) * (0.6 + 0.4 * Math.sin(t * Math.PI * 1.25)), big = 0.5 + wave(t, 3.2, 0.5, -0.25);
      return breath(t, { body: { pos: [0, 0.008 * k * word, 0], rot: [-3 + 5 * big, wave(t, 6.4, 5), wave(t, 3.2, 2)] }, head: { rot: [-4 * word - 1, wave(t, 6.4, 7, 0.08), wave(t, 3.2, 4, 0.1)] }, ...loose(-word * 7, wave(t, 1.6, 6), 2 + 8 * word, word * 5), ...wings(3 + 5 * big, 2), ...face(shut(t, 1.2, 4.7)), ...shake(arms(DOWN, TELL, 0.35 + 0.65 * big), 'foreL', -word * 12), held: { rot: [word * 2, 0, 0] } });
    },
    boast: (t) => {   // chest out, the club shaken in the air, and a fist on the chest, twice
      const every = 3.2, u = t % every, word = Math.max(0, wave(t, 0.4, 1)), hit = Math.exp(-(((u - 2.0) / 0.09) ** 2)) + Math.exp(-(((u - 2.5) / 0.09) ** 2)), hard = rise(0, 0.3, u) * (1 - rise(1.5, 1.8, u)), jolt = Math.sin(t * Math.PI * 10) * hard;
      return { body: { pos: [0, 0.012 * k * (1 + word * hard), 0], rot: [-9 + hit * 3, wave(t, every, 6), jolt * 1.2] }, head: { rot: [-5 - word * 3 + hit * 3, wave(t, every, 9, 0.1), wave(t, every, 3)] }, ...loose(-6 + jolt * 5, wave(t, 1.6, 7), 3 + word * 8, hit * 14), ...wings(10 + hard * 6, 6 + hard * 5 + jolt * 1.5), ...face(shut(t, 1.75)),
        ...shake(shake(HIGH, 'held', jolt * 9, 0, jolt * 6), 'armR', 0, 0, -hard * 6), ...arms(shake(THUMP, 'armL', 0, 26), THUMP, Math.min(1, hit)) };
    },
    startle: (t) => {   // once: a jump, wings up, the club pulled close, and then a look out from behind it
      const air = Math.max(0, Math.min(1, (t - 0.08) / 0.36)), up = 0.62 * air * (1 - air), fright = rise(0.04, 0.16, t), crouch = rise(0.4, 0.52, t) * (1 - 0.45 * rise(0.95, 1.4, t)), peek = rise(0.98, 1.36, t), close = rise(0.12, 0.42, t), shiver = Math.sin(t * 70) * rise(0.45, 0.55, t) * (1 - rise(0.9, 1.2, t));
      const wide = fright * (1 - 0.6 * rise(0.6, 1.3, t)), leg = (s) => ({ pos: [0, up * k, 0], rot: [-14 * Math.sin(air * Math.PI), 0, s * 16 * Math.sin(air * Math.PI)] });
      return { body: { pos: [shiver * 0.004 * k, (up - 0.035 * crouch) * k, -0.03 * k * crouch], rot: [-9 * fright + 6 * crouch, -4 * peek, shiver * 0.8] }, head: { pos: [0.035 * k * peek, 0, 0], rot: [-4 * fright + 9 * crouch, -6 * peek, 9 * crouch * (1 - peek) - 15 * peek] }, ...loose(-26 * fright * (1 - close) + 6 * crouch, shiver * 5 - 8 * peek, 9 * fright * (1 - rise(0.4, 0.7, t)) + 2, 30 * up * 6 * (1 - air)),
        ...wings(34 * wide, 34 * wide), ...face(t > 0.52 && t < 0.98 ? 1 : 0), ...arms({ armR: { rot: [0, 0, 0] } }, CLOSE, close), ...arms(DOWN, HUG, close), legL: leg(1), legR: leg(-1) };
    },
    cheer: (t) => {   // glad to be back: from one leg to the other, the free arm up, the wings fluttering
      const every = 0.72, go = wave(t, every, 1), hop = Math.abs(go), side = go * 7, flap = Math.sin((t / every) * Math.PI * 12);
      return { body: { pos: [go * -0.02 * k, 0.05 * k * hop, 0], rot: [-4, 0, side] }, head: { rot: [-6 + hop * 3, 0, -side * 0.9] }, ...loose(wave(t, every / 2, 12, 0.35), -side * 1.6, 3 + hop * 5, wave(t, every / 2, 12, 0.2)), ...wings(20 + flap * 9, 20 + flap * 11), ...face(shut(t, 2.6)), ...feet(0.02 * hop + Math.max(0, go) * 0.065, 0.02 * hop + Math.max(0, -go) * 0.065), ...shake(WAVE, 'foreL', 0, 0, go * 16), armR: { rot: [0, 0, -4 - hop * 6] }, held: { rot: [wave(t, every / 2, 4), 0, 0] } };
    },
  };
};

// everything Bram is made of, k times as big
function sized(S, k) {
  const v = (a) => a.map((n) => n * k), f = (r) => (typeof r === 'function' ? (t) => r(t) * k : Array.isArray(r) ? v(r) : r * k), m = (mat) => (mat.mod ? { ...mat, mod: (x, y, d, ...rest) => mat.mod(x / k, y / k, d / k, ...rest) } : mat);
  return {
    ball: (c, r, mat, o) => S.ball(v(c), f(r), m(mat), o), box: (c, h, mat, o) => S.box(v(c), v(h), m(mat), o), torus: (c, R, r, mat, o) => S.torus(v(c), R * k, r * k, m(mat), o), lathe: (c, h, r, mat, o) => S.lathe(v(c), h * k, f(r), m(mat), o),
    tube: (pts, a, b, mat, o) => S.tube(pts.map(v), f(a), b * k, m(mat), o), puff: (line, c, high, mat, o) => S.puff([line.map(v)], v(c), high * k, m(mat), o), join: (...all) => S.join(...all),
    // cloth that hangs around Bram: at(a, y) is how far out it is, at an angle from the front and a height, wide and deep stretch it, off(a, y) is above 0 where there's none of it
    cloth: ({ at, thick, from, to, off = () => -1, wide = 1, deep = 1 }, mat, o) => S.add({
      bc: [0, ((from + to) / 2) * k, 0], br: Math.hypot((to - from) / 2, 0.42) * k,
      sd(x, y, d) { const X = x / k / wide, Y = y / k, D = d / k / deep, a = Math.atan2(X, D), r = Math.hypot(X, D) - at(a, Math.max(from, Math.min(to, Y))) + thick / 2; return Math.max(Math.abs(r) - thick / 2, from - Y, Y - to, off(a, Y)) * k * 0.7; },
      sample(f1) {
        const res = this.res / k, put = (a, y, r) => f1(Math.sin(a) * r * wide * k, y * k, Math.cos(a) * r * deep * k), rows = Math.ceil(((to - from) / res) * 1.15);
        for (let j = 0; j <= rows; j++) { const y = from + ((to - from) * j) / rows, n = Math.ceil((Math.PI * 2 * at(0, y)) / res); for (let i = 0; i < n; i++) { const a = ((i + (j % 2) / 2) / n) * Math.PI * 2 - Math.PI, r = at(a, y), d = off(a, y); if (d < 0) { put(a, y, r); if (d > -0.05) put(a, y, r - thick); if (d > -res) put(a, y, r - thick / 2); } } }
      },
    }, m(mat), o),
  };
}
// a smooth line through [where, how much] points
const curve = (pts) => (y) => { let i = 0; while (i < pts.length - 2 && y > pts[i + 1][0]) i++; const [a, b] = [pts[i], pts[i + 1]], p = pts[i - 1] || a, q = pts[i + 2] || b, h = b[0] - a[0], u = Math.max(0, Math.min(1, (y - a[0]) / h)), s0 = ((b[1] - p[1]) / (b[0] - p[0])) * h, s1 = ((q[1] - a[1]) / (q[0] - a[0])) * h; return a[1] * (1 + 2 * u) * (1 - u) ** 2 + s0 * u * (1 - u) ** 2 + b[1] * u * u * (3 - 2 * u) + s1 * u * u * (u - 1); };
// a torn edge: points of uneven length, n of them all the way around. How far the edge hangs down at an angle, 0 to 1
const torn = (n, seed) => (a) => { const u = (a / (Math.PI * 2) + 1.5) * n, i = Math.floor(u) % n, rnd = (q) => { const s = Math.sin((q % n) * 12.9 + seed * 78.2) * 43758.5; return s - Math.floor(s); }, mid = 0.35 + 0.3 * rnd(i + 0.5), w = u - Math.floor(u); return (1 - Math.abs(w < mid ? (w - mid) / mid : (w - mid) / (1 - mid))) * (0.45 + 0.55 * rnd(i)); };

function model(sizes = {}) {
  const z = { ...SIZES, ...sizes }, k = z.all, b = z.body;
  // from the ground up, in parts of the whole height
  const HIP = 0.16, NECK = 0.47, MID = 0.32, BR = [0.36 * b, 0.24, 0.31 * b], EYES = 0.655, HAND = [-0.3, 0.385, 0.29], UP = [-0.2, 0.86, -0.47], TIE = 0.872;
  const PARTS = {
    root: { pivot: [0, 0, 0] }, body: { pivot: [0, HIP, 0], parent: 'root' }, head: { pivot: [0, NECK, 0], parent: 'body' }, tip: { pivot: [0, TIE, 0], parent: 'head' }, flap: { pivot: [0, 0.56, 0.24], parent: 'head' }, eyes: { pivot: [0, EYES, 0], parent: 'head' }, lids: { pivot: [0, EYES, 0], parent: 'head' },
    ring: { pivot: [0, 0.31, 0.33], parent: 'body' }, wingL: { pivot: [0.05, 0.49, -0.27], parent: 'body' }, wingR: { pivot: [-0.05, 0.49, -0.27], parent: 'body' },
    armL: { pivot: [0.29, 0.415, 0.06], parent: 'body' }, armR: { pivot: [-0.29, 0.415, 0.06], parent: 'body' }, foreL: { pivot: [0.405, 0.31, 0.1], parent: 'armL' }, foreR: { pivot: [-0.4, 0.31, 0.13], parent: 'armR' }, held: { pivot: HAND, parent: 'foreR' },
    legL: { pivot: [0.14, HIP, 0], parent: 'root' }, legR: { pivot: [-0.14, HIP, 0], parent: 'root' },
  };
  for (const p of Object.values(PARTS)) p.pivot = p.pivot.map((v) => v * k);

  function sculpt(S0, { res = 0.0135 } = {}) {
    const S = sized(S0, k), part = (tag, fine = 1) => ({ tag, res: res * fine }), held = { hold: true, r: 0 }, sun = S0.sun, light = { target: { castsShadow: false } }, TAU = Math.PI * 2;
    S0.sun = [-0.33, 0.88, 0.34];   // light from high up: it's baked in and turns with Bram, and light from one side would turn too

    // ---- the hood: how far out the cloth is at each height, with folds towards the edge ----
    const WIDE = 1.08, DEEP = 0.97, line = curve([[0.36, 0.34], [0.42, 0.316], [0.47, 0.288], [0.53, 0.262], [0.6, 0.251], [0.67, 0.238], [0.73, 0.21], [0.79, 0.166], [0.84, 0.122], [0.872, 0.095], [0.9, 0.08]]), hood = (a, y) => line(y) + Math.sin(a * 7 + 0.6) * 0.013 * Math.max(0, Math.min(1, (0.6 - y) / 0.12));
    const on = (a, y, out = 0) => { const s = Math.sin(a), c = Math.cos(a), g = (line(y + 0.01) - line(y - 0.01)) / 0.02, l = Math.hypot(1, g), n = [s / l, -g / l, c / l], r = hood(a, y); return { p: [s * r * WIDE + n[0] * out, y + n[1] * out, c * r * DEEP + n[2] * out], ax: [[c, 0, -s], [(s * g) / l, 1 / l, (c * g) / l], n] }; };   // a point on it, and which way it faces
    const eyes = [[0.47, 0.083], [-0.47, 0.074]].map(([a, r]) => ({ a, r: r * z.eyes }));   // the left hole is a little larger than the right one

    // ---- closed eyes are baked first, by themselves, so that they leave no shade ----
    for (const { a, r } of eyes) { const { p, ax } = on(a, EYES, 0.004); S.ball(p, [r * 0.95, r, 0.022], { ...LID, mod: (x, y) => { const v = (y - p[1]) / r + 0.25 * (1 - ((x - p[0]) / r) ** 2); return Math.abs(v + 0.12) < 0.15 ? -1.2 : 0; } }, { ...part('lids', 0.68), ax }); }
    S0.bake();
    S0.lathe([0, -0.004, 0], 0.024, 0.36 * k, SHADE, { ...part('root', 2.2), ...light });   // Bram's shadow on the ground

    // ---- the body: round and dark, with a lighter band across the middle ----
    S.ball([0, MID, 0], BR, { r: BODY }, part('body', 1.85));
    S.join('common', S.ball([0, MID, 0], BR.map((v) => v + 0.007), { r: BAND }, held), S.box([0, 0.25, 0], [0.5, 0.062, 0.5], { r: BAND }, held), { ...part('body', 1.75), r: 0 });
    S0.bake();
    const chest = (x, y, out = 0) => [x, y, BR[2] * Math.sqrt(Math.max(0, 1 - (x / BR[0]) ** 2 - ((y - MID) / BR[1]) ** 2)) + out];   // a point on the front of the body

    // ---- the collar, and over it the hood ----
    const rag = torn(15, 3), edge = torn(12, 7), rags = (a) => 0.405 - 0.075 * rag(a), hem = (a) => 0.485 + 0.03 * Math.max(0, Math.cos(a)) - 0.07 * edge(a);
    S.cloth({ at: (a, y) => 0.335 * b * Math.sqrt(1 - ((y - MID) / 0.24) ** 2) + 0.01 + Math.sin(a * 9) * 0.004, thick: 0.02, from: 0.32, to: 0.49, off: (a, y) => (rags(a) - y) * 0.6, wide: 1.07, deep: 0.925 }, COLLAR, part('body', 1.1));
    S0.bake();
    // the pieces of sail it's sewn out of: over the eyes a seam runs around it, and others run down from there and up to the tip
    const around = (a) => 0.752 + 0.016 * Math.sin(a * 2 + 0.8), seams = [[1.2, 0, 0.1], [2.5, 0, -0.06], [-2.3, 0, 0.04], [-1.12, 0, -0.1], [0.16, 1, 0.07], [2.2, 1, -0.1], [-1.75, 1, 0.02]];   // [angle, over (1) or under (0) that seam, how light the piece to the left of it is]
    const sewn = (x, y, d) => {
      const a = Math.atan2(x / WIDE, d / DEEP), r = line(y), over = y > around(a) ? 1 : 0; let far = Math.abs(y - around(a)), dash = ((a * 0.2) / 0.05 + 40) % 1, shade = 0, best = 9;
      for (const [at, up, light] of seams) { if (up !== over) continue; let gap = a - at; if (gap < 0) gap += TAU; if (gap < best) { best = gap; shade = light; } const near = Math.min(gap, TAU - gap) * r; if (near < far) { far = near; dash = (y / 0.046 + 40) % 1; } }
      return shade + (far < 0.007 ? -0.18 : far < 0.027 && dash < 0.3 ? -0.3 : 0);
    };
    S.cloth({ at: hood, thick: 0.024, from: 0.4, to: 0.895, off: (a, y) => (hem(a) - y) * 0.6, wide: WIDE, deep: DEEP }, { r: SAIL, mod: sewn }, part('head', 0.9));
    S0.bake();
    // the front of it hangs over the chest, as a piece of its own: it puffs out when Bram talks
    const low = torn(16, 5), front = (a) => 0.466 - 0.064 * low(a) + 0.12 * Math.max(0, Math.abs(a) - 0.5), bib = (a, y) => hood(a, y) - 0.005 + 0.027 * rise(0.95, 0.65, Math.abs(a)) * rise(0.56, 0.525, y);
    S.cloth({ at: bib, thick: 0.02, from: 0.38, to: 0.56, off: (a, y) => Math.max((front(a) - y) * 0.6, (Math.abs(a) - 1) * 0.25), wide: WIDE, deep: DEEP }, { r: SAIL, mod: (x, y, d) => (y > 0.51 && (Math.atan2(x, d) * 5 + 40) % 1 < 0.3 ? -0.2 : 0.06) }, part('flap', 0.8));
    // two patches of other cloth, sewn on
    const patch = (mat, a0, y0, w, h, turn) => S.cloth({ at: (a, y) => hood(a, y) + 0.009, thick: 0.012, from: y0 - h * 1.5, to: y0 + h * 1.5, off: (a, y) => { const u = (a - a0) * line(y0), v = y - y0, c = Math.cos(turn), s = Math.sin(turn); return Math.max(Math.abs(u * c + v * s) - w, Math.abs(v * c - u * s) - h); }, wide: WIDE, deep: DEEP }, mat, part('head', 0.75));
    patch(PATCH, -0.62, 0.795, 0.05, 0.034, -0.25); patch(PALE_PATCH, -1.0, 0.56, 0.046, 0.05, -0.2); patch(DARK_PATCH, 2.75, 0.68, 0.07, 0.055, 0.15);

    // ---- the eyes: round and black behind the holes, with a light spot, and the cloth turned over around them ----
    for (const { a, r } of eyes) {
      const { p, ax } = on(a, EYES, -0.004), e = on(a, EYES, 0.012), spot = [e.p[0] - r * 0.3, e.p[1] + r * 0.36];
      S.torus(p, r * 1.09, 0.0135, RIM, { ...part('head', 0.6), ax: [ax[0], ax[2].map((v) => -v), ax[1]] }); S.ball(p, [r * 1.05, r * 1.05, 0.012], HOLE, { ...part('head', 0.7), ax });
      S0.bake();
      S.ball(e.p, [r * 0.98, r * 1.0, 0.026], { ...EYE, mod: (x, y) => { const u = (x - e.p[0]) / r, v = (y - e.p[1]) / r; return Math.hypot(x - spot[0], y - spot[1]) < 0.017 ? 1.5 : Math.hypot(u * 1.05, v) > 0.74 && v < -0.6 ? 0 : -1.5; } }, { ...part('eyes', 0.55), ax });
    }
    S0.bake();

    // ---- the tip: bent to one side, and tied with a bit of cord ----
    const bent = [[0, TIE - 0.02, 0], [0.001, TIE + 0.01, 0], [0.007, 0.905, -0.002], [0.02, 0.93, -0.004], [0.041, 0.95, -0.008], [0.07, 0.961, -0.012], [0.102, 0.96, -0.016], [0.133, 0.947, -0.019], [0.158, 0.924, -0.021]];
    S.tube(bent, (t) => 0.085 * Math.pow(1 - t, 0.75) + 0.007, 0, { r: SAIL, b: -0.04 }, part('tip', 0.85)); S.torus([0, TIE, 0], 0.095, 0.0135, CORD, part('head', 0.65));
    S.ball([0.045, TIE - 0.004, 0.1], [0.02, 0.018, 0.016], CORD, part('head', 0.6)); for (const [x, y] of [[0.028, -0.075], [0.075, -0.066]]) S.tube([[0.045, TIE - 0.006, 0.107], [(x + 0.045) / 2, TIE - 0.034, 0.127], [x, TIE + y, 0.147]], 0.0105, 0.0095, CORD, { ...part('head', 0.55), ...light });

    // ---- the beads, few and large, and the ring: two crescents tied together ----
    for (const s of [1, -1]) for (const [x, y] of [[0.15, 0.316], [0.247, 0.374]]) S.ball(chest(s * x, y, 0.024), 0.034, BEAD, part('body', 0.65));
    S.tube(Array.from({ length: 11 }, (_, i) => { const x = (i / 5 - 1) * 0.27; return chest(x, 0.278 + 0.125 * Math.pow(Math.abs(x) / 0.27, 1.4), 0.014); }), 0.0105, 0.0105, CORD, part('body', 0.7));
    const [, , out] = chest(0, 0.25, 0.026), RC = [0, 0.25, out], lean = Math.atan2(MID - 0.258, BR[2]) * 0.6, face = [[1, 0, 0], [0, Math.cos(lean), Math.sin(lean)], [0, -Math.sin(lean), Math.cos(lean)]], around2 = (g, R) => RC.map((v, i) => v + face[0][i] * Math.sin(g) * R + face[1][i] * Math.cos(g) * R);
    for (const s of [1, -1]) S.tube(Array.from({ length: 13 }, (_, i) => around2(s * (0.12 + (i / 12) * 2.86), 0.056)), (t) => 0.0125 + 0.0115 * Math.sin(Math.min(1, t * 1.05) * Math.PI), 0.0125, RING, part('ring', 0.6));
    S.ball(around2(0, 0.06), [0.021, 0.024, 0.021], CORD, part('ring', 0.6));

    // ---- short thick arms and legs ----
    const limb = (tag, from, to, r0, r1) => { S.tube([from, to], r0, r1, LIMB, part(tag, 0.9)); S.ball(to, r1 * 1.03, LIMB, part(tag, 0.9)); };
    limb('armL', [0.29, 0.415, 0.06], [0.405, 0.31, 0.1], 0.056, 0.05); limb('foreL', [0.405, 0.31, 0.1], [0.385, 0.225, 0.19], 0.05, 0.049); S.ball([0.38, 0.212, 0.203], [0.053, 0.05, 0.053], LIMB, part('foreL', 0.85));
    limb('armR', [-0.29, 0.415, 0.06], [-0.4, 0.31, 0.13], 0.056, 0.05); limb('foreR', [-0.4, 0.31, 0.13], [-0.325, 0.365, 0.26], 0.05, 0.047);
    for (const [L, s] of [['L', 1], ['R', -1]]) { S.tube([[s * 0.14, HIP + 0.02, 0], [s * 0.15, 0.05, 0.004]], 0.066, 0.055, LIMB, part(`leg${L}`, 0.95)); S.ball([s * 0.155, 0.036, 0.04], [0.068, 0.038, 0.092], LIMB, part(`leg${L}`, 0.9)); }
    S0.bake();

    // ---- the club: a whole tooth. The root, bound with cloth, is the grip, and the crown with its cusps does the work ----
    const n = Math.hypot(...UP), Y = UP.map((v) => v / n), X0 = [Y[1], -Y[0], 0], xl = Math.hypot(...X0), X = X0.map((v) => v / xl), Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]], C = z.club;
    const at = (up, x = 0, d = 0) => HAND.map((v, i) => v + Y[i] * up + X[i] * x + Z[i] * d), o = (fine) => ({ ...part('held', fine), ax: [X, Y, Z] }), along = (x, y, d) => (x - HAND[0]) * Y[0] + (y - HAND[1]) * Y[1] + (d - HAND[2]) * Y[2];
    const worn = (x, y, d) => (Math.sin(along(x, y, d) * 60 + Math.sin(x * 55 + d * 40) * 2.2) > 0.86 ? -0.16 : 0);
    S.lathe(at(-0.075), 0.44, curve([[0, 0.028], [0.3, 0.036], [0.6, 0.05 * C], [0.85, 0.068 * C], [1, 0.074 * C]]), { r: ROOT, mod: worn }, o(0.95));
    S.lathe(at(0.35), 0.2, curve([[0, 0.066 * C], [0.12, 0.084 * C], [0.4, 0.1 * C], [0.75, 0.104 * C], [1, 0.092 * C]]), { r: CROWN, mod: worn }, o(0.95));
    for (const [x, d, r, h] of [[0.052, 0.034, 0.053, 0.556], [-0.054, 0.028, 0.05, 0.545], [0.002, -0.056, 0.05, 0.55]]) S.ball(at(h, x * C, d * C), [r * C, 0.05, r * C], { r: CROWN }, o(0.85));   // the cusps
    for (const s of [1, -1]) S.tube([at(-0.06, s * 0.008), at(-0.085, s * 0.017), at(-0.108, s * 0.023)], 0.02, 0.012, { r: [62, 62, 63] }, part('held', 0.75));   // the root's two ends stick out below the hand
    S.lathe(at(0.035), 0.13, (t) => 0.046 + 0.006 * t + 0.004 * Math.sin(t * 19), WRAP, o(0.75)); S.ball(HAND, [0.054, 0.05, 0.054], LIMB, part('foreR', 0.85));
    S0.bake();

    // ---- the wings: two broad leaves, folded flat on the back, the left one over the right one, with a few long veins ----
    const LONG = 0.735 * z.wings, half = curve([[0, 0.05], [0.1, 0.15], [0.25, 0.22], [0.44, 0.238], [0.63, 0.178], [0.79, 0.092], [0.9, 0.042], [1, 0.0]]), leaf = [];
    for (let i = 0; i <= 18; i++) leaf.push([half(i / 18) * z.wings, -LONG * (i / 18)]); for (let i = 17; i >= 0; i--) leaf.push([-half(i / 18) * (1.25 - 0.3 * (i / 18)) * z.wings, -LONG * (i / 18)]);
    for (const [L, s, back] of [['R', -1, 0], ['L', 1, 0.034]]) {
      const turn = 0.87, lift = 0.24, roof = 0.2, c = Math.cos(turn), q = Math.sin(turn), root = [s * -0.03, 0.525, -0.262 - back];
      const V = [-q * s, c * Math.cos(lift), c * Math.sin(lift)], Uraw = [c * s, q, Math.sin(roof)], dot = V[0] * Uraw[0] + V[1] * Uraw[1] + V[2] * Uraw[2], U1 = Uraw.map((v, i) => v - V[i] * dot), ul = Math.hypot(...U1), U = U1.map((v) => v / ul), N = [U[1] * V[2] - U[2] * V[1], U[2] * V[0] - U[0] * V[2], U[0] * V[1] - U[1] * V[0]];
      const vein = (x, y, d) => { const r = [x - root[0], y - root[1], d - root[2]], u = (r[0] * U[0] + r[1] * U[1] + r[2] * U[2]) / z.wings, v = -(r[0] * V[0] + r[1] * V[1] + r[2] * V[2]) / LONG, w = half(Math.max(0, Math.min(1, v))); let near = 9; for (const g of [-0.62, 0.02, 0.6]) near = Math.min(near, Math.abs(u - w * g)); return near < 0.0135 && v > 0.06 && v < 0.93 ? 0.42 : w - Math.abs(u) < 0.022 ? 0.08 : -0.03; };
      S.puff(leaf, root, 0.03, { r: WING, mod: vein }, { ...part(`wing${L}`, 1.2), ax: [U, V, N] }); S0.bake();
    }
    S0.sun = sun;   // the light is worked out in the bake, so it has to come before the sun goes back
  }
  return { name: 'Bram, who went to the edge', sheet: 'npc-bram-spec.md', SIZES: z, SLIDERS, NEEDED: ['root', 'body', 'head', 'held', 'legL', 'legR'], PARTS, MOVES: moves(k), sculpt };
}
module.exports = { bram: { ...model(), model } };
