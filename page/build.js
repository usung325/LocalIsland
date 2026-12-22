// Builds the island out of grains, from shared/island.js.
//
// Still things are drawn where they stand: the ground with everything growing on it is one cloud of grains, what's
// under and around the island is another, and the tree, the stump, the lantern, the big rock and the glowing thing have
// one each. Things that move (rocks, pebbles, planks, apples, Hornet) get a cloud each too, in their own space, so the
// page can put them wherever the server says they are.
//
// Everything here is seeded, so every browser builds exactly the same island. What the seed decided (where each blade of
// grass stands, which way the stump's cracks go) is kept in a plan, so the close-up can draw the very same things again,
// finer (near: see fine.js).

import { G, Grains, KIND, spherePoints, boxPoints, tubePoints, facets, facetOf } from './grains.js';
import { shell, ball, gift, note } from './gifts.js';
import { clay, waterIn } from './clay.js';
import { blanket, cord, tied } from './cloth.js';
import { mulberry32, noise2, noise3, fbm2, hash3 } from '../shared/rng.js';
import { hashString, rockRadius, bigRockRadius } from '../shared/shapes.js';
import * as I from '../shared/island.js';

const SPACE = 0.05, S = SPACE;    // how far apart the land's grains are
const TAU = Math.PI * 2;

const norm3 = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
const dot3 = (a, x, y, z) => a[0] * x + a[1] * y + a[2] * z;
const pondDist = (x, z) => Math.hypot(x - I.POND.x, z - I.POND.z) / I.POND.r;
const onPath = (x, z) => I.pathDistance(x, z) < I.PATH_WIDTH * (0.7 + 0.6 * fbm2(x * 3.1, z * 3.1, I.SEED + 21));

export function buildIsland() {
  const t0 = performance.now();
  const rand = mulberry32(I.SEED);
  const land = new Grains(1 << 17), under = new Grains(1 << 17), clouds = { land, under };
  const plan = { blades: [], flowers: [], mushrooms: [], pads: [], reeds: [], bushes: [], berries: [], rubble: [], tree: {}, stump: {}, bigrock: {} };
  const things = I.startingThings();
  const keep = keepOut(things);

  ground(land, I.MAIN, rand);
  ground(land, I.LEDGE, rand);
  sides(under, I.MAIN, rand);
  sides(under, I.LEDGE, rand);
  pondWater(land, rand);
  tufts(land, rand, keep, plan);
  pondPlants(land, rand, plan);
  bushes(land, rand, plan);
  hangers(under, rand);
  rubble(under, rand, plan);

  const bodies = [];
  let lamp = null, seed = null;
  for (const t of things) {
    if (!I.KINDS[t.kind].fixed) { bodies.push({ thing: t, parts: bodyParts(t) }); continue; }
    const g = (clouds[t.id] = new Grains(1 << 13));
    if (t.kind === 'tree') tree(g, t, rand, plan.tree);
    else if (t.kind === 'stump') stump(g, t, rand, plan.stump);
    else if (t.kind === 'lantern') lamp = lantern(g, t, rand);
    else if (t.kind === 'bigrock') bigRock(g, t, rand, plan.bigrock);
    else if (t.kind === 'seed') seed = seedGlow(g, t);
  }
  mushrooms(land, rand, things, plan);
  fireflies(under, rand);
  return { clouds, plan, bodies, lamp, seed, things, ms: Math.round(performance.now() - t0) };
}

// a still thing again, drawn finer, for a close-up. plan: what buildIsland() decided for it
export function nearStill(t, plan, fine) {
  const g = new Grains(1 << 15, fine), rand = mulberry32(hashString(`${t.id}:near`));
  if (t.kind === 'tree') tree(g, t, rand, plan.tree, true);
  else if (t.kind === 'stump') stump(g, t, rand, plan.stump, true);
  else if (t.kind === 'lantern') lantern(g, t, rand, true);
  else if (t.kind === 'bigrock') bigRock(g, t, rand, plan.bigrock, true);
  else if (t.kind === 'seed') seedGlow(g, t, true);
  return g;
}

// ---- the land ----------------------------------------------------------------------------------------

export function material(land, x, y, z, e, rand) {
  const m = earth(land, x, y, z, e, rand), bank = m && land === I.MAIN && I.clayAt(x, z);
  if (!bank || bank < 0.12 + 0.3 * fbm2(x * 6, z * 6, I.SEED + 81)) return m;
  const dug = fbm2(x * 9, z * 9, I.SEED + 83);   // the patch of clay in the pond's bank, with marks where someone dug
  return { fam: 'clay', bias: (pondDist(x, z) < 1.02 ? -0.7 : -0.25) + (hash3(Math.round(x * 500), Math.round(z * 500), 0, 7) - 0.5) * 0.4 + (dug > 0.58 ? -0.75 : dug < 0.4 ? 0.35 : 0) };
}

function earth(land, x, y, z, e, rand) {
  const clump = fbm2(x * 1.05 + 3.3, z * 1.05 - 7.1, I.SEED + 9);
  const jit = (rand() - 0.5) * 0.25;
  if (land === I.LEDGE) {
    const rocky = fbm2(x * 2.5, z * 2.5, I.SEED + 31);
    if (rocky > 0.6) return { fam: 'stone', bias: (rocky - 0.6) * 3 - 0.5 + jit };
    return { fam: 'grass', bias: (clump - 0.5) * 1.2 + jit + (e > 0.97 ? 0.3 : 0) };
  }
  const pd = pondDist(x, z);
  if (pd < 1) {
    if (y < I.POND.level - 0.14) return null;   // deep under the water, never seen
    return { fam: 'soil', bias: -0.3 + jit };
  }
  if (pd < 1.15 + 0.12 * fbm2(x * 4, z * 4, I.SEED + 41)) return { fam: 'stone', bias: (rand() - 0.5) * 1.6 - 0.2 };
  if (onPath(x, z)) return { fam: 'path', bias: (rand() - 0.5) * 0.9 + (clump - 0.5) * 0.6 };
  const td = Math.hypot(x - I.TREE.x, z - I.TREE.z);
  if (td < 0.5 + 0.3 * fbm2(x * 5, z * 5, I.SEED + 51)) return { fam: 'soil', bias: (rand() - 0.5) * 0.8 };
  return { fam: 'grass', bias: (clump - 0.5) * 1.2 + jit + (e > 0.975 ? 0.35 : 0) };
}

