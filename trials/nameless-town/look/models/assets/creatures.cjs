// The small wildlife. The skrill: a shy, roach-like bug of the open ground, with a shell in four overlapping rings, a pale face in two
// halves, and two long antennae. It digs itself in when it's startled, and leaves a mound. The imoba: a slow bug that floats in the
// shaft of the caves, under a ribbed shell like a small helmet, with pale ribbons trailing under it.
// Size, build, behaviour and colours are the sheets'. The faces, the markings and every line are our own.
const W = require('../palette.cjs'), { RAMP, EYE_WHITE, SHADE } = W;
const TAU = Math.PI * 2, wave = (t, every, by, late = 0) => Math.sin((t / every + late) * TAU) * by, rise = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
const AWAY = { pos: [0, -60, 0] }, DARK = { r: [44, 44, 45] }, THIN = { ...DARK, fl: { nd: true } } /* no outline: it would make a leg three pixels wide */, HELD = { hold: true, r: 0 };
// a smooth line through a few points, in many short pieces, so that it has no slits at the bends
const curve = (p, n = 6) => { const out = [], at = (i) => p[Math.max(0, Math.min(p.length - 1, i))]; for (let i = 0; i < p.length - 1; i++) for (let j = 0; j < n; j++) { const t = j / n; out.push([0, 1, 2].map((a) => 0.5 * (2 * at(i)[a] + (at(i + 1)[a] - at(i - 1)[a]) * t + (2 * at(i - 1)[a] - 5 * at(i)[a] + 4 * at(i + 1)[a] - at(i + 2)[a]) * t * t + (3 * at(i)[a] - at(i - 1)[a] - 3 * at(i + 1)[a] + at(i + 2)[a]) * t * t * t))); } out.push(p[p.length - 1]); return out; };

// ---- the mound, and the crumbs around it. The skrill has the same ones, so that its last pose can become the mound without a jump ----
const EARTH = { r: [19, 20, 20, 20, 21, 21] }, CRUMBS = [[0.36, 0.1, 0.034], [-0.31, 0.24, 0.028], [0.13, 0.38, 0.03], [-0.4, -0.06, 0.036], [0.27, -0.29, 0.028], [-0.16, -0.37, 0.032]];
// (bumpPhase: so that both are uneven in the same way)
function mound(S, res, tag = () => ({})) {
  const heap = S.join('union', S.ball([0, -0.01, 0], [0.325, 0.12, 0.3], EARTH, { ...HELD, bump: [0.02, 8], bumpPhase: 1 }), S.ball([-0.01, 0.06, -0.01], [0.2, 0.115, 0.19], EARTH, { ...HELD, bump: [0.02, 11], bumpPhase: 2 }), { ...HELD, r: 0.05 });
  S.join('cut', heap, S.ball([0.01, 0.19, 0.03], [0.1, 0.1, 0.095], EARTH, HELD), { ...tag('mound'), res, r: 0.015 });
  for (const [x, y, z, r] of [[0.2, 0.085, 0.13, 0.055], [-0.2, 0.085, 0.12, 0.05], [0.05, 0.16, -0.1, 0.05]]) S.rock([x, y, z], r, EARTH, { ...tag('mound'), res: res * 0.9, bumpPhase: 3 + x });
  CRUMBS.forEach(([x, z, r], i) => S.rock([x, r * 0.6, z], r, EARTH, { ...tag(`crumb${i}`), res: res * 0.7, bumpPhase: 4 + i }));
}

