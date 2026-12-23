// Thatch, the gardener of the hollow: a wide mound of moss that looks after what grows, and hums. A small pale face like a leaf, with
// two amber eyes half closed, thin stems with curled tips on top, flat amber mushrooms, and a curled frond on each side to work with. The
// build, the sizes and the colours come from Yoo Sung's sheet. The moss that lies in shaggy tiers like a thatched roof, the face with a
// leaf's veins, the fringe, the shelf mushrooms and the flower are our own. 0.80 m to the top of the moss, faces +z, metres, Y up.
const { SHADE } = require('../palette.cjs');
const MOSS = { low: [50, 33, 14, 14], mid: [50, 34, 14, 14], high: [50, 14, 14, 12], crown: [50, 14, 14, 12] }, DEEP = { r: [44, 50, 50, 33] };
const HEM = { low: { r: [34, 12, 12, 15] }, mid: { r: [34, 14, 15, 17] }, high: { r: [14, 15, 17, 18] }, crown: { r: [14, 17, 18, 18] } };
const FACE = [63, 48, 48, 49], EYE = { r: [24], em: true }, FRINGE = [{ r: [14, 15, 17, 18] }, { r: [34, 14, 15, 17] }];
const STEM = { r: [33, 34, 14, 12] }, CURL = { r: [14, 12, 17, 17] }, TIP = { r: [17, 17, 18, 18] }, FROND = { r: [34, 14, 12, 17] }, LEAF = { r: [34, 14, 12, 12] }, LID = { r: [50], line: false }, CUP = [55, 56, 57, 57], CORE = { r: [54, 55, 55] }, PETAL = { r: [52, 53, 53] }, BUD = { r: [51, 52, 53] }, HEART = { r: [24, 25] }, SPROUT = { r: [15, 16, 16] };

// what can be changed without touching the shapes: 1 is as drawn, and all is how high the moss is next to Candela (she is 1.0 m)
const SIZES = { all: 0.8, wide: 1, face: 1, stems: 1, growths: 1 };
const SLIDERS = { all: ['how tall', 0.5, 1.1], wide: ['moss, how wide', 0.8, 1.15], face: ['face', 0.8, 1.2], stems: ['stems, how long', 0.6, 1.3], growths: ['mushrooms', 0.7, 1.3] };

