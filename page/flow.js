// Small things that fly about for a moment: drops of water, wherever the island says they are (server/water.js), and chips
// when something breaks, which are only for show.

import * as THREE from 'three';
import { Grains } from './grains.js';
import { geometry } from './cloud.js';
import { grainMaterial } from './shaders.js';
import * as I from '../shared/island.js';

const DROPS = 80, CHIPS = 16;
const CHIP = { lasts: 900, fall: 7 };   // ms, and how fast they fall (m/s²)

// n grains that can be moved: what they're made of, and how big. They're all somewhere far below until then
function loose(n, make, material) {
  const g = new Grains(n);
  for (let i = 0; i < n; i++) make(g, i);
  const points = new THREE.Points(geometry(g.arrays()), material);
  points.frustumCulled = false;
  points.geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
  return points;
}

export class Flow {
  constructor({ scene, uniforms }) {
    this.scene = scene;
    this.material = grainMaterial(uniforms);
    this.water = loose(DROPS, (g, i) => g.add(0, -50, 0, 0.1, 1, 0.2, i % 3 ? 0.05 : 0.066, 'water', i % 3 ? 1.1 : 1.6), this.material);
    this.water.visible = false;
    scene.add(this.water);
    this.chips = [];   // { points, v: how fast each one goes, from: page ms }
  }

  // something broke at a point of the world. of: 'clay' or 'plank'
  crack({ of, x, y, z }, now = performance.now()) {
    const family = of === 'clay' ? 'clay' : 'wood', points = loose(CHIPS, (g) => g.add(0, 0, 0, Math.random() - 0.5, 1, Math.random() - 0.5, 0.026 + Math.random() * 0.03, family, 0.2 + Math.random()), this.material);
    points.position.set(x, y, z);
    this.scene.add(points);
    this.chips.push({ points, from: now, v: Array.from({ length: CHIPS }, () => { const a = Math.random() * Math.PI * 2, out = 0.4 + Math.random() * 1.1; return [Math.cos(a) * out, 0.9 + Math.random() * 1.5, Math.sin(a) * out]; }) });
  }

  // every frame. live: live.js's. rt: the island's moment that's drawn
  frame(live, rt, now = performance.now()) {
    const { water } = this, at = water.geometry.attributes.position;
    let n = 0;
    if (rt !== null) live.drops(rt, (x, y, z) => { if (n < DROPS) at.setXYZ(n++, x, y, z); });
    if (n || water.visible) at.needsUpdate = true;
    water.visible = n > 0;
    water.geometry.setDrawRange(0, n);
    for (const c of this.chips) {
      const t = (now - c.from) / 1000, p = c.points.geometry.attributes.position, o = c.points.position;
      c.v.forEach(([vx, vy, vz], i) => {
        const x = vx * t, z = vz * t, g = I.heightAt(o.x + x, o.z + z), y = vy * t - (CHIP.fall * t * t) / 2;
        p.setXYZ(i, x, g === null ? y : Math.max(y, g - o.y + 0.012), z);
      });
      p.needsUpdate = true;
      if (now - c.from > CHIP.lasts) { this.scene.remove(c.points); c.points.geometry.dispose(); c.over = true; }
    }
    if (this.chips.some((c) => c.over)) this.chips = this.chips.filter((c) => !c.over);
  }
}
