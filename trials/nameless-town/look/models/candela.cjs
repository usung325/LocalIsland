// Candela, who lives in the town: a treehopper, the kind of bug that carries a stalk with little globes on its head. Hers are
// lamps. A dark, calm face with half closed amber eyes, a plum robe with a pale edge that parts in front, and a long thrusting
// sword. The build comes from Yoo Sung's spec sheet, so that what is tested with her stays right: how high each part starts and
// ends, how wide it is, and how long the sword is. The face, what's on the head, the clothes and the colours are our own.
// 1.0 m tall, faces +z, metres, Y up.
const PALETTE = [   // the same list as in brim.cjs, so that the two of them share their colours
  0x0b0c14, 0x1d2033, 0x3a4263,             // 0-2 dark: faces, legs, hands
  0x6d7690, 0xb3b8c2, 0xf4eedd,             // 3-5 steel, and pale cloth
  0x2c1a3f, 0x553274, 0x8a58a8, 0xc08fd0,   // 6-9 plum
  0x4f1f17, 0x9a3f1e, 0xd9702c, 0xffb066,   // 10-13 copper
  0xc8812a, 0xffdc8c,                       // 14-15 lamplight: her globes, and the eyes of both
  0x22362f,                                 // 16 their shadow on the ground: a darker tone of what they stand on
];
const GLOWS = [14, 15];   // the colours that stay bright at night
const DARK = { r: [0, 1, 2] }, PALE = { r: [3, 4, 5, 5] }, COPPER = { r: [10, 11, 12, 13] }, GRIP = { r: [6, 7, 8] }, EYE = { r: [15], em: true }, LAMP = { r: [14, 15, 15], b: 0.12 }, SHADE = { r: [16] };

// what can be changed without touching the shapes: 1 is as drawn. The page has a slider for each: its name, from, to
const SIZES = { all: 1, head: 1, crown: 1, robe: 1, hem: 1, legs: 1, sword: 1, thin: 0.75 };
const THREAD = 0.15;   // how long each of the two pieces of her thread is
const SLIDERS = { all: ['how tall', 0.7, 1.3], head: ['head', 0.7, 1.5], crown: ['lamps on the head', 0.5, 1.5], robe: ['robe, how long', 0.7, 1.3], hem: ['robe, how wide', 0.7, 1.4], legs: ['legs, how long', 0.6, 1.6], sword: ['sword, how long', 0.5, 1.3], thin: ['legs and sword, how thick', 0.6, 1.8] };

