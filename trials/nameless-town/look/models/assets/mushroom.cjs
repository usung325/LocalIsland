// Umbel, a rare visitor who speaks in riddles: a mushroom with a pale cap that's wound up in one long coil, like the shells the town
// lives in, and a tip that bends to one side. In the shadow under it are two round eyes that shine, and a beard of white threads.
// He screws himself into the ground with the coil, and then only a few small caps like his own show where he is. When he leaves, his
// foot opens like an earthstar, roots come out of it, and the gills shine. How tall and how wide he is, what he does and where he
// lives come from Yoo Sung's sheet. The name, the shape, the face, the markings and the colours are our own. Metres, Y up, faces +z.
const W = require('../palette.cjs'), { RAMP, SHADE } = W;
const PALE = { r: [62, 63, 48, 49, 49] }, RUST = { r: [40, 41, 42, 43] }, STALK = { r: [19, 62, 62, 63] }, DARK = { r: RAMP.black }, UNDER = { r: [32, 33, 34] }, ROOT = { r: [62, 63, 48] }, EARTH = { r: RAMP.wood }, SHINE = { r: [35], em: true }, LID = { r: [19, 62] }, BEARD = { r: [62, 63, 63, 48] }, FLAP = { r: [40, 41, 42] };
const wave = (t, every, by, late = 0) => Math.sin((t / every + late) * Math.PI * 2) * by, rise = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
const GONE = [0, -60, 0], ROOTS = 7, SIDES = { F: [0, 1], B: [0, -1], L: [1, 0], R: [-1, 0] };

// ---- the cap: how wide it is from the rim (0) to the top (1), and where the coil runs on it ----
const RIM = 0.725, HIGH = 0.33, wide = (t) => (t < 0.16 ? 0.315 + 0.06 * Math.sin((t / 0.16) * Math.PI * 0.5) : 0.03 + 0.345 * Math.pow(1 - Math.pow((t - 0.16) / 0.84, 1.15), 0.8));

