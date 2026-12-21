// Shapes that the page draws and the physics uses, built the same way on both sides, so what Hornet bumps
// into is exactly what you see. Rocks and pebbles are lumpy, squashed balls: the page covers the outline in
// grains, and the server wraps the same outline in a convex hull for the physics.

import { mulberry32, noise3 } from './rng.js';
import { KINDS, SEED } from './island.js';

export function hashString(s) {
  let h = 2166136261;
  for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// a rock's or pebble's radius in the direction (ux, uy, uz). Its height is squashed afterwards (y * squash)
export function rockRadius(id, kind) {
  const R = KINDS[kind].radius;
  const seed = hashString(`${id}:shape`) % 1000003;
  return (ux, uy, uz) => R * (1 + (noise3(ux * 1.8 + 3, uy * 1.8, uz * 1.8, seed) - 0.5) * 0.3);
}

// how pale or dark a pebble is, -0.7 to 0.7. The ones people add are never as pale or as dark as the two that Hornet knows
// for it (details.js)
export const pebbleShade = (id) => (mulberry32(hashString(id))() - 0.5) * 1.4;

// the big rock by the hill, which never moves
export function bigRockRadius() {
  const R = KINDS.bigrock.radius;
  return (ux, uy, uz) => R * (1 + (noise3(ux * 1.7 + 5, uy * 1.7, uz * 1.7, SEED + 151) - 0.5) * 0.3);
}

// evenly spread directions on a ball (a Fibonacci spiral)
export function ballDirections(count) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count, r = Math.sqrt(1 - y * y), a = i * 2.399963229728653;
    out.push([Math.cos(a) * r, y, Math.sin(a) * r]);
  }
  return out;
}

// points around an outline, for a collider: x, y, z, x, y, z...
export function outlinePoints(radius, squash, count = 64) {
  const out = [];
  for (const [ux, uy, uz] of ballDirections(count)) {
    const r = radius(ux, uy, uz);
    out.push(ux * r, uy * r * squash, uz * r);
  }
  return out;
}

// a turn about the up axis (yaw), then about the thing's own length (tilt). The same as three.js's
// rotation.set(0, yaw, tilt, 'YXZ'), as a quaternion [x, y, z, w]
export function yawTiltQuat(yaw = 0, tilt = 0) {
  const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cz = Math.cos(tilt / 2), sz = Math.sin(tilt / 2);
  return [sy * sz, sy * cz, cy * sz, cy * cz];
}
