// Cords and blankets, for both sides: how many points each has, and how they're laid out. The physics moves the points
// (server/soft.js), and the page draws the thing through them (page/build.js).
//
//   a cord:    POINTS.cord points in a row, from one end to the other
//   a blanket: ACROSS by ACROSS points, row after row. Its first row is the edge at -z, and each row goes from -x to +x

import { KINDS } from './island.js';

export const ACROSS = 10;
export const POINTS = { cord: 16, blanket: ACROSS * ACROSS };

// the points of one lying straight and flat around its middle, turned by yaw: x, y, z, x, y, z... in m
export function laidOut(kind, yaw = 0, [x, y, z] = [0, 0, 0]) {
  const k = KINDS[kind], c = Math.cos(yaw), s = Math.sin(yaw), out = [];
  const put = (u, v) => out.push(x + u * c + v * s, y, z - u * s + v * c);
  if (kind === 'cord') for (let i = 0; i < POINTS.cord; i++) put((i / (POINTS.cord - 1) - 0.5) * k.long, 0);
  else for (let j = 0; j < ACROSS; j++) for (let i = 0; i < ACROSS; i++) put((i / (ACROSS - 1) - 0.5) * k.wide, (j / (ACROSS - 1) - 0.5) * k.wide);
  return out;
}

// a blanket's triangles, facing up when it lies flat
export function triangles() {
  const out = [];
  for (let j = 0; j + 1 < ACROSS; j++) for (let i = 0; i + 1 < ACROSS; i++) {
    const a = j * ACROSS + i, b = a + 1, c = a + ACROSS, d = c + 1;
    out.push(a, c, b, b, c, d);
  }
  return out;
}

export function middleOf(pts) {
  const n = pts.length / 3, m = [0, 0, 0];
  for (let i = 0; i < pts.length; i++) m[i % 3] += pts[i] / n;
  return m;
}