// ---- how he moves. Turns are in degrees, and above 0 around x leans the top to the front ----
const hidden = { mound: { pos: GONE }, sproutA: { pos: GONE }, sproutB: { pos: GONE }, sproutC: { pos: GONE } };
const HALF = 0.049, AWAKE = 0.068, lid = (up) => ({ lids: { pos: [0, up, 0.046 - up * 0.25] }, eyes: { pos: [0, 0, up < 0.01 ? -0.04 : 0] } });   // how far up the lids are: half down is how they rest, and 0 is shut. Then the eyes go back into the head
const blink = (t, ...when) => lid(when.some((at) => t % 6.4 > at && t % 6.4 < at + 0.2) ? 0 : HALF + wave(t, 7.3, 0.004));
const still = (t) => ({ ...hidden, body: { rot: [0, 0, wave(t, 5.2, 1.6)] }, cap: { pos: [0, wave(t, 3.6, 0.006), 0], rot: [-10 + wave(t, 3.6, 1.2), 0, wave(t, 5.2, 1.5, 0.2)] }, beard: { rot: [wave(t, 3.6, 3, 0.2), 0, wave(t, 5.2, 3, 0.3)] }, ...blink(t, 1.6, 4.7) });
// k: how far he has opened up, from standing (0) to flying (1)
const flown = (t, k, high) => {
  const out = { ...hidden, ...blink(t, 2.4), body: { pos: [0, high + wave(t, 3.2, 0.04) * k, 0], rot: [-5 * k + wave(t, 3.2, 2, 0.2) * k, 0, wave(t, 4.8, 4) * k] }, cap: { pos: [0, 0.02 * k, -0.05 * k], rot: [-10 - 42 * k + wave(t, 3.2, 3, 0.3) * k, 0, wave(t, 4.8, 3, 0.2) * k] }, beard: { rot: [-10 * k + wave(t, 1.6, 7) * k, 0, wave(t, 2.4, 6) * k] }, foot: { pos: [0, -0.1 * k, 0] } };
  for (const [s, [x, d]] of Object.entries(SIDES)) { const open = (138 + wave(t, 3.2, 9, 0.4)) * k; out[`petal${s}`] = { rot: [d * open, 0, -x * open] }; }
  for (let i = 0; i < ROOTS; i++) { const a = (i / ROOTS) * Math.PI * 2 + 0.5; out[`root${i}`] = { pos: [0, -0.22 * k, 0], rot: [(-Math.cos(a) * 24 + wave(t, 2.4, 8, i * 0.17)) * k, 0, (Math.sin(a) * 24 + wave(t, 3.2, 7, i * 0.23)) * k] }; out[`tip${i}`] = { pos: [0, -(0.13 + 0.08 * ((i * 3) % 7) / 6) * k, 0], rot: [(Math.cos(a) * 20 + wave(t, 2.4, 14, i * 0.17 - 0.2)) * k, 0, (-Math.sin(a) * 20 + wave(t, 3.2, 12, i * 0.23 - 0.2)) * k] }; if (i % 2 === 0) out[`end${i}`] = { pos: [0, -0.2 * k, 0], rot: [wave(t, 2.4, 20, i * 0.17 - 0.4) * k, 0, wave(t, 3.2, 18, i * 0.23 - 0.4) * k] }; }
  return out;
};
const DOWN = 2.6;   // seconds until he's gone
const dug = (t) => {   // he pulls the cap down over his eyes, and turns himself into the ground like a screw
  const pull = rise(0, 0.35, t), in_ = rise(0.35, 1.75, t), up = (at) => (t < at ? GONE : [0, -0.24 * (1 - rise(at, at + 0.3, t)) + 0.03 * Math.sin(rise(at, at + 0.5, t) * Math.PI), 0]);
  return { ...still(0), body: { pos: t > 1.8 ? GONE : [0, 0.035 * pull - 1.24 * in_, 0], rot: [0, 900 * in_, 0] }, cap: { pos: [0, -0.07 * pull, 0], rot: [-10 + 10 * pull, 0, 0] }, ...lid(HALF * (1 - pull)),
    mound: { pos: t < 0.45 ? GONE : [0, -0.08 * (1 - rise(0.45, 1.1, t)), 0] }, sproutA: { pos: up(1.75) }, sproutB: { pos: up(1.98) }, sproutC: { pos: up(2.14) } };
};
const MOVES = {
  stand: still,
  look: (t) => {   // he has no neck: all of him turns, the cap comes along late, and the eyes are there first
    const spots = [0, -52, -30, 48, 62, 0], u = (t / 1.5) % spots.length, i = Math.floor(u), a = spots[(i + spots.length - 1) % spots.length], b = spots[i], at = (from, to) => a + (b - a) * rise(from, to, u - i), body = at(0.08, 0.34);
    return { ...still(t), body: { rot: [0, body, 0] }, cap: { rot: [-10 - Math.sin(rise(0.08, 0.5, u - i) * Math.PI) * 4, at(0.16, 0.5) - body, 0] }, eyes: { pos: [0, 0, u - i < 0.07 ? -0.04 : 0], rot: [0, Math.max(-14, Math.min(14, at(0, 0.12) - body)), 0] }, lids: lid(u - i < 0.07 ? 0 : AWAKE).lids, beard: { rot: [0, 0, (at(0.18, 0.55) - body) * -0.35] } };
  },
  speak: (t) => ({ ...still(t), ...lid(t % 4.2 > 3.9 ? 0 : HALF + (AWAKE - HALF) * (0.5 + wave(t, 2.8, 0.5))), body: { rot: [4 + wave(t, 2.8, 3), wave(t, 5.6, 9), 0] }, cap: { pos: [0, Math.abs(wave(t, 1.4, 0.014)), 0], rot: [-12 + wave(t, 1.4, 4), 0, wave(t, 2.8, 5, 0.2)] }, beard: { rot: [-12 + wave(t, 0.35, 8) * (0.55 + wave(t, 2.8, 0.45)), 0, wave(t, 0.7, 5)] } }),
  bury: dug,
  emerge: (t) => (t >= DOWN ? still(0) : (() => { const back = dug(DOWN - t), k = rise(DOWN - 0.4, DOWN, t), end = still(0); return k ? { ...back, cap: { pos: back.cap.pos, rot: back.cap.rot } , beard: end.beard } : back; })()),
  fly: (t) => { const k = rise(0, 1.1, t); return flown(t, k, 0.8 * k); },
  leave: (t) => { const k = rise(0, 1.1, t), up = 0.8 * k + 0.55 * Math.pow(Math.max(0, t - 0.8), 1.7); return flown(t, k, up > 12 ? -60 : up); },   // up into the sky, and gone
};

