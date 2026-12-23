// What stands in the town for now (CAST.md), after the words of the brief: big round shells with ridges and a pointed, spiralling
// top, small dark doorways, one of them lived in and lit, one broken. Our own shapes, sculpted with Ink Studio. Metres, Y up.
// Each stands on 0, 0, 0 with its front to +z. She is 1.0 m tall, and a doorway is 1.85 m high.
const PALETTE = [
  0x08080c,                                           // 0 the darkest there is
  0x1b2031, 0x2f364c, 0x49526d, 0x6b7795, 0x9ba8c0,   // 1-5 shell, and rock
  0x18202c, 0x263341, 0x3b4b5c, 0x586d7e,             // 6-9 open ground
  0x1a2b2b, 0x2d483f, 0x55785a, 0x90b07e,             // 10-13 grass
  0xa3985a, 0xd8c981,                                 // 14-15 golden grass
  0x1d1613, 0x4a382c, 0x7d6249,                       // 16-18 wood and earth
  0x5c3420, 0xa8622c, 0xe39a3f, 0xffd98a,             // 19-22 lamplight on things, and the lamp itself
  0x3a3730, 0x6b5a3a, 0xb08d50,                       // 23-25 lamplight on the ground
  0x2e1f38, 0x4d335b, 0x77548b,                       // 26-28 cloth
  0x0b1622, 0x11283a, 0x1d4256, 0x8fd0d8,             // 29-32 water
  0xe8e6da,                                           // 33 a flower
  0x121725, 0x1f283b, 0x34405a,                       // 34-36 cloud
  0x3a211c, 0x6b3f33, 0x9c6450, 0xc8957c,             // 37-40 clay
];
const WARM = [19, 20, 21], DARK = { r: [0, 1] }, ROOM = { r: [0, 1, 2], g: WARM }, IRON = { r: [16, 17, 18], g: WARM }, CLOTH = { r: [26, 27, 28], g: WARM }, LAMP = { r: [21, 22], em: true };
const WATER = { r: [29, 30, 31] }, LEAF = { r: [6, 10, 11] }, EARTH = { r: [16, 17], g: WARM }, SPROUT = { r: [11, 12, 13] }, CLAY = { r: [37, 38, 39, 40] }, PALE = { r: [2, 3, 4, 5], g: WARM };
const noise = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
// fine lines the way a shell grows, with paler and darker years in it
const grown = (x, y, z) => { const a = Math.atan2(x, z), line = Math.sin(a * 26 + y * 2.6), year = noise(Math.floor(y * 2.1 + a * 0.9), 3); return line * 0.075 + (year - 0.5) * 0.2; };
const SHELL = { r: [1, 2, 3, 4, 5], g: WARM, mod: grown };
const STONE = { r: [1, 2, 3, 4, 5], g: WARM, mod(x, y, z) { const up = y / 0.36, row = Math.floor(up), along = (x + z) / 0.7 + (row & 1) * 0.5, n = Math.floor(along); return up - row < 0.13 || along - n < 0.07 ? -0.2 : (noise(n, row) - 0.5) * 0.2; } };
const lamp = (S, p, r, s, more) => S.lights.push({ p, r, s, sh: true, ...more });

