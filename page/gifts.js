// What people can leave on the island, drawn out of grains: a shell, a ball, a gift and a note. Like everything else that
// moves, each is drawn around its own middle, inside the shape the physics uses for it (server/world.js). near: finer,
// for a close-up. What shared/details.js says about shells and balls has to be there to see.

import { G, spherePoints, boxPoints, tubePoints } from './grains.js';
import * as I from '../shared/island.js';

const TAU = Math.PI * 2;
const round = (v, by) => ((v % by) + by) % by;

// a snail's shell: a squashed ball, with a groove that winds five times over it, from its mouth to the tip on top. Each
// turn is half as wide as the one before
const TURNS = 5, RIM = 1.28;                     // RIM: how low the groove starts, a little under the middle
export const MOUTH = { down: 1.47, round: -0.28, wide: 0.34, tall: 0.31 };   // where its mouth is, and how big, in radians
export function shell(g, near) {
  const { radius: R, squash } = I.KINDS.shell, sp = near ? 0.0026 : 0.02;
  const m = [Math.sin(MOUTH.down) * Math.cos(MOUTH.round), Math.cos(MOUTH.down), Math.sin(MOUTH.down) * Math.sin(MOUTH.round)];
  spherePoints(R, sp, (ux, uy, uz) => {
    const down = Math.acos(uy), a = Math.atan2(uz, ux), s = Math.tan(down / 2);
    const turn = Math.log2(RIM / Math.max(s, 1e-4)) - (a < 0 ? a + TAU : a) / TAU;   // how many turns in from the mouth
    let r = R, n = [ux, uy, uz], fam = 'mushroom', bias = 0.55;
    // its mouth: pink and smooth, going in, with a pale lip around it
    const q = Math.hypot((round(a - MOUTH.round + Math.PI, TAU) - Math.PI) * Math.sin(down) / MOUTH.wide, (down - MOUTH.down) / MOUTH.tall);
    if (q < 1) {
      r -= R * 0.42 * Math.sqrt(1 - q * q);
      n = [m[0] * 3.4 - ux * 2.4, m[1] * 3.4 - uy * 2.4 + 0.25, m[2] * 3.4 - uz * 2.4];
      fam = 'flower'; bias = 1.05 - (1 - q) * 0.5;
    } else if (q < 1.2) { r += 0.0035; bias = 1.15; }
    else if (turn >= 0 && turn < TURNS) {
      const f = turn - Math.floor(turn), e = 2 * f - 1, wide = R * Math.sin(down) * Math.LN2;   // where it is across this turn, and how wide that is
      r -= 0.2 * wide * (1 - Math.sqrt(1 - e * e));
      // it bulges between the grooves, so it leans to the tip on the near side and away from it on the far side
      const lean = 0.85 * e, c = Math.cos(down);
      n = [ux - lean * c * Math.cos(a), uy + lean * Math.sin(down), uz - lean * c * Math.sin(a)];
      const thin = Math.min(0.1, Math.max(0.022, (near ? 0.62 : 0.3) * sp / wide));
      if (Math.abs(e) > (near ? 0.9 : 0.8)) bias = near ? -0.75 : -0.3;
      else if ([0.27, 0.5, 0.73].some((at) => Math.abs(f - at) < thin)) { fam = near ? 'wood' : 'mushroom'; bias = near ? 0.35 : 0.1; }
    }
    g.add(ux * r, uy * r * squash, uz * r, n[0], n[1] / squash, n[2], sp * G, fam, bias);
  });
  return g;
}

// a blue ball, with two white stripes all the way around that cross on top, and a yellow star between them on one side
export const STAR = [0.66, 0.36, 0.66];
export function ball(g, near) {
  const R = I.KINDS.ball.radius, sp = near ? 0.0042 : 0.021, big = 0.37, notch = 0.4;
  const l = Math.hypot(...STAR), [sx, sy, sz] = STAR.map((v) => v / l), h = Math.hypot(sx, sz);
  const across = [sz / h, 0, -sx / h], up = [-sx * sy / h, h, -sz * sy / h];   // on the ball where the star is
  spherePoints(R, sp, (ux, uy, uz) => {
    const p = ux * across[0] + uy * across[1] + uz * across[2], q = ux * up[0] + uy * up[1] + uz * up[2];
    const k = TAU / 5, turn = Math.abs(round(Math.atan2(p, q) + k / 2, k) - k / 2);   // from the nearest of its five points
    const edge = (big * notch * Math.sin(k / 2)) / (big * Math.sin(turn) / big + notch * Math.sin(k / 2 - turn));
    const star = ux * sx + uy * sy + uz * sz > 0.5 && Math.hypot(p, q) < edge, stripe = Math.min(Math.abs(ux), Math.abs(uz)) < (near ? 0.125 : 0.15);
    const shine = -ux * 0.45 + uy * 0.6 + uz * 0.55 > 0.83 ? 0.7 : 0;
    g.add(ux * R, uy * R, uz * R, ux, uy, uz, sp * G, star ? 'flame' : stripe ? 'bloom' : 'water', (star ? 1.7 : stripe ? 0.6 : 0.85) + shine);
  });
  return g;
}

