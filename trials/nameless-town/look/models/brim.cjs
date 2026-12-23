// Brim, whom Yoo Sung plays: a small rhinoceros beetle that can't speak. A copper helmet of a head with one thick horn that forks at
// the top, two round eyes in the dark under its brim, a short pale poncho with a copper stripe, and a short sword on the back. The
// build comes from Yoo Sung's spec sheet, so that what is tested stays right: how high each part starts and ends, how wide it is,
// and where the sword sits. The helmet, the horn, the face, the clothes and the colours are our own. Faces +z, metres, Y up.
const PALETTE = [   // the same list as in candela.cjs, so that the two of them share their colours
  0x0b0c14, 0x1d2033, 0x3a4263,             // 0-2 dark: faces, legs, hands
  0x6d7690, 0xb3b8c2, 0xf4eedd,             // 3-5 steel, and pale cloth
  0x2c1a3f, 0x553274, 0x8a58a8, 0xc08fd0,   // 6-9 plum
  0x4f1f17, 0x9a3f1e, 0xd9702c, 0xffb066,   // 10-13 copper
  0xc8812a, 0xffdc8c,                       // 14-15 lamplight: her globes, and the eyes of both
];
const DARK = { r: [0, 1, 2] }, STEEL = { r: [3, 4, 5] }, COPPER = { r: [10, 11, 12, 13] }, GRIP = { r: [6, 7, 8] }, GLOW = { r: [15, 15], em: true }, SHADE = { r: [0], a: 0.42 };

// what can be changed without touching the shapes: 1 is as drawn, and all is how tall it is next to Candela (she is 1.0 m)
const SIZES = { all: 0.65, head: 1, horn: 1, poncho: 1, hem: 1, legs: 1, sword: 1 };
const SLIDERS = { all: ['how tall', 0.4, 1], head: ['head', 0.7, 1.4], horn: ['horn', 0.5, 1.5], poncho: ['poncho, how long', 0.6, 1.4], hem: ['poncho, how wide', 0.7, 1.4], legs: ['legs, how long', 0.6, 2.2], sword: ['sword, how long', 0.6, 1.5] };

