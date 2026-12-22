// The island itself: its shape, its ground, the pond, the ledge across the gap, and every thing on it at
// the start. The server's physics (colliders) and the page's drawing (grains) are both built from this
// file, so what Hornet bumps into is exactly what you see.
//
// Units are metres-ish: Hornet is about 1 tall. y is up. From the default camera, +x is right and -z is
// away from you.

import { fbm2, smoothstep, mix, clamp } from './rng.js';

export const SEED = 1221;

// ---- the shape of the land ----------------------------------------------------------------------------

export const MAIN = {
  x: 0, z: 0, radius: 7.2,
  cliff: 1.15,          // how far the side wall drops below the rim, before the rock underside starts
  depth: 8.2,           // how far below the top the underside's tip hangs
  harmonics: [[2, 0.035, 0.4], [3, 0.055, 1.3], [5, 0.035, 4.1], [7, 0.02, 2.2]],
};

export const POND = { x: 2.4, z: 1.7, r: 1.45, level: -0.16, depth: 0.5 };
export const BANK = 1.4 * POND.r;   // m from its middle: how far out its sloping bank goes. What's put down on it slides in
export const TREE = { x: -2.7, z: -1.5 };
export const REEDS = 2.4;                                 // the way from the pond's middle to its reeds (radians)
// a patch of clay in the pond's bank, across the water from where the camera starts: how far along the bank and up it goes (m)
export const CLAY = { angle: 3.75, along: 0.62, up: 0.34 };
{ const d = POND.r + CLAY.up * 0.55; CLAY.x = POND.x + Math.cos(CLAY.angle) * d; CLAY.z = POND.z + Math.sin(CLAY.angle) * d; }
// how much of the clay shows at (x, z): 1 in the middle of the patch, 0 outside it
export function clayAt(x, z) {
  const d = Math.hypot(x - POND.x, z - POND.z), a = Math.atan2(z - POND.z, x - POND.x) - CLAY.angle;
  const u = (Math.atan2(Math.sin(a), Math.cos(a)) * POND.r) / CLAY.along, v = (d - POND.r - CLAY.up * 0.4) / CLAY.up;
  return Math.max(0, 1 - u * u - v * v);
}

// the ledge: a small rock across a gap, the first objective's place. A plank longer than the gap, laid
// across with both ends resting, reaches it
export const LEDGE = {
  angle: -0.25, gap: 2.2, radius: 1.35, top: -0.02, cliff: 0.7, depth: 3.4,
  harmonics: [[3, 0.05, 2.0], [5, 0.03, 0.7]],
};

export function coastRadius(land, theta) {
  let r = 1;
  for (const [k, a, p] of land.harmonics) r += a * Math.sin(k * theta + p);
  return land.radius * r;
}

{ // place the ledge so its nearest edge is `gap` from the main island's edge
  const a = LEDGE.angle;
  const reach = coastRadius(MAIN, a) + LEDGE.gap + coastRadius({ ...LEDGE, x: 0, z: 0 }, a + Math.PI);
  LEDGE.x = Math.cos(a) * reach;
  LEDGE.z = Math.sin(a) * reach;
}

export const LANDS = [MAIN, LEDGE];

// a worn path from the stump, past the pond, to the edge that faces the ledge
export const PATH = [[0.45, -2.3], [0.75, -1.3], [1.25, -0.45], [2.6, -0.25], [4.1, -0.75], [5.6, -1.3], [6.7, -1.62]];
export const PATH_WIDTH = 0.34;

export function pathDistance(x, z) {
  let best = Infinity;
  for (let i = 0; i < PATH.length - 1; i++) {
    const [ax, az] = PATH[i], [bx, bz] = PATH[i + 1];
    const vx = bx - ax, vz = bz - az;
    const t = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz), 0, 1);
    best = Math.min(best, Math.hypot(x - ax - vx * t, z - az - vz * t));
  }
  return best;
}