// the top of a piece of land: one grain per small square, nudged a little so no grid shows
function ground(g, land, rand) {
  const R = land.radius * 1.12;
  const n = Math.ceil((2 * R) / S);
  const x0 = land.x - R, z0 = land.z - R, row = n + 1;
  const H = new Float32Array(row * row).fill(NaN);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const x = x0 + i * S, z = z0 + j * S;
    if (I.landEdge(land, x, z) <= 1) H[j * row + i] = I.heightAt(x, z);
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5 + (rand() - 0.5) * 0.8) * S;
    const z = z0 + (j + 0.5 + (rand() - 0.5) * 0.8) * S;
    const e = I.landEdge(land, x, z);
    if (e > 1) continue;
    const y = I.heightAt(x, z);
    const h00 = H[j * row + i], h10 = H[j * row + i + 1], h01 = H[(j + 1) * row + i], h11 = H[(j + 1) * row + i + 1];
    let dx = (h10 - h00 + (h11 - h01)) / (2 * S), dz = (h01 - h00 + (h11 - h10)) / (2 * S);
    if (!Number.isFinite(dx)) dx = 0;
    if (!Number.isFinite(dz)) dz = 0;
    const m = material(land, x, y, z, e, rand);
    if (!m) continue;
    g.add(x, y, z, -dx, 1, -dz, S * G, m.fam, m.bias);
    // close steep steps with grains straight below, so no sky shows through
    let low = y;
    for (const h of [h00, h10, h01, h11]) if (Number.isFinite(h) && h < low) low = h;
    for (let yy = y - S * 0.9; yy > low + S * 0.3; yy -= S * 0.9) g.add(x, yy, z, -dx, 0.4, -dz, S * G, m.fam, m.bias - 0.3);
  }
}

// the cliff around a piece of land, then its rocky underside narrowing to a point far below
function sides(g, land, rand) {
  const isMain = land === I.MAIN;
  const cols = Math.ceil((TAU * land.radius * 1.06) / S);
  const tipY = (isMain ? 0 : land.top) - land.depth;
  const SU = 0.08;   // the underside is mostly in shadow, so its grains are a little coarser
  const seed = I.SEED + (isMain ? 61 : 71);
  for (let a = 0; a < cols; a++) {
    const th = ((a + (rand() - 0.5) * 0.6) / cols) * TAU;
    const c = Math.cos(th), s = Math.sin(th);
    const cr = I.coastRadius(land, th);
    const rimY = I.heightAt(land.x + c * cr * 0.995, land.z + s * cr * 0.995);
    const soil = 0.1 + 0.22 * fbm2(th * 6, 0.5, seed);
    const bottom = rimY - land.cliff * (0.8 + 0.4 * fbm2(th * 4.3, 2.5, seed + 1));
    for (let y = rimY - S * 0.4; y > bottom; y -= S * 0.95) {
      const depth = rimY - y;
      const bump = (noise3(c * 5, y * 2.8, s * 5, seed + 2) - 0.5) * 0.12;
      const r = cr + bump + (depth < 0.07 ? 0.025 : 0);
      let fam, bias = (rand() - 0.5) * 0.6;
      if (depth < 0.07) { fam = 'grass'; bias += 0.25; }
      else if (depth < soil) { fam = 'soil'; bias += 0.1; }
      else {
        const band = (((y * 2.6 + 0.4 * fbm2(th * 9, y, seed + 3)) % 1) + 1) % 1;
        fam = band < 0.14 ? 'stone' : 'rock';
        bias += fam === 'stone' ? -0.4 : 0.15;
      }
      g.add(land.x + c * r, y, land.z + s * r, c, 0.12, s, S * G, fam, bias);
    }
    const span = bottom - tipY;
    let t = 0;
    while (t < 1) {
      // a rounded bulb of rock that narrows to a point, with lumps and a few ridges
      // (lumps only ever go inward, so the rock never sticks out past the grass above it)
      const ramp = Math.min(1, t / 0.12);
      const ridge = 1 - 0.05 * ramp * (0.5 + 0.5 * Math.sin(t * 19 + 3 * noise3(c * 2, t * 3, s * 2, seed + 6)));
      const lump = (1 - noise3(c * 3 + 7, t * 5, s * 3, seed + 4) * 0.35 * ramp) * ridge;
      const r = cr * Math.pow(1 - t, 0.8) * lump;
      const k = 0.8 * Math.pow(Math.max(1 - t, 0.01), -0.2) * cr;   // how fast it narrows here
      // the columns crowd together as it narrows, so keep fewer grains there
      if (rand() < (r / cr) * 1.05) {
        const n = noise3(c * 6, t * 9, s * 6, seed + 5);
        const fam = t < 0.06 && n > 0.45 ? 'soil' : 'rock';
        g.add(land.x + c * r, bottom - span * t, land.z + s * r, c * span, -k, s * span, SU * G, fam, (n - 0.5) * 1.2 + 0.75);
      }
      t += SU / Math.hypot(k, span);
    }
  }
}

function pondWater(g, rand) {
  const P = I.POND, R = P.r * 1.05;
  for (let z = P.z - R; z <= P.z + R; z += S) for (let x = P.x - R; x <= P.x + R; x += S) {
    const px = x + (rand() - 0.5) * 0.8 * S, pz = z + (rand() - 0.5) * 0.8 * S;
    if (Math.hypot(px - P.x, pz - P.z) > R) continue;
    const h = I.heightAt(px, pz);
    if (h === null || h > P.level - 0.004) continue;
    g.add(px, P.level, pz, 0, 1, 0, S * G, 'water', -0.8 + (rand() - 0.5) * 0.5, KIND.water, rand());
  }
}

// ---- plants and small things -------------------------------------------------------------------------

function keepOut(things) {
  const list = [];
  for (const t of things) {
    if (t.spot !== undefined || t.kind === 'seed') continue;
    const k = I.KINDS[t.kind];
    if (t.kind === 'plank') list.push({ x: t.x, z: t.z, yaw: t.yaw, hx: t.props.length / 2 + 0.06, hz: k.wide / 2 + 0.06 });
    else list.push({ x: t.x, z: t.z, r: (k.radius || 0.25) + 0.08 });
  }
  return list;
}

function blocked(list, x, z) {
  for (const o of list) {
    const dx = x - o.x, dz = z - o.z;
    if (o.r !== undefined) { if (Math.hypot(dx, dz) < o.r) return true; continue; }
    const c = Math.cos(o.yaw), s = Math.sin(o.yaw);
    if (Math.abs(dx * c - dz * s) < o.hx && Math.abs(dx * s + dz * c) < o.hz) return true;
  }
  return false;
}

function grassSpot(x, z, keep) {
  if (I.landEdge(I.MAIN, x, z) > 0.95 || pondDist(x, z) < 1.3 || onPath(x, z)) return false;
  if (Math.hypot(x - I.TREE.x, z - I.TREE.z) < 0.85) return false;
  return !blocked(keep, x, z);
}