// ---- how it moves. Turns are in degrees, and above 0 around x leans the top to the front. k: how high the moss is ----
const wave = (t, every, by, late = 0) => Math.sin((t / every + late) * Math.PI * 2) * by, rise = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
const add = (a, b, n = 1) => a.map((v, i) => v + b[i] * n), dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0), unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const BLINK = 0.24, shut = (t, every, ...when) => (when.some((at) => t % every > at && t % every < at + BLINK) ? 1 : 0);   // a slow blink
// the face: the eyes with their lids half down, or closed ones. What isn't shown goes back into the moss. aside, down: where it looks. lid: how much further up the lids are
const face = (k, closed = 0, aside = 0, down = 0, lid = 0) => { const back = (shown) => (shown ? 0 : -0.16 * k); return { eyes: { pos: [aside * k, -down * k, back(!closed)] }, lids: { pos: [aside * k, (lid - down) * k, back(!closed)] }, shut: { pos: [0, 0, back(closed)] } }; };
// the stems: they sway late after the moss, one after the other, and the curls later still. up: how far out of the moss, on: to the front, out: apart, side: both to its right
const sway = (k, t, every, by, { late = -0.15, up = 0, on = 0, out = 0, side = 0, wind = 0, turns = [0, 1, 2, 3] } = {}) => Object.fromEntries(['A', 'B', 'C', 'D'].flatMap((n, i) => { const at = late - turns[i] * 0.07, way = n === 'A' ? 1 : -1, far = [1, 0.25, -0.6, -1][i]; return [[`stem${n}`, { pos: [0, up * k * (n === 'B' ? 1.15 : 1), 0], rot: [on + wave(t, every, by * 0.4, at + 0.2), 0, wave(t, every, by, at) + side + out * far] }], [`curl${n}`, { rot: [on * 0.5, 0, wave(t, every, by * 1.4, at - 0.14) + side * 0.6 + wind * way] }]]; }));
// the tiers of moss go up and down, and lean, one after the other
const tiers = (k, t, every, up, roll = 0, late = -0.06) => ({ mid: { pos: [0, wave(t, every, up * k, late), 0], rot: [0, 0, wave(t, every, roll, late)] }, high: { pos: [0, wave(t, every, up * k, late * 2), 0], rot: [0, 0, wave(t, every, roll, late * 2)] }, crown: { pos: [0, wave(t, every, up * k, late * 3), 0], rot: [0, 0, wave(t, every, roll, late * 3)] } });
const skirts = (k, out, on = [0, 0], lift = [0, 0]) => ({ skirtL: { pos: [out * k, lift[0] * k, on[0] * k] }, skirtR: { pos: [-out * k, lift[1] * k, on[1] * k] } });
const AWAY = { pos: [0, -60, 0] };   // under the ground, where nothing is drawn
const moves = (k) => {
  const calm = (t) => ({ body: { rot: [0, 0, wave(t, 8.8, 1)] }, ...tiers(k, t, 4.4, 0.007, 0.5), ...skirts(k, 0.004 + wave(t, 4.4, 0.006, -0.02)), head: { pos: [0, 0, wave(t, 4.4, 0.006, -0.06) * k], rot: [wave(t, 4.4, 1.2, -0.1), 0, wave(t, 8.8, 1.5, -0.1)] }, fringe: { rot: [wave(t, 4.4, 2.5, -0.2), 0, wave(t, 8.8, 2, -0.2)] }, ...face(k, shut(t, 7, 2.2, 5.9)), ...sway(k, t, 4.4, 3), frondL: { rot: [0, 0, wave(t, 4.4, 3, -0.15)] }, frondR: { rot: [0, 0, wave(t, 4.4, -3, -0.15)] }, tipL: { rot: [0, 0, wave(t, 4.4, 5, -0.3)] }, tipR: { rot: [0, 0, wave(t, 4.4, -5, -0.3)] }, flower: { rot: [wave(t, 4.4, 3, -0.3), 0, wave(t, 8.8, 5, -0.25)] }, sprout: AWAY });
  return {
    stand: calm,   // breathes slowly: the clumps rise one tier after the other, and the stems sway
    walk: (t) => {   // a shuffle: it leans over to one side, and the other side of its hem slides on. Everything above comes along late
      const T = 1.7, on = wave(t, T, 0.05), up = (s) => Math.max(0, wave(t, T, 0.018 * s, 0.25)), step = Math.abs(wave(t, T, 1, 0.25));
      return { ...calm(t), body: { pos: [wave(t, T, -0.012 * k, 0.25), 0.008 * k * step, 0], rot: [1.5, wave(t, T, -4), wave(t, T, 3.2, 0.25)] }, ...skirts(k, 0.006, [on, -on], [up(1), up(-1)]),
        mid: { pos: [0, wave(t, T / 2, 0.006 * k), 0], rot: [1.5 + wave(t, T / 2, 1), wave(t, T, 2, -0.1), wave(t, T, 1.6, 0.12)] }, high: { pos: [0, wave(t, T / 2, 0.006 * k, -0.12), 0], rot: [-1 + wave(t, T / 2, 1.2, -0.12), wave(t, T, 2, -0.2), wave(t, T, 1.8, 0.02)] }, crown: { pos: [0, wave(t, T / 2, 0.006 * k, -0.24), 0], rot: [-1.5 + wave(t, T / 2, 1.5, -0.24), 0, wave(t, T, 2, -0.08)] },
        head: { pos: [0, 0, 0.012 * k], rot: [wave(t, T / 2, 1.5, -0.1), wave(t, T, 3, -0.05), wave(t, T, -4, 0.2)] }, fringe: { rot: [wave(t, T / 2, 4, -0.25), 0, wave(t, T, 4, 0)] }, ...face(k, shut(t, 5.1, 3.3)), ...sway(k, t, T, 6, { late: 0, on: -5, turns: [0, 0.6, 1.2, 1.8] }),
        frondL: { rot: [wave(t, T, 12), 0, 4 + wave(t, T, 5, 0.25)] }, frondR: { rot: [wave(t, T, -12), 0, -4 + wave(t, T, 5, 0.25)] }, tipL: { rot: [wave(t, T, 10, -0.12), 0, wave(t, T / 2, 6, -0.2)] }, tipR: { rot: [wave(t, T, -10, -0.12), 0, wave(t, T / 2, -6, -0.2)] }, flower: { rot: [wave(t, T / 2, 5, -0.3), 0, wave(t, T, 8, -0.1)] } };
    },
    sit: (t) => {   // lets itself down, lower and wider, and the eyes are closed most of the time
      const d = rise(0, 0.9, t) + 0.1 * Math.sin(rise(0.6, 1.5, t) * Math.PI), a = calm(t), out = (0.05 * d + wave(t, 4.4, 0.006)) * k, low = (name, y) => ({ [name]: { ...a[name], pos: add(a[name].pos, [0, -y * d * k, 0]) } });
      return { ...a, body: { pos: [0, -0.07 * d * k, 0], rot: [0, 0, wave(t, 8.8, 0.6)] }, skirtL: { pos: [out, 0.01 * d * k, 0], rot: [0, 0, -5 * d] }, skirtR: { pos: [-out, 0.01 * d * k, 0], rot: [0, 0, 5 * d] }, ...low('mid', 0.035), ...low('high', 0.045), ...low('crown', 0.04), head: { pos: [0, 0.01 * d * k, (0.01 * d + wave(t, 4.4, 0.005)) * k], rot: [5 * d + wave(t, 4.4, 1.2, -0.1), 0, 3 * d] }, ...face(k, t > 0.9 && (t - 0.9) % 7 < 5.4 ? 1 : 0, 0, 0, -0.006),
        ...sway(k, t, 4.4, 2.5, { out: 7 * d, up: -0.02 * d, wind: 6 * d }), frondL: { rot: [14 * d, 0, -14 * d + wave(t, 4.4, 2, -0.15)] }, frondR: { rot: [14 * d, 0, 14 * d - wave(t, 4.4, 2, -0.15)] }, tipL: { rot: [0, 0, -10 * d] }, tipR: { rot: [0, 0, 10 * d] } };
    },
    look: (t) => {   // the eyes go first, then the face, then the whole mound turns after them, and the stems come last
      const spots = [[0, 0], [30, -5], [34, 6], [0, 0], [-32, 4], [-26, -8]], u = (t / 1.6) % spots.length, i = Math.floor(u), from = spots[(i + spots.length - 1) % spots.length], to = spots[i], at = (a, b, n = 0) => from[n] + (to[n] - from[n]) * rise(a, b, u - i), turn = at(0.12, 0.5), first = at(0, 0.12), late = at(0.24, 0.7), a = calm(t);
      return { ...a, body: { rot: [0, turn * 0.7, wave(t, 9.6, 0.8)] }, high: { ...a.high, rot: [0, (late - turn) * 0.3, 0] }, head: { pos: [0, 0, 0.022 * k], rot: [at(0.08, 0.36, 1), at(0.05, 0.36) * 0.3, turn * 0.08] }, ...face(k, u - i > 0.03 && u - i < 0.15 && i % 3 === 1 ? 1 : 0, Math.max(-0.014, Math.min(0.014, (first - turn) * 0.0012)), 0, 0.006), ...sway(k, t, 4.8, 2, { side: (late - turn) * 0.45, on: 3 }) };
    },
    talk: (t) => {   // there's no mouth: the face bobs with each word, a frond goes along, and the stems nod
      const word = 0.38, on = rise(0.12, 0.4, 0.5 + wave(t, 4.56, 0.5, -0.1)), bob = Math.abs(wave(t, word * 2, 1)) * on, a = calm(t);
      return { ...a, body: { rot: [2.5 * on, wave(t, 4.56, 5), wave(t, 4.56, 2, 0.2)] }, crown: { pos: [0, (0.012 * bob + wave(t, 4.56, 0.004)) * k, 0], rot: [0, 0, wave(t, word * 4, 1.5) * on] }, head: { pos: [0, 0.01 * bob * k, (0.012 + 0.014 * on) * k], rot: [-3 * on + 5 * bob, wave(t, 4.56, 5, 0.1), wave(t, 4.56, 4, 0.3)] }, fringe: { rot: [6 * bob - 2, 0, 0] }, ...face(k, shut(t, 4.56, 3.9), 0, 0, 0.005 * on), ...sway(k, t, word * 4, 3.5 * on + 1, { on: 3 * on, up: 0.012 * bob }),
        frondR: { rot: [-10 * on, 0, -(20 + wave(t, word * 4, 10)) * on] }, tipR: { rot: [0, 0, -(12 + wave(t, word * 4, 14, -0.15)) * on] }, frondL: { rot: [-4 * on, 0, (6 + wave(t, word * 4, 5, 0.3)) * on] }, tipL: { rot: [0, 0, wave(t, word * 4, 8) * on] } };
    },
    tend: (t) => {   // leans over a seedling on the ground, both fronds around it, and pats the earth with one after the other
      const T = 5.6, a = calm(t), pat = (late) => Math.max(0, wave(t, T / 4, 1, late)) * rise(0.15, 0.45, 0.5 + wave(t, T, 0.5, -0.1));
      return { ...a, body: { pos: [0, 0, 0.02 * k], rot: [4, wave(t, T, 2), wave(t, T, 1)] }, mid: { pos: a.mid.pos, rot: [7 + wave(t, T, 1), 0, 0] }, high: { pos: a.high.pos, rot: [5, 0, wave(t, T, 1, -0.1)] }, crown: { pos: a.crown.pos, rot: [4, 0, wave(t, T, 1.5, -0.2)] }, head: { pos: [0, -0.005 * k, 0.045 * k], rot: [10 + wave(t, T, 2), wave(t, T, 4), wave(t, T, 5, 0.1)] }, fringe: { rot: [-6 + wave(t, T, 2, -0.1), 0, 0] }, ...face(k, shut(t, T, 3.4), 0, 0.006), ...sway(k, t, T, 3, { on: 9 }),
        frondL: { pos: [-0.03 * k, -0.06 * k, 0.12 * k], rot: [-39, -53, -72] }, frondR: { pos: [0.03 * k, -0.06 * k, 0.12 * k], rot: [-39, 53, 72] }, tipL: { rot: [-2 - 14 * pat(0), -26, 98] }, tipR: { rot: [-2 - 14 * pat(0.5), 26, -98] }, sprout: { pos: [0, 0, 0.93 * k], rot: [wave(t, T / 2, 4), 0, wave(t, T, 7)] } };
    },
    hum: (t) => {   // sways to a slow tune, two beats to each side. The stems keep time, and the eyes close for the long notes
      const B = 0.8, T = B * 4, long = t % (T * 2) > T * 0.85 && t % (T * 2) < T * 1.75, a = calm(t), beat = Math.abs(wave(t, B * 2, 1));
      return { ...a, body: { rot: [0, wave(t, T, 4), wave(t, T, 4.5)] }, ...tiers(k, t, T, 0.004, 1.8, -0.05), ...skirts(k, 0.004 + 0.006 * beat), head: { pos: [0, 0.006 * beat * k, 0.012 * k], rot: [-5, wave(t, T, 3), wave(t, T, 5, -0.05)] }, fringe: { rot: [wave(t, B, 3), 0, wave(t, T, 4, -0.15)] }, ...face(k, long ? 1 : 0), ...sway(k, t, T, 9, { late: -0.08, up: 0.012, wind: wave(t, B, 5), turns: [0, 0.5, 1, 1.5] }),
        frondL: { rot: [0, 0, 8 + wave(t, T, 12)] }, frondR: { rot: [0, 0, -8 + wave(t, T, 12)] }, tipL: { rot: [0, 0, wave(t, T, 14, -0.12)] }, tipR: { rot: [0, 0, wave(t, T, 14, -0.12)] }, flower: { rot: [0, 0, wave(t, T, 12, -0.15)] } };
    },
    perk: (t) => {   // somebody's coming: the stems go up, the face comes out, and it stays like that and bobs a little
      const p = rise(0, 0.5, t) + 0.35 * Math.sin(rise(0.25, 1.1, t) * Math.PI), T = 2.2, k2 = rise(0.8, 2, t), b = wave(t, T, 1) * k2, a = calm(t), taller = (name, late) => ({ [name]: { pos: [0, (0.014 * p + wave(t, T, 0.005, late) * k2) * k, 0], rot: [-1.2 * p, 0, 0] } });
      return { ...a, body: { rot: [0, 0, b * 0.8] }, ...taller('mid', -0.05), ...taller('high', -0.1), ...taller('crown', -0.15), ...skirts(k, -0.006 * p), head: { pos: [0, 0.012 * p * k, (0.032 * p + 0.005 * b) * k], rot: [-6 * p + b * 1.5, 0, 4 * p + b * 1.5] }, fringe: { rot: [-9 * p + b * 2, 0, 0] }, ...face(k, shut(t, 6.6, 2.6, 2.95), 0, 0, 0.012 * p), ...sway(k, t, T, 2.5 * k2, { up: 0.07 * p + 0.008 * b, out: -5 * p, wind: -10 * p }),
        frondL: { rot: [-8 * p, 0, (16 + b * 3) * p] }, frondR: { rot: [-8 * p, 0, -(16 + b * 3) * p] }, tipL: { rot: [0, 0, (12 + b * 5) * p] }, tipR: { rot: [0, 0, -(12 + b * 5) * p] }, flower: { rot: [-8 * p, 0, b * 4] } };
    },
  };
};