// where a point is, relative to a piece of land: 0 at its middle, 1 at its edge
export function landEdge(land, x, z) {
  const dx = x - land.x, dz = z - land.z;
  return Math.hypot(dx, dz) / coastRadius(land, Math.atan2(dz, dx));
}

function mainTop(x, z) {
  const e = landEdge(MAIN, x, z);
  let h = 0.22 * (fbm2(x * 0.32 + 7, z * 0.32 - 3, SEED) - 0.5);
  h += 0.62 * Math.exp(-((x - TREE.x) ** 2 + (z - TREE.z) ** 2) / 5.5);   // the tree's hill
  h += 0.16 * Math.exp(-((x + 1.6) ** 2 + (z - 3.3) ** 2) / 3);           // a rise by the big rock
  h -= 0.28 * smoothstep(0.8, 1.0, e);                                     // the rounded rim
  const pd = Math.hypot(x - POND.x, z - POND.z) / POND.r;                  // the pond's bowl, and its bank
  if (pd < 1) h = Math.min(h, POND.level - 0.03 - POND.depth * (1 - pd * pd));
  else if (pd < BANK / POND.r) h = mix(POND.level - 0.03, h, smoothstep(1.0, BANK / POND.r, pd));
  return h;
}

function ledgeTop(x, z) {
  const e = landEdge(LEDGE, x, z);
  return LEDGE.top + 0.1 * (1 - e * e) + 0.06 * (fbm2(x * 0.9, z * 0.9, SEED + 5) - 0.5) - 0.12 * smoothstep(0.75, 1, e);
}

// the height of the ground at (x, z), or null over the open sky
export function heightAt(x, z) {
  if (landEdge(MAIN, x, z) <= 1) return mainTop(x, z);
  if (landEdge(LEDGE, x, z) <= 1) return ledgeTop(x, z);
  return null;
}

export function landAt(x, z) {
  if (landEdge(MAIN, x, z) <= 1) return MAIN;
  if (landEdge(LEDGE, x, z) <= 1) return LEDGE;
  return null;
}

export function inPond(x, z) {
  return Math.hypot(x - POND.x, z - POND.z) < POND.r;
}

// ---- kinds of things ----------------------------------------------------------------------------------
// fixed: part of the island, never moves. Everything else is a body the physics moves (from milestone 2).
// density is in water = 1, so wood floats and stone sinks.

export const KINDS = {
  tree:    { fixed: true },
  stump:   { fixed: true, radius: 0.45, height: 0.42 },
  lantern: { fixed: true, height: 1.38 },
  bigrock: { fixed: true, radius: 0.62, squash: 0.72 },
  rock:    { radius: 0.27, squash: 0.8, density: 2.6 },
  pebble:  { radius: 0.085, squash: 0.72, density: 2.6 },
  plank:   { thick: 0.07, wide: 0.26, density: 0.55 },     // length is per plank (props.length)
  apple:   { radius: 0.1, density: 0.85 },
  book:    { radius: 0.15, squash: 0.16, tall: 0.26, thick: 0.045, wide: 0.19, density: 0.7 },   // radius and squash: how round things measure it
  shell:   { radius: 0.095, squash: 0.62, density: 1.6 },
  ball:    { radius: 0.105, density: 0.4 },
  gift:    { radius: 0.15, size: 0.22, density: 0.3 },     // a wrapped box, as wide as it's tall
  note:    { radius: 0.11, squash: 0.12, tall: 0.13, thick: 0.02, wide: 0.19, density: 0.5 },
  clay:    { radius: 0.13, density: 1.9 },                   // its shape is in its props (clay.js)
  cord:    { radius: 0.12, long: 1.3, thick: 0.036, density: 0.5, soft: true },     // soft: it bends (cloth.js)
  blanket: { radius: 0.3, wide: 1.1, thick: 0.024, density: 0.4, soft: true },
  seed:    { radius: 0.085, glow: true, fixed: true },
  hornet:  { height: 1.0 },
};

