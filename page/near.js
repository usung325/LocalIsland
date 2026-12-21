// The ground close up: a round piece of it with everything that grows there, drawn as finely as a close-up needs. It's the
// same ground, the same blades of grass and the same mushrooms as in build.js (its plan says where each one is), only
// made of smaller grains. While a close-up shows it, the coarse ground leaves a hole there (uHole in shaders.js).

import { Grains, KIND, spherePoints, tubePoints } from './grains.js';
import { material, G } from './build.js';
import { mulberry32, noise3, hash3 } from '../shared/rng.js';
import * as I from '../shared/island.js';

const TAU = Math.PI * 2;

// plan: from buildIsland(). (cx, cz): the middle of the piece, r: how wide, s: how far apart its grains are
export function nearGround(plan, cx, cz, r, s, fine) {
  const g = new Grains(1 << 15, fine), rand = mulberry32(9241);
  const near = (p, more = 0) => Math.hypot(p.x - cx, p.z - cz) < r + more;
  const size = s * G;

  // the top of the land, and the pond's water
  const e = Math.max(0.01, s * 0.7);
  for (let z = cz - r; z <= cz + r; z += s) for (let x = cx - r; x <= cx + r; x += s) {
    const px = x + (rand() - 0.5) * 0.8 * s, pz = z + (rand() - 0.5) * 0.8 * s;
    if (Math.hypot(px - cx, pz - cz) > r) continue;
    const land = I.landAt(px, pz);
    if (!land) continue;
    const y = I.heightAt(px, pz), dx = (I.heightAt(px + e, pz) ?? y) - y, dz = (I.heightAt(px, pz + e) ?? y) - y;
    if (Math.hypot(px - I.POND.x, pz - I.POND.z) < I.POND.r * 1.05 && y <= I.POND.level - 0.004) {
      g.add(px, I.POND.level, pz, 0, 1, 0, size, 'water', -0.8 + (rand() - 0.5) * 0.5, KIND.water, rand());
    }
    const m = material(land, px, y, pz, I.landEdge(land, px, pz), rand);
    if (!m) continue;
    g.add(px, y, pz, -dx / e, 1, -dz / e, size, m.fam, m.bias);
    const drop = Math.max(Math.abs(dx), Math.abs(dz)) * (s / e);
    for (let d = s * 0.9; d < drop; d += s * 0.9) g.add(px, y - d, pz, -dx, 0.4, -dz, size, m.fam, m.bias - 0.3);
    if (m.fam === 'grass' && rand() < 0.16) {   // short grass, too small to see from afar
      const h = 0.008 + rand() * 0.02, lx = (rand() - 0.5) * 0.012, lz = (rand() - 0.5) * 0.012;
      for (let d = s * 0.6; d <= h; d += s * 0.6) g.add(px + lx * (d / h), y + d, pz + lz * (d / h), lx * 20, 1, lz * 20, Math.min(size, 0.012), 'grass', m.bias + 0.2 + (d / h) * 0.5, KIND.grass, (d / h) * 0.2);
    }
  }

  // the longer blades, thinner towards their tips, and the flowers on some of them
  for (const b of plan.blades) {
    if (!near(b)) continue;
    const step = Math.max(0.005, Math.min(0.02, s * 0.8));
    for (let d = step; d <= b.h; d += step) {
      const t = d / b.h, wide = Math.max(step * 1.3, 0.017 * (1 - t * 0.65));
      g.add(b.x + b.lx * t * t, b.y + d, b.z + b.lz * t * t, b.lx, 1, b.lz, wide, 'grass', 0.2 + t * 0.65 + b.bias, KIND.grass, t);
    }
  }
  for (const f of plan.flowers) if (near(f)) flower(g, f, 0.021, f.fam, rand() * TAU);

  // mushrooms: a pale stem, and a red cap with white spots
  plan.mushrooms.forEach((m, n) => {
    if (!near(m)) return;
    const sp = Math.max(0.0032, Math.min(0.012, s * 0.55)), top = m.y + m.h;
    tubePoints([[m.x, m.y - 0.01, m.z], [m.x, top, m.z]], 0.011, 0.009, sp, (x, y, z, nx, ny, nz) => g.add(x, y, z, nx, ny, nz, sp * G, 'mushroom', 0.6));
    const spots = [[0, 1, 0]];
    for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU + n, h = 0.35 + 0.4 * hash3(k, n, 0, 8); spots.push([Math.cos(a) * Math.sqrt(1 - h * h), h, Math.sin(a) * Math.sqrt(1 - h * h)]); }
    spherePoints(m.cap, sp, (ux, uy, uz) => {
      if (uy < -0.1) return;
      const spot = spots.some(([x, y, z], k) => x * ux + y * uy + z * uz > (k ? 0.975 : 0.955));
      g.add(m.x + ux * m.cap, top + uy * m.cap * 0.6, m.z + uz * m.cap, ux, uy, uz, sp * G, spot ? 'bloom' : 'apple', spot ? 1.2 : 0.4);
    });
    for (let q = 0; q < m.cap; q += sp) for (let a = 0; a < TAU; a += sp / Math.max(q, sp)) g.add(m.x + Math.cos(a) * q, top - 0.004, m.z + Math.sin(a) * q, 0, -1, 0, sp * G, 'mushroom', -0.2);
  });

  // on the pond: lily pads, the flower on the first one, and the reeds
  for (const p of plan.pads) {
    if (!near(p, p.r)) continue;
    const st = Math.max(0.004, Math.min(0.02, s * 0.7));
    for (let z = -p.r; z <= p.r; z += st) for (let x = -p.r; x <= p.r; x += st) {
      const d = Math.hypot(x, z) / p.r;
      if (d > 1) continue;
      let ang = Math.atan2(z, x) - p.notch;
      ang = Math.atan2(Math.sin(ang), Math.cos(ang));
      if (Math.abs(ang) < 0.32 && d > 0.15) continue;   // the notch
      const vein = Math.abs(Math.sin(ang * 5.5)) < 0.16 * (1.2 - d) + 0.03 && d > 0.1;
      g.add(p.x + x, I.POND.level + 0.012 + (d > 0.9 ? 0.006 : 0), p.z + z, 0, 1, 0, st * G, 'leaves', d > 0.9 ? -0.1 : vein ? 1.05 : 0.4 + (rand() - 0.5) * 0.25);
    }
    if (p.flower) lily(g, p.x - 0.005, I.POND.level + 0.02, p.z + 0.005);
  }
  for (const q of plan.reeds) {
    if (!near(q)) continue;
    const step = Math.max(0.006, Math.min(0.02, s * 0.8));
    for (let d = 0; d <= q.h; d += step) {
      const t = d / q.h;
      g.add(q.x + q.lx * t, q.y + d, q.z + q.lz * t, q.lx, 1, q.lz, Math.max(step * 1.3, 0.02 * (1 - t * 0.5)), 'grass', -0.2 + t * 0.7, KIND.grass, t);
    }
    if (q.tip) {
      tubePoints([[q.x + q.lx, q.y + q.h + 0.01, q.z + q.lz], [q.x + q.lx, q.y + q.h + 0.12, q.z + q.lz]], 0.02, 0.018, Math.min(0.012, step), (x, y, z, nx, ny, nz) => g.add(x, y, z, nx, ny, nz, Math.min(0.012, step) * G, 'bark', 0.5 + (rand() - 0.5) * 0.5, KIND.grass, 1));
    }
  }

  // bushes, with their berries
  for (const b of plan.bushes) {
    if (!near(b, b.r)) continue;
    const sp = Math.max(0.012, Math.min(0.04, s * 0.95));
    b.balls.forEach(([dx, dy, dz, br], k) => {
      spherePoints(br, sp, (ux, uy, uz) => {
        const rr = br * (1 + (noise3(ux * 2.5 + k, uy * 2.5, uz * 2.5, b.seed) - 0.5) * 0.3 + (noise3(ux * 11, uy * 11, uz * 11, b.seed + k) - 0.5) * 0.14);
        const x = b.x + dx + ux * rr, y = b.y + dy + uy * rr, z = b.z + dz + uz * rr;
        if (y < b.y - 0.02 || b.balls.some(([ex, ey, ez, er], j) => j !== k && Math.hypot(x - b.x - ex, y - b.y - ey, z - b.z - ez) < er * 0.93)) return;
        g.add(x, y, z, ux, uy, uz, sp * G, 'leaves', (noise3(x * 4, y * 4, z * 4, b.seed + 1) - 0.5) * 1.3 - 0.3 + (noise3(x * 22, y * 22, z * 22, b.seed + 2) - 0.5) * 1.1, KIND.leaf, rand());
      });
    });
  }
  for (const b of plan.berries) {
    if (!near(b, 0.3)) continue;
    const sp = Math.max(0.005, Math.min(0.012, s * 0.5));
    spherePoints(0.026, sp, (ux, uy, uz) => g.add(b.x + b.nx * 0.012 + ux * 0.026, b.y + b.ny * 0.012 + uy * 0.026, b.z + b.nz * 0.012 + uz * 0.026, ux, uy, uz, sp * G, 'apple', uy * 0.5 + 0.4 + (-ux * 0.45 + uy * 0.6 + uz * 0.55 > 0.88 ? 1.2 : 0)));
  }
  return g;
}

