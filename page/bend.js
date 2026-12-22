// What bends, for the page: where the points of one cord or blanket are now, as a small texture that the shader reads
// (BEND in shaders.js), and the materials that draw it with them. Everything else about it is ordinary grains (cloth.js).

import * as THREE from 'three';
import { grainMaterial } from './shaders.js';
import { FINE } from './grains.js';
import { ACROSS, POINTS } from '../shared/cloth.js';
import { KINDS } from '../shared/island.js';

const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };

// where a thing is: its middle. A cord that's tied is drawn from the middle of the plank it's round, and it is where that
// meets the other one. t: main.js's, to: a vector to put it in
const V = new THREE.Vector3();
export function placeOf({ rec, group }, to) {
  to.copy(group.position);
  return rec.tie ? to.add(V.fromArray(rec.tie.pa).applyQuaternion(group.quaternion)) : to;
}

export class Bend {
  constructor(uniforms, kind, { ghost = false, near = false } = {}) {
    this.n = POINTS[kind];
    this.points = new Float32Array(this.n * 4);   // x, y, z from its middle, in m, and one that isn't used
    this.texture = new THREE.DataTexture(this.points, this.n, 1, THREE.RGBAFormat, THREE.FloatType);
    this.texture.minFilter = this.texture.magFilter = THREE.NearestFilter;
    const bend = { points: this.texture, across: kind === 'blanket' ? ACROSS : 0, gap: kind === 'blanket' ? KINDS.blanket.wide / (ACROSS - 1) : KINDS.cord.long / (POINTS.cord - 1) };
    this.material = near ? null : grainMaterial(uniforms, { ghost, bend });
    this.near = ghost ? null : grainMaterial(uniforms, { fine: FINE, bend });   // for close-ups
  }

  // its points, x, y, z, x, y, z... from its middle. k: how many of them make a metre
  set(pts, k = 1) {
    for (let i = 0; i < this.n; i++) for (let c = 0; c < 3; c++) this.points[i * 4 + c] = pts[i * 3 + c] / k;
    this.texture.needsUpdate = true;
  }

  // how far it goes from its middle, each way: { lo: [x, y, z], hi: [x, y, z] }
  size() {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], p = this.points;
    for (let i = 0; i < this.n; i++) for (let c = 0; c < 3; c++) { const v = p[i * 4 + c]; if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v; }
    return { lo, hi };
  }

  // a place on it, as if it lay straight and flat: u (and v) in m from its middle. Where that is now, which way it goes
  // there, and for a blanket which way it faces: { p, along, n }, all from its middle
  at(u, v = 0) {
    const { points: b, n } = this, point = (i) => [b[i * 4], b[i * 4 + 1], b[i * 4 + 2]], mix = (p, q, t) => p.map((x, k) => x + (q[k] - x) * t), sub = (p, q) => p.map((x, k) => x - q[k]);
    if (n === POINTS.cord) {
      const f = (u / KINDS.cord.long + 0.5) * (n - 1), i = Math.max(0, Math.min(n - 2, Math.floor(f))), a = point(i), c = point(i + 1);
      return { p: mix(a, c, f - i), along: unit(sub(c, a)), n: [0, 1, 0] };
    }
    const f = (u / KINDS.blanket.wide + 0.5) * (ACROSS - 1), g = (v / KINDS.blanket.wide + 0.5) * (ACROSS - 1), i = Math.max(0, Math.min(ACROSS - 2, Math.floor(f))), j = Math.max(0, Math.min(ACROSS - 2, Math.floor(g)));
    const a = point(j * ACROSS + i), c = point(j * ACROSS + i + 1), d = point((j + 1) * ACROSS + i), e = point((j + 1) * ACROSS + i + 1), U = sub(c, a), V = sub(d, a);
    const face = unit([V[1] * U[2] - V[2] * U[1], V[2] * U[0] - V[0] * U[2], V[0] * U[1] - V[1] * U[0]]);
    return { p: mix(mix(a, c, f - i), mix(d, e, f - i), g - j), along: unit(V), n: face[1] < 0 ? face.map((x) => -x) : face };   // both of its sides look the same
  }

  // which way it lies, seen from above: { dir: [x, z], long, wide }: as far as it goes that way, and across that
  lies() {
    const { points: b, n } = this;
    let xx = 0, zz = 0, xz = 0;
    for (let i = 0; i < n; i++) { const x = b[i * 4], z = b[i * 4 + 2]; xx += x * x; zz += z * z; xz += x * z; }
    const a = 0.5 * Math.atan2(2 * xz, xx - zz), dir = [Math.cos(a), Math.sin(a)], lo = [Infinity, Infinity], hi = [-Infinity, -Infinity];
    for (let i = 0; i < n; i++) { const x = b[i * 4], z = b[i * 4 + 2]; [x * dir[0] + z * dir[1], z * dir[0] - x * dir[1]].forEach((d, k) => { lo[k] = Math.min(lo[k], d); hi[k] = Math.max(hi[k], d); }); }
    return { dir, long: hi[0] - lo[0], wide: hi[1] - lo[1] };
  }

  dispose() { this.texture.dispose(); this.material?.dispose(); this.near?.dispose(); }
}