export const SMALL = new Set(['pebble', 'apple', 'shell', 'ball', 'clay']);   // what Hornet can roll, throw and put on top of things
export const SOFT = new Set(['cord', 'blanket']);                     // what bends, and has no shape of its own
export const BIG = new Set(['plank', 'rock']);                        // and what it can only push and pull
// where Hornet's right hand is when he holds something that bends: [to his left, up, ahead] in m
export const GRIP = { cord: [-0.3, 0.56, 0.34], blanket: [-0.36, 0.5, 0.2] };
export const PLANKS = ['plank-short', 'plank-medium', 'plank-long'];  // the ones that were always here. Each has a name of its own

// the tree's crown, as balls around its trunk (dx, dy, dz from the trunk's foot, and radius)
export const CROWN = [
  [0, 2.2, 0, 1.12], [0.78, 1.98, 0.28, 0.8], [-0.7, 2.02, -0.32, 0.84],
  [0.12, 2.62, -0.42, 0.74], [-0.28, 2.5, 0.62, 0.72],
];

// ---- what's on the island at the start ---------------------------------------------------------------

const RAW_THINGS = [
  { id: 'tree', kind: 'tree', x: TREE.x, z: TREE.z },
  { id: 'stump', kind: 'stump', x: 0.45, z: -2.95, props: { rings: 41 } },
  { id: 'lantern', kind: 'lantern', x: 1.42, z: -2.55 },
  { id: 'bigrock', kind: 'bigrock', x: -1.6, z: 3.35, yaw: 0.6 },
  { id: 'rock-1', kind: 'rock', x: 4.5, z: -2.6, yaw: 1.2 },
  { id: 'rock-2', kind: 'rock', x: -4.7, z: -3.0, yaw: 2.3 },
  { id: 'pebble-1', kind: 'pebble', x: 0.45, z: 1.2, yaw: 0.3 },
  { id: 'pebble-2', kind: 'pebble', x: 0.65, z: 3.05, yaw: 1.9 },
  { id: 'pebble-3', kind: 'pebble', x: -0.35, z: 0.55, yaw: 2.7 },
  { id: 'pebble-4', kind: 'pebble', x: 3.9, z: 3.25, yaw: 0.9 },
  { id: 'pebble-5', kind: 'pebble', x: -2.2, z: 1.9, yaw: 1.4 },
  { id: 'pebble-6', kind: 'pebble', x: 5.2, z: 0.55, yaw: 2.1 },
  { id: 'plank-short', kind: 'plank', x: -0.7, z: -1.15, yaw: 0.5, props: { length: 1.1 } },
  { id: 'plank-medium', kind: 'plank', x: 4.55, z: 2.45, yaw: -0.9, props: { length: 1.9 } },
  { id: 'plank-long', kind: 'plank', x: -3.9, z: 1.3, yaw: -0.25, props: { length: 3.2 } },
  { id: 'apple-1', kind: 'apple', spot: 0 },
  { id: 'apple-2', kind: 'apple', spot: 1 },
  { id: 'apple-3', kind: 'apple', spot: 2 },
  { id: 'seed', kind: 'seed', x: LEDGE.x, z: LEDGE.z },
  { id: 'hornet', kind: 'hornet', x: 1.05, z: 0.45, yaw: 0 },
];

function insideCrown(x, y, z, base) {
  return CROWN.some(([dx, dy, dz, r]) => (x - base[0] - dx) ** 2 + (y - base[1] - dy) ** 2 + (z - base[2] - dz) ** 2 < r * r);
}

// where apples grow: directions from the middle of the crown, and how far the leaves bulge out there (m, measured on the
// drawing). Each apple hangs just outside the leaves, so a bud shows too
export const FRUIT_SPOTS = [
  [0.62, -0.5, 0.62, 0.12], [-0.72, -0.42, 0.48, 0.02], [0.28, -0.55, -0.78, 0.06], [0.86, -0.34, -0.22, 0.11], [-0.42, -0.62, -0.5, 0.13],
];

