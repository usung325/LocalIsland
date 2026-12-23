// Tavi, who kept the bridge to the far shelf: a tall, slim bug with a rounded body in plates, long thin legs, a wide flat pale shell worn
// like a hat, and a long pale blade that points down and back. The build, the sizes, the colours and the props come from Yoo Sung's sheet.
// Our own: the hat is one big seashell with ribs, tied on with a bridge keeper's cord through its two holes; the heavy eyelids; the two
// feelers with pale tips that hang out from under the brim; and the cord around the grip. 0.95 m tall to the top of the hat, faces +z, metres, Y up.
const { SHADE } = require('../palette.cjs');
const SHELL = [47, 48, 48, 49, 49], RIM = { r: [44, 45, 46] }, HOLE = { r: [3, 44], line: false }, CORD = { r: [40, 41, 42, 43] }, FACE = { r: [48, 49, 49, 49], b: 0.16 }, EYE = { r: [3, 49], line: false }, LID = { r: [47, 48, 48, 49], line: false }, CAP = { r: [44, 45, 46, 46] };
const FRONT = [46, 6, 47, 47, 47, 48], PLATE = [44, 45, 46, 6, 6], LIMB = { r: [3, 44, 45] }, FEELER = { r: [45, 46, 47] }, BLADE = { r: [47, 48, 48, 49] }, GRIP = { r: [44, 45, 46] };

// what can be changed without touching the shapes: 1 is as drawn, and all is how tall Tavi is next to Candela (she is 1.0 m)
const SIZES = { all: 0.95, hat: 1, head: 1, body: 1, blade: 1 };
const SLIDERS = { all: ['how tall', 0.7, 1.2], hat: ['hat, how wide', 0.7, 1.25], head: ['head', 0.8, 1.25], body: ['body, how round', 0.8, 1.3], blade: ['blade, how long', 0.6, 1.25] };