// ---- the skrill ----
const LEGS = [['L1', 1, 0.15, 0.09], ['L2', 1, -0.02, 0.01], ['L3', 1, -0.18, -0.08], ['R1', -1, 0.15, 0.09], ['R2', -1, -0.02, 0.01], ['R3', -1, -0.18, -0.08]];   // name, side, where its hip is, and how far forward its foot
const HIP = 0.155, NECK = [0, 0.36, 0.17];
const buried = { mound: AWAY, ...Object.fromEntries(CRUMBS.map((_, i) => [`crumb${i}`, AWAY])) };   // what's only there when it digs
// three legs on the ground, three in the air, in turns. reach: how far they swing, in degrees
const steps = (t, every, reach, lift = reach * 0.7) => Object.fromEntries(LEGS.map(([name, s], i) => { const late = i % 2 ? 0.5 : 0, up = Math.max(0, wave(t, every, 1, late + 0.25)); return [name, { rot: [0, -s * wave(t, every, reach, late), s * up * lift] }]; }));
const antennae = (back, out, one = 0, two = 0) => ({ antL: { rot: [-back + one, 0, -out] }, antR: { rot: [-back + two, 0, out] } });
const jaws = (open) => ({ jawL: { rot: [0, 0, open] }, jawR: { rot: [0, 0, -open] } });
const still = (t) => ({ ...buried, shell: { pos: [0, wave(t, 2.8, 0.005), 0] }, head: { rot: [wave(t, 2.8, 1.5, 0.2), 0, 0] }, ...antennae(0, 0, wave(t, 2.1, 5), wave(t, 2.6, 5, 0.3)) });
const LASTS = { turn: 2.6, burrow: 1.7 };   // seconds, for the two that happen once
const SKRILL_MOVES = {
  stand: (t) => {   // it breathes, feels around, and now and then cocks its head and rubs its jaws for a moment
    const u = t % 5.6, aside = rise(2.4, 2.5, u) * (1 - rise(3.3, 3.4, u)) - rise(3.6, 3.7, u) * (1 - rise(4.3, 4.4, u)), rub = u > 4.7 && u < 5.1 ? Math.max(0, wave(u, 0.1, 22)) : 0, s = still(t);
    return { ...s, head: { rot: [s.head.rot[0], aside * 16, aside * 5] }, ...jaws(rub) };
  },
  chitter: (t) => {   // up on its front legs, head back, antennae wide, and the jaws rattle in bursts. The shell and the antennae shake with it
    const u = t % 1.4, on = rise(0, 0.1, u) * (1 - rise(0.92, 1.05, u)), fast = wave(t, 0.09, 1) * on;
    return { ...buried, shell: { pos: [0, 0.012 * on + 0.005 * fast, 0], rot: [-6 * on, 0, 0] }, tail: { rot: [5 * on + 5 * fast, 0, 0] }, head: { rot: [-10 * on + 2.5 * fast, 0, wave(t, 2.8, 5)] }, ...jaws(on * 20 + fast * 20), ...antennae(-12 * on, 14 * on, wave(t, 0.12, 7) * on, wave(t, 0.12, 7, 0.4) * on) };
  },
  turn: (t) => {   // half around in quick little steps, a look at what's there, and on around to where it began
    const u = Math.min(t, LASTS.turn), first = rise(0.05, 0.8, u), then = rise(1.65, 2.4, u), going = (first > 0 && first < 1) || (then > 0 && then < 1) ? 1 : 0, lead = (Math.sin(first * Math.PI) + Math.sin(then * Math.PI)) * 18, look = rise(0.95, 1.02, u) * (1 - rise(1.45, 1.55, u));
    return { ...still(t), body: { rot: [0, (first + then < 2 ? first + then : 0) * 180, 0] }, head: { rot: [-6 * look, lead - 22 * look, 0] }, ...(going ? steps(t, 0.22, 16, 16) : {}), ...antennae(0, 0, wave(t, 0.5, 5), wave(t, 0.6, 5)) };
  },
  flee: (t) => ({   // low, head down, antennae flat, and the legs a blur. The code moves it over the ground
    ...buried, body: { pos: [0, -0.012 + Math.abs(wave(t, 0.18, 0.014)), 0], rot: [5, wave(t, 0.18, 3), wave(t, 0.18, 2.5, 0.25)] }, tail: { rot: [wave(t, 0.09, 2), 0, 0] }, head: { pos: [0, -0.02, -0.02], rot: [7, wave(t, 0.18, -4), 0] }, ...steps(t, 0.18, 34, 24), ...antennae(38, 10, wave(t, 0.18, 7), wave(t, 0.18, 7, 0.5)),
  }),
  burrow: (t) => {   // nose down, digging, and under it goes while the earth comes up around it. In the end only the mound is left
    const down = rise(0.2, 1.05, t), nose = rise(0, 0.35, t) * 34, heap = rise(0.25, 1.05, t), shake = t < 1.15 ? wave(t, 0.14, 1) * rise(0.05, 0.3, t) : 0, gone = t > 1.12, last = t > 1.2 && t < 1.5 ? wave(t, 0.1, 0.008) : 0;
    const crumbs = Object.fromEntries(CRUMBS.map(([x, z], i) => { const from = 0.18 + i * 0.11, k = Math.min(1, Math.max(0, (t - from) / 0.45)); return [`crumb${i}`, k > 0 ? { pos: [-x * 0.62 * (1 - k), 1.5 * k * (1 - k), -z * 0.62 * (1 - k)], rot: [360 * (1 - k), 0, 0] } : AWAY]; }));
    return { body: gone ? AWAY : { pos: [shake * 0.008, -0.72 * down, 0.04 * nose / 34 - 0.2 * down], rot: [nose, shake * 7, shake * 4] }, tail: { rot: [wave(t, 0.14, 3), 0, 0] }, head: { rot: [6, 0, 0] }, ...steps(t, 0.14, 38, 30), ...(t > 0.72 ? { antL: AWAY, antR: AWAY } : antennae(35 + 45 * down, 14)), mound: { pos: [0, -0.2 * (1 - heap) + last, 0], rot: [0, 0, 0] }, ...crumbs };
  },
};