// everything it's made of, k times as big
function sized(S, k) {
  const v = (a) => a.map((n) => n * k), f = (r) => (typeof r === 'function' ? (t) => r(t) * k : Array.isArray(r) ? v(r) : r * k), m = (mat) => (mat.mod ? { ...mat, mod: (x, y, d, ...rest) => mat.mod(x / k, y / k, d / k, ...rest) } : mat);
  return { ball: (c, r, mat, o) => S.ball(v(c), f(r), m(mat), o), box: (c, h, mat, o) => S.box(v(c), v(h), m(mat), o), torus: (c, R, r, mat, o) => S.torus(v(c), R * k, r * k, m(mat), o), lathe: (c, h, r, mat, o) => S.lathe(v(c), h * k, f(r), m(mat), o), tube: (pts, a, b, mat, o) => S.tube(pts.map(v), f(a), b * k, m(mat), o), extrude: (l, c, d, mat, o) => S.extrude(l.map((p) => p.map(v)), v(c), d * k, m(mat), o), join: (...all) => S.join(...all) };
}
// a line through all of these points without corners, and a curl that goes on from `from` along `dir`, turns towards `to` and winds inwards
const smooth = (p, n) => { const out = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let j = 0; j < n; j++) { const t = j / n; out.push(b.map((v, q) => 0.5 * (2 * v + (c[q] - a[q]) * t + (2 * a[q] - 5 * v + 4 * c[q] - d[q]) * t * t + (3 * v - a[q] - 3 * c[q] + d[q]) * t * t * t))); } } return [...out, p[p.length - 1]]; };
const curl = (from, dir, to, r, turns) => { const D = unit(dir), T = unit(add(to, D, -dot(to, D))), c = add(from, T, r), n = Math.round(turns * 20); return Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * turns * Math.PI * 2, q = r * (1 - 0.9 * (i / n)); return add(add(c, T, -q * Math.cos(a)), D, q * Math.sin(a)); }); };