// ---- how Tavi moves. Turns are in degrees: a leg goes forward below 0, a knee bends above 0, the blade's point comes up above 0 ----
const wave = (t, every, by, late = 0) => Math.sin((t / every + late) * Math.PI * 2) * by, rise = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
const shut = (t, ...when) => (when.some((at) => t % 6.4 > at && t % 6.4 < at + 0.14) ? 1 : 0);
const HIP = 0.38, FLOOR = 0.075;   // FLOOR: how high the hips are when sitting
const moves = (k) => {
  const face = (closed = 0, aside = 0, down = 0) => { const to = (shown) => [0, 0, -0.1 * k * (1 - shown)]; return { eyes: { pos: to(1 - closed), rot: [down, aside, 0] }, lids: { pos: to(closed), rot: [down, aside, 0] } }; };
  const loose = (on = 0, side = 0) => ({ feelerL: { rot: [on, 0, side] }, feelerR: { rot: [on, 0, side] } });
  const breath = (t, more = {}) => ({ body: { pos: [0, wave(t, 3.6, 0.004 * k), 0] }, hat: { rot: [wave(t, 3.6, 0.8, 0.2), 0, 0] }, ...loose(wave(t, 3.6, 3, 0.2), wave(t, 5.4, 2)), held: { rot: [wave(t, 3.6, 0.7), 0, 0] }, ...more });
  const stride = (t, every, swing, knee, lean) => {   // long steps, a quiet upper body, and one hand on the hip
    const on = (late) => 6 + Math.max(0, -Math.cos((t / every + late) * Math.PI * 2)) * knee, step = Math.abs(wave(t, every, 1)), up = step * swing * 0.0006 * k;
    return { body: { pos: [0, up, 0], rot: [lean, wave(t, every, swing * 0.12), 0] }, head: { rot: [-lean * 0.8 + wave(t, every / 2, 1.2, 0.2), -wave(t, every, swing * 0.1), 0] }, hat: { rot: [-lean * 0.15 + wave(t, every / 2, 1.8, 0.35), 0, 0] }, ...loose(-lean - 6 + wave(t, every / 2, 6, 0.3), wave(t, every, 4, 0.2)), ...face(shut(t, 2.4, 5.1)),
      legL: { pos: [0, up * 0.5, 0], rot: [wave(t, every, swing) - 3, 0, 0] }, legR: { pos: [0, up * 0.5, 0], rot: [-wave(t, every, swing) - 3, 0, 0] }, shinL: { rot: [on(0), 0, 0] }, shinR: { rot: [on(0.5), 0, 0] },
      armL: { rot: [-wave(t, every, swing * 0.18), 0, 0] }, armR: { rot: [wave(t, every, swing * 0.2), 0, 0] }, held: { rot: [8 - lean + wave(t, every / 2, 2), 0, 0] } };
  };
  const down = (FLOOR - HIP) * k, seated = { legL: { pos: [0, down, 0.02 * k], rot: [-118, 8, 0] }, shinL: { rot: [92, 0, 0] }, legR: { pos: [0, down, 0.02 * k], rot: [-85, -8, 0] }, shinR: { rot: [-3, 0, 0] }, armR: { rot: [2, 5, 4] }, foreR: { rot: [30, -30, -2] }, held: { rot: [8, 11, -26] } };   // one knee drawn up, the other leg out, and the blade flat on the ground
  return {
    stand: (t) => { const side = wave(t, 7.2, 1); return breath(t, { body: { pos: [0, wave(t, 3.6, 0.004 * k), 0], rot: [0, side * 2, 0] }, head: { rot: [wave(t, 3.6, 1.2), wave(t, 7.2, 7, 0.1), 0] }, ...face(shut(t, 1.5, 4.4)) }); },
    walk: (t) => stride(t, 0.92, 26, 34, 3),
    run: (t) => ({ ...stride(t, 0.5, 46, 70, 15), held: { rot: [22 + wave(t, 0.25, 3), 0, 0] } }),
    sit: (t) => ({ ...breath(t), ...seated, body: { pos: [0, down + wave(t, 3.8, 0.003 * k), 0], rot: [-7, 0, 0] }, head: { rot: [3 + wave(t, 3.8, 1.2), wave(t, 11, 14), 0] }, ...face(shut(t, 1.9, 5.2)), armL: { rot: [-34, 0, 14] }, foreL: { rot: [-22, 0, 0] } }),   // and looks out over the cloud
    look: (t) => {   // curious: the eyes first, then the head, and a tilt at what's new
      const spots = [[0, 0, 0], [40, -4, 0], [40, 6, 11], [-38, -6, 0], [-30, 10, -10], [0, -18, 0]], u = (t / 1.3) % spots.length, i = Math.floor(u), a = spots[(i + spots.length - 1) % spots.length], b = spots[i], to = (from, till) => { const j = rise(from, till, u - i); return a.map((v, n) => v + (b[n] - v) * j); }, now = to(0.08, 0.34), first = to(0, 0.08), ahead = (n, most) => Math.max(-most, Math.min(most, (first[n] - now[n]) * 0.7 + first[n] * 0.12));
      return breath(t, { body: { pos: [0, wave(t, 3.6, 0.004 * k), 0], rot: [Math.max(0, now[1]) * 0.6, now[0] * 0.25, 0] }, head: { rot: [now[1], now[0] * 0.8, now[2]] }, ...face(u - i > 0.03 && u - i < 0.11 && i % 2 ? 1 : 0, ahead(0, 12), ahead(1, 7)) });
    },
    talk: (t) => {   // kindly, and a little formally: small bows of the head, and the free hand opens
      const beat = Math.sin(t * 4.6) * 0.6 + Math.sin(t * 7.1 + 1) * 0.4, soft = 0.5 + 0.5 * Math.sin(t * 1.05);
      return breath(t, { body: { pos: [0, wave(t, 3.6, 0.004 * k), 0], rot: [3 * soft, wave(t, 6, 4), 0] }, head: { rot: [beat * 3 * soft + 1, wave(t, 6, 5, 0.1), wave(t, 4.2, 3)] }, ...loose(beat * 5, 0), ...face(shut(t, 1.1, 3.4, 5.6)), armL: { rot: [-26 - 20 * soft, -9 * soft, 4 + 4 * soft] }, foreL: { rot: [12 * soft - beat * 6, 0, 0] } });
    },
    think: (t) => breath(t, { body: { pos: [0, wave(t, 3.6, 0.004 * k), 0], rot: [2, 5, 0] }, head: { rot: [6 + wave(t, 5.2, 2), -6 + wave(t, 9, 5), 5] }, ...face(shut(t, 1.2, 1.5, 4.8), 6, 4), armL: { rot: [-74, -22, -52] }, foreL: { rot: [-30 + wave(t, 2.6, 3), 14, 1] } }),   // a hand at the chin
    bow: (t) => { const b = rise(0, 0.6, t % 3.6) * (1 - rise(1.7, 2.6, t % 3.6)); return breath(t, { body: { rot: [22 * b, 0, 0] }, head: { rot: [10 * b, 0, 0] }, ...face(b > 0.75 ? 1 : 0), armL: { rot: [-20 * b, 0, -20 * b] }, foreL: { rot: [-46 * b, 40 * b, 0] }, held: { rot: [-28 * b, 0, 0] }, ...loose(-38 * b, 0) }); },   // hello, and thank you
  };
};

