// Clay, drawn out of grains: the very points that the physics feels (shared/clay.js), with a smooth skin over them. Wet clay
// is dark and shines a little, dry clay is pale, with fine cracks in it. A bowl has its water in a part of its own.

import { G, KIND } from './grains.js';
import { RINGS, metres } from '../shared/clay.js';
import { mulberry32, noise3, clamp } from '../shared/rng.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (v) => Math.hypot(v[0], v[1], v[2]);
// a smooth curve through four points in a row: how much of each there is at t, from the second to the third
const spline = (t) => { const t2 = t * t, t3 = t2 * t; return [(-t3 + 2 * t2 - t) / 2, (3 * t3 - 5 * t2 + 2) / 2, (-3 * t3 + 4 * t2 + t) / 2, (t3 - t2) / 2]; };
const slope = (t) => { const t2 = t * t; return [(-3 * t2 + 4 * t - 1) / 2, (9 * t2 - 10 * t) / 2, (-9 * t2 + 8 * t + 1) / 2, (3 * t2 - 2 * t) / 2]; };

// where the skin of a piece is: ring from 0 (the middle of its underside) to RINGS + 1 (the middle on top), seg round it
function skin({ pts, segs, open }) {
  const p = metres(pts), last = p.length / 3 - 1;
  const point = (r, s) => {
    const i = r <= 0 ? 0 : r > RINGS ? last : 1 + (r - 1) * segs + (open ? clamp(s, 0, segs - 1) : ((s % segs) + segs) % segs);
    return [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
  };
  // past the middle, the skin goes on down the other side
  const beyond = (r, s) => (open ? point(clamp(r, 0, RINGS + 1), s) : r < 0 ? point(-r, s + segs / 2) : r > RINGS + 1 ? point(2 * RINGS + 2 - r, s + segs / 2) : point(r, s));
  return (r, s) => {   // the point there, and which way it faces
    const r0 = Math.min(RINGS, Math.floor(r)), s0 = open ? Math.min(segs - 2, Math.floor(s)) : Math.floor(s);
    const a = spline(r - r0), b = spline(s - s0), da = slope(r - r0), db = slope(s - s0), at = [0, 0, 0], u = [0, 0, 0], v = [0, 0, 0];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const q = beyond(r0 - 1 + i, s0 - 1 + j);
      for (let k = 0; k < 3; k++) { at[k] += a[i] * b[j] * q[k]; u[k] += da[i] * b[j] * q[k]; v[k] += a[i] * db[j] * q[k]; }
    }
    return { at, n: cross(u, v) };
  };
}