function tufts(g, rand, keep, plan) {
  for (let i = 0; i < 650; i++) {
    const a = rand() * TAU, r = Math.sqrt(rand()) * I.MAIN.radius;
    const x = I.MAIN.x + Math.cos(a) * r, z = I.MAIN.z + Math.sin(a) * r;
    if (!grassSpot(x, z, keep)) continue;
    const y = I.heightAt(x, z);
    const clump = (fbm2(x * 1.05 + 3.3, z * 1.05 - 7.1, I.SEED + 9) - 0.5) * 1.2;
    const blades = 3 + Math.floor(rand() * 3);
    let top = null;
    for (let b = 0; b < blades; b++) {
      const bx = x + (rand() - 0.5) * 0.09, bz = z + (rand() - 0.5) * 0.09;
      const h = 0.05 + rand() * 0.11;
      const lx = (rand() - 0.5) * 0.07, lz = (rand() - 0.5) * 0.07;
      plan.blades.push({ x: bx, y, z: bz, h, lx, lz, bias: clump });
      const steps = Math.max(2, Math.round(h / 0.026));
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        g.add(bx + lx * t * t, y + h * t, bz + lz * t * t, lx, 1, lz, 0.042, 'grass', 0.2 + t * 0.65 + clump, KIND.grass, t);
      }
      if (!top || h > top[3]) top = [bx + lx, y + h, bz + lz, h];
    }
    if (rand() < 0.08) {
      const fam = rand() < 0.55 ? 'flower' : 'bloom';
      g.add(top[0], top[1] + 0.02, top[2], 0, 1, 0, 0.055, fam, 0.9, KIND.grass, 1);
      plan.flowers.push({ x: top[0], y: top[1] + 0.02, z: top[2], fam });
    }
  }
}

function pondPlants(g, rand, plan) {
  const P = I.POND;
  const pads = [[0.42, -0.28, 0.13], [-0.5, 0.4, 0.11], [0.05, 0.62, 0.1]];
  pads.forEach(([dx, dz, r], k) => {
    const cx = P.x + dx * P.r, cz = P.z + dz * P.r;
    const notch = rand() * TAU;
    plan.pads.push({ x: cx, z: cz, r, notch, flower: k === 0 });
    for (let z = -r; z <= r; z += 0.022) for (let x = -r; x <= r; x += 0.022) {
      const d = Math.hypot(x, z);
      if (d > r) continue;
      let ang = Math.atan2(z, x) - notch;
      ang = Math.atan2(Math.sin(ang), Math.cos(ang));
      if (Math.abs(ang) < 0.32 && d > r * 0.15) continue;   // the notch
      g.add(cx + x, P.level + 0.012, cz + z, 0, 1, 0, 0.034, 'leaves', 0.35 + (d / r > 0.85 ? -0.4 : 0) + (rand() - 0.5) * 0.3);
    }
    if (k === 0) {   // a small flower on the first pad
      g.add(cx - 0.02, P.level + 0.05, cz + 0.01, 0, 1, 0, 0.045, 'bloom', 1.2);
      g.add(cx + 0.015, P.level + 0.045, cz - 0.01, 0, 1, 0, 0.04, 'flower', 1.0);
      g.add(cx, P.level + 0.075, cz, 0, 1, 0, 0.035, 'honey', 1.2);
    }
  });
  // reeds on the far shore
  const ra = 2.4, rx = P.x + Math.cos(ra) * P.r * 0.97, rz = P.z + Math.sin(ra) * P.r * 0.97;
  for (let k = 0; k < 11; k++) {
    const x = rx + (rand() - 0.5) * 0.4, z = rz + (rand() - 0.5) * 0.4;
    const y0 = Math.max(I.heightAt(x, z) ?? P.level, P.level);
    const h = 0.32 + rand() * 0.36;
    const lx = (rand() - 0.5) * 0.08, lz = (rand() - 0.5) * 0.08;
    plan.reeds.push({ x, y: y0, z, h, lx, lz, tip: k % 3 === 0 });
    for (let d = 0; d <= h; d += 0.028) {
      const t = d / h;
      g.add(x + lx * t, y0 + d, z + lz * t, lx, 1, lz, 0.036, 'grass', -0.2 + t * 0.7, KIND.grass, t);
    }
    if (k % 3 === 0) for (let d = 0; d < 0.09; d += 0.025) g.add(x + lx, y0 + h + 0.03 + d, z + lz, 0, 1, 0, 0.05, 'bark', 0.5, KIND.grass, 1);
  }
}

const BUSHES = [[-5.5, 2.9, 0.36], [-2.6, 5.6, 0.32], [5.6, 2.6, 0.34], [-6.0, -1.6, 0.4], [3.3, -5.3, 0.3]];

function bushes(g, rand, plan) {
  for (const [bx, bz, br] of BUSHES) {
    const gy = I.heightAt(bx, bz);
    if (gy === null) continue;
    const balls = [[0, br * 0.55, 0, br], [br * 0.6, br * 0.4, br * 0.2, br * 0.72], [-br * 0.5, br * 0.38, -br * 0.25, br * 0.7]];
    const seed = Math.floor(rand() * 1e6);
    plan.bushes.push({ x: bx, y: gy, z: bz, r: br, balls, seed });
    balls.forEach(([dx, dy, dz, r], k) => {
      spherePoints(r, S * 0.85, (ux, uy, uz) => {
        const rr = r * (1 + (noise3(ux * 2.5 + k, uy * 2.5, uz * 2.5, seed) - 0.5) * 0.3);
        const x = bx + dx + ux * rr, y = gy + dy + uy * rr, z = bz + dz + uz * rr;
        if (y < gy - 0.02) return;
        if (balls.some(([ex, ey, ez, er], j) => j !== k && Math.hypot(x - bx - ex, y - gy - ey, z - bz - ez) < er * 0.95)) return;
        if (rand() < 0.012) { g.add(x, y, z, ux, uy, uz, S * G, 'apple', 0.8); plan.berries.push({ x, y, z, nx: ux, ny: uy, nz: uz }); }
        else g.add(x, y, z, ux, uy, uz, S * G, 'leaves', (noise3(x * 4, y * 4, z * 4, seed + 1) - 0.5) * 1.3 - 0.35, KIND.leaf, rand());
      });
    });
  }
}

// roots and vines hanging under the cliff
function hangers(g, rand) {
  for (let k = 0; k < 48; k++) {
    const a = rand() * TAU, c = Math.cos(a), s = Math.sin(a);
    const cr = I.coastRadius(I.MAIN, a);
    const rimY = I.heightAt(I.MAIN.x + c * cr * 0.995, I.MAIN.z + s * cr * 0.995);
    const y0 = rimY - I.MAIN.cliff * (0.5 + rand() * 0.5);
    const len = 0.25 + rand() ** 1.6 * 1.5;
    const vine = rand() < 0.5;
    const ph = rand() * TAU, w = rand();
    for (let d = 0; d < len; d += 0.034) {
      const out = 0.05 + d * 0.05 + Math.sin(d * 3.5 + ph) * 0.035;
      const x = I.MAIN.x + c * (cr + out), z = I.MAIN.z + s * (cr + out);
      if (vine) {
        g.add(x, y0 - d, z, c, 0.2, s, 0.05, 'leaves', -0.1 + (rand() - 0.5) * 0.5, KIND.leaf, w);
        if (rand() < 0.25) g.add(x + (rand() - 0.5) * 0.08, y0 - d - 0.015, z + (rand() - 0.5) * 0.08, c, 0.4, s, 0.045, 'leaves', 0.45, KIND.leaf, w);
      } else {
        g.add(x, y0 - d, z, c, 0.2, s, 0.05, 'bark', -0.35 + (rand() - 0.5) * 0.4);
      }
    }
  }
}

