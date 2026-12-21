// Works out once which still grains are in the moon's shadow (the tree, the stump, the lantern and the big
// rock block it), and darkens the ground under the tree's crown a little. Things that move get their own
// checker shadow in the shader instead, so they are never baked.

import { KIND } from './grains.js';
import { hash3 } from '../shared/rng.js';

function hitSphere(o, x, y, z, L) {
  const cx = o.c[0] - x, cy = o.c[1] - y, cz = o.c[2] - z;
  const c2 = cx * cx + cy * cy + cz * cz;
  if (c2 < o.r * o.r) return true;   // starts inside it
  const t = cx * L[0] + cy * L[1] + cz * L[2];
  if (t < 0) return false;
  return c2 - t * t < o.r * o.r;
}

function hitColumn(o, x, y, z, L) {
  const dx = x - o.x, dz = z - o.z;
  const a = L[0] * L[0] + L[2] * L[2];
  if (a < 1e-6) return false;
  const b = 2 * (dx * L[0] + dz * L[2]), c = dx * dx + dz * dz - o.r * o.r;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return false;
  const q = Math.sqrt(disc);
  const t1 = (-b + q) / (2 * a);
  if (t1 < 0) return false;
  const t0 = Math.max((-b - q) / (2 * a), 0);
  const ya = y + L[1] * t0, yb = y + L[1] * t1;
  return Math.max(ya, yb) >= o.y0 && Math.min(ya, yb) <= o.y1;
}

// occluders: from shared/island.js. moon: the direction towards the moon (unit). shade: where the crown is
export function bake(grains, occluders, moon, crown) {
  const L = [moon.x, moon.y, moon.z];
  const { pos, nrm, info } = grains;
  for (let i = 0; i < grains.n; i++) {
    const kind = info[i * 4 + 3] >> 5;
    if (kind === KIND.flame || kind === KIND.glow || kind === KIND.mote) continue;   // they make their own light
    const x = pos[i * 3] + (nrm[i * 4] / 127) * 0.03;
    const y = pos[i * 3 + 1] + (nrm[i * 4 + 1] / 127) * 0.03;
    const z = pos[i * 3 + 2] + (nrm[i * 4 + 2] / 127) * 0.03;
    let lit = 1;
    for (const o of occluders) {
      if (o.leafy && kind === KIND.leaf) continue;   // leaves are shaded by which way they face
      const hit = o.type === 'sphere' ? hitSphere(o, x, y, z, L) : hitColumn(o, x, y, z, L);
      if (!hit) continue;
      if (o.leafy) {
        // moonlight through the leaves: a few dapples get through
        if (hash3(Math.floor(x * 9), Math.floor(y * 9), Math.floor(z * 9), 5) < 0.16) continue;
        lit = Math.min(lit, 0.12);
      } else { lit = 0; break; }
    }
    info[i * 4 + 2] = Math.round(lit * 255);
    // under the crown, less sky reaches the ground
    if (crown && kind !== KIND.leaf) {
      const d = Math.hypot(pos[i * 3] - crown.x, pos[i * 3 + 2] - crown.z);
      if (d < crown.r && pos[i * 3 + 1] < crown.y) {
        const bias = info[i * 4 + 1] / 255 * 4 - 2 - 0.45 * (1 - d / crown.r);
        info[i * 4 + 1] = Math.round(Math.min(Math.max((bias + 2) / 4, 0), 1) * 255);
      }
    }
  }
}