// ---- the clumps of moss, in uneven tiers: [which way (0 is the front, above 0 its left), how high, half as wide, half as high] ----
const TIERS = {
  low: [[-24, 0.2, 0.2, 0.17], [22, 0.18, 0.22, 0.16], [66, 0.21, 0.2, 0.18], [108, 0.18, 0.22, 0.16], [152, 0.21, 0.21, 0.18], [-160, 0.18, 0.21, 0.16], [-116, 0.21, 0.21, 0.18], [-68, 0.18, 0.22, 0.16]],
  mid: [[46, 0.41, 0.2, 0.18], [86, 0.47, 0.21, 0.19], [130, 0.42, 0.21, 0.18], [178, 0.47, 0.22, 0.19], [-134, 0.43, 0.21, 0.18], [-92, 0.41, 0.2, 0.18], [-48, 0.47, 0.2, 0.19]],
  high: [[20, 0.76, 0.2, 0.16], [68, 0.69, 0.21, 0.17], [124, 0.74, 0.2, 0.16], [-176, 0.68, 0.22, 0.17], [-116, 0.74, 0.2, 0.16], [-50, 0.7, 0.22, 0.18]],
  crown: [[56, 0.88, 0.17, 0.13], [170, 0.89, 0.18, 0.14], [-72, 0.9, 0.17, 0.13]],
};
// the stems: where each comes out, and how it goes up to where the curl begins, how big the curl is and which way it turns
const STEMS = {
  A: { at: [-0.16, 0.88, 0.0], bow: [[-0.07, 0.06, 0.01], [-0.16, 0.1, 0.03], [-0.24, 0.09, 0.05]], r: 0.125, way: 1, leaves: [[0.5, 1]] },
  B: { at: [-0.05, 0.93, -0.03], bow: [[-0.02, 0.1, 0], [-0.04, 0.2, 0.015], [-0.03, 0.3, 0.03]], r: 0.145, way: -1, leaves: [[0.42, 1], [0.7, -1]] },
  C: { at: [0.07, 0.92, -0.04], bow: [[0.03, 0.07, 0], [0.09, 0.14, 0.02], [0.17, 0.18, 0.04]], r: 0.13, way: -1, leaves: [[0.55, -1]] },
  D: { at: [0.2, 0.83, -0.08], bow: [[0.07, 0.04, 0], [0.16, 0.055, 0.02], [0.24, 0.03, 0.04]], r: 0.115, way: -1, leaves: [[0.5, 1]] },
};
// the flat mushrooms: on which tier, which way, how high, and how wide
const CUPS = [['skirtR', -30, 0.19, 0.085], ['high', 50, 0.66, 0.085], ['mid', -76, 0.54, 0.085], ['crown', -34, 0.88, 0.07]];