// small rocks floating beside the island, part of its mystery: they bob, and nothing can reach them
const RUBBLE = [[0.95, 1.1, -1.7, 0.22], [2.55, 1.6, -2.7, 0.3], [3.9, 0.9, -1.25, 0.15], [5.0, 1.4, -3.4, 0.26]];

function rubble(g, rand, plan) {
  RUBBLE.forEach(([a, out, y, r], k) => {
    const cr = I.coastRadius(I.MAIN, a) + out;
    const cx = I.MAIN.x + Math.cos(a) * cr, cz = I.MAIN.z + Math.sin(a) * cr;
    plan.rubble.push({ x: cx, y, z: cz, r });
    const dirs = facets(rand, 9);
    const seed = Math.floor(rand() * 1e6);
    spherePoints(r, S * 0.8, (ux, uy, uz) => {
      const n = noise3(ux * 2, uy * 2, uz * 2, seed);
      const rr = r * (1 + (n - 0.5) * 0.4) * (uy > 0 ? 0.75 : 1.2);   // a flat top and a pointed bottom
      const f = facetOf(dirs, ux, uy, uz);
      const top = uy > 0.55 && n > 0.45;
      g.add(cx + ux * rr, y + uy * rr, cz + uz * rr, f[0], f[1], f[2], S * G, top ? 'grass' : 'rock', top ? 0.2 : (n - 0.5) * 1.4 + 0.3, KIND.float, ((k * 7) % 31) / 31);
    });
  });
}

function mushrooms(g, rand, things, plan) {
  const st = things.find((t) => t.kind === 'stump');
  const spots = [[I.TREE.x + 0.62, I.TREE.z + 0.42, 3], [I.TREE.x - 0.5, I.TREE.z + 0.6, 2], [st.x - 0.62, st.z + 0.3, 2]];
  for (const [sx, sz, count] of spots) for (let k = 0; k < count; k++) {
    const x = sx + (rand() - 0.5) * 0.18, z = sz + (rand() - 0.5) * 0.18;
    const y = I.heightAt(x, z);
    if (y === null) continue;
    const h = 0.05 + rand() * 0.05;
    for (let d = 0; d < h; d += 0.02) g.add(x, y + d, z, 0, 1, 0, 0.028, 'mushroom', 0.6);
    const cap = 0.035 + rand() * 0.02;
    plan.mushrooms.push({ x, y, z, h, cap });
    spherePoints(cap, 0.016, (ux, uy, uz) => {
      if (uy < -0.1) return;
      const spot = rand() < 0.12;
      g.add(x + ux * cap, y + h + uy * cap * 0.6, z + uz * cap, ux, uy, uz, 0.03, spot ? 'bloom' : 'apple', spot ? 1.2 : 0.3);
    });
  }
}

function fireflies(g, rand) {
  const ty = I.heightAt(I.TREE.x, I.TREE.z);
  for (let k = 0; k < 12; k++) {
    const a = rand() * TAU;
    let x, y, z;
    if (k < 7) {
      const r = 1.3 + rand() * 0.9;
      x = I.TREE.x + Math.cos(a) * r; z = I.TREE.z + Math.sin(a) * r; y = ty + 0.5 + rand() * 1.7;
    } else {
      const r = rand() * I.POND.r;
      x = I.POND.x + Math.cos(a) * r; z = I.POND.z + Math.sin(a) * r; y = I.POND.level + 0.3 + rand() * 0.7;
    }
    g.add(x, y, z, 0, 1, 0, 0.05, 'honey', 0, KIND.mote, k / 31);
  }
}

// ---- fixed things ------------------------------------------------------------------------------------

function tree(g, t, rand, plan, near = false) {
  const S = near ? 0.028 : SPACE;
  const bx = t.x, by = t.y, bz = t.z;
  const seed = I.SEED + 101;
  const trunkAt = (h) => [bx + 0.06 * Math.sin(h * 1.7), bz + 0.035 * Math.sin(h * 2.4 + 1)];
  const B = near ? 0.014 : S;   // its bark, finer still up close: narrow dark grooves between the ridges
  for (let h = -0.12; h < 2.05; h += B * 0.8) {
    const flare = h < 0.3 ? 0.09 * (1 - (h + 0.12) / 0.42) ** 2 : 0;
    const r = 0.2 - h * 0.035 + flare;
    const [cx, cz] = trunkAt(h);
    const n = Math.max(8, Math.round((TAU * r) / (B * 0.8)));
    for (let k = 0; k < n; k++) {
      const a = ((k + (rand() - 0.5) * 0.4) / n) * TAU;
      const v = Math.sin(a * 7 + h * 1.3 + fbm2(a * 2, h * 3, seed) * 3);
      const groove = !near ? v * 0.55 : v < -0.5 ? -0.9 : 0.35 + v * 0.35;
      g.add(cx + Math.cos(a) * r, by + h, cz + Math.sin(a) * r, Math.cos(a), 0.1, Math.sin(a), B * G, 'bark', groove + (rand() - 0.5) * 0.35);
    }
  }
  for (let k = 0; k < 5; k++) {   // roots, spreading into the ground
    const [a, len] = ((plan.roots ||= [])[k] ||= [(k / 5) * TAU + rand() * 0.6, 0.55 + rand() * 0.35]);
    const mx = bx + Math.cos(a) * len * 0.5, mz = bz + Math.sin(a) * len * 0.5;
    const ex = bx + Math.cos(a) * len, ez = bz + Math.sin(a) * len;
    const path = [[bx + Math.cos(a) * 0.14, by + 0.1, bz + Math.sin(a) * 0.14], [mx, I.heightAt(mx, mz) + 0.03, mz], [ex, I.heightAt(ex, ez) - 0.02, ez]];
    tubePoints(path, 0.075, 0.025, S * 0.8, (x, y, z, nx, ny, nz) => g.add(x, y, z, nx, ny, nz, S * G, 'bark', -0.1 + (rand() - 0.5) * 0.4));
  }
  for (let k = 0; k < 4; k++) {   // branches up into the crown
    const a = (k / 4) * TAU + 0.4;
    const [cx, cz] = trunkAt(1.6);
    const path = [[cx, by + 1.45 + k * 0.08, cz], [bx + Math.cos(a) * 0.45, by + 1.95, bz + Math.sin(a) * 0.45], [bx + Math.cos(a) * 0.8, by + 2.25, bz + Math.sin(a) * 0.8]];
    tubePoints(path, 0.06, 0.025, S * 0.8, (x, y, z, nx, ny, nz) => g.add(x, y, z, nx, ny, nz, S * G, 'bark', -0.3 + (rand() - 0.5) * 0.3));
  }
  // the crown: overlapping balls of leaves, lumpy, only their outside
  const balls = I.CROWN.map(([dx, dy, dz, r]) => [bx + dx, by + dy, bz + dz, r]);
  balls.forEach(([cx, cy, cz, r], k) => {
    spherePoints(r, S * 0.9, (ux, uy, uz) => {
      const rr = r * (1 + (noise3(ux * 2.2 + cx, uy * 2.2 + cy, uz * 2.2 + cz, seed + 3) - 0.5) * 0.26);
      const x = cx + ux * rr, y = cy + uy * rr, z = cz + uz * rr;
      if (balls.some(([ex, ey, ez, er], j) => j !== k && Math.hypot(x - ex, y - ey, z - ez) < er * 0.97)) return;
      if (rand() < 0.07) return;   // ragged
      const clump = noise3(x * 2.6, y * 2.6, z * 2.6, seed + 4);
      g.add(x, y, z, ux, uy + 0.15, uz, S * G, 'leaves', (clump - 0.5) * 1.5 + (rand() - 0.5) * 0.45 + uy * 0.2, KIND.leaf, rand());
    });
    // darker leaves inside, facing in, so a gap shows leaves and not the sky
    spherePoints(r * 0.8, S * 1.5, (ux, uy, uz) => {
      g.add(cx + ux * r * 0.8, cy + uy * r * 0.8, cz + uz * r * 0.8, -ux, -uy, -uz, S * G * 1.3, 'leaves', -0.6 + (rand() - 0.5) * 0.4, KIND.leaf, rand());
    });
  });
}