export function clay(g, { id = '', props }, seed, near) {
  const { segs, open, wet = 0, form } = props, sp = near ? 0.0036 : 0.021, on = skin(props), rand = mulberry32(seed), wraps = open ? segs - 1 : segs, no = seed % 9973;
  const mid = open ? null : on(0, 0).at;
  const put = (at, n, more = 0) => {
    const [x, y, z] = at;
    let bias = [0.45, -0.1, -0.5][wet] + (noise3(x * 26 + 4, y * 26, z * 26, no) - 0.5) * (near ? 0.55 : 0.8) + more;
    if (near && !wet && Math.abs(noise3(x * 34, y * 34 + 9, z * 34, no + 1) - 0.5) < 0.012 && noise3(x * 13, y * 13, z * 13, no + 2) > 0.44) bias = -1.1;   // fine cracks, where it dried
    const l = len(n) || 1, up = (-n[0] * 0.45 + n[1] * 0.6 + n[2] * 0.55) / l;
    if (wet === 2 && up > (near ? 0.86 : 0.9) && noise3(x * 60, y * 60, z * 60, no + 3) > 0.52) bias = 1.5;   // it glistens
    g.add(x, y, z, n[0], n[1], n[2], sp * G, 'clay', bias);
  };
  // a patch of skin between two rings and two points round it, with a row of grains wherever there's room for one
  for (let r = 0; r <= RINGS; r++) for (let s = 0; s < wraps; s++) {
    const c = [on(r, s).at, on(r + 1, s).at, on(r, s + 1).at, on(r + 1, s + 1).at];
    const rows = Math.max(1, Math.ceil(Math.max(len(sub(c[1], c[0])), len(sub(c[3], c[2]))) / sp));
    for (let i = 0; i < rows; i++) {
      const v = (i + 0.5) / rows, wide = len(sub(c[2], c[0])) * (1 - v) + len(sub(c[3], c[1])) * v, n = Math.max(wide < sp * 0.4 && s % 3 ? 0 : 1, Math.round(wide / sp));
      for (let k = 0; k < n; k++) { const q = on(r + v, s + (k + 0.5 + (rand() - 0.5) * 0.3) / n); put(q.at, len(q.n) > 1e-9 ? q.n : [0, r ? 1 : -1, 0]); }
    }
  }
  if (!open) return g;
  // where it broke: two rough sides, a little paler, from its underside to its top (or in a bowl, to its inside)
  const middle = on((RINGS + 1) / 2, (segs - 1) / 2).at;
  for (const s of [0, segs - 1]) for (let r = 0; r < (RINGS + 1) / 2; r++) {
    const c = [on(r, s).at, on(r + 1, s).at, on(RINGS + 1 - r, s).at, on(RINGS - r, s).at];
    let n = cross(sub(c[1], c[0]), sub(c[2], c[0]));
    if (len(n) < 1e-9) n = cross(sub(c[3], c[0]), sub(c[2], c[0]));
    const out = sub(c[0], middle);
    if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) n = n.map((v) => -v);
    const nu = Math.max(1, Math.ceil(Math.max(len(sub(c[1], c[0])), len(sub(c[3], c[2]))) / sp)), nv = Math.max(1, Math.ceil(Math.max(len(sub(c[2], c[0])), len(sub(c[3], c[1]))) / sp));
    for (let i = 0; i < nu; i++) for (let j = 0; j <= nv; j++) {
      const u = (i + 0.5) / nu, v = j / nv, at = [0, 1, 2].map((k) => (c[0][k] * (1 - u) + c[1][k] * u) * (1 - v) + (c[2][k] * (1 - u) + c[3][k] * u) * v), rough = near ? 0.9 : 0.4;
      put(at, n.map((x) => x / (len(n) || 1) + (rand() - 0.5) * rough), 0.25);
    }
  }
  return g;
}

// the water in a bowl: as far as its inside goes, a little under the rim
export function waterIn(g, { props }, seed, near) {
  const { segs } = props, on = skin(props), sp = near ? 0.0042 : 0.022, rand = mulberry32(seed), floor = on(RINGS + 1, 0).at[1];
  let rim = 0;
  for (let s = 0; s < segs; s++) rim += on(5, s).at[1] / segs;
  const level = floor + (rim - floor) * 0.68, far = [];
  for (let s = 0; s < segs * 2; s++) {   // how far its side is, all the way round
    let r = 5.4;
    while (r < RINGS + 1 && on(r, s / 2).at[1] > level) r += 0.1;
    const [x, , z] = on(r, s / 2).at;
    far.push([x, z]);
  }
  for (let s = 0; s < far.length; s++) {
    const a = far[s], b = far[(s + 1) % far.length], long = Math.hypot(a[0], a[1]), wide = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let d = sp * 0.5; d < long; d += sp * 0.9) for (let k = 0, n = Math.max(1, Math.round((wide * d) / long / sp)); k < n; k++) {
      const u = (k + 0.5 + (rand() - 0.5) * 0.5) / n, f = d / long;
      g.add((a[0] + (b[0] - a[0]) * u) * f, level, (a[1] + (b[1] - a[1]) * u) * f, 0, 1, 0, sp * G, 'water', 0.15 + (rand() - 0.5) * 0.4, KIND.water, rand());
    }
  }
  return g;
}