const skrill = {
  name: 'Skrill', sheet: '45395fcf-creature-skrill-spec.md', NEEDED: ['root', 'body', 'shell', 'head'], LASTS, MOVES: SKRILL_MOVES,
  PARTS: {
    root: { pivot: [0, 0, 0] }, body: { pivot: [0, 0.2, 0], parent: 'root' }, shell: { pivot: [0, 0.2, 0], parent: 'body' }, tail: { pivot: [0, 0.24, -0.16], parent: 'shell' }, head: { pivot: NECK, parent: 'shell' },
    antL: { pivot: [0.06, 0.54, 0.27], parent: 'head' }, antR: { pivot: [-0.06, 0.54, 0.27], parent: 'head' }, jawL: { pivot: [0.035, 0.31, 0.32], parent: 'head' }, jawR: { pivot: [-0.035, 0.31, 0.32], parent: 'head' },
    ...Object.fromEntries(LEGS.map(([name, s, z]) => [name, { pivot: [s * 0.13, HIP, z], parent: 'body' }])), mound: { pivot: [0, 0, 0], parent: 'root' }, ...Object.fromEntries(CRUMBS.map(([x, z, r], i) => [`crumb${i}`, { pivot: [x, r * 0.6, z], parent: 'root' }])),
  },
  sculpt(S, { res = 0.013 } = {}) {
    const part = (tag, fine = 1) => ({ tag, res: res * fine }), sun = S.sun; S.sun = [-0.33, 0.88, 0.34];
    S.lathe([0, -0.004, 0], 0.024, 0.28, SHADE, { ...part('root', 1.7), target: { castsShadow: false } });

    // ---- the shell: four domes, each a little smaller than the one before it and cut off along a plane that fans out from under the belly ----
    const C = [0, 0.16, -0.055], FAN = [0.03, -0.03], RINGS = [[74, 1], [106, 0.965], [137, 0.93], [200, 0.895]];
    const angle = (y, z) => (Math.atan2(y - FAN[0], z - FAN[1]) * 180) / Math.PI;
    RINGS.forEach(([end, k], i) => {
      const begin = i ? RINGS[i - 1][0] : 0, a = (end * Math.PI) / 180, ax = [[1, 0, 0], [0, Math.sin(a), Math.cos(a)], [0, -Math.cos(a), Math.sin(a)]];
      const mat = { r: [3, 4, 5, 5, 6, 6], mod: (x, y, z) => {
        const at = angle(y, z), line = i && at - begin < 6 ? -0.6 : 0, rim = (i < 3 && end - at < 6.5) || y < 0.16 ? 0.26 : 0;   // a dark line under the ring in front, and a lighter edge
        return line + rim - 0.03;
      } };
      const dome = S.ball(C, [0.25 * k, 0.345 * k, 0.32 * k], mat, HELD), cut = S.join('common', dome, S.box([0, 0.53, 0], [0.4, 0.4, 0.9], mat, HELD), { ...HELD });
      const o = part(i < 3 ? 'shell' : 'tail', 1.4);
      if (i === 3) S.join('common', dome, S.box([0, 0.53, 0], [0.4, 0.4, 0.9], mat, HELD), { ...o, r: 0 });
      else S.join('common', cut, S.box([0, FAN[0] - ax[2][1] * -0.5, FAN[1] - ax[2][2] * -0.5], [0.5, 1, 0.5], mat, { ...HELD, ax }), { ...o, r: 0 });
    });
    for (const s of [1, -1]) S.tube(curve([[s * 0.06, 0.17, -0.3], [s * 0.085, 0.165, -0.35], [s * 0.12, 0.18, -0.385]], 4), 0.019, 0.014, { r: [6, 7] }, part('tail', 0.7));   // two prongs at the end
    S.ball([0, 0.17, -0.03], [0.2, 0.09, 0.27], DARK, part('body', 1.5));
    S.bake();   // or the shell would have a hole where the head is, and show it when the head turns

    // ---- the head: dark, with a pale plate in two halves, small dark eyes far apart, and jaws under it ----
    const T = 0.26, tilt = [[1, 0, 0], [0, Math.cos(T), -Math.sin(T)], [0, Math.sin(T), Math.cos(T)]], lip = (x) => 0.368 - x * x * 4, PALE = { r: [47, 47, 48, 49, 49], mod: (x, y) => (Math.abs(y - lip(x)) < 0.007 ? -0.7 : y < lip(x) ? -0.24 : 0.04) };   // a line across, and what's under it is greyer
    S.ball([0, 0.435, 0.225], [0.15, 0.165, 0.115], DARK, { ...part('head', 1.3), ax: tilt });
    // the plate is two leaves grown together, with a notch at the top. The eyes slant outward and down, which makes it look worried
    const lean = (s, by) => { const c = Math.cos(by), n = Math.sin(by) * s; return [[c, -n * tilt[1][1], -n * tilt[1][2]], [n, c * tilt[1][1], c * tilt[1][2]], tilt[2]]; };
    const [one, two] = [1, -1].map((s) => S.ball([s * 0.05, 0.445, 0.28], [0.084, 0.122, 0.064], PALE, { ...HELD, ax: lean(s, 0.3) }));
    S.join('union', S.join('union', one, two, { ...HELD, r: 0.02 }), S.ball([0, 0.42, 0.288], [0.09, 0.118, 0.064], PALE, { ...HELD, ax: tilt }), { ...part('head', 0.9), r: 0.03 });
    for (const s of [1, -1]) {
      S.ball([s * 0.065, 0.432, 0.341], [0.024, 0.035, 0.02], DARK, { ...part('head', 0.6), ax: lean(s, -0.45) });
      S.tube(curve([[s * 0.036, 0.335, 0.325], [s * 0.066, 0.305, 0.358], [s * 0.066, 0.272, 0.372], [s * 0.044, 0.25, 0.37]], 4), 0.02, 0.013, { r: [47, 47, 48] }, part(s > 0 ? 'jawL' : 'jawR', 0.8));
      S.tube(curve([[s * 0.06, 0.54, 0.27], [s * 0.09, 0.665, 0.325], [s * 0.17, 0.775, 0.29], [s * 0.265, 0.81, 0.18], [s * 0.335, 0.77, 0.06], [s * 0.36, 0.7, -0.03]]), 0.016, 0.012, THIN, part(s > 0 ? 'antL' : 'antR', 0.75));
    }
    for (const [name, s, z, ahead] of LEGS) S.tube(curve([[s * 0.13, HIP, z], [s * 0.215, 0.165, z + ahead * 0.5], [s * 0.255, 0.1, z + ahead * 0.8], [s * 0.275, 0.018, z + ahead]], 4), 0.022, 0.017, THIN, part(name, 0.9));
    S.bake();
    mound(S, res * 1.9, (tag) => ({ tag })); S.bake(); S.sun = sun;
  },
};
const skrill_mound = { name: 'Skrill mound', sheet: '45395fcf-creature-skrill-spec.md', sculpt(S, { res = 0.023 } = {}) { const sun = S.sun; S.sun = [-0.33, 0.88, 0.34]; mound(S, res); S.bake(); S.sun = sun; } };