function stump(g, t, rand, plan, near = false) {
  const { radius: R, height: Ht } = I.KINDS.stump;
  const rings = t.props.rings || 30;
  const top = t.y + Ht, sp = near ? 0.009 : 0.028;
  const seed = I.SEED + 131;
  const edge = (a) => R * (1 + 0.035 * Math.sin(a * 5 + 1.3));
  for (let y = t.y - 0.12; y <= top; y += sp) {
    const flare = y < t.y + 0.1 ? 0.06 * (1 - (y - t.y + 0.12) / 0.22) : 0;
    const n = Math.round((TAU * R) / sp);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU;
      const r = edge(a) + flare;
      const groove = Math.sin(a * 13 + fbm2(a * 3, y * 6, seed) * 4) * 0.55;
      const rim = top - y < sp * 1.2 ? 0.35 : 0;
      g.add(t.x + Math.cos(a) * r, y, t.z + Math.sin(a) * r, Math.cos(a), 0.05, Math.sin(a), sp * G, 'bark', groove + rim + (rand() - 0.5) * 0.3);
    }
  }
  // the cut top and its rings. From afar every five rings read as one band; close up, every ring is there to be counted
  const cracks = (plan.cracks ||= [rand() * TAU, rand() * TAU]);
  const st = 0.02;
  if (near) cutTop(g, t, rand, { R, top, rings, edge, cracks });
  else for (let z = -R; z <= R; z += st) for (let x = -R; x <= R; x += st) {
    const px = x + (rand() - 0.5) * st * 0.6, pz = z + (rand() - 0.5) * st * 0.6;
    const ang = Math.atan2(pz, px);
    const d = Math.hypot(px, pz) / edge(ang);
    if (d > 1) continue;
    let fam = 'ring', bias;
    if (d > WOOD) { fam = 'bark'; bias = 0.4; }
    else {
      const ring = (d / WOOD) * rings;
      bias = (Math.floor(ring / 5) % 2 ? 0.3 : -0.2) + (ring % 5 < 0.6 ? -0.6 : 0) + (rand() - 0.5) * 0.2;
      if (d < 0.05) bias = -1.2;   // the pith
      for (const c of cracks) {
        let da = ang - c;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        if (d > 0.18 && Math.abs(da) * d < 0.012) bias = -1.6;
      }
    }
    g.add(t.x + px, top, t.z + pz, 0, 1, 0, 0.034, fam, bias);
  }
  for (let k = 0; k < 5; k++) {   // roots
    const [a, len] = ((plan.roots ||= [])[k] ||= [(k / 5) * TAU + rand(), 0.32 + rand() * 0.2]);
    const ex = t.x + Math.cos(a) * (R + len), ez = t.z + Math.sin(a) * (R + len);
    const path = [[t.x + Math.cos(a) * (R - 0.05), t.y + 0.08, t.z + Math.sin(a) * (R - 0.05)], [ex, I.heightAt(ex, ez) - 0.02, ez]];
    tubePoints(path, 0.055, 0.02, sp, (x, y, z, nx, ny, nz) => g.add(x, y, z, nx, ny, nz, sp * G, 'bark', -0.1 + (rand() - 0.5) * 0.4));
  }
  // a shelf fungus on its side
  const fa = 2.2, fy = t.y + 0.2, fs = near ? 0.006 : 0.018;
  for (let k = 0; k < 2; k++) {
    for (let u = -0.07; u <= 0.07; u += fs) for (let v = 0; v <= 0.06; v += fs) {
      const out = u * u / 0.0049 + v * v / 0.0036;
      if (out > 1) continue;
      const a = fa + u / R, r = edge(a) + v;
      g.add(t.x + Math.cos(a) * r, fy - k * 0.08, t.z + Math.sin(a) * r, 0, 1, 0, near ? 0.0095 : 0.03, 'mushroom', near ? 0.9 - out * 0.8 : 0.2 - v * 6);
      if (near && out > 0.7) {   // its thick, darker lip
        for (let d = fs; d < 0.022; d += fs) g.add(t.x + Math.cos(a) * r, fy - k * 0.08 - d, t.z + Math.sin(a) * r, Math.cos(a), 0, Math.sin(a), 0.0095, 'mushroom', -0.5 - d * 20);
      }
    }
  }
}

const WOOD = 0.92;   // how far out the stump's wood goes. The rest is bark

