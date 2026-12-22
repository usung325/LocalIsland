// Clay, for both sides: the island shapes it and wraps it for the physics, and the page draws the very same points.
//
// A piece of clay is rings of points, like something on a potter's wheel: they start in the middle of its underside, go
// out and up its side, over the top, and in to the middle again. In a bowl the last rings go down inside. Every push,
// press and landing moves the points, so no two pieces are the same, and a dent stays where it was made.
//
//   props.pts:  the points, in whole mm from the middle of the piece: the underside's middle, RINGS rings of props.segs
//               points each, and the middle of the top (or of a bowl's floor). x, y, z, x, y, z...
//   props.open: it's a broken-off slice: the rings stop at both ends instead of going all the way round
//   props.form: what it looks like now, in a word (see formOf). Its name goes by it
//   props.wet:  2 soft and sticky, 1 firm, 0 dry and hard

import { clamp, mulberry32, noise3 } from './rng.js';

const TAU = Math.PI * 2;
export const RINGS = 9, SEGS = 14;
export const LUMP = 0.11;                                  // m: a lump as it's dug up is this far from its middle to its side
const VOLUME = (4 / 3) * Math.PI * LUMP ** 3;              // and there's always this much clay in it
export const FORMS = ['ball', 'bowl', 'flat', 'tall'];     // what Hornet can make of one

const at = (segs, ring, seg) => 1 + (ring - 1) * segs + seg;   // the number of a point. ring: 1 to RINGS
const last = (segs) => RINGS * segs + 1;

// the side of each form, from the middle of its underside to the middle of its top: [how far out, how high], in m
const PROFILES = {
  ball: Array.from({ length: RINGS + 2 }, (_, i) => { const a = (i / (RINGS + 1) - 0.5) * Math.PI; return [Math.cos(a), Math.sin(a)]; }),
  flat: Array.from({ length: RINGS + 2 }, (_, i) => { const a = (i / (RINGS + 1) - 0.5) * Math.PI; return [1.7 * Math.cos(a) ** 0.45, 0.36 * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.7]; }),
  tall: [[0, 0], [0.45, 0], [0.72, 0.06], [0.76, 0.5], [0.68, 1.05], [0.56, 1.6], [0.47, 2.05], [0.42, 2.4], [0.34, 2.62], [0.18, 2.74], [0, 2.78]],
  bowl: [[0, 0], [0.8, 0], [1.12, 0.05], [1.42, 0.45], [1.58, 0.95], [1.61, 1.27], [1.33, 1.24], [1.13, 0.72], [0.8, 0.34], [0.4, 0.29], [0, 0.28]],
};

const turned = (profile) => {   // how much clay a side like this holds, all the way round
  let v = 0;
  for (let i = 0; i + 1 < profile.length; i++) { const [r, y] = profile[i], [r2, y2] = profile[i + 1]; v += ((Math.PI * (y2 - y)) / 3) * (r * r + r * r2 + r2 * r2); }
  return Math.abs(v);
};

// the points of a form, made by hand: a little uneven, never the same twice. seed: any number. Returns metres, middle at 0
export function shaped(form, seed = 1, uneven = 1) {
  const profile = PROFILES[form], k = Math.cbrt(VOLUME / turned(profile)), out = [0, profile[0][1] * k, 0];
  for (let ring = 1; ring <= RINGS; ring++) for (let s = 0; s < SEGS; s++) {
    const a = (s / SEGS) * TAU, [r, y] = profile[ring], n = 1 + (noise3(Math.cos(a) * 1.3 + 4, y * 1.4, Math.sin(a) * 1.3, seed % 9973) - 0.5) * 0.22 * uneven;
    out.push(Math.cos(a) * r * k * n, y * k * (1 + (n - 1) * 0.5), Math.sin(a) * r * k * n);
  }
  out.push(0, profile[RINGS + 1][1] * k, 0);
  return settled(out, SEGS);
}

// ---- measuring ----
// the triangles of its skin, as numbers of points, and of the two cut sides of a slice
export function faces(segs, open = false) {
  const out = [], n = open ? segs - 1 : segs, L = last(segs);
  for (let s = 0; s < n; s++) {
    const t = (s + 1) % segs;
    out.push([0, at(segs, 1, s), at(segs, 1, t)], [L, at(segs, RINGS, t), at(segs, RINGS, s)]);
    for (let r = 1; r < RINGS; r++) out.push([at(segs, r, s), at(segs, r + 1, s), at(segs, r + 1, t)], [at(segs, r, s), at(segs, r + 1, t), at(segs, r, t)]);
  }
  return out;
}