// a shell to live in: a low dome, and a whorl that winds up from its shoulder to a point, each turn smaller than the last.
// lived: somebody lives there. broken: nobody has for a long time. tall and turns: no two of them are quite the same
function shell(S, { res = 0.085, tall = 1, turns = 3.5, lived = false, broken = false, start = 0.6 } = {}) {
  const o = { res }, gone = { neg: true, res }, C = 4.25 * tall, TOP = 2.7 + C, Q = 0.6;
  S.lathe([0, -0.35, 0], 3.5, (t) => 3.1 * Math.sqrt(1 - Math.pow(t * 0.86, 2.6)), SHELL, o);
  const at = (turn) => { const s = Math.pow(Q, turn), a = start + turn * Math.PI * 2; return [Math.sin(a) * 1.45 * s, TOP - C * s, Math.cos(a) * 1.45 * s]; };
  for (let i = 0; i < turns * 6; i++) S.tube([0, 0.25, 0.5, 0.75, 1].map((k) => at((i + k) / 6)), 1.25 * Math.pow(Q, i / 6), 1.25 * Math.pow(Q, (i + 1) / 6), SHELL, { res: res * (i < 9 ? 0.55 : 0.75) });   // finer, because the outside of a bend is longer
  S.lathe([0, TOP - C * Math.pow(Q, turns) - 0.25, 0], 1.75, (t) => 0.4 * Math.pow(1 - t, 0.8) + 0.02, SHELL, o);
  // the doorway, small and dark, with a ridge around it, and a window further up
  const arch = [[-0.62, 0, 2.98], [-0.64, 1.3, 2.93], [-0.45, 1.75, 2.83], [0, 1.98, 2.76], [0.45, 1.75, 2.83], [0.64, 1.3, 2.93], [0.62, 0, 2.98]];
  S.tube(arch, 0.12, 0.12, PALE, { res: res * 0.8 });
  S.box([0, 0.55, 2.6], [0.52, 0.8, 1.15], ROOM, gone); S.tube([[0, 1.33, 1.5], [0, 1.33, 3.7]], 0.52, 0.52, ROOM, gone);
  S.ball([0, 1.15, 0.1], [2.5, 1.85, 2.5], ROOM, gone);
  const turn = ((((-0.5 - start) / (Math.PI * 2)) % 1) + 1) % 1, c0 = at(turn), far = 1 + (1.25 / 1.45) * 0.97, w = [c0[0] * far, c0[1] + 0.12, c0[2] * far];   // the window: on the first whorl, to the left of the door
  S.ball(w, [0.23, 0.34, 0.23], ROOM, gone);
  if (broken) {
    S.lathe([0, 1, 0], 5.2, (t) => 2.25 * (1 - t) + 0.12, ROOM, gone);
    S.ball([2.3, 5.4, 1.5], [3.0, 3.1, 2.9], ROOM, gone); S.ball([-0.6, 7.4, -0.4], [2.6, 2.5, 2.6], ROOM, gone); S.ball([2.9, 2.2, 1.9], [1.5, 1.6, 1.4], ROOM, gone);
  }
  if (lived) lamp(S, [0.1, 1.95, 0.35], 5.2, 1.9);
  S.bake();
  S.lathe([0, -0.02, 0], 0.08, 2.55, lived ? IRON : ROOM, { res: res * 1.2 });
  if (lived) {   // her home: a lamp, a bed, a shelf with what she keeps, and the light behind the window
    S.ball([0.1, 2.05, 0.35], [0.14, 0.19, 0.14], LAMP, { res: 0.05 }); S.tube([[0.1, 2.2, 0.35], [0.1, 2.95, 0.35]], 0.02, 0.02, IRON, { res: 0.05 });
    S.box([1.05, 0.34, -0.7], [0.5, 0.18, 0.85], IRON, { res: 0.06 }); S.box([1.05, 0.56, -0.62], [0.46, 0.08, 0.76], CLOTH, { res: 0.06 }); S.ball([1.05, 0.7, -1.3], [0.34, 0.12, 0.17], PALE, { res: 0.05 });
    S.box([-0.75, 1.25, -1.75], [0.62, 0.04, 0.17], IRON, { res: 0.05 });
    for (const [x, tall_, m] of [[-1.15, 0.13, PALE], [-0.85, 0.09, CLOTH], [-0.55, 0.16, PALE], [-0.3, 0.08, IRON]]) S.ball([x, 1.29 + tall_, -1.75], [0.08, tall_, 0.08], m, { res: 0.04 });
    S.ball([w[0] * 0.95, w[1], w[2] * 0.95], [0.19, 0.28, 0.19], LAMP, { res: 0.05 });
  }
  if (broken) {   // a piece of the roof leans on what's left, shards lie about, and something small in there still glows
    const c = Math.cos(0.9), s = Math.sin(0.9);
    S.box([3.1, 1.25, 1.1], [1.75, 0.13, 1.15], SHELL, { res, ax: [[c, -s, 0], [s, c, 0], [0, 0, 1]] });
    for (const [x, z, r] of [[2.4, 3.0, 0.42], [3.6, 2.6, 0.26], [1.3, 3.7, 0.22], [4.1, 0.2, 0.34], [0.4, 0.8, 0.4], [-0.7, 0.2, 0.28], [3.0, 3.9, 0.17], [1.2, -0.3, 0.3]]) S.ball([x, r * 0.45, z], [r, r * 0.62, r * 0.85], PALE, { res: Math.max(0.05, res * 0.8) });
    S.ball([-0.3, 0.62, 1.0], [0.07, 0.1, 0.07], { r: [32, 33], em: true }, { res: 0.04 }); lamp(S, [-0.3, 0.75, 1.0], 2.6, 1.3, { c: [31, 32] });
  }
}