// the stump's cut top, close up: as many light bands as it has rings, each with a thin dark line around it, and no two
// quite as wide. Every fifth line is a little darker, so they're easier to count
function cutTop(g, t, rand, { R, top, rings, edge, cracks }) {
  const st = 0.0036;
  const ends = [];   // how far out each ring ends, from 0 in the middle to 1 at the bark
  for (let k = 0, sum = 0; k < rings; k++) ends.push((sum += 0.7 + 0.6 * hash3(k, 3, 0, I.SEED)));
  const all = ends[rings - 1];
  for (let k = 0; k < rings; k++) ends[k] /= all;
  for (let z = -R; z <= R; z += st) for (let x = -R; x <= R; x += st) {
    const px = x + (rand() - 0.5) * st * 0.5, pz = z + (rand() - 0.5) * st * 0.5;
    const ang = Math.atan2(pz, px), d = Math.hypot(px, pz) / edge(ang), w = d / WOOD;
    if (d > 1) continue;
    let fam = 'ring', bias;
    if (w >= 1) { fam = 'bark'; bias = 0.5 - (w - 1) * 6 + (rand() - 0.5) * 0.7; }
    else {
      let k = Math.min(rings - 1, Math.floor(w * rings));
      while (k > 0 && w < ends[k - 1]) k--;
      while (w >= ends[k]) k++;
      const from = k ? ends[k - 1] : 0, f = (w - from) / (ends[k] - from);   // how far through its ring
      const fifth = k % 5 === 4;
      bias = f < (fifth ? 0.6 : 0.66) ? 0.75 - f * 0.9 : fifth ? -1.5 : -0.85;
      bias += (fbm2(px * 9, pz * 9, I.SEED + 7) - 0.5) * 0.7 + (rand() - 0.5) * 0.12;
      if (w < 0.006) bias = -1.6;   // the pith
      for (const c of cracks) {
        let da = ang - c;
        da = Math.atan2(Math.sin(da), Math.cos(da)) + (noise2(d * 22, c * 9, I.SEED) - 0.5) * 0.05;
        if (d > 0.18 && Math.abs(da) * d < 0.0025 + d * 0.0045) { fam = 'dark'; bias = 0.1; }
      }
    }
    g.add(t.x + px, top, t.z + pz, 0, 1, 0, st * G, fam, bias);
  }
}

function lantern(g, t, rand, near = false) {
  const H = I.KINDS.lantern.height, arm = 0.3, sp = near ? 0.008 : 0.025;
  const bs = near ? 0.0075 : 0.022, bg = near ? 0.012 : 0.034;   // the lamp's
  for (let y = t.y - 0.05; y < t.y + 0.12; y += sp) {   // a stone foot
    const r = 0.11 - (y - t.y) * 0.15;
    const n = Math.round((TAU * r) / sp);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU;
      g.add(t.x + Math.cos(a) * r, y, t.z + Math.sin(a) * r, Math.cos(a), 0.2, Math.sin(a), sp * G, 'stone', -0.2 + (rand() - 0.5) * 0.6);
    }
  }
  const iron = (x, y, z, nx, ny, nz) => g.add(x, y, z, nx, ny, nz, sp * G, 'dark', 0.9);
  tubePoints([[t.x, t.y + 0.1, t.z], [t.x, t.y + H, t.z]], 0.032, 0.026, sp, iron);
  tubePoints([[t.x, t.y + H - 0.03, t.z], [t.x + arm, t.y + H - 0.03, t.z]], 0.02, 0.02, sp, iron);
  const lx = t.x + arm, ly = t.y + H - 0.25, lz = t.z, w = 0.15, h = 0.19;
  tubePoints([[lx, t.y + H - 0.03, lz], [lx, ly + h / 2 + 0.03, lz]], 0.01, 0.01, sp, iron);
  // the lamp: glowing glass in a dark frame, under a little roof
  boxPoints(w, h, w, bs, (x, y, z, nx, ny, nz) => {
    const edges = (Math.abs(x) > w / 2 - 0.012) + (Math.abs(y) > h / 2 - 0.012) + (Math.abs(z) > w / 2 - 0.012);
    if (edges >= 2) g.add(lx + x, ly + y, lz + z, nx, ny, nz, bg, 'dark', 0.8);
    else g.add(lx + x, ly + y, lz + z, nx, ny, nz, bg, 'flame', ny !== 0 ? -0.5 : 0.4, KIND.flame, rand());
  });
  for (let k = 0; k < 4; k++) {
    const s = 0.11 - k * 0.028;
    boxPoints(s * 2, near ? 0.022 : 0.012, s * 2, bs, (x, y, z, nx, ny, nz) => g.add(lx + x, ly + h / 2 + 0.015 + k * 0.022 + y, lz + z, nx, ny, nz, bg, 'dark', 0.6));
  }
  return { x: lx, y: ly, z: lz };
}

function bigRock(g, t, rand, plan, near = false) {
  const S = near ? 0.017 : SPACE;
  const { radius: R, squash } = I.KINDS.bigrock;
  const cy = t.y + R * squash * 0.3;
  const dirs = (plan.dirs ||= facets(rand, 14));
  const seed = I.SEED + 151;
  const radius = bigRockRadius();   // the same outline the physics uses
  const c = Math.cos(t.yaw), s = Math.sin(t.yaw);
  spherePoints(R, S * 0.8, (ux, uy, uz) => {
    const rr = radius(ux, uy, uz);
    const n = (rr / R - 1) / 0.3 + 0.5;
    const lx = ux * rr, ly = uy * rr * squash, lz = uz * rr;
    const x = t.x + lx * c + lz * s, z = t.z - lx * s + lz * c, y = cy + ly;
    const gh = I.heightAt(x, z);
    if (gh !== null && y < gh - 0.04) return;
    const f = facetOf(dirs, ux, uy, uz);
    const fx = f[0] * 0.8 + ux * 0.2, fy = (f[1] * 0.8 + uy * 0.2) / squash, fz = f[2] * 0.8 + uz * 0.2;
    const moss = uy > 0.4 && noise3(x * 4, y * 4, z * 4, seed + 1) > 0.66 - (uy - 0.4) * 0.6;   // the nearer the top, the more of it
    g.add(x, y, z, fx * c + fz * s, fy, -fx * s + fz * c, S * G, moss ? 'leaves' : 'stone',
      moss ? 0.25 + (rand() - 0.5) * 0.5 : (n - 0.5) * 1.2 - 0.05 + (rand() - 0.5) * 0.25);
  });
}

// a placeholder for what waits on the ledge (still to decide): a seed that glows, with motes around it
function seedGlow(g, t, near = false) {
  spherePoints(0.075, near ? 0.0055 : 0.016, (ux, uy, uz) => g.add(t.x + ux * 0.065, t.y + uy * 0.095, t.z + uz * 0.065, ux, uy, uz, near ? 0.01 : 0.03, 'seed', 0.2 + uy * 0.6, KIND.glow, 0.5));
  for (let k = 0; k < 4; k++) g.add(t.x, t.y, t.z, 0, 1, 0, near ? 0.018 : 0.04, 'seed', 0, KIND.mote, (16 + k * 4) / 31);
  return { x: t.x, y: t.y, z: t.z };
}

// ---- things that move: each in its own space, centred on itself (Hornet: on its feet) -----------------

