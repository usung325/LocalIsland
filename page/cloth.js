// Cords and blankets, drawn out of grains. A grain of one doesn't say where it is on the island, only where on the cloth it
// is: how far along, how far across and how far off it. The shader finds that place from the points the island sends (BEND
// in shaders.js, bend.js), so a blanket hangs, folds and blows about without being drawn again.
//
//   a blanket's grain: [column, row, up]: 0 to 9 across and along (and a little past the ends for its fringe), and m up from it
//   a cord's:          [along, across, across the other way]: 0 to 15, and m from its middle
//
// What shared/details.js says about them has to be there to see. near: finer, for a close-up.

import { G, spherePoints } from './grains.js';
import { WOOL } from '../shared/catalog.js';
import { ACROSS, POINTS } from '../shared/cloth.js';
import { hash3, mulberry32, noise2 } from '../shared/rng.js';
import * as I from '../shared/island.js';

const TAU = Math.PI * 2;
const WIDE = I.KINDS.blanket.wide, LONG = I.KINDS.cord.long, T = I.KINDS.plank.thick, W = I.KINDS.plank.wide;

// cream wool with two stripes at each end, a fringe there, and a patch near one corner. [wide stripe, thin stripe, patch]
const WOOLS = { red: ['apple', 'honey', 'water'], blue: ['water', 'flame', 'apple'], pink: ['flower', 'seed', 'honey'] };
export const PATCH = [0.33, 0.27, 0.075];   // where the patch is, from the middle, and half as wide as it is (m)
export function blanket(g, seed, near, { stripes } = {}) {
  const [wide, thin, patch] = WOOLS[stripes] || WOOLS[WOOL[seed % WOOL.length]], sp = near ? 0.0048 : 0.026, n = Math.round(WIDE / sp), up = near ? 0.004 : 0.018, rand = mulberry32(seed);
  const at = (m) => (m / WIDE + 0.5) * (ACROSS - 1);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const x = (i / n - 0.5) * WIDE, z = (j / n - 0.5) * WIDE, d = WIDE / 2 - Math.abs(z), dx = Math.abs(x - PATCH[0]), dz = Math.abs(z - PATCH[1]), p = Math.max(dx, dz) - PATCH[2];
    let fam = 'mushroom', bias = 0.7 + (near ? ((i >> 1) + (j >> 1)) % 2 * 0.42 - 0.2 : 0) + (noise2(x * 5, z * 5, seed % 977) - 0.5) * 0.4, lift = up;   // over and under, every thread
    if (d > 0.1 && d < 0.19) { fam = wide; bias -= 0.05; }
    else if (d > 0.225 && d < 0.255) { fam = thin; bias += 0.1; }
    if (p < 0) { fam = patch; bias = 0.45 + (near ? ((i >> 1) % 2) * 0.35 - 0.2 : 0); lift += near ? 0.003 : 0.004; }
    if (near && Math.abs(p) < 0.004 && Math.floor((dx > dz ? z : x) / 0.013) % 2) { fam = 'bloom'; bias = 1.2; lift += 0.003; }   // big stitches
    g.add(at(x), at(z), lift, 0, 1, 0, sp * G, fam, bias);
  }
  for (const end of [-1, 1]) for (let k = 0, all = near ? 42 : 21; k <= all; k++) {   // the fringe
    const x = (k / all - 0.5) * WIDE, long = 0.045 + rand() * 0.016, lean = (rand() - 0.5) * 0.018;
    for (const off of near ? [-0.0045, 0, 0.0045] : [0]) for (let d = 0; d <= long; d += sp * 0.8) g.add(at(x + off * (1 - d / long * 0.6) + lean * (d / long)), at(end * (WIDE / 2 + d)), up, 0, 1, 0, near ? 0.0068 : 0.034, 'mushroom', 0.75 - (k % 2) * 0.35);
  }
  return g;
}

