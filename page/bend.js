// What bends, for the page: where the points of one cord or blanket are now, as a small texture that the shader reads
// (BEND in shaders.js), and the materials that draw it with them. Everything else about it is ordinary grains (cloth.js).

import * as THREE from 'three';
import { grainMaterial } from './shaders.js';
import { FINE } from './grains.js';
import { ACROSS, POINTS } from '../shared/cloth.js';
import { KINDS } from '../shared/island.js';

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

  dispose() { this.texture.dispose(); this.material?.dispose(); this.near?.dispose(); }
}