// near: finer, for a close-up. fine: how many times finer its grains' sizes are kept. A cord's and a blanket's grains only
// say where on it they are: bend.js has the material that puts them in their places
export function bodyParts(t, near = false, fine = 1) {
  const rand = mulberry32(hashString(t.id));
  const cloud = (n) => new Grains(n, fine);
  if (t.kind === 'rock') return [{ name: 'body', grains: rock(cloud(1024), t, rand, near ? 0.011 : 0.032, -0.1) }];
  if (t.kind === 'pebble') return [{ name: 'body', grains: rock(cloud(1024), t, rand, near ? 0.0045 : 0.022, (rand() - 0.5) * 1.4) }];
  if (t.kind === 'plank') return [{ name: 'body', grains: plank(cloud(4096), rand, t.props, near) }];
  if (t.kind === 'clay') return [{ name: 'body', grains: clay(cloud(2048), t, hashString(t.id), near) }, ...(t.water ? [{ name: 'water', grains: waterIn(cloud(512), t, hashString(t.id), near) }] : [])];
  if (t.kind === 'cord') return [t.tie ? { name: 'tied', grains: tied(cloud(1024), t.tie, hashString(t.id) % 9973, near) } : { name: 'body', grains: cord(cloud(512), hashString(t.id) % 9973, near) }];
  if (t.kind === 'blanket') return [{ name: 'body', grains: blanket(cloud(4096), hashString(t.id), near, t.props) }];
  if (t.kind === 'apple') return [{ name: 'body', grains: apple(cloud(512), rand, near) }];
  if (t.kind === 'shell') return [{ name: 'body', grains: shell(cloud(1024), near) }];
  if (t.kind === 'ball') return [{ name: 'body', grains: ball(cloud(1024), near) }];
  if (t.kind === 'gift') return [{ name: 'body', grains: gift(cloud(2048), hashString(t.id), near) }];
  if (t.kind === 'note') return [{ name: 'body', grains: note(cloud(1024), hashString(t.id), near) }];
  if (t.kind === 'book') return book(cloud, hashString(t.props?.title || t.id), near);
  if (t.kind === 'hornet') return hornet(cloud, near);
  throw new Error('no drawing for ' + t.kind);
}

// a rock or a pebble: its outline comes from shared/shapes.js, the same one its collider is made from
function rock(g, t, rand, sp, shift) {
  const { radius: R, squash } = I.KINDS[t.kind];
  const radius = rockRadius(t.id, t.kind);
  const dirs = facets(rand, 11);
  spherePoints(R, sp, (ux, uy, uz) => {
    const r = radius(ux, uy, uz);
    const n = (r / R - 1) / 0.3 + 0.5;
    const f = facetOf(dirs, ux, uy, uz);
    g.add(ux * r, uy * r * squash, uz * r, f[0] * 0.8 + ux * 0.2, (f[1] * 0.8 + uy * 0.2) / squash, f[2] * 0.8 + uz * 0.2, sp * G, 'stone', (n - 0.5) + shift - 0.2);
  });
  return g;
}

// a piece of one that broke (props.ends: which ends are broken, [at -x, at +x]) has a splintered end there, without nails.
// props.cut says where in the whole plank it was, so its splinters fit those of the other piece
function plank(g, rand, { length: L, ends = [0, 0], cut = [0, 0], of = '' }, near) {
  const { thick: T, wide: W } = I.KINDS.plank;
  const sp = near ? 0.0095 : 0.026;
  const seed = Math.floor(rand() * 1e6);
  const splinter = [0, 1].map((k) => (ends[k] ? hashString(`${of} ${Math.round(cut[k] * 20)}`) % 9973 : 0));
  // how far past its end the wood goes, for one strand of it: some long, some short, and all in all a little less than it was
  const torn = (k, y, z) => { const s = Math.floor((z / W + 0.5) * 11), h = hash3(s, Math.floor((y / T + 0.5) * 2.99), 0, splinter[k]); return (h * h - 0.35) * 0.15 - 0.028 + (noise2(z * 90, y * 90, splinter[k]) - 0.5) * 0.02; };
  boxPoints(L, T, W, sp, (x, y, z, nx, ny, nz) => {
    const end = x > 0 ? 1 : 0, broken = ends[end];
    let more = 0, raw = false;
    if (broken) {   // the last bit of it is drawn out to its splinters, or stops short of them. It's pale inside
      const past = torn(end, y, z) * (end ? 1 : -1), k = Math.max(0, 1 - (L / 2 - Math.abs(x)) / 0.13);
      x += past * k;
      raw = !!nx || k > 0.55 + (hash3(Math.floor((z / W + 0.5) * 22), 0, 3, splinter[end]) - 0.5) * 0.5;
      if (raw) more = 0.35;
      if (nx) { nx += rand() - 0.5; nz += rand() - 0.5; }
    }
    const grain = Math.sin((z / W) * Math.PI * 5 + fbm2(x * 1.5, z * 9, seed) * 4) * 0.45;
    const edge = (!broken && Math.abs(x) > L / 2 - sp * 0.6) || Math.abs(z) > W / 2 - sp * 0.6 ? -0.35 : 0;
    const nx_ = Math.abs(x) - (L / 2 - 0.08), nz_ = Math.abs(z) - W * 0.25;
    const nail = ny > 0.5 && !broken && (near ? Math.hypot(nx_, nz_) < 0.016 : Math.abs(nx_) < 0.016 && Math.abs(nz_) < 0.016);
    if (nail) g.add(x, near ? y + 0.004 : y, z, nx, ny, nz, sp * G, near ? 'stone' : 'dark', near ? -0.5 - (nx_ + nz_) * 45 : 0.6);
    else g.add(x, y, z, nx, ny, nz, sp * G, raw ? 'ring' : 'wood', grain * (raw ? 0.6 : 1) + edge + more + (rand() - 0.5) * 0.3);
  });
  return g;
}

function apple(g, rand, near) {
  const R = I.KINDS.apple.radius, sp = near ? 0.0055 : 0.022;
  spherePoints(R, sp, (ux, uy, uz) => {
    const r = R * (1 - (uy > 0.85 ? (uy - 0.85) * 0.6 : 0));   // a dip at the top
    const shine = -ux * 0.45 + uy * 0.6 + uz * 0.55;
    g.add(ux * r, uy * r * 0.94, uz * r, ux, uy, uz, sp * G, 'apple', (rand() - 0.5) * 0.4 + (shine > 0.8 ? 0.8 : 0));
  });
  if (near) {   // its stem, bent a little, and the leaf on it with a line down the middle
    tubePoints([[0, R * 0.8, 0], [0.004, R * 1.02, 0], [0.012, R * 1.3, 0.002]], 0.006, 0.005, 0.0042, (x, y, z, nx, ny, nz) => g.add(x, y, z, nx, ny, nz, 0.0075, 'bark', 0.3));
    for (let u = 0; u <= 1; u += 0.07) for (let v = -1; v <= 1; v += 0.2) {
      const w = 0.018 * Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.08));
      g.add(0.006 + u * 0.062, R * 1.04 + 0.022 * Math.sin(u * 2.2) - Math.abs(v) * w * 0.35, 0.006 + v * w, 0.2, 1, v * 0.5, 0.0085, 'leaves', Math.abs(v) < 0.12 ? 1.5 : 0.75 - Math.abs(v) * 0.5);
    }
    return g;
  }
  for (let k = 0; k < 3; k++) g.add(0.004 * k, R * 0.9 + k * 0.022, 0, 0, 1, 0, 0.028, 'bark', 0.2);
  g.add(0.03, R * 0.98, 0.01, 0.3, 1, 0, 0.035, 'leaves', 0.6);
  g.add(0.05, R, 0.012, 0.3, 1, 0, 0.03, 'leaves', 0.3);
  return g;
}