export function volumeOf(p, segs, open = false) {
  let v = 0;
  const add = (a, b, c) => { v += (p[a * 3] * (p[b * 3 + 1] * p[c * 3 + 2] - p[b * 3 + 2] * p[c * 3 + 1]) - p[a * 3 + 1] * (p[b * 3] * p[c * 3 + 2] - p[b * 3 + 2] * p[c * 3]) + p[a * 3 + 2] * (p[b * 3] * p[c * 3 + 1] - p[b * 3 + 1] * p[c * 3])) / 6; };
  for (const [a, b, c] of faces(segs, open)) add(a, b, c);
  if (open) for (const s of [0, segs - 1]) for (let r = 1; r <= RINGS; r++) { const a = at(segs, r, s), b = r < RINGS ? at(segs, r + 1, s) : last(segs); if (s) add(0, a, b); else add(0, b, a); }
  return Math.abs(v);
}

// how far it goes each way: [x, y, z] from its lowest to its highest
export function sizeOf(p) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i++) { const k = i % 3; if (p[i] < lo[k]) lo[k] = p[i]; if (p[i] > hi[k]) hi[k] = p[i]; }
  return { lo, hi, size: hi.map((h, k) => h - lo[k]) };
}

// a bowl is one as long as there's a hollow in it to hold something: how deep that is, for how tall it is (0 to 1)
export function hollow(p, segs) {
  let rim = 0;
  for (let s = 0; s < segs; s++) rim += p[at(segs, 5, s) * 3 + 1] / segs;
  const { size } = sizeOf(p);
  return clamp((rim - p[last(segs) * 3 + 1]) / size[1], 0, 1);
}

// what it looks like, in a word
export function formOf(p, segs, open = false) {
  if (open) return 'piece';
  if (hollow(p, segs) > 0.42) return 'bowl';
  const { size } = sizeOf(p), [a, b, c] = [...size].sort((m, n) => m - n);
  if (a / ((b + c) / 2) < 0.5) return 'flat';
  if (c / ((a + b) / 2) > 1.45) return 'tall';
  return c / a < 1.13 ? 'ball' : 'lump';
}

// ---- changing it ----
// its middle back at 0, all of it still there. p is in metres
function settled(p, segs, volume = VOLUME) {
  const k = Math.cbrt(volume / (volumeOf(p, segs) || volume)), mid = [0, 0, 0], n = p.length / 3;
  for (let i = 0; i < p.length; i++) { p[i] *= k; mid[i % 3] += p[i] / n; }
  for (let i = 0; i < p.length; i++) p[i] -= mid[i % 3];
  return p;
}

// something pressed it from one side: flat there, shorter that way and wider the other ways, and no less clay. dir: from
// where it was hit into the clay. hard: 0 to about 0.5
export function pressed(p, segs, dir, hard) {
  let lo = Infinity, hi = -Infinity;
  const along = [];
  for (let i = 0; i < p.length; i += 3) { const s = p[i] * dir[0] + p[i + 1] * dir[1] + p[i + 2] * dir[2]; along.push(s); lo = Math.min(lo, s); hi = Math.max(hi, s); }
  const out = [];
  along.forEach((s, n) => {
    const t = (s - lo) / (hi - lo || 1), flat = 0.05 + hard * 0.3, to = lo + Math.max(0, t - flat) * (hi - lo) * (1 - hard * (1 - 0.5 * t)), wide = 1 + hard * (0.85 - 0.6 * t);
    for (let k = 0; k < 3; k++) out.push((p[n * 3 + k] - dir[k] * s) * wide + dir[k] * to);
  });
  return settled(out, segs, volumeOf(p, segs));
}

// the marks of fingers: n small dents here and there on its outside
export function fingered(p, segs, n, random) {
  const out = p.slice();
  for (let k = 0; k < n; k++) {
    const i = at(segs, 2 + Math.floor(random() * 4), Math.floor(random() * segs)) * 3, c = [p[i], p[i + 1], p[i + 2]], deep = 0.05 + random() * 0.05;
    for (let j = 0; j < p.length; j += 3) {
      const d2 = (p[j] - c[0]) ** 2 + (p[j + 1] - c[1]) ** 2 + (p[j + 2] - c[2]) ** 2, f = 1 - deep * Math.exp(-d2 / 0.0012);
      out[j] *= f; out[j + 2] *= f;
    }
  }
  return out;
}