// ---- how she moves. Turns are in degrees: a leg goes forward below 0, a knee bends above 0, the sword's point goes back below 0 ----
const wave = (t, every, by, late = 0) => Math.sin((t / every + late) * Math.PI * 2) * by, rise = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
const robe = (front, back, side) => { const along = (back - front) * 0.45; return { clothF: { rot: [-front, 0, 0] }, clothB: { rot: [back, 0, 0] }, clothL: { rot: [along, 0, side] }, clothR: { rot: [along, 0, -side] } }; };
const stride = (t, every, swing, knee, lean, sword) => {   // the legs swing, the knee bends on the way forward, and what's loose comes along late
  const on = (late) => Math.max(0, -Math.cos((t / every + late) * Math.PI * 2)) * knee, step = Math.abs(wave(t, every, 1)), up = step * swing * 0.0006;
  return {
    body: { pos: [0, up, 0], rot: [lean, wave(t, every, swing * 0.1), 0] }, head: { rot: [-lean * 0.85, -wave(t, every, swing * 0.08), 0] }, headTop: { rot: [-lean * 0.35 + wave(t, every / 2, 3.5, 0.3), 0, wave(t, every, 2, 0.2)] },
    legL: { pos: [0, up * 0.5, 0], rot: [wave(t, every, swing), 0, 0] }, legR: { pos: [0, up * 0.5, 0], rot: [-wave(t, every, swing), 0, 0] }, shinL: { rot: [on(0), 0, 0] }, shinR: { rot: [on(0.5), 0, 0] },
    armL: { rot: [-wave(t, every, swing * 0.6), 0, 0] }, foreL: { rot: [-16 - lean, 0, 0] }, armR: { rot: [wave(t, every, swing * 0.15), 0, 0] }, held: { rot: [sword + wave(t, every / 2, 1.5), 0, 5] },
    ...robe(3 + step * swing * 0.25, 5 + lean * 0.95 + step * swing * 0.22, 3 + wave(t, every, 3, 0.2)),
  };
};
const MOVES = {
  stand: (t) => ({ body: { pos: [0, wave(t, 3.4, 0.0035), 0] }, head: { rot: [2 + wave(t, 3.4, 1.4), 0, 0] }, headTop: { rot: [wave(t, 3.4, 1.2, 0.2), 0, wave(t, 5.1, 1.4)] }, armL: { rot: [0, 0, -9] }, foreL: { rot: [-10, 0, 0] }, held: { rot: [-20, 0, 3] }, ...robe(2 + wave(t, 3.4, 1.5), 2 + wave(t, 3.4, 1.5, 0.3), 3) }),
  walk: (t) => stride(t, 0.8, 30, 40, 3, -38),
  run: (t) => stride(t, 0.46, 50, 78, 19, -118),
  jump: (t) => {   // down, up, and down again with the robe open like the wings it is, and the landing
    const u = t % 1.6, air = u > 0.26 && u < 0.98 ? (u - 0.26) / 0.72 : 0, high = 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(air, 0.8)), 0.9), bend = u <= 0.26 ? rise(0, 0.2, u) * (1 - rise(0.2, 0.26, u) * 0.4) : u >= 0.98 ? 1 - rise(1.02, 1.24, u) : 0, open = rise(0.3, 0.6, u) * (1 - rise(0.92, 1.04, u)), tuck = rise(0.26, 0.4, u) * (1 - rise(0.8, 0.98, u));
    const y = high - 0.05 * bend, leg = -40 * bend - 24 * tuck, shin = 72 * bend + 44 * tuck;
    return { body: { pos: [0, y, 0], rot: [13 * bend - 5 * open, 0, 0] }, head: { rot: [-9 * bend + 6 * open, 0, 0] }, headTop: { rot: [(air ? (air - 0.35) * 22 : 0) + 6 * bend, 0, 0] }, legL: { pos: [0, high - 0.03 * bend, 0], rot: [leg, 0, 0] }, legR: { pos: [0, high - 0.03 * bend, 0], rot: [leg * 0.45, 0, 0] }, shinL: { rot: [shin, 0, 0] }, shinR: { rot: [shin * 0.9, 0, 0] }, armL: { rot: [0, 0, 34 * open] }, armR: { rot: [0, 0, -10 * open] }, held: { rot: [-5 - 80 * tuck, 0, 8] }, ...robe(4 + 30 * open, 6 + 44 * open, 4 + 52 * open) };
  },
  sit: (t, leg) => {   // on the ground, legs out in front, the sword leaning on the shoulder
    const down = 0.075 * (leg / 0.255) - leg;
    return { body: { pos: [0, down + wave(t, 3.8, 0.003), 0], rot: [-5, 0, 0] }, head: { rot: [9 + wave(t, 3.8, 1.6), 0, 0] }, headTop: { rot: [wave(t, 3.8, 1.4, 0.2), 0, 0] }, legL: { pos: [0, down, 0.03], rot: [-80, 0, 0] }, legR: { pos: [0, down, 0.03], rot: [-86, 0, 0] }, shinL: { rot: [26, 0, 0] }, shinR: { rot: [6, 0, 0] }, armL: { rot: [10, 0, 0] }, foreL: { rot: [-24, 0, 0] }, held: { rot: [-13, 0, 4] }, ...robe(27, 9, 15) };
  },
  look: (t) => {   // quickly to one side, and a while there. A bug doesn't glide its head around
    const spots = [[0, 0, 0], [-46, 4, 0], [-46, -9, 5], [30, 2, 0], [52, 8, -4], [0, -12, 0]], u = (t / 1.15) % spots.length, i = Math.floor(u), k = rise(0, 0.16, u - i), a = spots[(i + spots.length - 1) % spots.length], b = spots[i], at = a.map((v, n) => v + (b[n] - v) * k);
    return { body: { pos: [0, wave(t, 3.4, 0.003), 0], rot: [0, at[0] * 0.22, 0] }, head: { rot: [at[1], at[0], at[2]] }, headTop: { rot: [0, 0, (a[0] - b[0]) * 0.09 * k * (1 - rise(0.16, 0.6, u - i))] }, armL: { rot: [0, 0, -9] }, foreL: { rot: [-10, 0, 0] }, held: { rot: [-20, 0, 3] }, ...robe(2, 2, 3) };
  },
};

