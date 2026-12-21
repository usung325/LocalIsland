// Builds the island the way the page does, and says how many grains each part takes and how long it took.
// Run from v2/: ../tools/node/bin/node test/grains.js
import { buildIsland } from '../page/build.js';
import { bake } from '../page/bake.js';
import { FAMILY } from '../page/palette.js';
import * as I from '../shared/island.js';

const names = Object.fromEntries(Object.entries(FAMILY).map(([k, v]) => [v, k]));
const t0 = performance.now();
const built = buildIsland();
const t1 = performance.now();
const moon = { x: -0.345, y: 0.755, z: 0.558 };
const l = Math.hypot(moon.x, moon.y, moon.z); moon.x /= l; moon.y /= l; moon.z /= l;
const tb = I.heightAt(I.TREE.x, I.TREE.z);
bake(built.world, I.occluders(), moon, { x: I.TREE.x, z: I.TREE.z, y: tb + 1.2, r: 1.7 });
const t2 = performance.now();

const w = built.world;
const byFam = {};
let shaded = 0;
for (let i = 0; i < w.n; i++) {
  const f = names[w.info[i * 4]];
  byFam[f] = (byFam[f] || 0) + 1;
  if (w.info[i * 4 + 2] < 128) shaded++;
}
console.log(`world: ${w.n} grains (built in ${Math.round(t1 - t0)} ms, shadows in ${Math.round(t2 - t1)} ms), ${shaded} in shadow`);
console.log('by colour:', Object.entries(byFam).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
let moving = 0;
for (const b of built.bodies) for (const p of b.parts) moving += p.grains.n;
console.log(`moving things: ${built.bodies.length} (${moving} grains):`, built.bodies.map((b) => `${b.thing.id} ${b.parts.reduce((s, p) => s + p.grains.n, 0)}`).join(', '));
console.log('lamp at', built.lamp, 'seed at', built.seed);
console.log('ledge centre', I.LEDGE.x.toFixed(2), I.LEDGE.z.toFixed(2));
