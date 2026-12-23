// Lilt, the friend who visits: a small round cricket on a pilgrimage, who sings. A wide flat hat of plaited straw with a knob, two long
// feelers that come up through it, a warm round face in a dark hood, round eyes far apart, a short plum-brown cloak, and a chime as
// tall as he is: a loop on a staff, with a little striker that hangs from it. The build, the sizes and the colours come from Yoo Sung's
// sheet, except for the face. The face, the hood, the feelers, the striker and what he carries are our own. 0.73 m tall to the knob, faces +z, metres, Y up.
const { SHADE } = require('../palette.cjs');
const STRAW = [20, 21, 21, 21, 17], UNDER = { r: [19, 20] }, KNOB = { r: [19, 20, 21] }, FACE = { r: [43, 57, 57, 57, 57, 49], b: 0.14 }, SMILE = { r: [41], line: false }, INK = { r: [3], line: false }, EYE = { r: [3, 48], line: false }, CHEEK = { r: [31], line: false }, HOOD = { r: [19, 20, 20] };
const CLOAK = [19, 62, 62, 62, 63], CLASP = { r: [21, 17, 18] }, HAND = { r: [44, 45, 45, 46] }, FEELER = { r: [40, 41, 41, 42] }, SHOE = { r: [20, 21, 21, 21] }, METAL = { r: [46, 47, 63, 48] }, GRIP = { r: [19, 20, 21] }, RED = [29, 30, 30, 30], KNOT = { r: [30, 31, 31] };

// what can be changed without touching the shapes: 1 is as drawn, and all is how tall he is next to Candela (she is 1.0 m)
const SIZES = { all: 0.73, hat: 1, face: 1, feelers: 1, hem: 1, chime: 1 };
const SLIDERS = { all: ['how tall', 0.5, 1], hat: ['hat, how wide', 0.7, 1.1], face: ['face', 0.8, 1.2], feelers: ['feelers', 0.5, 1.4], hem: ['cloak, how wide', 0.7, 1.3], chime: ['chime, how long', 0.7, 1.2] };