// ---- hands that get where they have to: this finds the turns of an arm for it. The sums are those of the puppet in Ink Studio, and the same in brim.cjs ----
const add = (a, b, by = 1) => a.map((v, i) => v + b[i] * by), mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => a.map((v) => v / Math.hypot(...a)), RAD = Math.PI / 180;
const app = (m, v) => [0, 3, 6].map((i) => m[i] * v[0] + m[i + 1] * v[1] + m[i + 2] * v[2]), flip = (m) => [0, 3, 6, 1, 4, 7, 2, 5, 8].map((i) => m[i]), mul = (a, b) => flip([0, 1, 2].flatMap((i) => app(a, [b[i], b[i + 3], b[i + 6]])));
const turned = ([x, y, z] = [0, 0, 0]) => { const [a, b, c] = [x, y, z].map((v) => Math.cos(v * RAD)), [d, e, f] = [x, y, z].map((v) => Math.sin(v * RAD)); return [b * c, -b * f, e, a * f + d * e * c, a * c - d * e * f, -d * b, d * f - a * e * c, d * c + a * e * f, a * b]; };
const degrees = (m) => [Math.atan2(-m[5], m[8]), Math.asin(Math.max(-1, Math.min(1, m[2]))), Math.atan2(-m[1], m[0])].map((v) => v / RAD);
const swing = (a, b) => { const [x, y, z] = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], c = dot(a, b), h = 1 / (1 + c); return [h * x * x + c, h * x * y - z, h * x * z + y, h * x * y + z, h * y * y + c, h * y * z - x, h * x * z - y, h * y * z + x, h * z * z + c]; };   // the shortest turn from one direction to another
const NONE = { A: turned(), t: [0, 0, 0] }, put = (pivot, { pos = [0, 0, 0], rot } = {}, up = NONE) => { const own = turned(rot); return { A: mul(up.A, own), t: add(app(up.A, add(add(pivot, pos), app(own, pivot), -1)), up.t) }; };   // where a part is, with the one it hangs from
const out = (p, v) => add(app(p.A, v), p.t), into = (p, v) => app(flip(p.A), add(v, p.t, -1));   // from a part's own space to the figure's, and back
// the arm from shoulder to elbow to hand (S, E, H), with its hand at `to`. bend: which way the elbow points. first: how far the shoulder comes out
// for it. What's still too far after that, it goes along with: nobody sees it, under the cloth
function reach([S, E, H], to, bend, first = [0, 0, 0]) {
  const a = Math.hypot(...add(E, S, -1)), b = Math.hypot(...add(H, E, -1)), way = add(to, add(S, first), -1), far = Math.hypot(...way), most = (a + b) * 0.985, slide = add(first, way, Math.max(0, 1 - most / far)), d = Math.max(Math.abs(a - b) * 1.05, Math.min(far, most)), u = unit(way), side = unit(add(bend, u, -dot(bend, u))), c = Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d)));
  const upper = add(u.map((v) => v * c), side, Math.sqrt(1 - c * c)), elbow = add(add(S, slide), upper, a), A = swing(unit(add(E, S, -1)), upper), fore = swing(app(A, unit(add(H, E, -1))), unit(add(to, elbow, -1)));
  return [{ pos: slide, rot: degrees(A) }, { rot: degrees(mul(flip(A), mul(fore, A))) }];
}