// ---- how it moves. Turns are in degrees: a leg goes forward below 0, a knee bends above 0. Places are for a height of 1 ----
const wave = (t, every, by, late = 0) => Math.sin((t / every + late) * Math.PI * 2) * by, rise = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
const cloth = (front, back, side) => ({ clothF: { rot: [-front, 0, 0] }, clothB: { rot: [back, 0, 0] }, clothL: { rot: [0, 0, side] }, clothR: { rot: [0, 0, -side] } });
const stride = (t, every, swing, knee, lean, rock) => {   // short legs and a big head: it rocks from side to side as it goes
  const on = (late) => Math.max(0, -Math.cos((t / every + late) * Math.PI * 2)) * knee, step = Math.abs(wave(t, every, 1)), up = step * swing * 0.0011;
  return {
    body: { pos: [0, up, 0], rot: [lean, 0, wave(t, every, rock, 0.25)] }, head: { rot: [-lean * 0.7 + wave(t, every / 2, 2, 0.2), 0, -wave(t, every, rock * 0.6, 0.18)] },
    legL: { pos: [0, up * 0.6, 0], rot: [wave(t, every, swing), 0, 0] }, legR: { pos: [0, up * 0.6, 0], rot: [-wave(t, every, swing), 0, 0] }, shinL: { rot: [on(0), 0, 0] }, shinR: { rot: [on(0.5), 0, 0] },
    held: { rot: [wave(t, every / 2, 3, 0.3), 0, 0] }, ...cloth(3 + step * swing * 0.25, 5 + lean * 1.5 + step * swing * 0.3, 4 + wave(t, every, 4, 0.2)),
  };
};
const moves = (k) => ({
  stand: (t) => ({ body: { pos: [0, wave(t, 2.6, 0.006 * k), 0] }, head: { rot: [wave(t, 2.6, 1.8), 0, wave(t, 6.1, 2)] }, ...cloth(2 + wave(t, 2.6, 2), 2 + wave(t, 2.6, 2, 0.3), 3) }),
  walk: (t) => stride(t, 0.56, 36, 42, 5, 5),
  run: (t) => stride(t, 0.36, 56, 80, 20, 4),
  jump: (t) => {   // down, up, legs in, and the landing
    const u = t % 1.6, air = u > 0.22 && u < 0.84 ? (u - 0.22) / 0.62 : 0, high = 4 * 0.62 * k * air * (1 - air), bend = u <= 0.22 ? rise(0, 0.17, u) * (1 - rise(0.17, 0.22, u) * 0.5) : u >= 0.84 ? 1 - rise(0.88, 1.1, u) : 0, tuck = rise(0.22, 0.36, u) * (1 - rise(0.7, 0.84, u)), fall = rise(0.45, 0.8, u) * (1 - rise(0.82, 0.95, u));
    const leg = -30 * bend - 30 * tuck, shin = 55 * bend + 62 * tuck;
    return { body: { pos: [0, high - 0.055 * k * bend, 0], rot: [14 * bend - 6 * tuck, 0, 0] }, head: { rot: [6 * bend - 9 * tuck + 14 * fall, 0, 0], pos: [0, -0.02 * k * bend + 0.015 * k * tuck, 0] }, legL: { pos: [0, high - 0.03 * k * bend, 0], rot: [leg, 0, 0] }, legR: { pos: [0, high - 0.03 * k * bend, 0], rot: [leg * 0.5, 0, 0] }, shinL: { rot: [shin, 0, 0] }, shinR: { rot: [shin, 0, 0] }, held: { rot: [-8 * tuck, 0, 0] }, ...cloth(3 + 30 * fall, 5 + 42 * fall, 4 + 40 * fall) };
  },
  sit: (t, leg) => ({ body: { pos: [0, 0.05 * k - leg + wave(t, 3, 0.004 * k), 0], rot: [-6, 0, 0] }, head: { rot: [8 + wave(t, 3, 1.8), 0, wave(t, 6.4, 2.5)] }, legL: { pos: [0, 0.05 * k - leg, 0.06 * k], rot: [-78, 14, 0] }, legR: { pos: [0, 0.05 * k - leg, 0.06 * k], rot: [-78, -14, 0] }, shinL: { rot: [8, 0, 0] }, shinR: { rot: [8, 0, 0] }, held: { pos: [0, 0.07 * k, 0] }, ...cloth(38, 12, 22) }),
  look: (t) => {   // up at what's tall, to the sides, and the head tilted at what it doesn't understand
    const spots = [[0, 0, 0], [40, -6, 0], [40, -20, -6], [-34, -4, 0], [-34, 6, 14], [0, -24, 0]], u = (t / 1.05) % spots.length, i = Math.floor(u), j = rise(0, 0.2, u - i), a = spots[(i + spots.length - 1) % spots.length], b = spots[i], at = a.map((v, n) => v + (b[n] - v) * j);
    return { body: { pos: [0, wave(t, 2.6, 0.005 * k), 0], rot: [0, at[0] * 0.3, 0] }, head: { rot: [at[1], at[0] * 0.8, at[2]] }, ...cloth(2, 2, 3) };
  },
});

// everything a model builds, k times as big
function sized(S, k) {
  const v = (a) => a.map((n) => n * k), f = (r) => (typeof r === 'function' ? (t) => r(t) * k : Array.isArray(r) ? v(r) : r * k), m = (mat) => (mat.mod ? { ...mat, mod: (x, y, d, ...rest) => mat.mod(x / k, y / k, d / k, ...rest) } : mat);
  return { ball: (c, r, mat, o) => S.ball(v(c), f(r), m(mat), o), box: (c, h, mat, o) => S.box(v(c), v(h), m(mat), o), torus: (c, R, r, mat, o) => S.torus(v(c), R * k, r * k, m(mat), o), lathe: (c, h, r, mat, o) => S.lathe(v(c), h * k, f(r), m(mat), o), tube: (pts, a, b, mat, o) => S.tube(pts.map(v), f(a), b * k, m(mat), o), join: (...all) => S.join(...all) };
}