const SPOUT = [0, 0.98, 0.62], PUDDLE = [0, 0.03, 0.95];
// an old wall with an arched hollow in it. Water comes out of a stone lip and drips into a puddle
function spring(S, { res = 0.05 } = {}) {
  const o = { res };
  for (const [x, y, w, h, d] of [[-0.95, 0.6, 0.55, 0.75, 0.3], [0.95, 0.52, 0.55, 0.67, 0.3], [0, 1.62, 0.95, 0.3, 0.32], [-0.62, 1.98, 0.36, 0.12, 0.28], [0, 0.7, 0.42, 0.85, 0.1]]) S.box([x, y, d === 0.1 ? -0.18 : 0], [w, h, d], STONE, o);
  S.tube([[-0.42, 0.75, 0.22], [-0.36, 1.12, 0.24], [0, 1.36, 0.25], [0.36, 1.12, 0.24], [0.42, 0.75, 0.22]], 0.09, 0.09, PALE, o);
  S.box([0, 0.94, 0.3], [0.13, 0.05, 0.34], PALE, { res: 0.035 }); S.ball([0, 1.0, 0.1], [0.1, 0.05, 0.16], { r: [31, 32] }, { res: 0.03 });
  S.lathe([PUDDLE[0], 0, PUDDLE[2]], 0.035, 0.86, { r: [30, 31], mod: (x, y, z) => (noise(Math.floor(x * 7 + z * 3), Math.floor(z * 9)) - 0.6) * 0.5 }, { res: 0.05 });
  for (let i = 0; i < 13; i++) { const a = (i / 13) * Math.PI * 2, r = 0.94 + noise(i, 1) * 0.13; if (Math.cos(a) < -0.75) continue; S.ball([Math.sin(a) * r, 0.03, PUDDLE[2] + Math.cos(a) * r], [0.13 + noise(i, 2) * 0.09, 0.08 + noise(i, 3) * 0.05, 0.12], PALE, { res: 0.045 }); }
}
// a small ring of stones with a fire in it
function fire(S, { res = 0.045 } = {}) {
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; S.ball([Math.sin(a) * 0.38, 0.06, Math.cos(a) * 0.38], [0.11, 0.09 + noise(i, 4) * 0.04, 0.1], PALE, { res }); }
  for (const a of [0.3, 1.5, 2.6]) S.tube([[Math.sin(a) * 0.3, 0.05, Math.cos(a) * 0.3], [-Math.sin(a) * 0.24, 0.17, -Math.cos(a) * 0.24]], 0.04, 0.035, IRON, { res });
  lamp(S, [0, 0.3, 0], 1.2, 1.4); S.bake();
  for (const [x, z, h] of [[0, 0, 0.42], [0.1, 0.05, 0.27], [-0.08, 0.07, 0.3], [0.02, -0.1, 0.24]]) S.lathe([x, 0.08, z], h, (t) => 0.085 * Math.sin(Math.min(1, t * 1.25 + 0.2) * Math.PI) + 0.008, { ...LAMP, fl: { k: 9, ph: x * 30, sp: 7, rg: 0.05 } }, { res: 0.04 });
}
// a few short rows of green
function garden(S, { res = 0.05 } = {}) {
  S.box([0, 0.03, 0], [1.05, 0.06, 0.7], EARTH, { res: 0.08 });
  for (let i = 0; i < 18; i++) { const x = -0.85 + (i % 6) * 0.34, z = -0.45 + Math.floor(i / 6) * 0.45, h = 0.12 + noise(i, 5) * 0.12; for (const a of [0, 2.1, 4.2]) S.tube([[x, 0.07, z], [x + Math.sin(a + i) * 0.09, 0.07 + h, z + Math.cos(a + i) * 0.09]], 0.022, 0.008, SPROUT, { res }); }
}
const seat = (S, { res = 0.05 } = {}) => { S.ball([0, 0.13, 0], [0.42, 0.2, 0.32], PALE, { res }); };
// a bench with curled feet
function bench(S, { res = 0.045 } = {}) {
  S.box([0, 0.42, 0], [0.62, 0.045, 0.2], IRON, { res }); S.tube([[-0.62, 0.95, -0.2], [0, 1.08, -0.24], [0.62, 0.95, -0.2]], 0.04, 0.04, IRON, { res });
  for (const s of [1, -1]) { S.tube([[s * 0.52, 0.4, 0], [s * 0.6, 0.2, 0.05], [s * 0.5, 0.03, 0.12], [s * 0.4, 0.08, 0.1]], 0.04, 0.025, IRON, { res }); S.tube([[s * 0.58, 0.42, -0.18], [s * 0.62, 0.95, -0.2]], 0.035, 0.03, IRON, { res }); }
}
// vines with thorns, curling out of the wall
function thorns(S, { res = 0.05 } = {}) {
  for (let v = 0; v < 4; v++) {
    const pts = []; for (let i = 0; i <= 9; i++) { const t = i / 9, a = v * 1.7 + t * 3.4; pts.push([(v - 1.5) * 0.5 + Math.sin(a) * 0.45 * t, 0.05 + t * (1.5 + noise(v, 6) * 1.1), Math.cos(a) * 0.4 * t - 0.2]); }
    S.tube(pts, 0.075, 0.022, { r: [6, 7, 8] }, { res });
    for (let i = 1; i < 9; i++) { const [x, y, z] = pts[i], a = i * 2.3 + v; S.tube([[x, y, z], [x + Math.sin(a) * 0.17, y + 0.07, z + Math.cos(a) * 0.17]], 0.03, 0.004, { r: [7, 8, 9] }, { res: res * 0.8 }); }
  }
}
// a few dark leaves that stand up out of the ground
function leaves(S, { res = 0.055 } = {}) {
  for (let i = 0; i < 5; i++) { const a = i * 1.35 + 0.4, h = 0.6 + noise(i, 7) * 0.75, b = 0.13 + noise(i, 8) * 0.2; S.tube([0, 0.3, 0.6, 0.85, 1].map((t) => [Math.sin(a) * (0.08 + b * t * t), h * t - 0.05, Math.cos(a) * (0.08 + b * t * t)]), 0.05, 0.085, LEAF, { res }); S.ball([Math.sin(a) * (0.08 + b), h - 0.03, Math.cos(a) * (0.08 + b)], [0.085, 0.11, 0.085], LEAF, { res }); }
}
// a bank of cloud, far below. n: which one
const cloud = (n) => (S, { res = 1.1 } = {}) => { for (let i = 0; i < 11; i++) { const x = (i - 5) * 2.7 + noise(i, n) * 3, r = 2.4 + noise(i, n + 9) * 2.9 * (1 - Math.abs(i - 5) / 8); S.ball([x, r * 0.3, (noise(i, n + 3) - 0.5) * 7], [r * 1.35, r * 0.72, r], { r: [34, 35, 36], still: true }, { res }); } };