// a book, in three parts: closed, open with a page of writing on each side, and the leaf that turns while it's read.
// Its cover's colour comes from its title: one that shows up on the stump and in the grass. Closed, its spine is on the left (-x). Open, the spine is at x = 0 and the
// top of the pages is +z, away from the reader
const COVERS = ['apple', 'water', 'flower', 'seed', 'mist'];
function book(cloud, seed, near) {
  const { wide: W, thick: T, tall: H } = I.KINDS.book, sp = near ? 0.0055 : 0.017, gs = sp * G;
  const rand = mulberry32(seed), cover = COVERS[seed % COVERS.length];
  const closed = cloud(2048), open = cloud(4096), leaf = cloud(1024);
  boxPoints(W, T, H, sp, (x, y, z, nx, ny, nz) => {
    const paper = ny === 0 && nx >= 0 && Math.abs(y) < T / 2 - 0.006;   // the pages' edges, on every side but the spine
    const gold = ny > 0.5 && Math.abs(z - H * 0.22) < 0.012 && Math.abs(x) < W * 0.27;   // a line where a title would be
    if (paper) closed.add(x * 0.97, y, z * 0.98, nx, ny, nz, gs, 'mushroom', 0.5 + (rand() - 0.5) * 0.5);
    else closed.add(x, y, z, nx, ny, nz, gs, gold ? 'flame' : cover, gold ? 0.6 : 0.35 + (rand() - 0.5) * 0.3);
  });
  const rise = (u) => 0.016 * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.9));   // the pages arch a little beside the spine
  for (const side of [1, -1]) {
    for (let x = 0; x <= W + 0.008; x += sp) for (let z = -H / 2 - 0.008; z <= H / 2 + 0.008; z += sp) open.add(side * x, -0.012, z, 0, -1, 0, gs, cover, 0.3);
    for (let x = 0.004; x <= W; x += sp * 0.9) for (let z = -H / 2; z <= H / 2; z += sp * 0.9) {
      const u = x / W, line = Math.abs(((z / 0.036) % 1 + 1) % 1 - 0.5) < 0.24 && u > 0.14 && u < 0.88 && Math.abs(z) < H * 0.4 && rand() > 0.16;
      open.add(side * x, rise(u), z, -side * Math.cos(Math.PI * u) * 0.35, 1, 0, gs * 0.95, line ? 'stone' : 'bloom', line ? 0.2 : 0.75);
    }
    for (let z = -H / 2; z <= H / 2; z += sp) open.add(side * (W + 0.002), 0, z, side, 0.2, 0, gs, 'mushroom', 0.4);
  }
  for (let x = 0.006; x <= W; x += sp * 0.9) for (let z = -H / 2; z <= H / 2; z += sp * 0.9) {
    for (const up of [1, -1]) leaf.add(-x, up * 0.003, z, 0, up, 0, gs * 0.95, 'bloom', 0.9);
  }
  return [{ name: 'closed', grains: closed }, { name: 'open', grains: open }, { name: 'leaf', grains: leaf }];
}

// Hornet, a placeholder until Yoo Sung's sketch: a round honey body with a dark band, two eyes, two
// antennae, two feet, and two hands that float beside it. It faces +z. About 1 tall: 15 cells from the
// starting view. Denser grains than the world, so its parts read as smooth flat blocks of colour
function hornet(cloud, near) {
  const body = cloud(8192), eyes = cloud(512), lids = cloud(256);
  const sp = near ? 0.0085 : 0.021, gs = sp * 1.8;
  const cy = 0.47, R = 0.31;
  const eyeDirs = [norm3([0.34, 0.3, 0.89]), norm3([-0.34, 0.3, 0.89])];
  const shines = [norm3([0.29, 0.38, 0.88]), norm3([-0.39, 0.38, 0.84])];
  const cheeks = [norm3([0.52, 0.05, 0.85]), norm3([-0.52, 0.05, 0.85])];
  spherePoints(R, sp, (ux, uy, uz) => {
    const y = cy + uy * R * 0.97;
    let fam = 'honey', bias = 0.3;
    const eye = eyeDirs.find((e) => dot3(e, ux, uy, uz) > 0.988);
    if (eye) {   // its eyes, open, and shut (a slit, a little low): parts of their own, so they can blink
      const shine = shines.some((e) => dot3(e, ux, uy, uz) > 0.9985);
      eyes.add(ux * R * 1.012, y, uz * R * 1.012, ux, uy, uz, gs, shine ? 'bloom' : 'dark', shine ? 2 : 0);
      if (Math.abs(uy - (eye[1] - 0.02)) < 0.035) lids.add(ux * R * 1.012, y, uz * R * 1.012, ux, uy, uz, gs, 'dark', 0.3);
    } else if (cheeks.some((e) => dot3(e, ux, uy, uz) > 0.993)) { fam = 'flower'; bias = 0.5; }
    else if (y > 0.33 && y < 0.42) { fam = 'dark'; bias = 0.5; }
    body.add(ux * R, y, uz * R, ux, uy, uz, gs, fam, bias);
  });
  for (const sx of [1, -1]) {
    spherePoints(0.085, sp, (ux, uy, uz) => body.add(sx * 0.11 + ux * 0.075, 0.05 + uy * 0.05, 0.02 + uz * 0.1, ux, uy, uz, gs, 'dark', 0.8));
    const stalk = [[sx * 0.07, 0.74, 0], [sx * 0.12, 0.87, 0.03], [sx * 0.2, 0.97, 0.07]];
    tubePoints(stalk, 0.01, 0.01, sp, (x, y, z, nx, ny, nz) => body.add(x, y, z, nx, ny, nz, near ? 0.013 : 0.032, 'dark', 0.7));
    spherePoints(0.038, sp * 0.8, (ux, uy, uz) => body.add(sx * 0.2 + ux * 0.038, 0.99 + uy * 0.038, 0.07 + uz * 0.038, ux, uy, uz, gs, 'honey', 0.9));
  }
  const hand = () => {
    const h = cloud(512);
    spherePoints(0.075, sp, (ux, uy, uz) => h.add(ux * 0.075, uy * 0.07, uz * 0.075, ux, uy, uz, gs, 'honey', 0.6));
    return h;
  };
  return [
    { name: 'body', grains: body, offset: [0, 0, 0] },
    { name: 'eyes', grains: eyes, offset: [0, 0, 0] },
    { name: 'lids', grains: lids, offset: [0, 0, 0] },
    { name: 'handL', grains: hand(), offset: [0.43, 0.4, 0.07] },   // its left: Hornet faces +z
    { name: 'handR', grains: hand(), offset: [-0.43, 0.4, 0.07] },
  ];
}