// three reeds twisted round each other, with a knot near each end and the tips loose beyond it
const TWIST = 0.085, KNOT = 0.07;   // m: how long one turn of the twist is, and how far from its ends the knots are
export function cord(g, seed, near) {
  const at = (m) => (m / LONG) * (POINTS.cord - 1), rand = mulberry32(seed), sp = near ? 0.0042 : 0.018, size = near ? 0.0066 : 0.042;
  strands(LONG - KNOT * 2, sp, near, (d, y, z, ny, nz, bias) => g.add(at(KNOT + d), y, z, 0, ny, nz, size, 'reed', bias), seed);
  for (const out of [-1, 1]) {
    const knot = out < 0 ? KNOT : LONG - KNOT;
    spherePoints(1, near ? 0.14 : 0.8, (x, y, z) => {   // it goes round and round: a groove between each turn
      const round = Math.sin(x * 9 + Math.atan2(z, y) * 1.0);
      g.add(at(knot + x * 0.021), y * 0.031, z * 0.031, x * 0.6 + (near ? round * 0.4 : 0), y, z, near ? 0.0068 : 0.046, 'reed', near ? 0.35 + round * 0.75 : 0.95);
    });
    for (let k = 0, n = near ? 9 : 4; k < n; k++) {   // every reed ends somewhere else, and points its own way
      const a = ((k + rand() * 0.6) / n) * TAU, open = 0.3 + rand() * 0.5, long = 0.035 + rand() * 0.045, light = 0.2 + rand() * 0.9, ways = near ? 6 : 1, r = near ? 0.0042 : 0;
      for (let d = 0; d <= long; d += sp * 0.75) for (let i = 0; i < ways; i++) {
        const b = (i / ways) * TAU, far = 0.007 + d * open;
        g.add(at(knot + out * (0.016 + d)), Math.cos(a) * far + Math.cos(b) * r, Math.sin(a) * far + Math.sin(b) * r, 0, near ? Math.cos(b) : Math.cos(a), near ? Math.sin(b) : Math.sin(a), near ? 0.0062 : 0.03, 'reed', light - (d / long) * 0.3);
      }
    }
  }
  return g;
}

// the twist itself, along `long` metres: put(how far along, y, z: from its middle, which way it faces there, how light)
function strands(long, sp, near, put, seed = 0) {
  if (!near) { for (let d = 0; d <= long; d += sp) put(d, 0, 0, 1, 0, 0.55 + 0.75 * Math.sin((d / TWIST) * TAU * 1.5)); return; }
  const r = 0.0095, out = 0.0098, n = 9;
  for (let d = 0; d <= long; d += sp * 0.85) for (let k = 0; k < 3; k++) {
    const a = TAU * (d / TWIST + k / 3), cy = Math.cos(a) * out, cz = Math.sin(a) * out;
    for (let i = 0; i < n; i++) {
      const b = a + ((i + (Math.round(d / sp) % 2) * 0.5) / n - 0.5) * TAU * 0.86, ny = Math.cos(b), nz = Math.sin(b);   // only its outside
      put(d, cy + ny * r, cz + nz * r, ny, nz, 0.45 + (hash3(k, i, Math.floor(d / 0.05), seed) - 0.5) * 0.9 - (Math.abs(i / (n - 1) - 0.5) > 0.4 ? 0.7 : 0));
    }
  }
}

// ---- a cord tied round two planks: once each way round, crossing over the place where they meet. It's drawn in the frame
// of the first plank (joins.js): pa and pb: that place in each one's own frame, q: from the first one's to the second's ----
const turnBack = ([x, y, z, w], [a, b, c]) => {
  const tx = 2 * (-y * c + z * b), ty = 2 * (-z * a + x * c), tz = 2 * (-x * b + y * a);
  return [a + w * tx - y * tz + z * ty, b + w * ty - z * tx + x * tz, c + w * tz - x * ty + y * tx];
};
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };

export function tied(g, { pa, pb, q, long = [1, 1] }, seed, near) {
  const corners = (l) => [1, -1].flatMap((x) => [1, -1].flatMap((y) => [1, -1].map((z) => [(x * l) / 2, (y * T) / 2, (z * W) / 2])));
  const boxes = [corners(long[0]).map((p) => p.map((v, k) => v - pa[k])), corners(long[1]).map((p) => turnBack(q, p.map((v, k) => v - pb[k])))];   // both planks, seen from where they meet
  const flat = (v) => norm([v[0], 0, v[2]]), a = [0, 0, 1], b0 = flat(turnBack(q, [0, 0, 1])), b = b0[2] < 0 ? b0.map((v) => -v) : b0, across = Math.abs(a[0] * b[2] - a[2] * b[0]);
  const ways = across > 0.4 ? [[flat([a[0] + b[0], 0, a[2] + b[2]]), 0], [flat([a[0] - b[0], 0, a[2] - b[2]]), 0]]   // corner to corner, and then the other corners
    : [[flat([a[0] + b[0], 0, a[2] + b[2]]), 0.05], [flat([a[0] + b[0], 0, a[2] + b[2]]), -0.05]];                    // or twice round, side by side
  let top = -Infinity;
  for (const box of boxes) for (const p of box) top = Math.max(top, p[1]);
  const thick = near ? 0.012 : 0.014, sp = near ? 0.0042 : 0.018;
  for (const [d, off] of ways) {
    const m = [d[2], 0, -d[0]];   // square to the way it goes round
    const loop = hull(boxes.flatMap((box) => cut(box, m, off)).map((p) => [p[0] * d[0] + p[2] * d[2], p[1]]));
    if (loop.length < 3) continue;
    for (let i = 0; i < loop.length; i++) {
      const [u, h] = loop[i], [u2, h2] = loop[(i + 1) % loop.length], l = Math.hypot(u2 - u, h2 - h), ou = (h2 - h) / (l || 1), oh = -(u2 - u) / (l || 1);   // out of the loop
      const put = (s, y, z, ny, nz, bias) => {
        const k = (s - thick * 0.7) / l, uu = u + (u2 - u) * k + ou * (thick + y), hh = h + (h2 - h) * k + oh * (thick + y), side = off + z;   // (a little past both corners)
        g.add(pa[0] + d[0] * uu + m[0] * side, pa[1] + hh, pa[2] + d[2] * uu + m[2] * side, d[0] * ou * ny + m[0] * nz, oh * ny, d[2] * ou * ny + m[2] * nz, near ? 0.0066 : 0.044, 'reed', bias);
      };
      strands(l + thick * 1.4, sp, near, put, seed + i);
    }
  }
  // the knot on top, and its two ends
  const rand = mulberry32(seed), k = near ? 0.0042 : 0.02;
  spherePoints(0.026, k, (x, y, z) => g.add(pa[0] + x * 0.03, pa[1] + top + 0.022 + y * 0.022, pa[2] + z * 0.03, x, y, z, near ? 0.0066 : 0.036, 'reed', 0.2 + Math.sin((x + y * 2 + z) * 7) * 0.5));
  for (const [ex, ez] of [[0.075, 0.03], [-0.05, 0.065]]) {
    const l = Math.hypot(ex, ez);
    strands(l, near ? sp : 0.016, near, (s, y, z, ny, nz, bias) => { const f = s / l; g.add(pa[0] + ex * f - (ez / l) * z, pa[1] + top + 0.02 + y + 0.018 * Math.sin(f * Math.PI) - f * 0.008, pa[2] + ez * f + (ex / l) * z, (-ez / l) * nz, ny, (ex / l) * nz, near ? 0.0066 : 0.036, 'reed', bias + (rand() - 0.5) * 0.2); }, seed);
  }
  return g;
}

// where a flat cut goes through a box: the points where it crosses its edges. p · m = off
function cut(box, m, off) {
  const out = [], side = box.map((p) => p[0] * m[0] + p[1] * m[1] + p[2] * m[2] - off);
  for (let i = 0; i < 8; i++) for (const bit of [1, 2, 4]) {
    const j = i ^ bit;
    if (j < i || side[i] * side[j] > 0 || side[i] === side[j]) continue;
    const k = side[i] / (side[i] - side[j]);
    out.push(box[i].map((v, n) => v + (box[j][n] - v) * k));
  }
  return out;
}

// a string pulled tight around points on paper: the outermost ones, in order
function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => { const out = []; for (const q of list) { while (out.length > 1 && turn(out[out.length - 2], out[out.length - 1], q) <= 1e-9) out.pop(); out.push(q); } out.pop(); return out; };
  return p.length < 3 ? [] : [...half(p), ...half(p.reverse())];
}