// ---- small things for the page to move, change, break and take away while it runs ----
const held = { hold: true, r: 0.03, reach: 0.03 }, grain = { r: [16, 17, 18], mod: (x, y, z) => Math.sin(z * 90 + Math.sin(x * 7) * 2) * 0.16 };
// a lump of clay. dents: where a finger went in, [[x, y, z, size], ...]
function clay(S, { res = 0.035, dents = [] } = {}) {
  let lump = S.ball([0, 0.2, 0], [0.36, 0.22, 0.3], CLAY, dents.length ? held : { res });
  dents.forEach(([x, y, z, size], i) => { lump = S.join('cut', lump, S.ball([x, y, z], size, CLAY, held), i === dents.length - 1 ? { res, r: 0.03 } : held); });
}
// a plank along x, or a piece of one: from and to say which. A broken end is ragged
function plank(S, { res = 0.03, from = -0.8, to = 0.8 } = {}) {
  S.box([(from + to) / 2, 0.03, 0], [(to - from) / 2, 0.03, 0.13], grain, { res });
  const end = from > -0.8 ? [from, -1] : to < 0.8 ? [to, 1] : null;
  if (end) for (const [z, long] of [[-0.09, 0.07], [-0.03, 0.13], [0.04, 0.05], [0.1, 0.1]]) S.box([end[0] + (end[1] * long) / 2, 0.03, z], [long / 2, 0.024, 0.026], grain, { res });
}
function crate(S, { res = 0.035 } = {}) {
  S.box([0, 0.2, 0], [0.18, 0.18, 0.18], grain, { res });
  for (const y of [0.03, 0.37]) for (const s of [1, -1]) { S.box([0, y, s * 0.18], [0.2, 0.03, 0.025], { r: [17, 18] }, { res }); S.box([s * 0.18, y, 0], [0.025, 0.03, 0.2], { r: [17, 18] }, { res }); }
}
const stone = (S, { res = 0.035 } = {}) => S.ball([0, 0.13, 0], [0.17, 0.13, 0.15], PALE, { res });
const drop = (S) => S.ball([0, 0, 0], [0.022, 0.035, 0.022], { r: [32], em: true }, { res: 0.02 });
const ring = (S) => S.tube(Array.from({ length: 25 }, (_, i) => [Math.cos((i / 24) * Math.PI * 2) * 0.4, 0, Math.sin((i / 24) * Math.PI * 2) * 0.4]), 0.006, 0.006, { r: [32], em: true }, { res: 0.014 });

module.exports = { slot: 'town', PALETTE, WARM, SPOUT, PUDDLE, models: {
  house_a: (S, o) => shell(S, { ...o }), house_b: (S, o) => shell(S, { tall: 0.74, turns: 3.2, start: 2.4, ...o }), house_c: (S, o) => shell(S, { tall: 1.22, turns: 3.8, start: 4.0, ...o }), house_d: (S, o) => shell(S, { tall: 0.9, start: 5.2, ...o }), house_e: (S, o) => shell(S, { tall: 1.08, turns: 3.6, start: 1.4, ...o }),
  home: (S, o) => shell(S, { lived: true, start: 0.2, ...o }), broken: (S, o) => shell(S, { broken: true, start: 3.4, ...o }),
  spring, fire, garden, seat, bench, thorns, leaves, cloud_a: cloud(1), cloud_b: cloud(2), cloud_c: cloud(5), clay, plank, crate, stone, drop, ring } };