function model(sizes = {}) {
  const z = { ...SIZES, ...sizes }, k = z.all, w = z.face;
  const RX = 0.51 * z.wide, RZ = 0.45, MIDDLE = 0.17, TOP = 0.93;   // the mound under the clumps: half as wide, half as deep, where it's widest, and its top
  const round = (y) => Math.sqrt(Math.max(0, 1 - ((y - MIDDLE) / (y > MIDDLE ? TOP - MIDDLE : 0.5)) ** 2));
  const EYES = 0.1, FACED = [0, 0.475, 0.44], TILT = 0.26, ct = Math.cos(TILT), st = Math.sin(TILT), FX = [1, 0, 0], FY = [0, ct, -st], FZ = [0, st, ct];   // the middle of the face, and how far it looks up
  const PARTS = {
    root: { pivot: [0, 0, 0] }, body: { pivot: [0, 0, 0], parent: 'root' }, skirtL: { pivot: [0.2, 0.1, 0], parent: 'body' }, skirtR: { pivot: [-0.2, 0.1, 0], parent: 'body' }, mid: { pivot: [0, 0.3, 0], parent: 'body' }, high: { pivot: [0, 0.5, 0], parent: 'mid' }, crown: { pivot: [0, 0.75, 0], parent: 'high' },
    head: { pivot: [0, 0.45, 0.2], parent: 'mid' }, fringe: { pivot: [0, 0.64, 0.4], parent: 'head' }, eyes: { pivot: FACED, parent: 'head' }, lids: { pivot: FACED, parent: 'head' }, shut: { pivot: FACED, parent: 'head' },
    sprout: { pivot: [0, 0, 0], parent: 'root' }, frondL: { pivot: [0.36, 0.4, 0.25], parent: 'mid' }, frondR: { pivot: [-0.36, 0.4, 0.25], parent: 'mid' }, tipL: { pivot: [0.53, 0.42, 0.385], parent: 'frondL' }, tipR: { pivot: [-0.53, 0.42, 0.385], parent: 'frondR' },
    flower: { pivot: [0.27, 0.86, 0.2], parent: 'high' },
  };
  for (const [n, s] of Object.entries(STEMS)) { PARTS[`stem${n}`] = { pivot: s.at, parent: 'crown' }; PARTS[`curl${n}`] = { pivot: add(s.at, s.bow[1], z.stems), parent: `stem${n}` }; }

  function sculpt(S0, { res = 0.0172 } = {}) {
    const S = sized(S0, k), part = (tag, fine = 1) => ({ tag, res: res * fine }), held = { hold: true, r: 0 }, sun = S0.sun, light = { target: { castsShadow: false } };
    S0.sun = [-0.33, 0.88, 0.34];   // light from high up: it's baked in and turns with Thatch, and light from one side would turn too
    const onFace = (x, y, out = 0) => add(add(add(FACED, FX, x * w), FY, y * w), FZ, 0.075 * Math.sqrt(Math.max(0, 1 - (x / 0.24) ** 2 - (y / 0.34) ** 2)) - 0.03 + out);

    // ---- what isn't always there is baked first, by itself, so that it leaves no shade on the rest: closed eyes, two hanging curves ----
    for (const s of [1, -1]) S.tube(Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1; return onFace(s * EYES + u * 0.043, 0.012 - 0.03 * (1 - u * u), 0.006); }), 0.0095, 0.0095, LID, part('shut', 0.4));
    S0.bake();   // and the seedling that it looks after, which is only there in `tend`
    S.tube([[0, 0, 0], [0.004, 0.05, 0], [-0.004, 0.1, 0.004]], 0.02, 0.018, SPROUT, part('sprout', 0.6)); for (const [s, up, long] of [[1, 0.5, 0.06], [-1, 0.75, 0.05]]) { const d = unit([s, up, 0.25]), side = unit(cross(d, [0, -up, 1])); S.ball(add([-0.004, 0.105, 0.004], d, long * 0.85), [0.034, long, 0.017], SPROUT, { ...part('sprout', 0.6), ax: [side, d, cross(side, d)] }); }
    S0.bake();
    S0.lathe([0, -0.004, 0], 0.024, 0.55 * z.wide * k, SHADE, { ...part('root', 1.7), ...light });

    // ---- the mound in the gaps, and the clumps on it: soft pads whose lower edge stands out over the next ones, with a hem of leaves ----
    S.join('cut', S.ball([0, MIDDLE, 0], [RX, 0.61, RZ], DEEP, held), S.box([0, -0.99, 0], [2, 1, 2], DEEP, held), { ...part('body', 1.6), r: 0 }); S.ball([0, 0.6, 0], [RX * 0.76, 0.29, RZ * 0.76], DEEP, part('high', 1.6));   // the upper one goes down with its tier when Thatch sits
    const place = (turn, y, deep = 0) => { const a = (turn / 180) * Math.PI, f = round(y), at = [Math.sin(a) * RX * f, y, Math.cos(a) * RZ * f], out = unit([at[0] / RX ** 2, Math.max(-0.05, y - MIDDLE) / (TOP - MIDDLE) ** 2, at[2] / RZ ** 2]), right = unit(cross([0, 1, 0], out)); return { at: add(at, out, deep), out, right, up: cross(out, right) }; };
    const clump = (tag, tier, [turn, y, wide, high], n) => {
      const { at: c, out, right, up } = place(turn, y, 0.005), lean = 0.32, cl = Math.cos(lean), sl = Math.sin(lean), U = add(up.map((v) => v * cl), out, -sl), N = add(out.map((v) => v * cl), up, sl);
      const mod = (x, py, d) => { const v = dot([x - c[0], py - c[1], d - c[2]], U) / high; const x1 = dot([x - c[0], py - c[1], d - c[2]], right) / wide, comb = Math.abs(Math.sin((Math.atan2(v - 0.9, x1) + 0.2) * 5.5)); return 0.06 - Math.max(0, v - 0.05) * 0.55 - (v < 0.4 && comb < 0.2 ? 0.13 : 0); };
      S.ball(c, [wide, high, 0.085], { r: MOSS[tier], mod }, { ...part(tag, 1.25), ax: [right, U, N] });
      const leaves = 5; for (let i = 0; i < leaves; i++) {
        const j = ((n * 7 + i * 3) % 5) / 5 - 0.4, phi = (-172 + (164 * (i + 0.5 + j * 0.35)) / leaves) * (Math.PI / 180), cx = Math.cos(phi), sy = Math.sin(phi), edge = add(add(add(c, right, cx * wide * 0.92), U, sy * high * 0.92), N, 0.012), dir = unit(add(add(N.map((v) => v * 0.04), right, cx * high), U, sy * wide)), side = cross(dir, N), long = 0.075 + 0.03 * j;
        S.ball(edge, [0.05, long, 0.028], HEM[tier], { ...part(tag, 1), ax: [side, dir, cross(side, dir)] });
      }
    };
    let n = 0; const half = (turn) => (Math.sin((turn / 180) * Math.PI) > 0 ? 'skirtL' : 'skirtR'); for (const [tier, list] of Object.entries(TIERS)) for (const one of list) clump(tier === 'low' ? half(one[0]) : tier, tier, one, n++);
    S.ball([0, 0.925, 0], [0.2, 0.072, 0.18], { r: MOSS.crown }, part('crown'));

    // ---- the face: a leaf, wide at the top, that comes to a rounded point. Its veins are painted on ----
    const outline = [[-0.045, -0.205], [0, -0.22], [0.045, -0.205], [0.1, -0.15], [0.145, -0.07], [0.168, 0.03], [0.165, 0.12], [0.13, 0.175], [0, 0.2], [-0.13, 0.175], [-0.165, 0.12], [-0.168, 0.03], [-0.145, -0.07], [-0.1, -0.15]].map((p) => p.map((v) => v * w));
    const veins = (x, py, d) => { const p = [x - FACED[0], py - FACED[1], d - FACED[2]], a = Math.abs(dot(p, FX)) / w, b = dot(p, FY) / w; const rib = a < 0.007 && b < -0.045, side = [-0.15, -0.095].some((at) => a > 0.008 && Math.abs(b - at - a * 0.75) < 0.007 && a < 0.12); return rib || side ? -0.42 : -0.04; };
    S.join('common', S.ball(add(FACED, FZ, -0.03), [0.24 * w, 0.34 * w, 0.075], { r: FACE, mod: veins }, { ...held, ax: [FX, FY, FZ] }), S.extrude([outline], add(FACED, FZ, 0.13), 0.4, { r: FACE, mod: veins }, { ...held, ax: [FX, FY, FZ] }), { ...part('head', 0.75), r: 0 });
    S0.bake();   // before the eyes, or there are holes where they were when they're closed
    for (const s of [1, -1]) S.ball(onFace(s * EYES, 0, -0.002), [0.049 * w, 0.049 * w, 0.013], LID, { ...part('eyes', 0.5), ax: [FX, FY, FZ] });   // round and amber with a thin dark edge, and lids that hang lower on the outside, so they look content
    S0.bake(); for (const s of [1, -1]) S.ball(onFace(s * EYES, 0, 0.007), [0.045 * w, 0.045 * w, 0.017], EYE, { ...part('eyes', 0.5), ax: [FX, FY, FZ] });
    S0.bake(); for (const s of [1, -1]) S.tube(Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1; return onFace(s * (EYES + u * 0.042), 0.03 + 0.018 * (1 - u * u) - u * 0.008, 0.012); }), 0.008, 0.008, LID, part('lids', 0.35));
    // the fringe: leaves that fall over the brow like hair, longer on one side
    for (const [i, [x, turn, long, up]] of [[-0.155, 0.35, 0.08, 0.125], [-0.095, 0.5, 0.07, 0.17], [-0.03, 0.2, 0.066, 0.19], [0.04, -0.25, 0.075, 0.19], [0.105, -0.55, 0.085, 0.165], [0.158, -0.3, 0.105, 0.105]].entries()) { const d = add(FY.map((v) => v * -Math.cos(turn)), FX, -Math.sin(turn)), side = cross(d, FZ); S.ball(onFace(x, up - 0.015, 0.024 + (i % 2) * 0.014), [0.031 * w, long * w, 0.018], FRINGE[(i + 1) % 2], { ...part('fringe', 0.65), ax: [side, d, cross(side, d)] }); }

    // ---- flat round mushrooms, like little shelves in the moss, with a darker middle and a thin light rim ----
    for (const [tag, turn, y, r0] of CUPS) {
      const r = r0 * z.growths, { at, out, right } = place(turn, y, 0.1), N = unit(add(out, [0, 1, 0], 0.4)), V = cross(N, right), c = at, o = (fine) => ({ ...part(tag, fine), ax: [right, N, cross(right, N)] });
      S.ball(c, [r, 0.026, r], { r: CUP, mod: (x, py, d) => { const q = Math.hypot(x - c[0], py - c[1], d - c[2]) / r; const p = [x - c[0], py - c[1], d - c[2]], a = Math.atan2(dot(p, right), dot(p, V)); return q > 0.86 ? 0.12 : q > 0.5 && Math.abs(Math.sin(a * 4)) < 0.3 ? -0.3 : -0.02; } }, o(0.75)); S0.bake();
      S.ball(add(add(c, N, 0.02), V, -r * 0.12), [r * 0.46, 0.014, r * 0.46], CORE, o(0.6));
    }

    // ---- the fronds: a short leafy arm out of the moss on each side, and its curled tip ----
    for (const [L, s] of [['L', 1], ['R', -1]]) {
      const arm = smooth([[0.36, 0.4, 0.25], [0.45, 0.43, 0.33], [0.53, 0.42, 0.385], [0.56, 0.35, 0.41]].map(([x, y, d]) => [s * x, y, d]), 4), end = arm[12], tip = curl(end, [0, -1, 0.15], [-s, 0, 0.2], 0.092, 1.15);
      S.tube(arm.slice(0, 9), 0.026, 0.024, FROND, part(`frond${L}`, 0.75)); S.ball(arm[8], 0.024, FROND, part(`tip${L}`, 0.7)); S.tube([...arm.slice(8), ...tip.slice(1, 13)], 0.022, 0.02, FROND, part(`tip${L}`, 0.7)); S.tube(tip.slice(12), 0.019, 0.018, TIP, part(`tip${L}`, 0.6));
      for (const [i, a] of [[3, 1.9], [6, 1.45], [9, 0.9], [12, 0.3], [15, -0.25]]) { const on = i < 13 ? arm[i] : tip[i - 11], d = [s * Math.cos(a), Math.sin(a), 0], side = [-d[1], d[0], 0]; S.ball(add(on, d, 0.04), [0.026, 0.045, 0.02], LEAF, { ...part(i < 8 ? `frond${L}` : `tip${L}`, 0.75), ax: [side, d, cross(side, d)] }); }
    }

    // ---- the stems, thin, with a few small leaves, and a curl at the end that faces the front ----
    for (const [name, q] of Object.entries(STEMS)) {
      const pts = [add(q.at, [0, -0.12, 0]), q.at, ...q.bow.map((b) => add(q.at, b, z.stems))], fine = smooth(pts, 4), cut = Math.round(fine.length * 0.62), end = fine[fine.length - 1], along = unit(add(end, fine[fine.length - 2], -1)), o = (tag) => ({ ...part(tag, 0.68), ...light });
      S.tube(fine.slice(0, cut + 1), 0.02, 0.02, STEM, o(`stem${name}`)); S.ball(fine[cut], 0.02, STEM, o(`curl${name}`));
      const wound = curl(end, along, [-along[1] * q.way, along[0] * q.way, 0], q.r, 1.4), third = Math.round(wound.length * 0.28), more = Math.round(wound.length * 0.62);
      S.tube([...fine.slice(cut), ...wound.slice(1, third + 1)], 0.02, 0.02, STEM, o(`curl${name}`)); S.tube(wound.slice(third, more + 1), 0.0195, 0.019, CURL, o(`curl${name}`)); S.tube(wound.slice(more), 0.019, 0.0175, TIP, o(`curl${name}`));
      for (const [u, s] of q.leaves) { const i = Math.round(u * (fine.length - 1)), at = fine[i], d = unit([s, 0.55, 0.1]), side = unit(cross(d, [0, 0, 1])); S.ball(add(at, d, 0.045), [0.024, 0.05, 0.02], LEAF, { ...part(i < cut ? `stem${name}` : `curl${name}`, 0.7), ...light, ax: [side, d, cross(side, d)] }); }
    }

    // ---- one small flower that has opened ----
    const F = PARTS_AT.flower, up = unit([0.35, 0.7, 0.62]), fx = unit(cross([0, 1, 0], up)), fy = cross(up, fx), bud = add(F, up, 0.07);
    S.tube([add(F, up, -0.03), bud], 0.017, 0.017, STEM, part('flower', 0.7));
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3, d = add(fx.map((v) => v * Math.sin(a)), fy, Math.cos(a)), side = cross(d, up); S.ball(add(bud, d, 0.032), [0.025, 0.03, 0.014], PETAL, { ...part('flower', 0.6), ax: [side, d, up] }); }
    S.ball(add(bud, up, 0.012), 0.02, HEART, part('flower', 0.6));
    for (const [tag, turn, y] of [['high', 78, 0.8], ['mid', -58, 0.62], ['mid', 118, 0.6], ['high', -150, 0.82]]) { const { at, out } = place(turn, y, 0.1); S.ball(at, [0.03, 0.03, 0.03], BUD, part(tag, 0.65)); S.ball(add(at, out, 0.02), 0.02, PETAL, part(tag, 0.6)); }
    S0.bake(); S0.sun = sun;   // the light is worked out in the bake, so it has to come before the sun goes back
  }
  const PARTS_AT = { flower: PARTS.flower.pivot };
  for (const p of Object.values(PARTS)) p.pivot = p.pivot.map((v) => v * k);
  return { name: 'Thatch, the gardener of the hollow', sheet: 'npc-thatch-spec.md', SIZES: z, SLIDERS, NEEDED: ['root', 'body', 'skirtL', 'skirtR', 'mid', 'high', 'crown', 'head', 'eyes'], PARTS, MOVES: moves(k), sculpt };
}
module.exports = { thatch: { ...model(), model } };