function model(sizes = {}) {
  const z = { ...SIZES, ...sizes }, k = z.all;
  // from the ground up, as parts of the whole height. The numbers are the sheet's: legs that only show at the bottom, chin at 0.38,
  // face 0.33 high and 0.41 wide, 0.29 for what's on the head, 0.55 at the widest, poncho 0.37 wide. The sheet's 0.41 for the length of
  // the cloak is more than there is between chin and ground, so it's 0.31 here
  const HEM = 0.07 * z.legs, CHIN = HEM + 0.31 * z.poncho, HEAD = 0.33 * z.head, TOP = CHIN + HEAD, HORN = 0.29 * z.horn, HALF = 0.185 * z.hem, TALL = CHIN - HEM, HIP = HEM + 0.06, KNEE = HIP * 0.5, w = z.head;

  const PARTS = {
    root: { pivot: [0, 0, 0] }, body: { pivot: [0, HIP, 0], parent: 'root' }, head: { pivot: [0, CHIN + 0.02, 0], parent: 'body' }, headTop: { pivot: [0, TOP - 0.03, 0.05], parent: 'head' },
    armL: { pivot: [0.09, CHIN - 0.09, 0.03], parent: 'body' }, armR: { pivot: [-0.09, CHIN - 0.09, 0.03], parent: 'body' }, foreL: { pivot: [0.115, CHIN - 0.17, 0.06], parent: 'armL' }, foreR: { pivot: [-0.115, CHIN - 0.17, 0.06], parent: 'armR' }, held: { pivot: [0, CHIN - 0.12, -0.17], parent: 'body' },
    legL: { pivot: [0.07, HIP, 0], parent: 'root' }, legR: { pivot: [-0.07, HIP, 0], parent: 'root' }, shinL: { pivot: [0.07, KNEE, 0], parent: 'legL' }, shinR: { pivot: [-0.07, KNEE, 0], parent: 'legR' },
    clothF: { pivot: [0, CHIN - 0.03, 0.05], parent: 'body' }, clothB: { pivot: [0, CHIN - 0.03, -0.05], parent: 'body' }, clothL: { pivot: [0.05, CHIN - 0.03, 0], parent: 'body' }, clothR: { pivot: [-0.05, CHIN - 0.03, 0], parent: 'body' },
  };
  for (const p of Object.values(PARTS)) p.pivot = p.pivot.map((v) => v * k);

  function sculpt(S0, { res = 0.016 } = {}) {
    const S = sized(S0, k), part = (tag, fine = 1) => ({ tag, res: res * fine }), held = { hold: true, r: 0 }, sun = S0.sun, D = Math.SQRT1_2;
    S0.sun = [-0.33, 0.88, 0.34];   // light from high up: it's baked in and turns with it, and light from one side would turn too
    S.ball([0, 0.008, 0], [0.19 * z.hem, 0.007, 0.18 * z.hem], SHADE, { ...part('root'), target: { castsShadow: false } });   // its shadow on the ground

    // ---- the head: a dark face, and a copper helmet with a brim that's short in front, or it would hide the eyes from above ----
    const y = (up) => CHIN + HEAD * up;
    S.ball([0, y(0.45), 0], [0.2 * w, HEAD * 0.45, 0.185 * w], DARK, part('head'));
    S.ball([0, y(0.6), -0.012 * w], [0.215 * w, HEAD * 0.4, 0.2 * w], COPPER, part('head'));
    S.ball([0, y(0.52), -0.035 * w], [0.275 * w, HEAD * 0.115, 0.245 * w], COPPER, part('head'));
    for (const s of [1, -1]) S.ball([s * 0.083 * w, y(0.27), 0.158 * w], [0.043 * w, 0.052 * w, 0.024 * w], GLOW, part('head', 0.6));

    // ---- one horn, thick at the foot, bent forward a little, and forked at the top ----
    const h = (x, up, d) => [x * z.horn, TOP - 0.05 + (HORN + 0.05) * up, d];
    S.tube([h(0, 0, 0.05), h(0, 0.3, 0.095), h(0, 0.56, 0.105), h(0, 0.76, 0.085)], (t) => (0.07 - 0.036 * t) * z.horn, 0, COPPER, part('headTop', 0.9));
    for (const s of [1, -1]) S.tube([h(0, 0.7, 0.09), h(s * 0.05, 0.84, 0.075), h(s * 0.105, 0.93, 0.055)], 0.034 * z.horn, 0.021 * z.horn, COPPER, part('headTop', 0.8));

    // ---- the body, and a short poncho in four panels, with a copper stripe above the hem ----
    S.ball([0, HEM + TALL * 0.48, 0], [0.115, TALL * 0.5, 0.105], DARK, part('body'));
    const wide = (t) => 0.085 + (HALF - 0.085) * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, t), 1.5)), 0.7), pale = { r: [3, 4, 5, 5], mod: (x, up, d) => Math.sin(Math.atan2(x, d) * 7 + 0.6) * 0.09 * (1 - (up - HEM) / TALL) };
    for (const [tag, x, d] of [['clothF', 0, 1], ['clothB', 0, -1], ['clothL', 1, 0], ['clothR', -1, 0]]) {
      const panel = (from, tall, grow, mat) => {
        const whole = S.join('cut', S.lathe([0, HEM + from, 0], tall, (t) => wide((from + t * tall) / TALL) + grow, mat, held), S.lathe([0, HEM - 0.03, 0], TALL, (t) => Math.max(0.01, wide(t) - 0.03), mat, held), { ...held, mask: true });
        S.join('common', whole, S.box([x * 0.4, HEM + TALL / 2, d * 0.4], [0.3, 0.3, 0.3], mat, { ...held, ax: [[D, 0, -D], [0, 1, 0], [D, 0, D]] }), { ...part(tag), r: 0, mask: true });
      };
      panel(0, TALL - 0.005, 0, pale); panel(0.045, 0.042, 0.007, COPPER);
    }

    // ---- short legs with knees, and arms that stay under the poncho until they're needed ----
    for (const [L, s] of [['L', 1], ['R', -1]]) {
      S.tube([[s * 0.07, HIP, 0], [s * 0.07, KNEE, 0]], 0.036, 0.034, DARK, part(`leg${L}`, 0.8));
      S.tube([[s * 0.07, KNEE, 0], [s * 0.07, 0.03, 0]], 0.034, 0.03, DARK, part(`shin${L}`, 0.8)); S.ball([s * 0.07, 0.024, 0.02], [0.038, 0.024, 0.055], DARK, part(`shin${L}`, 0.8));
      S.tube([[s * 0.09, CHIN - 0.09, 0.03], [s * 0.115, CHIN - 0.17, 0.06]], 0.028, 0.026, DARK, part(`arm${L}`, 0.8));
      S.tube([[s * 0.115, CHIN - 0.17, 0.06], [s * 0.06, CHIN - 0.2, 0.09]], 0.026, 0.025, DARK, part(`fore${L}`, 0.8));
    }

    // ---- the sword on the back: the grip over the right shoulder, the point at the left hip ----
    const long = 0.27 * z.sword, u = [-0.76, 0.65], at = (n, back = -0.195) => [u[0] * n, CHIN - 0.12 + u[1] * n, back], iron = { ...part('held', 0.8), target: { castsShadow: false } };
    S.tube([at(long * 0.62), at(long * 1.0)], 0.02, 0.02, GRIP, iron); S.ball(at(long * 1.04), 0.028, COPPER, iron);
    S.tube([[at(long * 0.6)[0] + 0.05, at(long * 0.6)[1] + 0.058, -0.195], [at(long * 0.6)[0] - 0.05, at(long * 0.6)[1] - 0.058, -0.195]], 0.019, 0.019, COPPER, iron);
    S.tube([at(long * 0.58), at(-long * 0.75), at(-long)], (t) => (t < 0.84 ? 0.033 : 0.033 * Math.max(0.25, (1 - t) / 0.16)), 0, STEEL, iron);
    S0.sun = sun;
  }
  return { slot: 'character', name: 'Brim', PALETTE, SIZES: z, SLIDERS, PARTS, MOVES: moves(k), sculpt };
}
module.exports = { ...model(), model };