const PARTS = {
  root: { pivot: [0, 0, 0] }, body: { pivot: [0, 0, 0], parent: 'root' }, cap: { pivot: [0, 0.72, -0.03], parent: 'body' }, eyes: { pivot: [0, 0.52, 0], parent: 'body' }, lids: { pivot: [0, 0.52, 0], parent: 'body' }, beard: { pivot: [0, 0.4, 0.12], parent: 'body' }, foot: { pivot: [0, 0.1, 0], parent: 'body' },
  mound: { pivot: [0, 0, 0], parent: 'root' }, sproutA: { pivot: [0, 0, 0], parent: 'root' }, sproutB: { pivot: [0, 0, 0], parent: 'root' }, sproutC: { pivot: [0, 0, 0], parent: 'root' },
};
for (const [s, [x, d]] of Object.entries(SIDES)) PARTS[`petal${s}`] = { pivot: [x * 0.15, 0.02, d * 0.15], parent: 'foot' };
for (let i = 0; i < ROOTS; i++) { const a = (i / ROOTS) * Math.PI * 2 + 0.5; PARTS[`root${i}`] = { pivot: [Math.sin(a) * 0.06, 0.26, Math.cos(a) * 0.06], parent: 'foot' }; PARTS[`tip${i}`] = { pivot: [Math.sin(a) * 0.06, 0.26, Math.cos(a) * 0.06], parent: `root${i}` }; if (i % 2 === 0) PARTS[`end${i}`] = { pivot: [Math.sin(a) * 0.06, 0.26, Math.cos(a) * 0.06], parent: `tip${i}` }; }

// a small cap like his own, with the bent tip and one turn of the coil
function sprout(S, [x, d], tall, r, lean, o) {
  const top = [x + lean, tall, d];
  S.tube([[x, -0.05, d], [x + lean * 0.4, tall * 0.5, d], top], r * 0.36, r * 0.3, STALK, o);
  S.lathe([top[0], tall - r * 0.25, d], r * 1.15, (t) => r * (0.12 + 0.88 * Math.pow(1 - t, 0.7)), PALE, o);
  S.torus([top[0], tall + r * 0.2, d], r * 0.7, r * 0.17, RUST, o); S.ball([top[0] + r * 0.2, tall + r * 0.95, d], r * 0.24, RUST, o);
}
const SPROUTS = [['sproutA', [0.03, 0.02], 0.15, 0.085, 0.015], ['sproutB', [-0.13, 0.08], 0.095, 0.06, -0.012], ['sproutB', [0.17, -0.07], 0.08, 0.052, 0.012], ['sproutC', [0.14, 0.13], 0.055, 0.04, 0.008], ['sproutC', [-0.09, -0.13], 0.07, 0.046, -0.008]];
const mound = (S, o) => { for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.13 + 0.12 * ((i * 0.618) % 1); S.rock([Math.sin(a) * r, 0.004, Math.cos(a) * r], 0.034 + 0.02 * ((i * 0.37) % 1), EARTH, o); } S.ball([0, -0.004, 0], [0.245, 0.06, 0.245], EARTH, { ...o, bump: [0.008, 14] }); };