// a tiny flower on a blade of grass: five petals and a yellow middle. Its grains sway with the blade
function flower(g, f, r, fam, turn) {
  for (let k = 0; k < 5; k++) {
    const a = turn + (k / 5) * TAU, c = Math.cos(a), s = Math.sin(a);
    for (let u = 0.25; u <= 1; u += 0.13) for (let v = -1; v <= 1; v += 0.34) {
      const w = 0.42 * Math.sin(Math.PI * (0.12 + u * 0.8)), x = u * r, z = v * w * r;
      g.add(f.x + c * x - s * z, f.y + 0.004 * u, f.z + s * x + c * z, c * 0.3, 1, s * 0.3, 0.0062, fam, 0.55 + u * 0.7, KIND.grass, 1);
    }
  }
  spherePoints(r * 0.26, 0.003, (ux, uy, uz) => { if (uy > -0.2) g.add(f.x + ux * r * 0.26, f.y + 0.004 + uy * r * 0.2, f.z + uz * r * 0.26, ux, uy, uz, 0.0055, 'honey', 0.8, KIND.grass, 1); });
}

// the pond's one flower: white outside, pink inside, with a yellow middle
function lily(g, x, y, z) {
  for (const [n, len, up, fam, from] of [[9, 0.055, 0.35, 'bloom', 0], [7, 0.04, 0.8, 'flower', 0.4]]) for (let k = 0; k < n; k++) {
    const a = from + (k / n) * TAU, c = Math.cos(a), s = Math.sin(a);
    for (let u = 0.1; u <= 1; u += 0.075) for (let v = -1; v <= 1; v += 0.25) {
      const w = 0.011 * Math.sin(Math.PI * (0.08 + u * 0.85)), out = u * len, q = v * w;
      g.add(x + c * out - s * q, y + up * out * (0.5 + u * 0.6), z + s * out + c * q, -c * up, 1, -s * up, 0.0058, fam, 0.5 + u * 0.9);
    }
  }
  spherePoints(0.012, 0.003, (ux, uy, uz) => { if (uy > -0.3) g.add(x + ux * 0.012, y + 0.017 + uy * 0.01, z + uz * 0.012, ux, uy, uz, 0.0055, 'honey', 1.2); });
}