// ---- how he moves. Turns are in degrees: a leg goes forward below 0, and what leans forward turns above 0. k: how tall he is ----
const wave = (t, every, by, late = 0) => Math.sin((t / every + late) * Math.PI * 2) * by, rise = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
const cloth = (front, back, side) => { const along = (back - front) * 0.45; return { clothF: { rot: [-front, 0, 0] }, clothB: { rot: [back, 0, 0] }, clothL: { rot: [along, 0, side] }, clothR: { rot: [along, 0, -side] } }; };
const shut = (t, ...when) => (when.some((at) => t % 6.4 > at && t % 6.4 < at + 0.13) ? 1 : 0);
// the face: open eyes or closed ones, and a small smile or an open mouth. What isn't shown goes into the head. aside, down: where he looks
const face = (k, closed = 0, sings = 0, aside = 0, down = 0) => { const at = (shown) => [0, 0, -0.1 * k * (1 - shown)]; return { eyes: { pos: at(1 - closed), rot: [down, aside, 0] }, lids: { pos: at(closed), rot: [down, aside, 0] }, smile: { pos: at(1 - sings), rot: [down * 0.5, aside * 0.6, 0] }, mouth: { pos: at(sings), rot: [down * 0.5, aside * 0.6, 0] } }; };
const feel = (on, out = 0, turn = 0) => ({ feelerL: { rot: [on, 0, -out - turn] }, feelerR: { rot: [on, 0, out - turn] } });   // the feelers: to the front, out to the sides, and both to his left
const plant = (k, side, x = 0, y = 0, z = 0) => ({ held: { pos: [0, k * (0.0068 * side + y), 0], rot: [x, 0, z - side] } });   // the chime stays upright on the ground while he leans to one side by so many degrees
const AWAY = { pos: [0, -90, 0] }, EMPTY = { load: AWAY, slung: AWAY };   // under the ground, where nothing is drawn
const REST = { armL: { rot: [6, 0, -34] }, foreL: { rot: [0, -35, 0] } };   // the free arm, down at his side
const LOADED = { held: AWAY, slung: { pos: [0, -0.15, 0], rot: [0, 0, 62] }, armL: { rot: [8, -25, -10] }, armR: { rot: [8, 25, 10] }, foreL: { rot: [17, -39, -10] }, foreR: { rot: [17, 39, 10] } };   // both arms around the bundle, and the chime on his back
const stride = (k, t, every, swing, lean, rock) => {   // short legs, a round body and a big hat: he waddles
  const step = Math.abs(wave(t, every, 1)), up = step * swing * 0.0011 * k, arm = wave(t, every, swing * 0.45, 0.5), foot = (s) => ({ pos: [0, Math.max(0, wave(t, every, 0.03 * k * s, 0.25)) + Math.max(0, wave(t, every, swing * 0.0011 * k * s)), -wave(t, every, swing * 0.0021 * k * s)], rot: [wave(t, every, swing * 0.3 * s), 0, 0] });   // the feet are pushed along more than they swing, or they'd come through the cloak
  return {
    body: { pos: [0, up, 0], rot: [lean, wave(t, every, 5), wave(t, every, rock, 0.25)] }, head: { rot: [-lean * 0.7 + wave(t, every / 2, 2, 0.2), -wave(t, every, 4), -wave(t, every, rock * 0.7, 0.2)] }, hat: { rot: [wave(t, every / 2, 1.6, 0.35), 0, wave(t, every, 1.5, 0.1)] }, ...feel(wave(t, every / 2, 7, 0.4) - lean, 3, -wave(t, every, 6, 0.1)), ...face(k, shut(t, 2.1, 5)),
    legL: foot(1), legR: foot(-1),
    armR: { rot: [arm, 0, 0] }, ...plant(k, wave(t, every, rock, 0.25), -arm - lean + 6, 0.02), striker: { rot: [wave(t, every / 2, 9, 0.2), 0, wave(t, every, 6)] }, armL: { rot: [-arm * 1.6, 0, -34] }, foreL: { rot: [0, -50, 0] }, ...EMPTY,
    ...cloth(2 + step * swing * 0.22, 3 + lean * 0.7 + step * swing * 0.22, 3 + wave(t, every, 4, 0.2)),
  };
};
const moves = (k) => {
  const breath = (t, more = {}) => ({ body: { pos: [0, wave(t, 2.8, 0.006 * k), 0] }, ...cloth(2 + wave(t, 2.8, 1.6), 2 + wave(t, 2.8, 1.6, 0.3), 3), ...EMPTY, ...REST, ...more });
  const load = (t, late = 0) => ({ load: { pos: [0, wave(t, 0.36, 0.008 * k, late), 0], rot: [0, 0, wave(t, 0.72, 2, late)] } });
  return {
    stand: (t) => {   // breathes, blinks, and his weight goes from one side to the other
      const side = wave(t, 5.6, 2.2);
      return breath(t, { body: { pos: [0, wave(t, 2.8, 0.006 * k), 0], rot: [0, 0, side] }, head: { rot: [wave(t, 2.8, 1.5), wave(t, 5.6, 5, 0.1), -side * 1.8] }, ...feel(wave(t, 2.8, 4, 0.2), wave(t, 2.8, 2), wave(t, 5.6, 4, 0.3)), ...plant(k, side, 0, 0.004), striker: { rot: [0, 0, wave(t, 1.4, 3)] }, ...face(k, shut(t, 1.3, 3.7, 3.95)) });
    },
    walk: (t) => stride(k, t, 0.6, 34, 4, 6),
    run: (t) => { const s = stride(k, t, 0.38, 50, 15, 5); return { ...s, ...plant(k, wave(t, 0.38, 5, 0.25), s.held.rot[0] + 10 + wave(t, 0.19, 3), 0.07) }; },   // to keep up: the chime off the ground
    sing: (t) => {   // four beats: on each he brings the chime down, and it rings. A long note, eyes closed, on the last two
      const beat = 0.62, u = (t / beat) % 1, i = Math.floor(t / beat) % 4, lift = rise(0.35, 0.8, u) * (1 - rise(0.86, 1, u)), ring = Math.exp(-u * 2.6) * Math.sin(u * 26), sway = wave(t, beat * 4, 7), long = i >= 2;
      const open = long ? (i === 2 ? rise(0, 0.12, u) : 1 - rise(0.6, 0.75, u)) : rise(0, 0.1, u) * (1 - rise(0.5, 0.62, u)), closed = long ? (i === 2 ? rise(0, 0.1, u) : 1 - rise(0.85, 0.98, u)) : 0;
      return { body: { pos: [0, 0.03 * k * lift, 0], rot: [-3, sway * 0.6, sway] }, head: { rot: [-7 - 6 * open, sway * 0.8, sway * 0.9] }, hat: { rot: [-3 * open, 0, 0] }, ...feel(ring * 14 - 8 * open, 10 * open - 3, sway * 0.8 + ring * 6), ...face(k, closed > 0.5 ? 1 : 0, open),
        armR: { rot: [-20 * lift, 0, 0] }, ...plant(k, sway, 20 * lift + 3, 0.035 * lift - 0.004), striker: { rot: [ring * 12, 0, ring * 30] }, armL: { rot: [-20 - 14 * open, 0, 22 + 10 * open + sway] }, foreL: { rot: [0, -20, 12 * lift] }, ...EMPTY, legL: {}, legR: {}, ...cloth(3 + 3 * lift, 3 + 3 * lift, 4 + 4 * lift) };
    },
    nap: (t) => {   // on his back in the grass, the brim of the hat under his head, a hand on the chime beside him
      const in_ = wave(t, 4.2, 1), flat = -80, y = 0.045 * k, z = 0.25 * k;
      return { body: { pos: [0, y + in_ * 0.004 * k, z], rot: [flat, 0, 0] }, head: { pos: [0, 0, 0.04 * k], rot: [22 + in_ * 1.5, 6, 5] }, hat: { pos: [0, 0.02 * k, 0.17 * k], rot: [12, 0, 0] }, ...feel(24 + in_ * 3, 6), ...face(k, 1, 0), legL: { pos: [0, y, z + 0.05 * k], rot: [flat + 6, 14, 0] }, legR: { pos: [0, y, z + 0.05 * k], rot: [flat - 14, -16, 0] },
        armR: { rot: [24, -43, 7] }, foreR: { rot: [-7, -29, 36] }, held: { pos: [-0.018 * k, 0.012 * k, -0.019 * k], rot: [33.6, 70.9, -36.7] }, armL: { rot: [5, -19, -1] }, foreL: { rot: [-13 - in_ * 2, -108, -33] }, ...EMPTY, ...cloth(5 + in_ * 3, 0, 5) };
    },
    look: (t) => {   // up at what's tall, to the sides, and the head tilted at what's new. The eyes and the feelers get there first
      const spots = [[0, 0, 0], [38, -8, 0], [38, 6, 12], [-36, -4, 0], [-36, -18, -8], [0, -22, 0]], u = (t / 1.05) % spots.length, i = Math.floor(u), a = spots[(i + spots.length - 1) % spots.length], b = spots[i], to = (from, till) => { const j = rise(from, till, u - i); return a.map((v, n) => v + (b[n] - v) * j); }, at = to(0.1, 0.32), first = to(0, 0.09), ahead = (n, most) => Math.max(-most, Math.min(most, (first[n] - at[n]) * 0.8 + first[n] * 0.14));
      return breath(t, { body: { pos: [0, wave(t, 2.8, 0.005 * k), 0], rot: [0, at[0] * 0.3, 0] }, head: { rot: [at[1], at[0] * 0.8, at[2]] }, ...feel(ahead(1, 12), 2, Math.max(-20, Math.min(20, (first[0] - at[0]) * 0.5))), ...face(k, u - i > 0.04 && u - i < 0.13 && i % 2 ? 1 : 0, i === 5 && u - i > 0.2 ? 1 : 0, ahead(0, 16), ahead(1, 9)) });
    },
    carry: (t) => { const s = stride(k, t, 0.72, 28, -5, 5); return { ...s, ...LOADED, ...load(t, 0.1) }; },
    hold: (t) => breath(t, { body: { pos: [0, wave(t, 2.8, 0.005 * k), 0], rot: [-5, 0, 0] }, head: { rot: [3 + wave(t, 2.8, 1.5), wave(t, 5.6, 8), 0] }, ...feel(wave(t, 2.8, 4, 0.2), 3), ...face(k, shut(t, 1.6, 4.4)), ...LOADED, load: { pos: [0, wave(t, 2.8, 0.004 * k, 0.9), 0] } }),
    wave: (t) => {   // hello: the free arm up, on his toes
      const hop = Math.abs(wave(t, 0.9, 0.018 * k)), side = wave(t, 0.9, 3);
      return { body: { pos: [0, hop, 0], rot: [0, 6, side - 3] }, head: { rot: [-6, 4, -side * 1.4 - 4] }, ...feel(wave(t, 0.45, 8), 6), ...face(k, shut(t, 2.2), 1), armL: { rot: [0, 0, 42] }, foreL: { rot: [0, 0, 14 + wave(t, 0.45, 22)] }, ...plant(k, side - 3, 0, -hop / k + 0.006), striker: { rot: [0, 0, wave(t, 0.9, 6)] }, ...EMPTY, ...cloth(3, 3, 4 + wave(t, 0.9, 2)) };
    },
  };
};

