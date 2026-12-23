// Brim, whom Yoo Sung plays: a small rhinoceros beetle that can't speak. A copper helmet with one thick horn that forks at the top
// and a brim that runs around the sides and the back, two round eyes in the dark under it, a short pale poncho with a copper stripe,
// and a short sword on the back. The build comes from Yoo Sung's spec sheet, so that what is tested stays right: how high each part
// starts and ends, how wide it is, and where the sword sits. The helmet, the horn, the face, the clothes and the colours are our own.
// Faces +z, metres, Y up.
const PALETTE = [   // the same list as in candela.cjs, so that the two of them share their colours
  0x0b0c14, 0x1d2033, 0x3a4263,             // 0-2 dark: faces, legs, hands
  0x6d7690, 0xb3b8c2, 0xf4eedd,             // 3-5 steel, and pale cloth
  0x2c1a3f, 0x553274, 0x8a58a8, 0xc08fd0,   // 6-9 plum
  0x4f1f17, 0x9a3f1e, 0xd9702c, 0xffb066,   // 10-13 copper
  0xc8812a, 0xffdc8c,                       // 14-15 lamplight: her globes, and the eyes of both
  0x22362f,                                 // 16 their shadow on the ground: a darker tone of what they stand on
];
const GLOWS = [14, 15];   // the colours that stay bright at night
const DARK = { r: [0, 1, 2] }, LEG = { r: [1, 2, 2], b: 0.12 }, STEEL = { r: [3, 4, 5] }, COPPER = { r: [10, 11, 12, 13] }, HORNY = { r: [10, 10, 11, 12] }, GRIP = { r: [6, 7, 8] }, EYE = { r: [15], em: true }, RING = { r: [14], em: true }, SHADE = { r: [16] };

// what can be changed without touching the shapes: 1 is as drawn, and all is how tall it is next to Candela (she is 1.0 m)
const SIZES = { all: 0.6, head: 1, horn: 1, poncho: 1, hem: 1, legs: 1, sword: 1 };
const SLIDERS = { all: ['how tall', 0.4, 1], head: ['head', 0.7, 1.4], horn: ['horn', 0.5, 1.5], poncho: ['poncho, how long', 0.6, 1.4], hem: ['poncho, how wide', 0.7, 1.4], legs: ['legs, how long', 0.6, 2.2], sword: ['sword, how long', 0.6, 1.5] };