function sculpt(S, { res = 0.013 } = {}) {
  const part = (tag, fine = 1) => ({ tag, res: res * fine }), sun = S.sun;
  S.sun = [-0.33, 0.88, 0.34];   // light from high up: it's baked in and turns with him
  S.lathe([0, -0.004, 0], 0.024, 0.26, SHADE, { ...part('root', 1.7), target: { castsShadow: false } });

  // ---- the cap, the coil on it from the rim to the tip, and the tip ----
  S.lathe([0, RIM, 0], HIGH, wide, PALE, part('cap', 1.6));
  const coil = []; for (let i = 0; i <= 90; i++) { const u = i / 90, t = 0.17 + 0.78 * u, a = u * Math.PI * 2 * 2.6 + 0.6, r = wide(t) + 0.002; coil.push([Math.sin(a) * r, RIM + HIGH * t, Math.cos(a) * r]); }
  S.tube(coil, (t) => 0.006 + 0.02 * Math.min(1, t * 9) - 0.006 * t, 0.02, RUST, part('cap', 1.4));
  S.tube([[0, 1.02, 0], [0.004, 1.06, 0], [0.018, 1.095, 0], [0.042, 1.117, 0], [0.07, 1.122, 0], [0.09, 1.112, 0]], 0.036, 0.022, RUST, part('cap')); S.ball([0.094, 1.108, 0], 0.028, RUST, part('cap'));

  // ---- under it: dark, with gills that shine ----
  S.ball([0, RIM + 0.004, 0], [0.318, 0.02, 0.318], UNDER, part('cap', 1.5));
  for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * Math.PI * 2, x = Math.sin(a), d = Math.cos(a); S.box([x * 0.2, RIM - 0.014, d * 0.2], [0.011, 0.011, 0.085], SHINE, { ...part('cap', 1.05), ax: [[d, 0, -x], [0, 1, 0], [x, 0, d]] }); }

  S.bake();   // before the stalk, or there's a hole in the gills where the stalk was

  // ---- the stalk with the face, and the beard ----
  S.lathe([0, 0.2, 0], 0.55, (t) => 0.108 + 0.052 * Math.pow(1 - t, 1.4) + 0.018 * Math.exp(-Math.pow((t - 0.58) / 0.18, 2)), { ...STALK, mod: (x, y, d) => Math.sin(Math.atan2(x, d) * 11) * 0.07 }, part('body', 1.45)); S.ball([0, 0.745, 0], [0.112, 0.035, 0.112], STALK, part('body', 1.2));
  for (const s of [1, -1]) { const at = [s * 0.07, 0.52, 0.118], out = [s * 0.4, 0, 0.917], ax = [[0.917, 0, -s * 0.4], [0, 1, 0], out]; S.ball(at, [0.062, 0.062, 0.024], DARK, { ...part('body', 0.8), ax }); }
  S.bake();
  for (const s of [1, -1]) { const ax = [[0.917, 0, -s * 0.4], [0, 1, 0], [s * 0.4, 0, 0.917]]; S.ball([s * 0.076, 0.52, 0.132], [0.052, 0.054, 0.021], SHINE, { ...part('eyes', 0.75), ax }); S.ball([s * 0.08, 0.512, 0.15], [0.008, 0.012, 0.008], DARK, { ...part('eyes', 0.6), ax }); }
  S.bake();
  for (const s of [1, -1]) S.ball([s * 0.07, 0.52, 0.106], [0.06, 0.046, 0.024], LID, { ...part('lids'), ax: [[0.917, -s * 0.08, -s * 0.39], [s * 0.087, 0.996, 0], [s * 0.389, -0.034, 0.921]] });
  S.bake();
  for (const [x, low, bend] of [[0, 0.175, 0.014], [0.036, 0.235, 0.018], [-0.036, 0.215, -0.014], [0.07, 0.295, 0.03], [-0.07, 0.28, -0.03]]) S.tube([[x * 0.5, 0.415, 0.138], [x, 0.38, 0.154], [x * 1.1 + bend * 0.4, (0.38 + low) / 2, 0.174], [x * 1.1 + bend, low, 0.186]], (t) => 0.024 - 0.011 * t, 0.013, BEARD, part('beard', 1.15));

  // ---- the foot, and what opens under it: four flaps, and the roots, which are inside until he flies ----
  S.lathe([0, 0.01, 0], 0.33, (t) => 0.1 + 0.09 * Math.exp(-Math.pow((t - 0.24) / 0.3, 2)), STALK, part('foot', 1.6)); S.bake();
  for (const [s, [x, d]] of Object.entries(SIDES)) S.ball([x * 0.18, 0.078, d * 0.18], [0.115, 0.088, 0.024], FLAP, { ...part(`petal${s}`, 1.45), ax: [[d, 0, -x], [0, 1, 0], [x, 0, d]] });
  S.bake();
  for (let i = 0; i < ROOTS; i++) {
    const a = (i / ROOTS) * Math.PI * 2 + 0.5, x = Math.sin(a) * 0.06, d = Math.cos(a) * 0.06, bow = 0.014 * (i % 2 ? 1 : -1), strand = (tag, by, thick, thin, fine) => { S.tube([[x, 0.26, d], [x + by * 0.8, 0.21, d + by * 0.4], [x + by, 0.15, d + by * 0.5], [x + by * 0.6, 0.09, d + by * 0.3], [x, 0.04, d]], (t) => thick + (thin - thick) * t, thin, ROOT, part(tag, fine)); S.bake(); };
    strand(`root${i}`, bow, 0.02, 0.016, 1.05); strand(`tip${i}`, -bow, 0.016, 0.011, 0.95); if (i % 2 === 0) strand(`end${i}`, bow, 0.012, 0.008, 0.8);
  }

  // ---- where he is when he's down there ----
  mound(S, part('mound', 2)); S.bake(); for (const [tag, at, tall, r, lean] of SPROUTS) sprout(S, at, tall, r, lean, part(tag, 1.1));
  S.bake(); S.sun = sun;
}
const SHEET = '4deff315-npc-mister-mushroom-spec.md';
module.exports = {
  mushroom: { name: 'Umbel, the rare visitor', sheet: SHEET, NEEDED: ['root', 'body', 'cap'], PARTS, MOVES, sculpt },
  mushroom_buried: { name: 'Where Umbel is buried', sheet: SHEET, sculpt(S, { res = 0.017 } = {}) { mound(S, { res: res * 1.3 }); S.bake(); for (const [, at, tall, r, lean] of SPROUTS) sprout(S, at, tall, r, lean, { res }); } },
};
