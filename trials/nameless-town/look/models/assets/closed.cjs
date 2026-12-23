// What closes a way until it's opened: a gate, a heap of rubble, and a slab over a passage. Their places and their sizes are the small
// model's (blocks() in layout.cjs), at their real size here. What they look like is Claude's: the same old shell and stone as the town.
// The slab breaks (page/slab.mjs). The others don't open yet. Metres, Y up. The way goes through them along z.
const { RAMP, LIT } = require('../palette.cjs'), { plate } = require('../plate.cjs');
const TAU = Math.PI * 2, chance = (i, j = 0) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
const SHEET = 'env-world-layout-spec.md', STONE = { r: RAMP.stone.slice(0, 4), g: LIT }, OLD = { r: RAMP.shell, g: LIT };

// three posts wound like the tips of the houses, two beams across them, and bars in between, too close together for anybody to get through
function gate(S, { res = 0.06 } = {}) {
  const turns = (x, from) => (px, y, pz) => { const v = (y - from) * 2.1 + Math.atan2(px - x, pz) / TAU, part = v - Math.floor(v); return part < 0.16 ? -0.34 : (chance(Math.floor(v), x) - 0.5) * 0.14; };
  for (const [i, x] of [-2.8, 0, 2.8].entries()) {
    S.lathe([x, -0.2, 0], 5.6, (t) => { const v = t * 5.6 * 2.1, part = v - Math.floor(v); return (t < 0.72 ? 0.6 - 0.16 * t : 0.485 * Math.pow(Math.max(0, 1 - (t - 0.72) / 0.28), 0.7) + 0.03) + 0.05 * (1 - part) * (t < 0.9 ? 1 : 0); }, { ...OLD, mod: turns(x, i) }, { res });
    S.ball([x, 0.06, 0], [0.86, 0.26, 0.8], STONE, { res, bump: [0.07, 5] });
  }
  for (const y of [1.6, 4.2]) S.tube(Array.from({ length: 12 }, (_, i) => { const t = i / 11; return [-3.3 + 6.6 * t, y - Math.sin(t * Math.PI) * 0.1, 0.12]; }), 0.27, 0.27, { ...OLD, mod: (x) => (Math.abs(((x * 2.4) % 1) + (x < 0 ? 1 : 0) - 0.5) < 0.1 ? -0.3 : 0) }, { res });
  S.bake();
  for (const side of [-1.4, 1.4]) for (let i = 0; i < 5; i++) { const x = side - 0.78 + i * 0.39, high = 4.85 + 0.25 * chance(i, side); S.tube([[x, -0.1, -0.1], [x + 0.02, high * 0.5, -0.12], [x, high, -0.08]], 0.075, 0.03, STONE, { res: Math.min(res, 0.14) }); }
}
// what came down there: six big stones, as in the small model, and smaller ones around them
const HEAP = [[0, -2.4, 0.8, 1.7], [0.6, 0, 1.2, 2.1], [-0.3, 2.3, 0.7, 1.6], [1.8, 1.2, 0.5, 1.2], [-1.7, -0.8, 0.5, 1.2], [0.2, -0.8, 2.7, 1.2]];   // along the way, across it, how high, how big
function rubble(S, { res = 0.085 } = {}) {
  HEAP.forEach(([u, v, h, r], i) => {   // each is a block with its corners knocked off, lying some way or other
    const a = i * 2.3 + 0.4, b = 0.3 + chance(i, 1) * 0.5, c = Math.cos(a), s = Math.sin(a), d = Math.cos(b), e = Math.sin(b);
    S.ball([v, h, u], [r, r * 0.8, r * 0.9], { r: RAMP.stone.slice(0, 4), g: LIT, mod: (x, y, z) => (Math.sin((y * d + x * e) * 3.4 + i) > 0.8 ? -0.24 : 0) + (chance(Math.round(x * 2.2), Math.round(z * 2.2 + y * 2)) - 0.5) * 0.16 }, { res, bump: [r * 0.16, 2.2 / r], ax: [[c, e * s, d * s], [0, d, -e], [-s, e * c, d * c]] });
  });
  S.bake();
  for (let i = 0; i < 16; i++) { const a = i * 2.4, far = 2.2 + chance(i, 2) * 1.5, r = 0.16 + chance(i, 3) * 0.3; S.ball([Math.cos(a) * far * 1.25, r * 0.4, Math.sin(a) * far * 0.85], [r, r * 0.7, r * 0.85], i % 3 ? STONE : { r: RAMP.shell.slice(1), g: LIT }, { res: res * 0.8, bump: [r * 0.16, 6] }); }
}
// a thick, square slab with worn corners. A line runs around on it, and there's a crack. MID: how high its middle is
const MID = 0.28;
const carved = (() => { const cut = (x, z) => { const m = Math.max(Math.abs(x), Math.abs(z)), n = Math.min(Math.abs(x), Math.abs(z)); return (m > 2.05 && m < 2.25) || (m < 1.25 && m > 1.08) || (n < 0.09 && m > 1.25 && m < 2.05); }, crack = (x, z) => Math.abs(x * 0.7 + z + Math.sin(x * 3.1) * 0.22 + 0.9) < 0.05 && x > -0.4; return (x, y, z, ny) => (ny < 0.7 ? -0.1 : cut(x, z) ? -0.42 : crack(x, z) ? -0.6 : (chance(Math.round(x * 1.3), Math.round(z * 1.3)) - 0.5) * 0.14); })();
function slab(S, { res = 0.085 } = {}) {
  S.box([0, MID, 0], [2.9, 0.6, 2.9], { r: RAMP.stone.slice(1), g: LIT, mod: carved }, { res, rd: 0.22, bump: [0.05, 1.6] });
  S.bake(); crumbs(S, res);
}
const crumbs = (S, res) => { for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2, r = 0.14 + chance(i, 5) * 0.2, k = 3.05 + chance(i, 6) * 0.3, x = Math.cos(a), z = Math.sin(a), m = Math.max(Math.abs(x), Math.abs(z)); S.ball([(x / m) * k, r * 0.35, (z / m) * k], [r, r * 0.65, r * 0.85], STONE, { res: res * 0.8, bump: [r * 0.14, 6] }); } };
// the same slab in pieces, seen from above: corners as [x, z], all the way around. The first six break out, down into the hole, along the
// crack first of all. The other four are its two ends, which stay where they are and leave the way open from the north and the south
const A = [-1.9, -2.9], B = [-0.2, -2.9], C = [2.05, -2.9], D = [1.9, -2.2], E = [1.8, 0.3], F = [2.1, 2.9], G = [-0.4, 2.9], H = [-2.3, 2.9], I = [-2.0, 1.1], J = [-1.75, -0.8], P = [-0.4, -0.5], Q = [0.3, 1.0];
const BREAKS = [[A, B, P, J], [B, C, D, P], [P, D, E, Q], [J, P, Q, I], [I, Q, G, H], [Q, E, F, G]], STAYS = [[[-2.9, -2.9], A, J, [-2.9, -0.8]], [[-2.9, -0.8], J, I, H, [-2.9, 2.9]], [C, [2.9, -2.9], [2.9, 0.3], E, D], [E, [2.9, 0.3], [2.9, 2.9], F]];
const middle = (poly) => [0, 1].map((a) => poly.reduce((sum, p) => sum + p[a], 0) / poly.length);
// one of them, with its middle at 0, or where it lies
function shard(S, poly, { res = 0.085, lies = false } = {}) {
  const [x0, z0] = middle(poly), at = lies ? [x0, MID, z0] : [0, 0, 0], sides = poly.map(([a, b], i) => { const [c, d] = poly[(i + 1) % poly.length], l = Math.hypot(c - a, d - b); return [(d - b) / l, (a - c) / l, ((a - x0) * (d - b) - (b - z0) * (c - a)) / l]; }), far = Math.max(...poly.map(([a, b]) => Math.hypot(a - x0, b - z0)));
  plate(S, at, [far, 0.6, far], (x, z) => Math.max(...sides.map(([a, b, d]) => a * x + b * z - d)) + (chance(Math.round((x + x0) * 5), Math.round((z + z0) * 5)) - 0.5) * 0.03, { r: RAMP.stone.slice(1), g: LIT, mod: (x, y, z, ny) => carved(x - at[0] + x0, y, z - at[2] + z0, ny) + (ny < 0.7 ? (chance(Math.round(x * 6), Math.round(y * 5 + z * 6)) - 0.5) * 0.2 : 0) }, { res, edge: 0.06 });
}
function broken(S, { res = 0.085 } = {}) {
  STAYS.forEach((poly) => shard(S, poly, { res, lies: true })); S.bake(); crumbs(S, res);
  for (let i = 0; i < 16; i++) { const side = i % 2 ? 1 : -1, r = 0.07 + chance(i, 7) * 0.06, x = (chance(i, 8) - 0.5) * 3, z = side * (1.4 + chance(i, 9) * 1.5); S.ball([x, r * 0.3, z], [r, r * 0.6, r * 0.8], STONE, { res: res * 0.6 }); }   // low enough to walk over
}
const pieces = Object.fromEntries(BREAKS.map((poly, i) => [`closed_shard_${i}`, { name: `A piece of the slab, ${i + 1} of ${BREAKS.length}`, sheet: SHEET, ground: 'earth', MIDDLE: [middle(poly)[0], MID, middle(poly)[1]], sculpt: (S, o) => shard(S, poly, o) }]));
module.exports = {
  ...pieces,
  closed_slab_open: { name: 'The slab, broken', sheet: SHEET, ground: 'earth', beside: [0, 0, 2.2], sculpt: broken },
  closed_gate: { name: 'The gate', sheet: SHEET, ground: 'earth', beside: [1.4, 0, 1.4], sculpt: gate },
  closed_rubble: { name: 'The rubble', sheet: SHEET, ground: 'earth', beside: [0, 0, 4.2], sculpt: rubble },
  closed_slab: { name: 'The slab over the passage', sheet: SHEET, ground: 'earth', beside: [0, 0, 3.8], sculpt: slab },
};