// a gift: a box in paper with small dots, a ribbon both ways around it, a bow, and a tag. Which paper comes from its id
const PAPERS = [['apple', 'flame'], ['water', 'bloom'], ['flower', 'bloom']];
export function gift(g, seed, near) {
  const { size } = I.KINDS.gift, sp = near ? 0.0052 : 0.023, half = size / 2, w = near ? 0.017 : 0.02, [paper, ribbon] = PAPERS[seed % PAPERS.length];
  boxPoints(size, size, size, sp, (x, y, z, nx, ny, nz) => {
    const band = (ny || nz ? Math.abs(x) < w : false) || (ny || nx ? Math.abs(z) < w : false);
    const u = nx ? z : x, v = ny ? z : y, dot = Math.hypot(round(u + 0.0275, 0.055) - 0.0275, round(v, 0.055) - 0.0275) < 0.0075;
    const edge = [x, y, z].filter((c) => Math.abs(c) > half - sp * 0.6).length > 1;
    const out = band ? 0.004 : 0;
    g.add(x + nx * out, y + ny * out, z + nz * out, nx, ny, nz, sp * G, band ? ribbon : paper, band ? 0.75 : (dot && near ? 1.25 : 0.4) - (edge ? 0.35 : 0));
  });
  // the bow, across a corner so it shows from every side: two loops and two ends
  const c = Math.SQRT1_2, put = (x, y, z, nx, ny, nz) => g.add(x * c - z * c, y, x * c + z * c, nx * c - nz * c, ny, nx * c + nz * c, (near ? 0.0052 : 0.02) * G, ribbon, 0.8);
  for (const side of [1, -1]) {
    const loop = [[0, half + 0.006, 0], [side * 0.03, half + 0.04, 0], [side * 0.07, half + 0.046, 0], [side * 0.082, half + 0.026, 0], [side * 0.05, half + 0.008, 0], [0, half + 0.006, 0]];
    for (const z of near ? [-0.012, -0.006, 0, 0.006, 0.012] : [0]) tubePoints(loop.map(([x, y]) => [x, y, z]), 0.003, 0.003, near ? 0.0052 : 0.022, put);
    tubePoints([[0, half + 0.008, 0], [side * 0.03, half + 0.01, 0.045], [side * 0.034, half + 0.005, 0.085]], near ? 0.006 : 0.004, near ? 0.006 : 0.004, near ? 0.0052 : 0.022, put);
  }
  spherePoints(0.013, near ? 0.004 : 0.02, (x, y, z) => put(x * 0.015, half + 0.014 + y * 0.012, z * 0.015, x, y, z));
  // the tag, lying on top beside the bow
  const tag = near ? 0.0045 : 0.02;
  for (let x = -0.026; x <= 0.026; x += tag) for (let z = -0.017; z <= 0.017; z += tag) {
    const line = near && Math.abs(Math.abs(z) - 0.006) < 0.0025 && Math.abs(x) < 0.017;
    g.add(-0.064 + x, half + 0.008, -0.03 + z, 0, 1, 0, tag * G, line ? 'stone' : 'mushroom', line ? 0 : 1.1);
  }
  return g;
}

// a note: a sheet folded once across the middle, with a few lines of writing and a small red heart. Its top is at +z, away
// from whoever reads it. It's drawn a little thicker than it is, or the grains of the grass it lies on would show through
export function note(g, seed, near) {
  const { wide: W, tall: H, thick: T } = I.KINDS.note, sp = near ? 0.0034 : 0.017, out = near ? 0.006 : 0.024;
  const words = (x, line) => round(Math.sin(line * 7.3 + seed) * 43758.5 + Math.floor((x + W) / 0.017) * 12.9898, 1) > 0.22;   // gaps between its words
  for (let x = -W / 2; x <= W / 2; x += sp) for (let z = -H / 2; z <= H / 2; z += sp) {
    const y = T * 0.9 * (1 - Math.abs(x) / (W / 2)) - T * 0.4, lean = Math.sign(x) * 0.28;
    const line = Math.floor((H / 2 - z) / 0.0175), at = round(H / 2 - z, 0.0175) / 0.0175, end = line === 6 ? -0.01 : W * 0.41 - (line % 3) * 0.012;
    const ink = near && line >= 1 && line <= 6 && at > 0.32 && at < 0.62 && x > -W * 0.41 && x < end && Math.abs(x) > 0.004 && words(x, line);
    const hx = (x - W * 0.32) / 0.0105, hz = (z + H * 0.33) / 0.0105, heart = near ? (hx * hx + hz * hz - 1) ** 3 - hx * hx * hz ** 3 < 0 : Math.hypot(hx, hz) < 1.1;
    g.add(x, y + out, z, lean, 1, 0, sp * G, heart ? 'apple' : ink ? 'stone' : 'mushroom', heart ? 0.9 : ink ? 0.1 : 1.0 - (Math.abs(x) < sp * 0.6 ? 0.5 : 0));
    g.add(x, y - out, z, -lean, -1, 0, sp * G, 'mushroom', 1.9);   // its back: only seen while he holds it up, with light coming through
  }
  return g;
}