// ---- the imoba ----
const HIGH = 1;   // how far above the ground the middle of it floats
// name, where it starts, how far out it points, and its pieces: how long, how far back (90 is straight back, 0 is down), how wide
const LONG = [[0.06, 58, 0.025], [0.06, 30, 0.026], [0.06, 14, 0.021], [0.055, 46, 0.014], [0.05, 70, 0.009]], FIN = [[0.05, 40, 0.036], [0.05, 62, 0.027]];
const RIBBONS = [['M', [0, -0.06, -0.085], 0, LONG], ['L', [0.075, -0.055, -0.06], 20, LONG.map(([l, b, w]) => [l * 0.88, b, w])], ['R', [-0.075, -0.055, -0.06], -20, LONG.map(([l, b, w]) => [l * 0.88, b, w])], ['FL', [0.09, -0.055, 0.01], 62, FIN], ['FR', [-0.09, -0.055, 0.01], -62, FIN]];
const links = RIBBONS.map(([name, from, out, pieces]) => {
  let at = [from[0], HIGH + from[1], from[2]]; const o = (out * Math.PI) / 180;
  return { name, pieces: pieces.map(([long, back, wide], i) => { const b = (back * Math.PI) / 180, dir = [Math.cos(b) * Math.sin(o), -Math.cos(b) * Math.cos(o), -Math.sin(b)], p = { tag: `f${name}${i}`, at, dir, long, wide }; at = at.map((v, n) => v + dir[n] * long); return p; }) };
});
// a wave that runs down each ribbon, later in every piece. back: how far they trail
const ribbons = (t, every, by, back = 0, curl = 0) => Object.fromEntries(links.flatMap(({ name, pieces }, n) => pieces.map((p, i) => [p.tag, { rot: [back * (i ? -0.1 : 1) + curl + wave(t, every, by * (0.6 + i * 0.35), n * 0.19 - i * 0.17), 0, wave(t, every * 1.3, by * 0.5, n * 0.27 - i * 0.15)] }])));
const IMOBA_MOVES = {
  stand: (t) => ({ body: { pos: [0, wave(t, 3.6, 0.028), 0], rot: [wave(t, 3.6, 2, 0.2), 0, wave(t, 5.4, 2.5)] }, ...ribbons(t, 3.6, 7) }),
  drift: (t) => ({ body: { pos: [wave(t, 6.4, 0.07), wave(t, 3.2, 0.045, 0.1), 0], rot: [9 + wave(t, 3.2, 3), wave(t, 6.4, 7, 0.25), -wave(t, 6.4, 7, 0.25)] }, ...ribbons(t, 3.2, 9, 20) }),
  notice: (t) => {   // all it makes of anybody: it stops, tips back a little to look, blinks slowly, and hangs on
    const u = t % 4.8, look = rise(0.1, 0.7, u) * (1 - rise(3.2, 4.2, u)), shut = rise(1.35, 1.5, u) * (1 - rise(1.75, 1.9, u));
    return { body: { pos: [0, wave(t, 4.8, 0.012) + 0.02 * look, -0.02 * look], rot: [-11 * look, 0, 5 * look] }, eyes: { pos: [0, 0, -0.08 * shut] }, ...ribbons(t, 4.8, 5, 0, -6 * look) };
  },
};
const imoba = {
  name: 'Imoba', sheet: 'd64e276c-creature-imoba-spec.md', deep: 1, ground: 'cave', NEEDED: ['root', 'body', 'eyes'], MOVES: IMOBA_MOVES,
  PARTS: { root: { pivot: [0, 0, 0] }, body: { pivot: [0, HIGH, 0], parent: 'root' }, eyes: { pivot: [0, HIGH, 0], parent: 'body' }, ...Object.fromEntries(links.flatMap(({ pieces }) => pieces.map((p, i) => [p.tag, { pivot: p.at, parent: i ? pieces[i - 1].tag : 'body' }]))) },
  // shadow: false leaves its shadow out, for where there's no ground a metre below it
  sculpt(S, { res = 0.009, shadow = true } = {}) {
    const part = (tag, fine = 1) => ({ tag, res: res * fine }), sun = S.sun, y = (v) => HIGH + v; S.sun = [-0.33, 0.88, 0.34];
    S.lathe([0, shadow ? -0.004 : -60, 0], 0.024, 0.14, SHADE, { ...part('root'), target: { castsShadow: false } });
    // ---- the shell: a smooth cap in front, and five ribs that run back from the top of it, each ending in a point of the back edge ----
    const RIBS = [-80, -40, 0, 40, 80], BLUE = { r: [45, 46, 46, 61, 61, 7], mod: (x, up, z, ny) => {
      const at = (Math.atan2(x, -z) * 180) / Math.PI, off = Math.min(...RIBS.map((deg) => Math.abs(at - deg)));   // darker between two ribs, lighter along the edge
      return (z < 0.02 && up < y(-0.018) && ny > -0.75 ? 0.66 : z > 0.03 && up < y(0.022) ? 0.26 : 0) - (up < y(0.1) && Math.abs(at) < 92 && off > 14 ? 0.3 : 0) - (z > 0 ? 0.16 : 0.06);
    } };
    S.join('common', S.ball([0, y(0), 0], [0.135, 0.118, 0.15], BLUE, HELD), S.box([0, y(0.202), 0], [0.3, 0.2, 0.3], BLUE, HELD), { ...part('body'), r: 0 });
    for (const deg of RIBS) {
      const a = (deg * Math.PI) / 180, over = Array.from({ length: 15 }, (_, i) => { const b = ((30 + i * 7) * Math.PI) / 180; return [Math.sin(a) * 0.116 * Math.sin(b), y(0.08 * Math.cos(b)), -Math.cos(a) * 0.134 * Math.sin(b)]; });
      S.tube(over, (t) => 0.012 + 0.032 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.9)), 0.9), 0, BLUE, part('body'));
    }
    // ---- a dark front with two small pale eyes, and a soft belly ----
    S.ball([0, y(-0.018), 0.03], [0.114, 0.074, 0.117], DARK, part('body')); S.ball([0, y(-0.06), -0.025], [0.09, 0.04, 0.095], { r: [6, 7, 8] }, part('body'));
    S.bake();   // or there would be holes behind the eyes when they shut
    for (const s of [1, -1]) S.ball([s * 0.055, y(-0.03), 0.131], [0.022, 0.025, 0.016], EYE_WHITE, { ...part('eyes', 0.6), ax: [[0.89, 0, -s * 0.45], [0, 1, 0], [s * 0.45, 0, 0.89]] });
    // ---- the ribbons, in short flat pieces that overlap ----
    links.forEach(({ pieces }) => pieces.forEach((p) => {
      const w = p.wide, d = p.dir, side = [1, 0, 0].map((v, n) => v - d[n] * d[0]), len = Math.hypot(...side), x = side.map((v) => v / len), z = [x[1] * d[2] - x[2] * d[1], x[2] * d[0] - x[0] * d[2], x[0] * d[1] - x[1] * d[0]];
      const pale = { r: [6, 8, 8, 8], b: 0.18 };   // without 7: between 7 and 8 the picture picks the warm grey, and that makes specks
      S.ball(p.at.map((v, n) => v + d[n] * p.long * 0.55), [w, p.long * 0.72, 0.014], pale, { ...part(p.tag, 0.8), ax: [x, d, z] });
    }));
    S.bake(); S.sun = sun;
  },
};
module.exports = { skrill, skrill_mound, imoba };