// ---- what she does with her hands. The places are in metres from her feet, for a height of 1 ----
const HANDS = { takes: 0.7, over: { take: 1.2 } };
const busy = (k, PARTS, ARM) => {
  const at = (x, y, z) => [x * k, y * k, z * k], CHEST = at(0.035, 0.425, 0.2), GIVEN = at(0, 0.264, 0.434), GRIP = at(0.012, -0.016, -0.03);   // GIVEN: where Brim's `give` holds it out, from 0.62 m away. GRIP: her hand, from the middle of the thing
  const here = (body) => put(PARTS.body.pivot, body), arm = (L, body, hand, bend, much = 1, first) => { const [upper, fore] = reach(ARM(L === 'L' ? 1 : -1), into(here(body), hand), bend, first), less = (v) => v.map((n) => n * much); return { [`arm${L}`]: { pos: less(upper.pos), rot: less(upper.rot) }, [`fore${L}`]: { rot: less(fore.rot) } }; };
  const stay = (part, up, A, spot) => { const pivot = PARTS[part].pivot; return { [part]: { pos: add(into(up, spot), pivot, -1), rot: degrees(mul(flip(up.A), A)) } }; };   // a part that's somewhere of its own, whatever the one it hangs from does
  const PLANTED = turned([4, 0, 176]), STANDS = at(-0.4, 0.8, -0.02), UP = [0, 1, 0], STITCH = 3.4;   // her sword, with its point in the ground, and how long a stitch takes
  return {
    // she sews what hangs in front of her: the left hand holds it, and the right one draws the thread out to the side and up. After three stitches she looks up
    mend: (t) => {
      const u = t % STITCH, n = Math.floor(t / STITCH) % 3, pull = rise(0.55, 1.45, u) * (1 - rise(1.95, 2.75, u)), tug = rise(1.5, 1.62, u) * (1 - rise(1.66, 1.9, u)), poke = rise(2.95, 3.1, u) * (1 - rise(3.15, 3.35, u)), up = n === 2 ? rise(0.0, 0.3, u - 1.95) * (1 - rise(1.0, 1.3, u - 1.95)) : 0;
      const body = { pos: [0, wave(t, 3.4, 0.003 * k), 0.012 * k], rot: [9 - 3 * up, -3 * pull, 0] }, seam = at(0.004, 0.52, 0.29), left = add(seam, at(0.05, -0.012 + 0.006 * tug, -0.012)), right = add(mix(add(seam, at(-0.03, 0.012, -0.03 + 0.02 * poke)), at(-0.275, 0.59, 0.185), pull), at(-0.012 * tug, 0.01 * tug + 0.03 * pull * (1 - pull) * 4, 0));
      const pose = { body, head: { rot: [12 - 15 * up + 3 * poke, -9 * pull * (1 - up) + 16 * up, 0] }, headTop: { rot: [4 - 5 * up + wave(t, 3.4, 1.2, 0.2), 0, wave(t, 5.1, 1.4)] }, legL: { rot: [-5, 0, 0] }, legR: { rot: [5, 0, 0] }, ...robe(7 + 2 * pull, 3 + wave(t, 3.4, 1.5, 0.3), 5 + 4 * pull), ...arm('L', body, left, [1, -0.8, 0]), ...arm('R', body, right, [-0.5, -1, -0.1], 1, at(-0.085 * pull, -0.01 * pull, 0.02 * pull)) };
      const line = unit(add(seam, right, -1)), far = Math.hypot(...add(seam, right, -1)), own = here(body);
      return { ...pose, ...stay('held', put(PARTS.foreR.pivot, pose.foreR, put(PARTS.armR.pivot, pose.armR, own)), PLANTED, STANDS), ...stay('needle', own, swing(UP, unit(mix([0.35, 0.2, 0.9], [-0.6, 0.75, -0.1], Math.min(1, pull * 2)))), right), ...(far > 0.07 * k && stay('thread0', own, swing(UP, line), right)), ...(far > THREAD * k && stay('thread1', own, swing(UP, line.map((v) => -v)), seam)) };   // from her hand, as far as it goes and on through the cloth, and from the seam, so that it's all there when it's long
    },
    take: (t) => {   // she bends down to Brim, has it at 0.7 s, and brings it up in front of her
      const low = rise(0.05, 0.58, t) * (1 - rise(0.76, 1.16, t)), has = rise(0.74, 1.16, t), body = { pos: at(0, -0.03 * low, 0.045 * low), rot: [31 * low, -10 * low, 0] }, thing = mix(GIVEN, out(here(body), CHEST), has);
      return { body, head: { rot: [2 - 14 * low + 6 * has, 8 * low, 0] }, headTop: { rot: [-8 * low, 0, 0] }, legL: { pos: at(0, -0.012 * low, 0.03 * low), rot: [-12 * low, 0, 0] }, legR: { pos: at(0, -0.012 * low, 0.03 * low), rot: [2 * low, 0, 0] }, shinL: { rot: [24 * low, 0, 0] }, shinR: { rot: [18 * low, 0, 0] }, ...arm('L', body, add(thing, GRIP), [1, -0.6, 0], rise(0.05, 0.6, t)), held: { rot: [-20 - 30 * low, 0, 3] }, ...robe(2 + 16 * low + 2 * has, 3 - 14 * low, 3 + 3 * low), thing: { pos: thing } };
    },
    holding: (t) => {
      const body = { pos: [0, wave(t, 3.4, 0.0035 * k), 0] }, thing = out(here(body), CHEST);
      return { body, head: { rot: [8 + wave(t, 3.4, 1.4), 0, 0] }, headTop: { rot: [wave(t, 3.4, 1.2, 0.2), 0, wave(t, 5.1, 1.4)] }, ...arm('L', body, add(thing, GRIP), [1, -0.6, 0]), held: { rot: [-20, 0, 3] }, ...robe(4 + wave(t, 3.4, 1.5), 3 + wave(t, 3.4, 1.5, 0.3), 3), thing: { pos: thing } };
    },
  };
};