// ---- how it moves. Turns are in degrees: a leg goes forward below 0, a knee bends above 0. Places are for a height of 1 ----
const wave = (t, every, by, late = 0) => Math.sin((t / every + late) * Math.PI * 2) * by, rise = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
const cloth = (front, back, side) => { const along = (back - front) * 0.45; return { clothF: { rot: [-front, 0, 0] }, clothB: { rot: [back, 0, 0] }, clothL: { rot: [along, 0, side] }, clothR: { rot: [along, 0, -side] } }; };
const shut = (t, ...when) => (when.some((at) => t % 6.2 > at && t % 6.2 < at + 0.12) ? 1 : 0);   // for a blink the eyes go into the head
const eyes = (k, closed, x = 0, y = 0) => ({ eyes: { pos: [0, 0, -0.07 * k * closed], rot: [y, x, 0] } });
const stride = (k, t, every, swing, knee, lean, rock) => {   // short legs and a big head: it rocks from side to side as it goes
  const on = (late) => Math.max(0, -Math.cos((t / every + late) * Math.PI * 2)) * knee, step = Math.abs(wave(t, every, 1)), up = step * swing * 0.0017 * k;
  return {
    body: { pos: [0, up, 0], rot: [lean, 0, wave(t, every, rock, 0.25)] }, head: { rot: [-lean * 0.7 + wave(t, every / 2, 2, 0.2), 0, -wave(t, every, rock * 0.6, 0.18)] }, ...eyes(k, shut(t, 2.1)),
    legL: { pos: [0, up * 0.6, -wave(t, every, 0.1 * k)], rot: [wave(t, every, swing), 0, 0] }, legR: { pos: [0, up * 0.6, wave(t, every, 0.1 * k)], rot: [-wave(t, every, swing), 0, 0] }, shinL: { rot: [on(0), 0, 0] }, shinR: { rot: [on(0.5), 0, 0] },
    held: { rot: [wave(t, every / 2, 3, 0.3), 0, 0] }, sheath: { rot: [wave(t, every / 2, 3, 0.3), 0, 0] }, ...cloth(1 + step * swing * swing * 0.0052, 4 + lean * 0.8 + step * swing * 0.2, 4 + wave(t, every, 4, 0.2)),
  };
};
const moves = (k) => ({
  stand: (t) => {   // it breathes, blinks, and glances to the side now and then
    const u = t % 6.2, aside = rise(2.6, 2.72, u) * (1 - rise(3.5, 3.62, u)) - rise(3.8, 3.92, u) * (1 - rise(4.5, 4.62, u));
    return { body: { pos: [0, wave(t, 2.6, 0.006 * k), 0] }, head: { rot: [wave(t, 2.6, 1.8), aside * 7, wave(t, 6.2, 2)] }, ...eyes(k, shut(t, 1.3, 3.65, 5.4), aside * 15), ...cloth(2 + wave(t, 2.6, 2), 2 + wave(t, 2.6, 2, 0.3), 3) };
  },
  walk: (t) => stride(k, t, 0.56, 36, 42, 5, 5),
  run: (t) => stride(k, t, 0.36, 56, 80, 20, 4),
  jump: (t) => {   // down, up, legs in, and the landing
    const u = t % 1.6, air = u > 0.22 && u < 0.84 ? (u - 0.22) / 0.62 : 0, high = 4 * 0.62 * k * air * (1 - air), bend = u <= 0.22 ? rise(0, 0.17, u) * (1 - rise(0.17, 0.22, u) * 0.5) : u >= 0.84 ? 1 - rise(0.88, 1.1, u) : 0, tuck = rise(0.22, 0.36, u) * (1 - rise(0.7, 0.84, u)), fall = rise(0.45, 0.8, u) * (1 - rise(0.82, 0.95, u));
    const leg = -30 * bend - 30 * tuck, shin = 55 * bend + 62 * tuck;
    return { body: { pos: [0, high - 0.055 * k * bend, 0], rot: [14 * bend - 6 * tuck, 0, 0] }, head: { rot: [6 * bend - 9 * tuck + 14 * fall, 0, 0], pos: [0, -0.02 * k * bend + 0.015 * k * tuck, 0] }, ...eyes(k, u > 0.86 && u < 1.0 ? 1 : 0, 0, 12 * fall - 10 * tuck), legL: { pos: [0, high - 0.03 * k * bend, 0], rot: [leg, 0, 0] }, legR: { pos: [0, high - 0.03 * k * bend, 0], rot: [leg * 0.5, 0, 0] }, shinL: { rot: [shin, 0, 0] }, shinR: { rot: [shin, 0, 0] }, held: { rot: [-8 * tuck, 0, 0] }, sheath: { rot: [-8 * tuck, 0, 0] }, ...cloth(3 + 30 * fall, 5 + 34 * fall, 4 + 40 * fall) };
  },
  // in the air, for whoever moves it up and down (the cave, from the side): on the way up, on the way down, and how it lands
  rise: (t) => ({ body: { rot: [6, 0, 0] }, head: { rot: [-12, 0, 0] }, ...eyes(k, 0, 0, -10), legL: { pos: [0, 0.02 * k, 0], rot: [-46, 0, 0] }, legR: { rot: [22, 0, 0] }, shinL: { rot: [74, 0, 0] }, shinR: { rot: [38, 0, 0] }, held: { rot: [-6, 0, 0] }, sheath: { rot: [-6, 0, 0] }, ...cloth(1, 12 + wave(t, 0.24, 3), 1) }),
  fall: (t) => { const open = rise(0, 0.22, t); return { body: { rot: [2, 0, wave(t, 0.5, 1.5)] }, head: { rot: [12 * open, 0, 0] }, ...eyes(k, 0, 0, 12 * open), legL: { rot: [-24, 0, 0] }, legR: { rot: [12, 0, 0] }, shinL: { rot: [30, 0, 0] }, shinR: { rot: [24, 0, 0] }, held: { rot: [8 * open, 0, 0] }, sheath: { rot: [8 * open, 0, 0] }, ...cloth(6 + 26 * open + wave(t, 0.2, 4), 8 + 34 * open + wave(t, 0.2, 5, 0.3), 6 + 34 * open) }; },
  land: (t) => { const bend = 1 - rise(0.04, 0.2, t); return { body: { pos: [0, -0.06 * k * bend, 0], rot: [12 * bend, 0, 0] }, head: { pos: [0, -0.03 * k * bend, 0], rot: [8 * bend, 0, 0] }, ...eyes(k, t < 0.06 ? 1 : 0), legL: { pos: [0, -0.03 * k * bend, 0], rot: [-34 * bend, 0, 0] }, legR: { pos: [0, -0.03 * k * bend, 0], rot: [-16 * bend, 0, 0] }, shinL: { rot: [60 * bend, 0, 0] }, shinR: { rot: [50 * bend, 0, 0] }, ...cloth(3 + 16 * bend, 5 + 18 * bend, 4 + 20 * bend) }; },
  // a blow with the sword, from over the shoulder down to the front. It lands after 0.2 s, and at 0.5 s the sword is back in its sheath
  strike: (t) => {
    const up = rise(0, 0.1, t), down = rise(0.12, 0.2, t), home = rise(0.36, 0.5, t), of = (a, b, c = 0) => (a * up + (b - a) * down) * (1 - home) + c * home, a = -170 - 25 * up + 100 * down, r = (a * Math.PI) / 180, hand = [-0.31 + 0.2 * down, 0.12 - 0.22 * down, -0.02 + 0.36 * down], y = 0.245 * Math.cos(r) + 0.03 * Math.sin(r), z = 0.245 * Math.sin(r) - 0.03 * Math.cos(r);   // a: 0 points it down, -90 to the front, and -180 up. hand: from the chin
    const held = home ? { pos: [0, 1, 2].map((i) => [hand[0] + 0.01, hand[1] + 0.13 - y, hand[2] + 0.17 - z][i] * k * (1 - home)), rot: [a * (1 - home), 0, -55.4 * (1 - home)] } : { pos: [(hand[0] + 0.01) * k, (hand[1] + 0.13 - y) * k, (hand[2] + 0.17 - z) * k], rot: [a, 0, -55.4] };
    return { body: { pos: [0, of(0.01, -0.03) * k, of(-0.02, 0.05) * k], rot: [of(-10, 20), of(-14, 12), 0] }, head: { rot: [of(4, -10), of(10, -8), 0] }, ...eyes(k, t > 0.18 && t < 0.24 ? 1 : 0), armR: { rot: [of(-150, -62), 0, 0] }, foreR: { rot: [of(-20, -18), 0, 0] }, armL: { rot: [of(12, 24), 0, 0] }, legL: { rot: [of(-6, -34), 0, 0] }, legR: { rot: [of(6, 24), 0, 0] }, shinL: { rot: [of(4, 26), 0, 0] }, shinR: { rot: [of(4, 16), 0, 0] }, held, ...cloth(of(4, 6, 2), of(4, 22, 2), of(4, 12, 3)) };
  },
  hurt: (t) => { const back = rise(0, 0.05, t); return { body: { pos: [0, 0.01 * k, -0.02 * k * back], rot: [-24 * back, 0, 0] }, head: { rot: [-16 * back, 0, 10 * back] }, ...eyes(k, 1), legL: { rot: [-48 * back, 0, 0] }, legR: { rot: [-20 * back, 0, 0] }, shinL: { rot: [18, 0, 0] }, shinR: { rot: [34, 0, 0] }, held: { rot: [-14 * back, 0, 0] }, sheath: { rot: [-14 * back, 0, 0] }, ...cloth(34 * back, 2, 16 * back) }; },   // thrown back
  mend: (t) => { const low = rise(0, 0.16, t); return { body: { pos: [0, (-0.07 * low + wave(t, 0.9, 0.006)) * k, 0], rot: [16 * low, 0, 0] }, head: { pos: [0, -0.03 * k * low, 0], rot: [20 * low + wave(t, 0.9, 2), 0, 0] }, ...eyes(k, low > 0.5 ? 1 : 0), legL: { pos: [0, -0.035 * k * low, 0], rot: [-40 * low, 0, 0] }, legR: { pos: [0, -0.035 * k * low, 0], rot: [-26 * low, 0, 0] }, shinL: { rot: [70 * low, 0, 0] }, shinR: { rot: [62 * low, 0, 0] }, ...cloth(5 + 12 * low, 5 + 12 * low, 5 + 14 * low + wave(t, 0.9, 2)) }; },   // low and still, with its eyes shut
  sit: (t, leg) => ({ body: { pos: [0, 0.02 + 0.05 * k - leg + wave(t, 3, 0.004 * k), 0], rot: [-6, 0, 0] }, head: { rot: [8 + wave(t, 3, 1.8), 0, wave(t, 6.4, 2.5)] }, ...eyes(k, shut(t, 1.6, 1.9, 4.8)), legL: { pos: [0, 0.02 + 0.05 * k - leg, 0.06 * k], rot: [-78, 14, 0] }, legR: { pos: [0, 0.02 + 0.05 * k - leg, 0.06 * k], rot: [-78, -14, 0] }, shinL: { rot: [8, 0, 0] }, shinR: { rot: [8, 0, 0] }, held: { pos: [0, 0.07 * k, 0] }, sheath: { pos: [0, 0.07 * k, 0] }, ...cloth(24, 8, 14) }),
  look: (t) => {   // up at what's tall, to the sides, and the head tilted at what it doesn't understand. The eyes get there first
    const spots = [[0, 0, 0], [40, -6, 0], [40, -20, -6], [-34, -4, 0], [-34, 6, 14], [0, -24, 0]], u = (t / 1.05) % spots.length, i = Math.floor(u), a = spots[(i + spots.length - 1) % spots.length], b = spots[i], to = (from, till) => { const j = rise(from, till, u - i); return a.map((v, n) => v + (b[n] - v) * j); }, at = to(0.1, 0.3), first = to(0, 0.08), ahead = (n, most) => Math.max(-most, Math.min(most, (first[n] - at[n]) * 0.8 + first[n] * 0.12));
    return { body: { pos: [0, wave(t, 2.6, 0.005 * k), 0], rot: [0, at[0] * 0.3, 0] }, head: { rot: [at[1], at[0] * 0.8, at[2]] }, ...eyes(k, u - i > 0.05 && u - i < 0.13 && i % 2 ? 1 : 0, ahead(0, 17), ahead(1, 12)), ...cloth(2, 2, 3) };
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
  // face 0.33 high and 0.41 wide, 0.29 for what's on the head, 0.55 at the widest, poncho 0.37 wide and 0.32 long (Yoo Sung's number)
  // his soles are on top of his shadow, or a small figure's feet would be gone in it
  const SOLE = 0.02 / k, HEM = SOLE + 0.068 * z.legs, CHIN = HEM + 0.32 * z.poncho, HEAD = 0.33 * z.head, TOP = CHIN + HEAD, HORN = 0.282 * z.horn, HALF = 0.185 * z.hem, TALL = CHIN - HEM, HIP = HEM + 0.09, KNEE = (SOLE + HIP) * 0.5, w = z.head;

  const PARTS = {
    root: { pivot: [0, 0, 0] }, body: { pivot: [0, HIP, 0], parent: 'root' }, head: { pivot: [0, CHIN + 0.02, 0], parent: 'body' }, headTop: { pivot: [0, TOP - 0.03, 0.05], parent: 'head' }, eyes: { pivot: [0, CHIN + HEAD * 0.42, 0], parent: 'head' },
    armL: { pivot: [0.09, CHIN - 0.09, 0.03], parent: 'body' }, armR: { pivot: [-0.09, CHIN - 0.09, 0.03], parent: 'body' }, foreL: { pivot: [0.115, CHIN - 0.17, 0.06], parent: 'armL' }, foreR: { pivot: [-0.115, CHIN - 0.17, 0.06], parent: 'armR' }, held: { pivot: [0, CHIN - 0.13, -0.17], parent: 'body' }, sheath: { pivot: [0, CHIN - 0.13, -0.17], parent: 'body' },
    legL: { pivot: [0.07, HIP, 0], parent: 'root' }, legR: { pivot: [-0.07, HIP, 0], parent: 'root' }, shinL: { pivot: [0.07, KNEE, 0], parent: 'legL' }, shinR: { pivot: [-0.07, KNEE, 0], parent: 'legR' },
    clothF: { pivot: [0, CHIN - 0.03, 0.05], parent: 'body' }, clothB: { pivot: [0, CHIN - 0.03, -0.05], parent: 'body' }, clothL: { pivot: [0.05, CHIN - 0.03, 0], parent: 'body' }, clothR: { pivot: [-0.05, CHIN - 0.03, 0], parent: 'body' },
  };
  for (const p of Object.values(PARTS)) p.pivot = p.pivot.map((v) => v * k);

  function sculpt(S0, { res = 0.016 } = {}) {
    const S = sized(S0, k), part = (tag, fine = 1) => ({ tag, res: res * fine }), held = { hold: true, r: 0 }, sun = S0.sun, D = Math.SQRT1_2;
    S0.sun = [-0.33, 0.88, 0.34];   // light from high up: it's baked in and turns with it, and light from one side would turn too
    S0.lathe([0, -0.004, 0], 0.024, 0.2 * z.hem * k, SHADE, { ...part('root', 0.7), target: { castsShadow: false } });   // its shadow on the ground

    // ---- the head: a dark face in the opening of a helmet, which has a seam down the back like the shell of a beetle ----
    const y = (up) => CHIN + HEAD * up, seam = { r: COPPER.r, mod: (x, up, d) => (d < 0 && Math.abs(x) < 0.019 ? -0.6 : 0) };
    S.ball([0, y(0.46), 0.004], [0.192 * w, HEAD * 0.48, 0.18 * w], DARK, part('head')); S.ball([0, y(0.15), 0.05 * w], [0.14 * w, HEAD * 0.17, 0.142 * w], DARK, part('head'));
    // the helmet is as high as the sheet's head, and nearly flat on top
    S.join('cut', S.ball([0, y(0.68), -0.012 * w], [0.224 * w, HEAD * 0.34, 0.212 * w], seam, held), S.ball([0, y(0.36), 0.2 * w], [0.182 * w, HEAD * 0.46, 0.17 * w], seam, held), { ...part('head'), r: 0 });
    // the brim: a guard for the neck, wider towards the bottom, around the sides and the back, and open in front
    const LOW = 0.2, HIGH = 0.84, flare = (t) => (0.212 + 0.063 * Math.pow(1 - Math.min(1, t), 1.5)) * w, from = [0, y(LOW), -0.012 * w], tall = HEAD * (HIGH - LOW);
    const shell = S.join('cut', S.lathe(from, tall, flare, seam, held), S.lathe([0, y(LOW) - 0.02, -0.012 * w], tall, (t) => flare(t) - 0.03 * w, seam, held), { ...held, mask: true });
    S.join('cut', shell, S.box([0, y(0.45), 0.24 * w], [0.4 * w, HEAD * 0.7, 0.2 * w], seam, held), { ...part('head'), r: 0, mask: true });
    // a raised rim over the face, and one along the bottom of the guard
    const arc = (from, to, r, up, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [Math.sin(a) * r * w, y(up(a)), (Math.cos(a) * r - 0.012) * w]; });
    S.tube(arc(-1.5, 1.5, 0.21, (a) => 0.72 + 0.085 * Math.cos(a)), 0.017 * w, 0.017 * w, { r: [10, 11, 12, 12] }, part('head', 0.9)); S.tube(arc(1.42, Math.PI * 2 - 1.42, 0.268, () => LOW + 0.02), 0.014 * w, 0.014 * w, COPPER, part('head', 0.9));
    for (const s of [1, -1]) {
      const eye = { ...part('eyes', 0.6), ax: [[0.9, 0, -s * 0.436], [0, 1, 0], [s * 0.436, 0, 0.9]] };
      S.ball([s * 0.084 * w, y(0.42), 0.162 * w], [0.042 * w, 0.048 * w, 0.03 * w], EYE, eye); S.ball([s * 0.084 * w, y(0.42), 0.156 * w], [0.056 * w, 0.061 * w, 0.024 * w], RING, eye);
    }

    // ---- one horn, darker than the helmet, thick at the foot, bent forward a little, and forked at the top ----
    const h = (x, up, d) => [x * z.horn, TOP - 0.02 + (HORN + 0.02) * up, d];
    S.tube([h(0, 0, 0.05), h(0, 0.3, 0.095), h(0, 0.56, 0.105), h(0, 0.76, 0.085)], (t) => (0.066 - 0.032 * t) * z.horn, 0, HORNY, part('headTop', 0.9));
    for (const s of [1, -1]) S.tube([h(0, 0.68, 0.09), h(s * 0.05, 0.83, 0.075), h(s * 0.108, 0.93, 0.055)], 0.034 * z.horn, 0.022 * z.horn, HORNY, part('headTop', 0.8));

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
      S.tube([[s * 0.07, HIP, 0], [s * 0.07, KNEE, 0]], 0.036, 0.034, LEG, part(`leg${L}`, 0.8));
      S.tube([[s * 0.07, KNEE, 0], [s * 0.07, SOLE + 0.03, 0]], 0.034, 0.03, LEG, part(`shin${L}`, 0.8)); S.ball([s * 0.07, SOLE + 0.024, 0.03], [0.042, 0.026, 0.068], LEG, part(`shin${L}`, 0.8));
      S.tube([[s * 0.09, CHIN - 0.09, 0.03], [s * 0.115, CHIN - 0.17, 0.06]], 0.028, 0.026, DARK, part(`arm${L}`, 0.8));
      S.tube([[s * 0.115, CHIN - 0.17, 0.06], [s * 0.06, CHIN - 0.2, 0.09]], 0.026, 0.025, DARK, part(`fore${L}`, 0.8));
    }

    // ---- the sword on the back, in a dark sheath: the grip over the right shoulder, the point at the left hip ----
    const long = 0.55 * z.sword, u = [-0.823, 0.567], n = [0.567, 0.823], at = (t, off = 0) => [0.2 + u[0] * long * t + n[0] * off, CHIN - 0.28 + u[1] * long * t + n[1] * off, -0.2], iron = (tag) => ({ ...part(tag, 0.8), target: { castsShadow: false } });
    S.tube([at(0.76), at(0.95)], 0.021, 0.021, GRIP, iron('held')); S.ball(at(0.98), 0.03, STEEL, iron('held')); S.tube([at(0.74, 0.075), at(0.74, -0.075)], 0.02, 0.02, STEEL, iron('held'));
    S.tube([at(0.73), at(0.12), at(0.02)], (t) => (t < 0.84 ? 0.026 : 0.026 * Math.max(0.25, (1 - t) / 0.16)), 0, STEEL, iron('held'));
    S0.bake();   // by itself, or the blade would be left out, because it's inside the sheath
    S.tube([at(0.68), at(0.1)], 0.038, 0.034, DARK, iron('sheath')); S.tube([at(0.1), at(0)], 0.036, 0.022, COPPER, iron('sheath'));
    S0.bake(); S0.sun = sun;   // the light is worked out in the bake, so it has to come before the sun goes back
  }
  return { slot: 'character', name: 'Brim', SOLE: SOLE * k, PALETTE, GLOWS, SIZES: z, SLIDERS, PARTS, MOVES: moves(k), sculpt };
}
module.exports = { ...model(), model };