export function fruitSpot(i) {
  const base = [TREE.x, heightAt(TREE.x, TREE.z), TREE.z];
  const [cx, cy, cz] = CROWN[0];
  const [dx, dy, dz, bulge] = FRUIT_SPOTS[i], n = Math.hypot(dx, dy, dz), d = [dx / n, dy / n, dz / n];
  let s = CROWN[0][3] * 0.6;
  while (insideCrown(base[0] + cx + d[0] * s, base[1] + cy + d[1] * s, base[2] + cz + d[2] * s, base) && s < 3) s += 0.02;
  s += bulge - KINDS.apple.radius * 0.6;
  return [base[0] + cx + d[0] * s, base[1] + cy + d[1] * s, base[2] + cz + d[2] * s];
}

// where each thing starts: x, y, z (the middle of a body, or the foot of a fixed thing and of Hornet), its
// turn about the up axis (yaw) and, for planks, how much one end is raised (tilt, about its own width)
export function startingThings() {
  return RAW_THINGS.map((t) => {
    const kind = KINDS[t.kind];
    const thing = { id: t.id, kind: t.kind, yaw: t.yaw || 0, tilt: 0, props: { ...(t.props || {}) } };
    if (t.spot !== undefined) {   // an apple on the tree
      [thing.x, thing.y, thing.z] = fruitSpot(t.spot);
      thing.spot = t.spot;
      return thing;
    }
    const g = heightAt(t.x, t.z);
    if (g === null) throw new Error(`${t.id} is placed over the open sky`);
    thing.x = t.x; thing.z = t.z;
    if (t.kind === 'rock' || t.kind === 'pebble') thing.y = g + kind.radius * kind.squash * 0.82;
    else if (t.kind === 'plank') {
      // lay it along the ground: tilt it so both ends touch (its own x axis, turned by yaw as three.js does)
      const L = thing.props.length, ax = Math.cos(thing.yaw), az = -Math.sin(thing.yaw);
      const h1 = heightAt(t.x - (ax * L) / 2, t.z - (az * L) / 2), h2 = heightAt(t.x + (ax * L) / 2, t.z + (az * L) / 2);
      if (h1 === null || h2 === null) throw new Error(`${t.id} hangs over the open sky`);
      thing.tilt = Math.atan2(h2 - h1, L);
      thing.y = Math.max(g, (h1 + h2) / 2) + KINDS.plank.thick / 2 + 0.01;
    }
    else if (t.kind === 'seed') thing.y = g + 0.2;
    else thing.y = g;   // fixed things and Hornet stand on the ground
    return thing;
  });
}

// what blocks the moonlight, for the shadows worked out once on still ground. Moving things get their
// own shadow (a checker oval under them) instead
export function occluders() {
  const tb = [TREE.x, heightAt(TREE.x, TREE.z), TREE.z];
  const list = CROWN.map(([dx, dy, dz, r]) => ({ type: 'sphere', c: [tb[0] + dx, tb[1] + dy, tb[2] + dz], r: r * 0.92, leafy: true }));
  list.push({ type: 'vcyl', x: tb[0], z: tb[2], r: 0.2, y0: tb[1] - 0.2, y1: tb[1] + 2.0 });
  for (const t of startingThings()) {
    const k = KINDS[t.kind];
    if (t.kind === 'stump') list.push({ type: 'vcyl', x: t.x, z: t.z, r: k.radius, y0: t.y - 0.1, y1: t.y + k.height });
    if (t.kind === 'lantern') {
      list.push({ type: 'vcyl', x: t.x, z: t.z, r: 0.06, y0: t.y, y1: t.y + k.height });
      list.push({ type: 'sphere', c: [t.x + 0.28, t.y + k.height - 0.22, t.z], r: 0.12 });
    }
    if (t.kind === 'bigrock') list.push({ type: 'sphere', c: [t.x, t.y + k.radius * k.squash * 0.3, t.z], r: k.radius * 0.84, squash: k.squash });   // just inside it
  }
  return list;
}
