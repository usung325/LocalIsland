// Grains: the round points everything on the island is drawn with. A Grains is a growing list of them,
// and the helpers below spread grains evenly over simple shapes (spheres, boxes, tubes).
//
// Each grain carries: where it is, which way it faces, how big it is, its colour family, a tone shift
// (so a material isn't flat), how much moonlight reaches it (bake.js fills that in), and what kind of
// grain it is (still, grass that sways, a flame that flickers...).
//
// There's no three.js in here or in build.js, so the worker that draws close-ups (fine.js) can use them too. cloud.js
// turns Grains into something three.js draws.

import { FAMILY } from './colours.js';

export const KIND = {
  solid: 0,
  grass: 1,   // sways in the wind; weight = how far up the blade (0 root, 1 tip)
  leaf: 2,    // shivers; weight = its own timing
  water: 3,   // flecks of light; weight = its own timing
  flame: 4,   // makes its own light and flickers
  glow: 5,    // makes its own light and pulses slowly
  mote: 6,    // a speck that drifts: weight below 0.5 is a firefly, above it circles the seed
  float: 7,   // floating rubble that bobs; weight = its own timing
};

export const G = 1.55;    // a grain's size, as a multiple of how far apart grains are
const SIZE_UNIT = 0.25;   // the largest grain, in world units
export const FINE = 4;    // close-ups keep their grains' sizes this many times finer
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export class Grains {
  // fine: how many times finer its grains' sizes are kept (they take a whole number from 1 to 127). The material that
  // draws them has to know (grainMaterial's fine)
  constructor(capacity = 1 << 12, fine = 1) {
    this.n = 0;
    this.cap = capacity;
    this.fine = fine;
    this.pos = new Float32Array(capacity * 3);
    this.nrm = new Int8Array(capacity * 4);
    this.info = new Uint8Array(capacity * 4);
  }

  grow() {
    const cap = this.cap * 2;
    const pos = new Float32Array(cap * 3); pos.set(this.pos);
    const nrm = new Int8Array(cap * 4); nrm.set(this.nrm);
    const info = new Uint8Array(cap * 4); info.set(this.info);
    this.cap = cap; this.pos = pos; this.nrm = nrm; this.info = info;
  }

  // one grain: where, which way it faces, how big, what it's made of
  add(x, y, z, nx, ny, nz, size, family, bias = 0, kind = KIND.solid, weight = 0) {
    if (this.n === this.cap) this.grow();
    const i = this.n++;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    const l = Math.hypot(nx, ny, nz) || 1;
    this.nrm[i * 4] = Math.round((nx / l) * 127);
    this.nrm[i * 4 + 1] = Math.round((ny / l) * 127);
    this.nrm[i * 4 + 2] = Math.round((nz / l) * 127);
    this.nrm[i * 4 + 3] = Math.round(clamp((size * this.fine) / SIZE_UNIT, 0, 1) * 127);
    const fam = typeof family === 'number' ? family : FAMILY[family];
    if (fam === undefined) throw new Error('no such colour family: ' + family);
    this.info[i * 4] = fam;
    this.info[i * 4 + 1] = Math.round(clamp((bias + 2) / 4, 0, 1) * 255);
    this.info[i * 4 + 2] = 255;   // in full moonlight until bake.js says otherwise
    this.info[i * 4 + 3] = kind * 32 + Math.round(clamp(weight, 0, 1) * 31);
    return i;
  }

  kindOf(i) { return this.info[i * 4 + 3] >> 5; }

  // only what's used, as three arrays
  arrays() { return { pos: this.pos.slice(0, this.n * 3), nrm: this.nrm.slice(0, this.n * 4), info: this.info.slice(0, this.n * 4) }; }
}

// evenly spread directions on a sphere, about `spacing` apart at radius r (a Fibonacci spiral)
export function spherePoints(r, spacing, cb) {
  const n = Math.max(8, Math.round((4 * Math.PI * r * r) / (spacing * spacing)));
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const rr = Math.sqrt(1 - y * y);
    const a = golden * i;
    cb(Math.cos(a) * rr, y, Math.sin(a) * rr, i, n);
  }
}