// everything a model builds, k times as big
function sized(S, k) {
  const v = (a) => a.map((n) => n * k), f = (r) => (typeof r === 'function' ? (t) => r(t) * k : Array.isArray(r) ? v(r) : r * k), m = (mat) => (mat.mod ? { ...mat, mod: (x, y, d, ...rest) => mat.mod(x / k, y / k, d / k, ...rest) } : mat);
  return { ball: (c, r, mat, o) => S.ball(v(c), f(r), m(mat), o), box: (c, h, mat, o) => S.box(v(c), v(h), m(mat), o), torus: (c, R, r, mat, o) => S.torus(v(c), R * k, r * k, m(mat), o), lathe: (c, h, r, mat, o) => S.lathe(v(c), h * k, f(r), m(mat), o), tube: (pts, a, b, mat, o) => S.tube(pts.map(v), f(a), b * k, m(mat), o), join: (...all) => S.join(...all) };
}

function model(sizes = {}) {
  const z = { ...SIZES, ...sizes }, k = z.all;
  // from the ground up, as parts of the whole height. The numbers are the sheet's: legs 0.22, robe 0.29, collar 0.02, face 0.18, and
  // 0.29 for what's on the head. Head 0.29 wide, robe 0.40 wide at the hem, sword 0.9 to 1.0 long
  const HEM = 0.22 * z.legs, NECK = HEM + 0.29 * z.robe, CHIN = NECK + 0.02, HEAD = 0.18 * z.head, TOP = CHIN + HEAD, CROWN = 0.29 * z.crown;
  const WIDE = 0.145 * z.head, ROBE = 0.2 * z.hem, TALL = NECK - HEM, HIP = HEM + 0.035, KNEE = HIP * 0.52, LEG = 0.0185 * z.thin, LONG = 0.95 * z.sword, SHOULDER = NECK - 0.055, ELBOW = NECK - 0.15, HAND = NECK - 0.19;

  const PARTS = {
    root: { pivot: [0, 0, 0] }, body: { pivot: [0, HIP, 0], parent: 'root' }, head: { pivot: [0, CHIN + 0.01, 0], parent: 'body' }, headTop: { pivot: [0, TOP - 0.02, -0.01], parent: 'head' }, eyes: { pivot: [0, CHIN + HEAD * 0.5, 0], parent: 'head' },
    armL: { pivot: [0.055, SHOULDER, 0.03], parent: 'body' }, armR: { pivot: [-0.055, SHOULDER, 0.03], parent: 'body' }, foreL: { pivot: [0.15, ELBOW, 0.09], parent: 'armL' }, foreR: { pivot: [-0.15, ELBOW, 0.09], parent: 'armR' }, held: { pivot: [-0.21, HAND, 0.15], parent: 'foreR' },
    legL: { pivot: [0.05, HIP, 0], parent: 'root' }, legR: { pivot: [-0.05, HIP, 0], parent: 'root' }, shinL: { pivot: [0.05, KNEE, 0], parent: 'legL' }, shinR: { pivot: [-0.05, KNEE, 0], parent: 'legR' },
    needle: { pivot: [0, HEM + 0.06, 0], parent: 'body' }, thread0: { pivot: [0, HEM + 0.06, 0], parent: 'body' }, thread1: { pivot: [0, HEM + 0.06, 0], parent: 'body' },
    clothF: { pivot: [0, NECK - 0.02, 0.04], parent: 'body' }, clothB: { pivot: [0, NECK - 0.02, -0.04], parent: 'body' }, clothL: { pivot: [0.04, NECK - 0.02, 0], parent: 'body' }, clothR: { pivot: [-0.04, NECK - 0.02, 0], parent: 'body' },
  };
  for (const p of Object.values(PARTS)) p.pivot = p.pivot.map((v) => v * k);
  const ARM = (s) => [[s * 0.055, SHOULDER, 0.03], [s * 0.15, ELBOW, 0.09], [s * 0.21, HAND, 0.15]].map((p) => p.map((v) => v * k)), DOES = { ...MOVES, ...busy(k, PARTS, ARM) };   // shoulder, elbow and hand, as they're built below
  // where the middle of what she holds is, in metres from her feet, before her turn: null in a move without anything
  const HOLD = { ...HANDS, at: (move, t) => DOES[move]?.(t, PARTS.legL.pivot[1])?.thing?.pos || null };

  function sculpt(S0, { res = 0.016 } = {}) {
    const S = sized(S0, k), part = (tag, fine = 1) => ({ tag, res: res * fine }), held = { hold: true, r: 0 }, sun = S0.sun, D = Math.SQRT1_2;
    S0.sun = [-0.33, 0.88, 0.34];   // light from high up: it's baked in and turns with her, and light from one side would turn too
    S0.lathe([0, -0.004, 0], 0.024, 0.17 * z.hem * k, SHADE, { ...part('root', 0.7), target: { castsShadow: false } });   // her shadow on the ground

    // ---- the head: broad and dark, with a heavy brow over the eyes ----
    const y = (up) => CHIN + HEAD * up, w = z.head;
    S.ball([0, y(0.52), 0.005], [WIDE, HEAD * 0.5, 0.112 * w], DARK, part('head'));
    S.ball([0, y(0.26), 0.055 * w], [0.07 * w, HEAD * 0.27, 0.062 * w], DARK, part('head'));                  // the muzzle
    S.ball([0, y(0.74), 0.04 * w], [0.13 * w, HEAD * 0.15, 0.094 * w], { r: [1, 2, 2, 3] }, part('head'));    // the brow
    for (const s of [1, -1]) {   // half closed: the upper half of each eye is cut off, a little lower at the outer end
      const tilt = [[0.985, -s * 0.17, 0], [s * 0.17, 0.985, 0], [0, 0, 1]], eye = [s * 0.066 * w, y(0.52), 0.101 * w];
      S.join('cut', S.ball(eye, [0.042 * w, 0.034 * w, 0.019 * w], EYE, held), S.box([eye[0], eye[1] + 0.049 * w, eye[2]], [0.07 * w, 0.05 * w, 0.05 * w], EYE, { ...held, ax: tilt }), { ...part('eyes', 0.6), r: 0 });
    }

    // ---- what a treehopper has on its head: a stalk, four arms, and a globe at the end of each ----
    const c = (x, up, d) => [x * z.crown, TOP - 0.02 + (CROWN + 0.02) * up, d * z.crown - 0.01], globe = (at, r, more) => S.ball(at, r * z.crown, LAMP, { ...part('headTop', 0.7), ...more }), arm = (pts, more) => S.tube(pts, 0.018 * z.crown, 0.0145 * z.crown, COPPER, { ...part('headTop', 0.8), ...more });
    S.tube([c(0, 0, 0), c(0, 0.4, 0), c(0, 0.75, 0)], 0.024 * z.crown, 0.017 * z.crown, COPPER, part('headTop', 0.8)); globe(c(0, 0.865, 0), 0.041);
    for (const s of [1, -1]) { arm([c(0, 0.36, 0), c(s * 0.075, 0.33, 0), c(s * 0.13, 0.42, 0), c(s * 0.142, 0.53, 0)]); globe(c(s * 0.143, 0.62, 0), 0.034); }
    const bare = { target: { castsShadow: false } };   // the shadow of this one was a dark spot on top of her head, and from close up that was a hole
    arm([c(0, 0.3, 0), c(0, 0.25, 0.07), c(0, 0.33, 0.12), c(0, 0.42, 0.128)], bare); globe(c(0, 0.5, 0.129), 0.03, bare);
    arm([c(0, 0.44, 0), c(0, 0.41, -0.07), c(0, 0.5, -0.125), c(0, 0.6, -0.135)]); globe(c(0, 0.69, -0.136), 0.033);

    // ---- the body, and the robe: four panels that swing, full at the shoulders and straight down from there. It parts in front ----
    S.lathe([0, HEM + 0.015, 0], TALL, [0.06, 0.045], DARK, part('body')); S.torus([0, NECK + 0.004, 0], 0.062, 0.02, PALE, part('body', 0.8));   // and the collar
    const wide = (t) => 0.05 + (ROBE - 0.05) * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, t), 2.3)), 0.62), apart = (t) => 0.06 * (1 - t) + 0.004;
    const plum = { r: [6, 7, 8, 9], mod: (x, up, d) => Math.sin(Math.atan2(x, d) * 9) * 0.13 * (1 - (up - HEM) / TALL) - 0.02 };
    for (const [tag, x, d] of [['clothF', 0, 1], ['clothB', 0, -1], ['clothL', 1, 0], ['clothR', -1, 0]]) {
      const cut = (a, b) => S.join('cut', a, b, { ...held, mask: true }), done = (cloth, mat) => {
        const quarter = S.box([x * 0.4, HEM + TALL / 2, d * 0.4], [0.3, 0.3, 0.3], mat, { ...held, ax: [[D, 0, -D], [0, 1, 0], [D, 0, D]] });
        S.join('common', tag === 'clothF' ? cut(cloth, S.tube([[0, HEM - 0.03, wide(0)], [0, NECK - 0.04, wide(0.85)]], apart(0), apart(1), mat, held)) : cloth, quarter, { ...part(tag), r: 0, mask: true });
      };
      const inside = (mat) => S.lathe([0, HEM - 0.03, 0], TALL, (t) => Math.max(0.01, wide(t) - 0.022), mat, held);
      done(cut(S.lathe([0, HEM, 0], TALL, wide, plum, held), inside(plum)), plum);
      done(cut(S.lathe([0, HEM - 0.002, 0], 0.034, (t) => wide((t * 0.034) / TALL) + 0.006, PALE, held), inside(PALE)), PALE);   // the pale edge
    }
    for (const s of [1, -1]) S.tube([0.9, 0.68, 0.45, 0.22, 0.02].map((t) => { const r = wide(t) + 0.002, a = s * Math.asin(Math.min(0.9, (apart(t) + 0.004) / r)); return [Math.sin(a) * r, HEM + TALL * t, Math.cos(a) * r]; }), 0.011, 0.0135, PALE, part('clothF', 0.8));

    // ---- legs with knees, arms with elbows ----
    for (const [L, s] of [['L', 1], ['R', -1]]) {
      S.tube([[s * 0.05, HIP, 0], [s * 0.05, KNEE, 0]], LEG * 1.05, LEG * 0.95, DARK, part(`leg${L}`, 0.8));
      S.tube([[s * 0.05, KNEE, 0], [s * 0.05, 0.018, 0]], LEG * 0.95, LEG * 0.8, DARK, part(`shin${L}`, 0.8));
      S.ball([s * 0.05, 0.013, 0.014], [LEG * 1.05, 0.013, 0.032], DARK, part(`shin${L}`, 0.8));
      S.tube([[s * 0.055, SHOULDER, 0.03], [s * 0.15, ELBOW, 0.09]], 0.018, 0.017, DARK, part(`arm${L}`, 0.8));
      S.tube([[s * 0.15, ELBOW, 0.09], [s * 0.21, HAND, 0.15]], 0.017, 0.016, DARK, part(`fore${L}`, 0.8)); S.ball([s * 0.21, HAND, 0.15], 0.024, DARK, part(`fore${L}`, 0.8));
    }

    // ---- the sword: long, straight and thin, for thrusting. Pommel, grip, a round guard, and a blade down to its point. The blade has a
    // light and a dark side and no outline: at game size it's one pixel wide, and an outline would break it up into dots ----
    const X = -0.21, Z = 0.15, low = HAND - 0.06, guard = low + 0.12, tip = low - 0.019 + LONG, blade = { r: [4, 5], line: false, mod: (x, up, d) => (x - X + (d - Z) * 0.6 > 0 ? -1 : 1) }, iron = { ...part('held', 0.75), target: { castsShadow: false } };
    S.ball([X, low, Z], 0.019, COPPER, iron); S.tube([[X, low, Z], [X, guard, Z]], 0.0125, 0.0125, GRIP, iron); S.lathe([X, guard, Z], 0.016, 0.046, COPPER, iron);
    S.tube([[X, guard + 0.01, Z], [X, (guard + tip) / 2, Z], [X, tip - 0.09, Z], [X, tip, Z]], (t) => (t < 0.87 ? 0.0185 - 0.006 * t : 0.0133 * Math.max(0.3, (1 - t) / 0.13)) * z.thin, 0, blade, iron);
    // ---- a needle and its thread, for when she mends. The rest of the time they're inside her, where nobody sees them ----
    S0.bake();   // by themselves, or they'd be left out in there
    const fine = (tag) => ({ ...part(tag, 0.4), target: { castsShadow: false } }), thin = { r: [5], line: false, fl: { nd: true } }, foot = HEM + 0.06;
    S.tube([[0, foot - 0.02, 0], [0, foot + 0.075, 0]], 0.0065, 0.004, thin, fine('needle')); for (const n of [0, 1]) S.tube([[0, foot, 0], [0, foot + THREAD, 0]], 0.0045, 0.0045, thin, fine(`thread${n}`));
    S.tube([[X, HAND - 0.03, Z], [X, HAND + 0.03, Z]], 0.0125, 0.0125, GRIP, iron);   // and the grip where her hand is, which was left out for the same reason: the sword stands by itself while she mends
    S0.bake(); S0.sun = sun;   // the light is worked out in the bake, so it has to come before the sun goes back
  }
  return { slot: 'character', name: 'Candela', PALETTE, GLOWS, SIZES: z, SLIDERS, PARTS, MOVES: DOES, HOLD, sculpt };
}
module.exports = { ...model(), model };
