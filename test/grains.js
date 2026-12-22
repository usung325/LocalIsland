// Builds the island the way the page does, and says how many grains each part takes and how long it took. Then the finer
// versions the close-ups use.
// Run from v2/: ../tools/node/bin/node test/grains.js
import { buildIsland, nearStill, bodyParts } from '../page/build.js';
import { nearGround } from '../page/near.js';
import { bake } from '../page/bake.js';
import { FAMILY } from '../page/colours.js';
import { FINE } from '../page/grains.js';
import * as I from '../shared/island.js';

const names = Object.fromEntries(Object.entries(FAMILY).map(([k, v]) => [v, k]));
const count = (parts) => parts.reduce((n, p) => n + p.grains.n, 0);
const t0 = performance.now();
const built = buildIsland();
const t1 = performance.now();
const clouds = Object.entries(built.clouds);
for (const [, g] of clouds) bake(g);
const t2 = performance.now();

const byFam = {};
let shaded = 0, still = 0;
for (const [, g] of clouds) {
  still += g.n;
  for (let i = 0; i < g.n; i++) {
    const f = names[g.info[i * 4]];
    byFam[f] = (byFam[f] || 0) + 1;
    if (g.info[i * 4 + 2] < 128) shaded++;
  }
}
console.log(`the island: ${still} grains (built in ${Math.round(t1 - t0)} ms, shadows in ${Math.round(t2 - t1)} ms), ${shaded} in shadow`);
console.log('in parts:', clouds.map(([id, g]) => `${id} ${g.n}`).join(', '));
console.log('by colour:', Object.entries(byFam).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
console.log(`moving things: ${built.bodies.length} (${built.bodies.reduce((n, b) => n + count(b.parts), 0)} grains):`, built.bodies.map((b) => `${b.thing.id} ${count(b.parts)}`).join(', '));
console.log('what people leave:', ['shell', 'ball', 'gift', 'note'].map((kind) => `${kind} ${count(bodyParts({ id: `${kind}-1`, kind, props: {} }))}`).join(', '));
console.log('lamp at', built.lamp, 'seed at', built.seed);
console.log('ledge centre', I.LEDGE.x.toFixed(2), I.LEDGE.z.toFixed(2));

const timed = (name, make) => { const a = performance.now(), n = make(); return `${name} ${n} (${Math.round(performance.now() - a)} ms)`; };
console.log('finer, for close-ups:', [
  ...built.things.filter((t) => I.KINDS[t.kind].fixed).map((t) => timed(t.id, () => { const g = nearStill(t, built.plan, FINE); bake(g); return g.n; })),
  ...['pebble-1', 'rock-1', 'plank-long', 'apple-1', 'hornet'].map((id) => timed(id, () => count(bodyParts(built.things.find((t) => t.id === id), true, FINE)))),
  ...['shell', 'ball', 'gift', 'note', 'book'].map((kind) => timed(kind, () => count(bodyParts({ id: `${kind}-1`, kind, props: {} }, true, FINE)))),
  timed('2 m of ground', () => { const g = nearGround(built.plan, 0.45, -2.9, 1, 0.006, FINE); bake(g); return g.n; }),
].join(', '));