// the six faces of a box centred on 0: lx along x, ly along y, lz along z. cb(x, y, z, nx, ny, nz)
export function boxPoints(lx, ly, lz, spacing, cb) {
  const steps = (len) => Math.max(1, Math.ceil(len / spacing));
  const face = (lu, lv, put) => {
    const nu = steps(lu), nv = steps(lv);
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) put((i / nu - 0.5) * lu, (j / nv - 0.5) * lv);
  };
  face(lx, lz, (u, v) => cb(u, ly / 2, v, 0, 1, 0));
  face(lx, lz, (u, v) => cb(u, -ly / 2, v, 0, -1, 0));
  face(lx, ly, (u, v) => cb(u, v, lz / 2, 0, 0, 1));
  face(lx, ly, (u, v) => cb(u, v, -lz / 2, 0, 0, -1));
  face(lz, ly, (u, v) => cb(lx / 2, v, u, 1, 0, 0));
  face(lz, ly, (u, v) => cb(-lx / 2, v, u, -1, 0, 0));
}

// a tube along a path of points, its radius going from r0 to r1. Thin tubes are a single line of grains.
// cb(x, y, z, nx, ny, nz, t) with t from 0 to 1 along the path
export function tubePoints(path, r0, r1, spacing, cb) {
  const segs = [];
  let total = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    segs.push({ a, b, len, start: total });
    total += len;
  }
  for (let d = 0; d <= total; d += spacing * 0.8) {
    const s = segs.find((q) => d <= q.start + q.len) || segs[segs.length - 1];
    const f = s.len ? (d - s.start) / s.len : 0;
    const x = s.a[0] + (s.b[0] - s.a[0]) * f, y = s.a[1] + (s.b[1] - s.a[1]) * f, z = s.a[2] + (s.b[2] - s.a[2]) * f;
    const t = total ? d / total : 0;
    const r = r0 + (r1 - r0) * t;
    // the direction of the tube here, and two directions across it
    const tx = (s.b[0] - s.a[0]) / (s.len || 1), ty = (s.b[1] - s.a[1]) / (s.len || 1), tz = (s.b[2] - s.a[2]) / (s.len || 1);
    if (r < spacing * 0.6) { cb(x, y, z, -tz, 0.5, tx, t); continue; }
    let ux = -tz, uy = 0, uz = tx;
    if (Math.hypot(ux, uy, uz) < 0.2) { ux = 1; uy = 0; uz = 0; }
    const ul = Math.hypot(ux, uy, uz); ux /= ul; uy /= ul; uz /= ul;
    const vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux;
    const n = Math.max(4, Math.round((2 * Math.PI * r) / spacing));
    for (let k = 0; k < n; k++) {
      const a = ((k + (Math.floor(d / spacing) % 2) * 0.5) / n) * Math.PI * 2;
      const nx = ux * Math.cos(a) + vx * Math.sin(a), ny = uy * Math.cos(a) + vy * Math.sin(a), nz = uz * Math.cos(a) + vz * Math.sin(a);
      cb(x + nx * r, y + ny * r, z + nz * r, nx, ny, nz, t);
    }
  }
}

// flat faces for rocks: a handful of directions; each grain takes the face it's closest to
export function facets(rand, count = 12) {
  const dirs = [];
  for (let i = 0; i < count; i++) {
    const z = rand() * 2 - 1, a = rand() * Math.PI * 2, r = Math.sqrt(1 - z * z);
    dirs.push([r * Math.cos(a), z, r * Math.sin(a)]);
  }
  return dirs;
}

export function facetOf(dirs, ux, uy, uz) {
  let best = dirs[0], bestDot = -2;
  for (const d of dirs) {
    const v = d[0] * ux + d[1] * uy + d[2] * uz;
    if (v > bestDot) { bestDot = v; best = d; }
  }
  return best;
}