// everything he's made of, k times as big
function sized(S, k) {
  const v = (a) => a.map((n) => n * k), f = (r) => (typeof r === 'function' ? (t) => r(t) * k : Array.isArray(r) ? v(r) : r * k), m = (mat) => (mat.mod ? { ...mat, mod: (x, y, d, ...rest) => mat.mod(x / k, y / k, d / k, ...rest) } : mat);
  return { ball: (c, r, mat, o) => S.ball(v(c), f(r), m(mat), o), box: (c, h, mat, o) => S.box(v(c), v(h), m(mat), o), torus: (c, R, r, mat, o) => S.torus(v(c), R * k, r * k, m(mat), o), lathe: (c, h, r, mat, o) => S.lathe(v(c), h * k, f(r), m(mat), o), tube: (pts, a, b, mat, o) => S.tube(pts.map(v), f(a), b * k, m(mat), o), join: (...all) => S.join(...all) };
}

function model(sizes = {}) {
  const z = { ...SIZES, ...sizes }, k = z.all;
  // from the ground up, as parts of the whole height: feet, cloak, face, hat, knob
  const HEM = 0.07, NECK = 0.42, HIP = 0.14, HALF = 0.235 * z.hem, TALL = NECK - HEM, MID = 0.553, BRIM = 0.75, WIDE = 0.335 * z.hat, w = z.face;
  const STAFF = [-0.385, 0.21], HANDY = 0.33, BACK = -0.27, LOAD = [0, 0.235, 0.315];   // where the chime stands (x and z), how high he holds it, and where it hangs on his back
  const PARTS = {
    root: { pivot: [0, 0, 0] }, body: { pivot: [0, HIP, 0], parent: 'root' }, head: { pivot: [0, NECK, 0], parent: 'body' }, hat: { pivot: [0, BRIM, -0.02], parent: 'head' }, feelerL: { pivot: [0.165, 0.8, 0], parent: 'hat' }, feelerR: { pivot: [-0.165, 0.8, 0], parent: 'hat' },
    eyes: { pivot: [0, MID, 0], parent: 'head' }, lids: { pivot: [0, MID, 0], parent: 'head' }, smile: { pivot: [0, MID, 0], parent: 'head' }, mouth: { pivot: [0, MID, 0], parent: 'head' },
    armL: { pivot: [0.1, 0.345, 0.04], parent: 'body' }, armR: { pivot: [-0.1, 0.345, 0.04], parent: 'body' }, foreL: { pivot: [0.22, 0.27, 0.12], parent: 'armL' }, foreR: { pivot: [-0.22, 0.27, 0.12], parent: 'armR' },
    held: { pivot: [STAFF[0], HANDY, STAFF[1]], parent: 'foreR' }, striker: { pivot: [STAFF[0] - 0.1, 0.896 * z.chime, STAFF[1] + 0.035], parent: 'held' }, slung: { pivot: [0, 0.5, BACK], parent: 'body' }, load: { pivot: LOAD, parent: 'body' },
    legL: { pivot: [0.075, HIP, 0], parent: 'root' }, legR: { pivot: [-0.075, HIP, 0], parent: 'root' },
    clothF: { pivot: [0, NECK - 0.04, 0.05], parent: 'body' }, clothB: { pivot: [0, NECK - 0.04, -0.05], parent: 'body' }, clothL: { pivot: [0.05, NECK - 0.04, 0], parent: 'body' }, clothR: { pivot: [-0.05, NECK - 0.04, 0], parent: 'body' },
  };
  for (const p of Object.values(PARTS)) p.pivot = p.pivot.map((v) => v * k);

  function sculpt(S0, { res = 0.0135 } = {}) {
    const S = sized(S0, k), part = (tag, fine = 1) => ({ tag, res: res * fine }), held = { hold: true, r: 0 }, sun = S0.sun, D = Math.SQRT1_2, light = { target: { castsShadow: false } };
    S0.sun = [-0.33, 0.88, 0.34];   // light from high up: it's baked in and turns with him, and light from one side would turn too

    // ---- what isn't always there is baked first, by itself, so that it leaves no shade on the rest ----
    const [, ly, lz] = LOAD;   // a bundle in a red cloth, knotted on top
    S.ball(LOAD, [0.152, 0.108, 0.122], { r: RED }, part('load', 1.15)); S.ball([0, ly + 0.1, lz], [0.045, 0.036, 0.04], KNOT, part('load', 0.8));
    for (const s of [1, -1]) S.tube([[s * 0.02, ly + 0.105, lz], [s * 0.065, ly + 0.15, lz], [s * 0.115, ly + 0.165, lz], [s * 0.15, ly + 0.15, lz]], (t) => 0.02 + 0.018 * Math.sin(t * 2.6), 0, KNOT, part('load', 0.8));
    S0.bake();
    // the chime: a staff with a darker grip, a loop at the top, and a striker that hangs from it and rings
    const chime = (tag, hang, x, y0, d, grip, fine) => {
      const top = y0 + 0.896 * z.chime, turn = [[0.94, 0, -0.34], [0.34, 0, 0.94], [0, -1, 0]], o = { ...part(tag, fine), ...light };
      S.tube([[x, y0 + 0.015, d], [x, y0 + 0.4, d], [x, top - 0.08, d]], 0.0205, 0.0205, METAL, o); S.ball([x, y0 + 0.022, d], 0.028, GRIP, o); if (grip) S.tube([[x, grip - 0.075, d], [x, grip + 0.075, d]], 0.027, 0.027, GRIP, o);
      S.torus([x, top, d], 0.086, 0.018, METAL, { ...o, ax: turn }); S.ball([x, top - 0.1, d], 0.028, METAL, o);
      const side = [x - 0.112, top, d + 0.035]; S.tube([side, [side[0] - 0.004, top - 0.07, side[2]], [side[0], top - 0.15, side[2]]], 0.0185, 0.0205, METAL, { ...part(hang, fine), ...light });
    };
    chime('slung', 'slung', 0, 0, BACK, 0, 1.05); S0.bake();
    const front = (x, y, out = 0) => { const a = (x / (0.194 * w)) ** 2 + ((y - MID) / (0.172 * w)) ** 2; return [x, y, 0.015 + 0.172 * w * Math.sqrt(Math.max(0, 1 - a)) + out]; }, arc = (x, y, half, bend, out) => Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1; return front(x + u * half, y + bend * (1 - u * u), out); });
    for (const s of [1, -1]) S.tube(arc(s * 0.1 * w, 0.53, 0.045 * w, 0.05, 0.002), 0.0105, 0.0105, INK, part('lids', 0.55));   // closed eyes: two arches
    S.ball(front(0, 0.466, -0.004), [0.034, 0.036, 0.018], INK, part('mouth', 0.5)); S.ball(front(0, 0.452, 0.008), [0.018, 0.014, 0.01], { r: [30, 31], line: false }, part('mouth', 0.4)); S0.bake();   // and an open mouth

    S0.lathe([0, -0.004, 0], 0.024, 0.23 * z.hem * k, SHADE, { ...part('root', 1.4), ...light });   // his shadow on the ground

    // ---- the head: a round white face, and a dark hood around the back of it ----
    S.ball([0, MID, 0.015], [0.194 * w, 0.172 * w, 0.172 * w], FACE, part('head', 0.95));
    S.join('cut', S.ball([0, MID, -0.012], [0.208 * w, 0.184 * w, 0.187 * w], HOOD, held), S.box([0, MID, 0.24], [0.4, 0.4, 0.205], HOOD, held), { ...part('head'), r: 0 });
    for (const s of [1, -1]) {
      const eye = { ...part('eyes', 0.55), ax: [[0.86, 0, -s * 0.51], [0, 1, 0], [s * 0.51, 0, 0.86]] };   // round, wide apart, standing out a little, with a light spot
      const c = front(s * 0.103 * w, 0.555, -0.008), spot = (x, y, h) => [c[0] + x * 0.86 + h * s * 0.51, c[1] + y, c[2] - x * s * 0.51 + h * 0.86];
      const [px, py, pd] = spot(0.012, 0.021, 0.0265); S.ball(c, [0.051 * w, 0.054 * w, 0.033], { ...EYE, mod: (x, y, d) => (Math.hypot(x - px, y - py, d - pd) < 0.0135 ? 1 : -1) }, eye);   // the spot is only painted on: standing out, it would win at the size of the game, and the eye would be gone
      S.ball(front(s * 0.142 * w, 0.484, -0.006), [0.03, 0.02, 0.016], CHEEK, part('head', 0.55));
    }
    S.tube(arc(0, 0.482, 0.038, -0.02, 0), 0.0105, 0.0105, SMILE, part('smile', 0.45));

    // ---- the hat, tipped back a little, so that the face can be seen from above: a flat brim, a low crown, rings of plaited straw ----
    const tip = -0.19, cy = Math.cos(tip), sy = Math.sin(tip), at = (up, d = 0) => [0, BRIM + up * cy - d * sy, -0.02 + up * sy + d * cy], flat = (tag = 'hat', fine = 1) => ({ ...part(tag, fine), ax: [[1, 0, 0], [0, cy, sy], [0, -sy, cy]] });
    const straw = { r: STRAW, mod: (x, y, d) => { const r = Math.hypot(x, d + 0.02); return Math.sin(r * 88) * 0.06 - 0.02; } };
    S.ball(at(0.008), [WIDE, 0.036, WIDE], straw, flat('hat', 1.2)); S.ball(at(-0.012), [WIDE * 0.965, 0.034, WIDE * 0.965], UNDER, flat('hat', 1.3));
    S.ball(at(0.02), [0.185, 0.157, 0.185], straw, flat('hat', 1.2)); S.torus(at(0.045), 0.18, 0.018, KNOB, flat('hat', 0.8));   // the crown, and a cord around it
    S.ball(at(0.208), [0.046, 0.046, 0.046], KNOB, flat('hat', 0.7));

    // ---- two long thin feelers, through the hat beside the crown: up, out and back in a curve. The one next to the chime is steeper ----
    for (const [L, s, out] of [['L', 1, 1], ['R', -1, 0.55]]) {
      const from = [0.16, BRIM + 0.05, -0.01], p = [[0, 0, 0], [0.024, 0.09, -0.012], [0.06, 0.175, -0.035], [0.11, 0.245, -0.07], [0.172, 0.287, -0.115], [0.238, 0.293, -0.165], [0.297, 0.262, -0.21], [0.34, 0.205, -0.245], [0.365, 0.135, -0.27]].map(([x, y, d]) => [s * (from[0] + x * out * z.feelers), from[1] + y * z.feelers, from[2] + d * z.feelers]);
      S.tube(p, 0.009, 0.0065, FEELER, { ...part(`feeler${L}`, 0.6), ...light });
    }

    // ---- the body, and a short round cloak in four panels, a scarf around the neck, and a clasp ----
    S.ball([0, HEM + TALL * 0.46, 0], [0.145, TALL * 0.48, 0.135], { r: [19, 62, 62] }, part('body', 1.6));
    const wide = (t) => 0.1 + (HALF - 0.1) * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, t), 2.4)), 0.6), cloak = { r: CLOAK, mod: (x, y, d) => Math.sin(Math.atan2(x, d) * 8 + 0.4) * 0.1 * (1 - (y - HEM) / TALL) }, hem = { r: [62, 62, 63, 63] };
    for (const [tag, x, d] of [['clothF', 0, 1], ['clothB', 0, -1], ['clothL', 1, 0], ['clothR', -1, 0]]) {
      const panel = (from, tall, grow, mat, fine) => {
        const whole = S.join('cut', S.lathe([0, HEM + from, 0], tall, (t) => wide((from + t * tall) / TALL) + grow, mat, held), S.lathe([0, HEM - 0.03, 0], TALL, (t) => Math.max(0.01, wide(t) - 0.032), mat, held), { ...held, mask: true });
        S.join('common', whole, S.box([x * 0.4, HEM + TALL / 2, d * 0.4], [0.3, 0.3, 0.3], mat, { ...held, ax: [[D, 0, -D], [0, 1, 0], [D, 0, D]] }), { ...part(tag, fine), r: 0, mask: true });
      };
      panel(0, TALL - 0.01, 0, cloak, 1.25); panel(0.03, 0.03, 0.009, hem, 0.9);
    }
    S.torus([0, NECK - 0.035, 0.004], 0.132, 0.036, HOOD, part('body', 0.9)); S.ball([0, NECK - 0.085, 0.18], [0.03, 0.03, 0.022], CLASP, part('clothF', 0.6));

    // ---- small feet, and arms in sleeves ----
    for (const [L, s] of [['L', 1], ['R', -1]]) {
      S.tube([[s * 0.075, HIP, 0], [s * 0.075, 0.035, 0]], 0.04, 0.036, SHOE, part(`leg${L}`, 0.8)); S.ball([s * 0.088, 0.034, 0.17], [0.058, 0.036, 0.1], SHOE, part(`leg${L}`, 0.8));
      S.tube([[s * 0.1, 0.345, 0.04], [s * 0.22, 0.27, 0.12]], 0.045, 0.045, { r: CLOAK }, part(`arm${L}`, 0.85)); S.ball([s * 0.22, 0.27, 0.12], 0.045, { r: CLOAK }, part(`arm${L}`, 0.85));
      S.tube([[s * 0.22, 0.27, 0.12], [s * 0.315, 0.315, 0.18]], 0.044, 0.05, { r: CLOAK }, part(`fore${L}`, 0.85)); S.ball([s * 0.35, 0.33, 0.195], 0.04, HAND, part(`fore${L}`, 0.75)); S.tube([[s * 0.306, 0.311, 0.174], [s * 0.318, 0.317, 0.181]], 0.052, 0.052, hem, part(`fore${L}`, 0.8));
    }
    S0.bake(); chime('held', 'striker', STAFF[0], 0, STAFF[1], HANDY, 0.8); S0.bake();
    S0.sun = sun;   // the light is worked out in the bake, so it has to come before the sun goes back
  }
  return { name: 'Lilt, the visiting friend', sheet: 'a251bede-npc-sherma-spec.md', SIZES: z, SLIDERS, NEEDED: ['root', 'body', 'head', 'hat', 'held', 'legL', 'legR'], PARTS, MOVES: moves(k), sculpt };
}
module.exports = { friend: { ...model(), model } };