// everything Tavi is made of, k times as big
function sized(S, k) {
  const v = (a) => a.map((n) => n * k), f = (r) => (typeof r === 'function' ? (t) => r(t) * k : Array.isArray(r) ? v(r) : r * k), m = (mat) => (mat.mod ? { ...mat, mod: (x, y, d, ...rest) => mat.mod(x / k, y / k, d / k, ...rest) } : mat);
  return { ball: (c, r, mat, o) => S.ball(v(c), f(r), m(mat), o), box: (c, h, mat, o) => S.box(v(c), v(h), m(mat), o), torus: (c, R, r, mat, o) => S.torus(v(c), R * k, r * k, m(mat), o), lathe: (c, h, r, mat, o) => S.lathe(v(c), h * k, f(r), m(mat), o), tube: (pts, a, b, mat, o) => S.tube(pts.map(v), f(a), b * k, m(mat), o), join: (...all) => S.join(...all) };
}

function model(sizes = {}) {
  const z = { ...SIZES, ...sizes }, k = z.all, w = z.head, b = z.body;
  // from the ground up, in parts of the whole height: the knees, the hips, the neck, the middle of the head, the hat
  const KNEE = 0.2, NECK = 0.65, MID = 0.745, HAT = 0.883, WIDE = 0.237 * z.hat, HAND = [-0.2, 0.435, 0.06], REACH = 0.55 * z.blade, TO = [-0.28, -0.75, -0.6];   // TO: which way the blade points
  const PARTS = {
    root: { pivot: [0, 0, 0] }, body: { pivot: [0, HIP, 0], parent: 'root' }, head: { pivot: [0, NECK, 0], parent: 'body' }, hat: { pivot: [0, HAT, -0.04], parent: 'head' }, eyes: { pivot: [0, MID, 0], parent: 'head' }, lids: { pivot: [0, MID, 0], parent: 'head' },
    feelerL: { pivot: [0.12 * w, MID + 0.1, -0.01], parent: 'head' }, feelerR: { pivot: [-0.12 * w, MID + 0.1, -0.01], parent: 'head' },
    armL: { pivot: [0.105, 0.595, 0.02], parent: 'body' }, armR: { pivot: [-0.105, 0.595, 0.02], parent: 'body' }, foreL: { pivot: [0.21, 0.5, -0.02], parent: 'armL' }, foreR: { pivot: [-0.185, 0.51, -0.01], parent: 'armR' }, held: { pivot: HAND, parent: 'foreR' },
    legL: { pivot: [0.06, HIP, 0], parent: 'root' }, legR: { pivot: [-0.06, HIP, 0], parent: 'root' }, shinL: { pivot: [0.074, KNEE, 0.03], parent: 'legL' }, shinR: { pivot: [-0.074, KNEE, 0.03], parent: 'legR' },
  };
  for (const p of Object.values(PARTS)) p.pivot = p.pivot.map((v) => v * k);

  function sculpt(S0, { res = 0.0135 } = {}) {
    const S = sized(S0, k), part = (tag, fine = 1) => ({ tag, res: res * fine }), held = { hold: true, r: 0 }, sun = S0.sun, light = { target: { castsShadow: false } };
    S0.sun = [-0.33, 0.88, 0.34];   // light from high up: it's baked in and turns with Tavi, and light from one side would turn too
    const HR = [0.142 * w, 0.118 * w, 0.125 * w], front = (x, y, out = 0) => { const a = (x / HR[0]) ** 2 + ((y - MID) / HR[1]) ** 2; return [x, y, 0.015 + HR[2] * Math.sqrt(Math.max(0, 1 - a)) + out]; };   // a point on the face

    // ---- closed eyes are baked first, by themselves, so that they leave no shade on the face ----
    for (const s of [1, -1]) S.tube(Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1; return front(s * 0.068 * w + u * 0.036 * w, MID - 0.01 - 0.012 * (1 - u * u), 0.002); }), 0.0105, 0.0105, HOLE, part('lids', 0.55));
    S0.bake();
    S0.lathe([0, -0.004, 0], 0.024, 0.16 * k, SHADE, { ...part('root', 1.4), ...light });   // Tavi's shadow on the ground

    // ---- the head: a pale rounded face, and behind it a dark cap that runs to a point at the back ----
    S.ball([0, MID, 0.015], HR, FACE, part('head', 0.9));
    S.join('cut', S.ball([0, MID + 0.006, -0.016], [HR[0] * 1.06, HR[1] * 1.08, HR[2] * 1.06], CAP, held), S.box([0, MID, 0.215], [0.4, 0.4, 0.19], CAP, held), { ...part('head'), r: 0 });
    S.tube([[0, MID + 0.012, -0.06], [0, MID + 0.02, -0.11], [0, MID + 0.034, -0.16], [0, MID + 0.052, -0.205], [0, MID + 0.074, -0.245]], (t) => 0.1 * w * Math.pow(1 - t, 0.85) + 0.007, 0, CAP, part('head'));
    for (const s of [1, -1]) {
      const eye = { ...part('eyes', 0.5), ax: [[0.86, 0, -s * 0.51], [0, 1, 0], [s * 0.51, 0, 0.86]] }, c = front(s * 0.068 * w, MID, -0.006), spot = [c[0] - 0.013, c[1] + 0.016, c[2] + 0.022];   // large, dark, far apart, with a light spot
      S.ball(c, [0.041 * w, 0.049 * w, 0.026], { ...EYE, mod: (x, y, d) => (Math.hypot(x - spot[0], y - spot[1], d - spot[2]) < 0.0105 ? 1 : -1) }, eye);
      S.join('cut', S.ball([c[0], c[1] + 0.003, c[2] + 0.001], [0.046 * w, 0.052 * w, 0.03], LID, held), S.box([c[0], c[1] - 0.022 * w, c[2]], [0.09, 0.0585 * w, 0.09], LID, { ...held, ax: [[0.98, -s * 0.2, 0], [s * 0.2, 0.98, 0], [0, 0, 1]] }), { ...part('head', 0.5), r: 0 });   // heavy lids: calm, and attentive
      const from = [s * 0.12 * w, MID + 0.1, -0.01]; const feel = [[0, 0, 0], [0.03, 0.008, 0.006], [0.056, 0.0, 0.01], [0.074, -0.024, 0.012], [0.082, -0.056, 0.012], [0.085, -0.09, 0.01], [0.09, -0.123, 0.01], [0.099, -0.15, 0.012]].map(([x, y, d]) => [from[0] + s * x, from[1] + y, from[2] + d]), tag = `feeler${s > 0 ? 'L' : 'R'}`;
      S.tube(feel, 0.0125, 0.0105, FEELER, { ...part(tag, 0.55), ...light }); S.ball(feel[7], 0.0185, { r: [47, 48, 48] }, { ...part(tag, 0.55), ...light });
    }

    // ---- the hat: one big shell, wide and flat, tipped back and a little to one side, with ribs that run out from the back ----
    const a = -0.23, r = 0.07, X = [Math.cos(r), Math.sin(r), 0], Y = [-Math.sin(r) * Math.cos(a), Math.cos(r) * Math.cos(a), Math.sin(a)], Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]], C = [0, HAT, -0.04];
    const at = (x, up, d) => C.map((v, i) => v + X[i] * x + Y[i] * up + Z[i] * d), flat = (tag, fine) => ({ ...part(tag, fine), ax: [X, Y, Z] }), dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    const HIGH = 0.078, DEEP = WIDE * 0.84, over = (x, d, out = 0) => at(x, 0.004 + HIGH * Math.sqrt(Math.max(0, 1 - (x / WIDE) ** 2 - (d / DEEP) ** 2)) + out, d);   // a point on top of the shell
    const ribs = { r: SHELL, mod: (x, y, d) => { const p = [x - C[0], y - C[1], d - C[2]], u = dot(p, X), v = dot(p, Z) + DEEP * 1.05, far = Math.hypot(u, v); return Math.cos(Math.atan2(u, v) * 13) * 0.17 * Math.min(1, far / 0.12) - 0.07 + (far % 0.13 < 0.022 ? -0.12 : 0); } };
    S.join('cut', S.ball(at(0, 0.004, 0), [WIDE, HIGH, DEEP], ribs, { ...held, ax: [X, Y, Z] }), S.box(at(0, -0.1, 0), [0.4, 0.1, 0.4], RIM, { ...held, ax: [X, Y, Z] }), { ...part('hat', 0.95), r: 0 });
    S.ball(at(0, 0, 0), [WIDE + 0.004, 0.02, DEEP + 0.004], RIM, flat('hat', 0.95));   // the dark rim, and the underside
    for (const s of [1, -1]) S.ball(over(s * 0.082 * z.hat, 0.02, -0.002), [0.034 * z.hat, 0.011, 0.047 * z.hat], HOLE, flat('hat', 0.55));   // the two holes, and the cord that's threaded through them
    S.tube(Array.from({ length: 9 }, (_, i) => over((i / 4 - 1) * 0.074 * z.hat, 0.02, 0.004)), 0.0135, 0.0135, CORD, { ...part('hat', 0.5), ...light });
    S0.bake();
    for (const s of [1, -1]) S.tube([[s * 0.128 * w, MID + 0.075, -0.012], [s * 0.153 * w, MID + 0.02, -0.004], [s * 0.147 * w, MID - 0.04, 0.0], [s * 0.112 * w, MID - 0.09, 0.012], [s * 0.05, MID - 0.122, 0.03], [0, MID - 0.128, 0.036]], 0.0115, 0.0115, CORD, part('head', 0.6));   // and tied under the chin

    // ---- the body: rounded, light in front, and three plates over the back that lie over each other ----
    S.ball([0, 0.5, 0.018], [0.142 * b, 0.158, 0.122 * b], { r: FRONT, mod: (x, y) => (Math.abs(((y - 0.35) / 0.062) % 1 - 0.5) < 0.13 ? -0.22 : 0.02) }, part('body', 1));
    for (const [y, wide, high, deep] of [[0.405, 0.128, 0.072, 0.108], [0.495, 0.158, 0.084, 0.137], [0.592, 0.138, 0.077, 0.12]]) {
      const plate = { r: PLATE, mod: (x, v, d) => { const u = (v - y) / high; return u < -0.42 ? -0.3 : 0.05 + u * 0.05; } };
      S.join('cut', S.ball([0, y, -0.022], [wide * b, high, deep * b], plate, held), S.box([0, y - 0.03, 0.205], [0.4, 0.4, 0.195], plate, { ...held, ax: [[1, 0, 0], [0, 0.94, 0.34], [0, -0.34, 0.94]] }), { ...part('body', 0.95), r: 0 }); S0.bake();
    }
    S.tube([[0, 0.61, 0], [0, 0.68, 0.002]], 0.05, 0.046, LIMB, part('body', 0.9));

    // ---- thin arms: the left hand rests on the hip, the right one holds the blade. Long thin legs, a little bent ----
    const limb = (tag, from, to, r0 = 0.0185, r1 = 0.0165) => { S.tube([from, to], r0, r1, LIMB, { ...part(tag, 0.75), ...light }); S.ball(to, r1 * 1.12, LIMB, { ...part(tag, 0.75), ...light }); };
    limb('armL', [0.105, 0.595, 0.02], [0.21, 0.5, -0.02]); limb('foreL', [0.21, 0.5, -0.02], [0.152, 0.435, 0.062]); S.ball([0.146, 0.43, 0.07], 0.027, LIMB, part('foreL', 0.7));
    limb('armR', [-0.105, 0.595, 0.02], [-0.185, 0.51, -0.01]); limb('foreR', [-0.185, 0.51, -0.01], HAND); S.ball(HAND, 0.029, LIMB, part('foreR', 0.7));
    for (const [L, s] of [['L', 1], ['R', -1]]) {
      limb(`leg${L}`, [s * 0.06, HIP + 0.02, 0], [s * 0.074, KNEE, 0.03], 0.021, 0.0175); limb(`shin${L}`, [s * 0.074, KNEE, 0.03], [s * 0.078, 0.035, 0.002], 0.0175, 0.0155); S.ball([s * 0.08, 0.022, 0.034], [0.026, 0.021, 0.054], LIMB, { ...part(`shin${L}`, 0.7), ...light });
    }
    S0.bake();

    // ---- the blade: long, slender, tapering to a point, with a dark grip wound with the same cord ----
    const along = (d) => HAND.map((v, i) => v + TO[i] * d), o = { ...part('held', 0.65), ...light };
    S.tube([along(0.07), along(REACH * 0.55), along(REACH * 0.85), along(REACH)], (t) => (t < 0.75 ? 0.0185 - t * 0.003 : 0.0162 * (1 - (t - 0.75) / 0.25) + 0.004), 0, BLADE, o);
    S.tube([along(-0.085), along(0.065)], 0.0185, 0.0185, GRIP, o); S.tube([along(0.052), along(0.076)], 0.028, 0.028, CORD, o); S.ball(along(-0.09), 0.0215, GRIP, o);
    S0.bake();
    S0.sun = sun;   // the light is worked out in the bake, so it has to come before the sun goes back
  }
  return { name: 'Tavi, the bridge keeper', sheet: 'npc-tavi-spec.md', SIZES: z, SLIDERS, NEEDED: ['root', 'body', 'head', 'hat', 'held', 'legL', 'legR'], PARTS, MOVES: moves(k), sculpt };
}
module.exports = { tavi: { ...model(), model } };