// the same piece, standing up again, before Hornet makes something else of it: turned the way it lies now (turn(v): from
// its own axes to the world's), its rings laid afresh around it. A bowl is folded into a lump first
export function kneaded(p, segs, turn) {
  const pts = [], used = hollow(p, segs) > 0.42 ? 1 + 5 * segs : p.length / 3, mid = [0, 0, 0];
  for (let i = 0; i < used; i++) { const v = turn([p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]); pts.push(v); for (let k = 0; k < 3; k++) mid[k] += v[k] / used; }
  const rel = pts.map((v) => { const d = v.map((x, k) => x - mid[k]), l = Math.hypot(...d) || 1e-6; return [d[0] / l, d[1] / l, d[2] / l, l]; });
  const far = (d) => {   // how far its skin is, that way: from the points nearest to it
    let sum = 0, all = 0;
    for (const [x, y, z, l] of rel) { const w = Math.max(0, x * d[0] + y * d[1] + z * d[2]) ** 24; sum += w * l; all += w; }
    return all > 1e-9 ? sum / all : LUMP;
  };
  const out = [0, -far([0, -1, 0]), 0];
  for (let r = 1; r <= RINGS; r++) for (let s = 0; s < SEGS; s++) {
    const a = (s / SEGS) * TAU, e = (r / (RINGS + 1) - 0.5) * Math.PI, d = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], l = far(d);
    out.push(d[0] * l, d[1] * l, d[2] * l);
  }
  out.push(0, far([0, 1, 0]), 0);
  return settled(out, SEGS);
}

export const between = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);

// broken into slices, between these points of its rings: [{ pts, segs, mid }], each around its own middle, with mid where
// that was in the whole
export function sliced(p, segs, cuts) {
  return cuts.map((from, k) => {
    const to = cuts[(k + 1) % cuts.length] + (k + 1 === cuts.length ? segs : 0), n = to - from + 1, out = [p[0], p[1], p[2]];
    for (let r = 1; r <= RINGS; r++) for (let s = from; s <= to; s++) { const i = at(segs, r, s % segs) * 3; out.push(p[i], p[i + 1], p[i + 2]); }
    out.push(...p.slice(-3));
    const mid = [0, 0, 0], all = out.length / 3;
    for (let i = 0; i < out.length; i++) mid[i % 3] += out[i] / all;
    return { pts: out.map((v, i) => v - mid[i % 3]), segs: n, mid };
  });
}

// ---- for the physics ----
// what to wrap in convex hulls, as lists of points: all of it at once, or for a bowl its floor and its wall in parts, so
// there's room inside
export function hulls({ pts, segs, open, form }) {
  const p = metres(pts), take = (list) => list.flatMap((i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]);
  const all = Array.from({ length: p.length / 3 }, (_, i) => i);
  if (form !== 'bowl' && !(open && hollow(p, segs) > 0.42)) return [take(all)];
  const L = last(segs), out = [], ring = (r, from, to) => { const list = []; for (let s = from; s <= to; s++) list.push(at(segs, r, s % segs)); return list; };
  const end = open ? segs - 1 : segs;
  out.push(take([0, L, ...ring(1, 0, segs - 1), ...ring(2, 0, segs - 1), ...ring(8, 0, segs - 1), ...ring(9, 0, segs - 1)]));
  for (let s = 0; s < end; s += 2) { const to = Math.min(s + 2, end); out.push(take([2, 3, 4, 5, 6, 7, 8].flatMap((r) => ring(r, s, to)))); }
  return out;
}

// ---- keeping it ----
export const metres = (pts) => pts.map((v) => v / 1000);
// how far a piece goes from its own middle: down, up, and to its sides (m)
export function reach({ pts }) { const { lo, hi } = sizeOf(metres(pts)); return { low: -lo[1], high: hi[1], wide: Math.max(hi[0], hi[2], -lo[0], -lo[2]) }; }
export const whole = (p) => p.map((v) => Math.round(v * 1000));   // to whole mm

// a lump as it comes out of the bank
export function freshLump(seed) {
  const p = fingered(shaped('ball', seed, 1.5), SEGS, 5, mulberry32(seed));
  return { pts: whole(pressed(p, SEGS, [0, 1, 0], 0.1)), segs: SEGS, form: 'lump', wet: 2 };
}

// a finished one, dry: what people can leave
export function readyMade(form, seed) { return { pts: whole(fingered(shaped(form, seed), SEGS, 4, mulberry32(seed))), segs: SEGS, form, wet: 0 }; }
