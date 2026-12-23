// Bakes the land (geo.mjs) into splats, a square of it at a time: the ground, the cliffs, and the rock underneath.
/* global KIT, makeBuilder, makeSculpt */
import * as G from './geo.mjs';
import { COLOURS, AT, town, shift } from './slots.mjs';
import { SUN } from './bake.mjs';

const clamp = (v) => Math.max(0, Math.min(1, v)), rise = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, { chance, rough, smooth } = G;
const WARM = town.WARM;

// ---- shadows on the ground: from the houses, and from the ridge and the cliffs ----
const BALLS = [[1.5, 3.0], [3.7, 2.3], [5.3, 1.5], [6.8, 0.75]];   // a shell, roughly: how high, how wide
const HOUSES = G.STUFF.filter((s) => s.r >= 2 && !s.lean), rocks = new Map();
const coarse = (x, z) => { const i = Math.round(x / 1.2), j = Math.round(z / 1.2), k = i * 8192 + j; let v = rocks.get(k); if (v === undefined) rocks.set(k, (v = G.rimBody(i * 1.2, j * 1.2) > 0 ? G.surface(i * 1.2, j * 1.2) : -99)); return v; };
function sunlit(x, y, z) {
  let light = 1;
  for (const h of HOUSES) {
    if (h.on !== 'surface' || Math.hypot(h.x - x, h.z - z) > 17) continue;
    for (const [up, wide] of h.model === 'broken' ? BALLS.slice(0, 2) : BALLS) {
      const dx = h.x - x, dy = h.y + up * h.size - y, dz = h.z - z, along = dx * SUN[0] + dy * SUN[1] + dz * SUN[2]; if (along < 0) continue;
      light = Math.min(light, rise(0.88, 1.06, Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - along * along)) / (wide * h.size)));
    }
  }
  for (let t = 1.6; t < 34 && light > 0; t += 1.1) light = Math.min(light, rise(-0.1, 0.9, y + 0.35 + t * SUN[1] - coarse(x + t * SUN[0], z + t * SUN[2])));
  return light;
}
const glow = (x, z) => { let sum = 0; for (const [a, b, r, s] of G.POOLS) { const d = Math.hypot(x - a, z - b) / r; if (d < 1) sum += (1 - d) * s; } return sum; };

// values on a fine lattice, worked out when they're first needed, and read smoothly in between
function lattice(f, { x0, x1, z0, z1 }, step = 0.2, pad = 3) {
  const w = Math.ceil((x1 - x0 + 2 * pad) / step) + 2, d = Math.ceil((z1 - z0 + 2 * pad) / step) + 2, v = new Float32Array(w * d).fill(NaN);
  const get = (i, j) => { const a = Math.max(0, Math.min(w - 1, i)), b = Math.max(0, Math.min(d - 1, j)), k = b * w + a; if (v[k] !== v[k]) v[k] = f(x0 - pad + a * step, z0 - pad + b * step); return v[k]; };
  return (x, z) => { const a = (x - x0 + pad) / step, b = (z - z0 + pad) / step, i = Math.floor(a), j = Math.floor(b), u = a - i, t = b - j; return (get(i, j) * (1 - u) + get(i + 1, j) * u) * (1 - t) + (get(i, j + 1) * (1 - u) + get(i + 1, j + 1) * u) * t; };
}

// ---- what it's made of ----
const layers = (x, y, z) => Math.sin(y * 2.7 + smooth(x * 0.13, z * 0.13) * 9) * 0.5 + (smooth(x * 0.5 + y * 0.35, z * 0.5 - y * 0.25) - 0.5);
const paving = (x, z) => {   // flat stones: which one a spot is on, or 0 between them
  const S = 0.72, i = Math.floor(x / S), j = Math.floor(z / S); let a = 9, b = 9, own = 0;
  for (let p = i - 1; p <= i + 1; p++) for (let q = j - 1; q <= j + 1; q++) { const d = Math.hypot(x / S - p - 0.5 - (chance(p, q, 6) - 0.5) * 0.5, z / S - q - 0.5 - (chance(p, q, 7) - 0.5) * 0.5); if (d < a) { b = a; a = d; own = chance(p, q, 8); } else if (d < b) b = d; }
  return b - a > 0.16 && own > 0.16 ? own : 0;
};
const ROCK = { r: [0, 1, 2, 3], g: WARM, mod: (x, y, z) => layers(x, y, z) * 0.24 - 0.04 + Math.min(0, y + 6) * 0.012 };
const lean = (x, z) => (G.surface(x + 0.7, z - 0.35) - G.surface(x - 0.7, z + 0.35)) / 1.56;   // how much the ground leans towards the low sun
const DUNE = { r: [7, 8, 9, 4], mod: (x, y, z) => Math.sin((x * 0.9 + z * 0.35 + rough(x * 0.12, z * 0.12) * 7) * 4.2) * 0.07 + (rough(x * 0.4, z * 0.4) - 0.5) * 0.22 + (x < -40 ? Math.max(-0.3, Math.min(0.34, lean(x, z) * 1.5)) : 0) };
const GRASS = { r: [10, 11, 12, 13], mod: (x, y, z) => (rough(x * 0.3, z * 0.3) - 0.5) * 0.5 - 0.06 }, GOLD = { r: [11, 12, 14, 15], mod: GRASS.mod };
const STONES = { r: [2, 3, 4, 5], mod: (x, y, z) => (paving(x, z) - 0.6) * 0.35 - 0.05 }, EARTH = { r: [6, 7, 7, 8], mod: (x, y, z) => (rough(x * 1.7, z * 1.7) - 0.5) * 0.3 };
const LIT = { r: [23, 24, 25] }, gold = (x, z) => rough(x * 0.14 + 31, z * 0.14 + 5) > 0.565 + (chance(Math.round(x * 3), Math.round(z * 3)) - 0.5) * 0.09;
const ragged = (x, z) => 0.5 + (chance(Math.round(x * 5), Math.round(z * 5), 2) - 0.5) * 0.5;

function materials(layer, sun, under) {
  const m = (o) => ({ ...o, r: o.r.map((c) => c + AT.town), ...(o.g && { g: o.g.map((c) => c + AT.town) }) }), [rock, dune, grass, golden, stones, earth] = [ROCK, DUNE, GRASS, GOLD, STONES, EARTH].map(m);
  // where a lamp or a fire shines: takes the moonlight back off, and puts its own light there
  const lit = m({ ...LIT, mod: (x, y, z, ny) => glow(x, z) * 0.95 + (G.onPath(x, z, layer) > 0 ? (paving(x, z) ? paving(x, z) * 0.25 : -0.2) : (rough(x * 1.3, z * 1.3) - 0.5) * 0.4) - 0.4 - sun * SUN[1] * sunlit(x, y, z) });
  return {
    grass, golden, lit,
    at(x, y, z, nx, ny) {
      if (ny < 0.66) return rock;
      const path = G.onPath(x, z, layer);
      if (layer === 'surface' && glow(x, z) > 0.14 + 0.24 * chance(Math.round(x * 9), Math.round(z * 9), 9)) return lit;
      if (path > 0) return paving(x, z) ? stones : earth;
      const g = layer === 'surface' ? G.green(x, z) : G.green(x + 60, z + 20) * 0.6; return g > ragged(x, z) ? (gold(x, z) ? golden : grass) : dune;
    },
  };
}

// a square of a layer. fine: with tufts, flowers and pebbles, for close by
export function bakeSquare(layer, i, j, { fine = true } = {}) {
  const T = G.TILE, box = { x0: i * T, x1: (i + 1) * T, z0: j * T, z1: (j + 1) * T }, L = G.LAYERS[layer], hole = layer === 'surface';
  const top = lattice(L.top, box, fine ? 0.13 : 0.3), body = lattice(hole ? G.rimBody : L.rim, box, 0.25), under = lattice((x, z) => L.under(x, z, body(x, z)), box, 0.5);
  const rim = hole ? (x, z) => Math.min(body(x, z), Math.hypot(x - G.SHAFT.x, z - G.SHAFT.z) - G.SHAFT.r) : body;
  let some = false; for (let x = box.x0 - 0.5; x <= box.x1 + 0.5 && !some; x += 0.5) for (let z = box.z0 - 0.5; z <= box.z1 + 0.5; z += 0.5) if (rim(x, z) > -0.3) { some = true; break; }
  if (!some) return null;
  const bulge = (x, y, z) => layers(x, y, z) * 0.62 * rise(0, 0.9, top(x, z) - y), res = fine ? 0.17 : 0.4, wall = fine ? 0.25 : 0.55, low = fine ? 0.6 : 1.1, SUNK = 0.5;
  const mouth = (x, y, z) => hole && z > G.MOUTH.z - 3 && z < G.MOUTH.z + 3 && Math.abs(x - G.MOUTH.x) < G.MOUTH.wide && y < -12 + G.MOUTH.tall * Math.sqrt(Math.max(0, 1 - ((x - G.MOUTH.x) / G.MOUTH.wide) ** 4 * 0.6)) && y > -13.2;
  const B = makeBuilder(2, COLOURS), S = KIT.sculpt(makeSculpt(B)), pick = materials(layer, SUNK);
  const rooms = hole ? G.STUFF.filter((s) => (s.r >= 2 && !s.lean) && Math.abs(s.x - box.x0 - T / 2) < T && Math.abs(s.z - box.z0 - T / 2) < T) : [], indoors = (x, z) => rooms.some((h) => Math.hypot(h.x - x, h.z - z) < 2.35 * h.size);   // no grass grows in a house
  const covered = (x, z) => layer === 'shelf' && G.rimBody(x, z) > 0.8 && G.surface(x, z) > -9;   // the shelf ends under the cliff, or it would be seen from inside the cave
  Object.assign(S, { sun: SUN, sunK: SUNK, shSteps: 0, mask: sunlit, clip: (x, y, z) => !mouth(x, y, z) && !indoors(x, z) && !(y > -13.4 && covered(x, z)) });
  const each = (step, f) => { const dz = step * 0.87; for (let b = Math.ceil(box.z0 / dz); b * dz < box.z1; b++) { const off = (((b % 2) + 2) % 2) * step * 0.5; for (let a = Math.ceil((box.x0 - off) / step); a * step + off < box.x1; a++) f(a * step + off, b * dz); } };
  const slope = (f, x, z, e = 0.12) => [(f(x + e, z) - f(x - e, z)) / (2 * e), (f(x, z + e) - f(x, z - e)) / (2 * e)];
  // a solid of our own: how far a point is outside of it, and where its surface is
  const solid = (sd, sample, mat, o) => { const p = S.terrain(mat, { h: top, x0: 0, x1: 0, z0: 0, z1: 0, ...o }); p.sd = sd; p.sample = sample; return p; };
  const whole = (x, y, z) => Math.max((y - top(x, z)) * 0.62, (under(x, z) - y) * 0.6, -(rim(x, z) + bulge(x, y, z)) * 0.8);
  solid(whole, (f) => {
    const steep = (h, x, z, step) => { const [gx, gz] = slope(h, x, z), s = Math.hypot(gx, gz), more = Math.min(9, Math.floor(s + 0.3)); for (let k = 1; k <= more; k++) { const t = (k / (more + 1) - 0.5) * step, px = x + (gx / s) * t, pz = z + (gz / s) * t; if (rim(px, pz) > 0) f(px, h(px, pz), pz); } };
    each(res, (x, z) => { if (rim(x, z) > 0) { f(x, top(x, z), z); steep(top, x, z, res); } });
    each(wall, (x, z) => {
      const r = rim(x, z); if (Math.abs(r) > wall * 3) return;
      const [gx, gz] = slope(rim, x, z, 0.2), g = gx * gx + gz * gz, l = Math.sqrt(g); if (g < 0.02 || Math.abs(r) > wall * 0.62 * l) return;   // rim isn't quite in metres: where it changes fast, the edge is nearer than it says
      const px = x - (r * gx) / g, pz = z - (r * gz) / g, nx = -gx / l, nz = -gz / l, end = under(px - nx * 0.5, pz - nz * 0.5), start = top(px - nx * 0.4, pz - nz * 0.4) - 0.05;
      for (let y = start - chance(Math.round(x * 9), Math.round(z * 9)) * wall * 0.5; y > end; y -= wall * 0.88) { let b = 0; for (let k = 0; k < 4; k++) b += (rim(px + nx * b, pz + nz * b) + bulge(px + nx * b, y, pz + nz * b)) / Math.max(l, 0.5); f(px + nx * b, y, pz + nz * b); }   // out to where the bumpy surface really is
    });
    each(low, (x, z) => { if (rim(x, z) > 0) { f(x, under(x, z), z); steep(under, x, z, low); } });
  }, { r: [0], materialAt: (x, y, z, nx, ny, nz) => (ny < 0.2 && y < top(x, z) - 0.3 ? rockOf(pick, x, y, z, nx, ny, nz) : pick.at(x, y, z, nx, ny, nz)) }, { res });
  S.bake();
  if (fine) {
    // short, soft tufts in little round clumps, a few small flowers, and pebbles
    const clump = (x, z) => { const D = 0.78, i0 = Math.floor(x / D), j0 = Math.floor(z / D); let best = 0; for (let p = i0 - 1; p <= i0 + 1; p++) for (let q = j0 - 1; q <= j0 + 1; q++) { if (chance(p, q, 11) > 0.62) continue; const cx = (p + 0.2 + chance(p, q, 12) * 0.6) * D, cz = (q + 0.2 + chance(p, q, 13) * 0.6) * D, r = 0.13 + chance(p, q, 14) * 0.17; best = Math.max(best, 1 - Math.hypot(x - cx, z - cz) / r); } return best; };
    const grows = (x, z) => rim(x, z) > 0.25 && !covered(x, z) && G.onPath(x, z, layer) < -0.12 && (layer === 'surface' ? G.green(x, z) : G.green(x + 60, z + 20) * 0.6) > ragged(x, z) + 0.05 && Math.hypot(...slope(top, x, z)) < 0.9 && !G.STUFF.some((s) => s.on === layer && s.r && Math.hypot(s.x - x, s.z - z) < (s.r >= 2 ? s.r * 0.9 : s.r + 0.25));
    const blade = { h: 0.062, w: 0.026 }, tuft = { ...pick.grass, blade }, goldTuft = { ...pick.golden, blade }, litTuft = { ...pick.lit, blade };
    solid((x, y, z) => (y - top(x, z)) * 0.62, (f) => each(0.095, (x, z) => { if (clump(x, z) > 0 && grows(x, z)) f(x, top(x, z), z); }), { r: [0], materialAt: (x, y, z, nx, ny, nz) => { const m = pick.at(x, y, z, nx, Math.max(ny, 0.9), nz); return m === pick.lit ? litTuft : m === pick.golden ? goldTuft : tuft; } }, { res: 0.095 });
    S.bake();
    const own = shift(S, AT.town), flower = own.template((t) => { const q = shift(t, AT.town); q.tube([[0, 0, 0], [0.01, 0.13, 0]], 0.009, 0.007, { r: [11, 12] }, { res: 0.05 }); q.ball([0.01, 0.155, 0], [0.032, 0.022, 0.032], { r: [5, 33] }, { res: 0.028 }); }), pebble = own.template((t) => shift(t, AT.town).ball([0, 0.03, 0], [0.09, 0.055, 0.075], { r: [2, 3, 4, 5] }, { res: 0.05 }));
    each(0.62, (x, z) => { const k = chance(Math.round(x * 7), Math.round(z * 7), 21), px = x + (k - 0.5) * 0.5, pz = z + (chance(Math.round(x * 7), Math.round(z * 7), 22) - 0.5) * 0.5; if (k < 0.055 && grows(px, pz)) S.place(flower, [px, top(px, pz), pz], { yaw: k * 60, scale: 0.9 + k * 6, solid: false, sway: { amp: 0.02, sp: 1.9 } }); else if (k > 0.98 && rim(px, pz) > 0.5) S.place(pebble, [px, top(px, pz) - 0.015, pz], { yaw: k * 900, scale: 0.7 + (k - 0.98) * 45, solid: false }); });
    S.bake();
  }
  return B.finish({ cam: { target: [0, 0, 0], dist: 24, pitch: 0.4, yaw: 0 }, detail: 14, radius: 30 });
}
const rockOf = (pick, x, y, z, nx, ny, nz) => pick.at(x, y, z, nx, Math.min(ny, 0.1), nz);

// ---- the clouds below, in banks with gaps between them, a square at a time ----
export const SEA = { size: 48, x: -43, z: 6, far: 236 };
export function bakeSea(i, j) {
  const T = SEA.size, D = 7.5, x0 = i * T, z0 = j * T, B = makeBuilder(5, COLOURS), S = KIT.sculpt(makeSculpt(B));
  const puffs = (x, z) => {   // round puffs next to each other. Below 0 there's none
    let h = -1; const a = Math.floor(x / D), b = Math.floor(z / D);
    for (let p = a - 1; p <= a + 1; p++) for (let q = b - 1; q <= b + 1; q++) {
      const cx = (p + 0.5 + (chance(p, q, 31) - 0.5) * 0.8) * D, cz = (q + 0.5 + (chance(p, q, 32) - 0.5) * 0.8) * D, bank = rough(cx * 0.019 + 4, cz * 0.026 + 1) - 0.47 - Math.max(0, Math.hypot(cx - SEA.x, cz - SEA.z) - 170) / 260; if (bank < 0) continue;
      const r = (3 + chance(p, q, 33) * 4) * Math.min(1, 0.5 + bank * 5), d = (x - cx) ** 2 + (z - cz) ** 2; if (d < r * r) h = Math.max(h, Math.sqrt(r * r - d) * 0.6);
    }
    return h;
  }, tall = lattice(puffs, { x0, x1: x0 + T, z0, z1: z0 + T }, 0.5);
  Object.assign(S, { sun: SUN, sunK: 0.62, shSteps: 0 });
  S.terrain({ r: [34, 35, 36].map((c) => c + AT.town), mod: (x, y, z) => (y + 27.6) * 0.1 }, { h: (x, z) => -29.7 + Math.max(0, tall(x, z)), x0, x1: x0 + T, z0, z1: z0 + T, keep: (x, z) => tall(x, z) > 0.2, res: 1.2 });
  S.bake(); return B.finish({ cam: { target: [0, 0, 0], dist: 24, pitch: 0.4, yaw: 0 }, detail: 14, radius: 30 });
}

// ---- the cave: its floor, and its walls, one for each side, so that the near ones can be left out ----
export const SIDES = { n: [0, 1], e: [-1, 0], s: [0, -1], w: [1, 0] };   // a side, and which way its wall faces
export function bakeCave(part) {
  const box = { x0: -58, x1: -18, z0: -18, z1: 16 }, rim = lattice(G.rimCave, box, 0.16, 2), B = makeBuilder(3, COLOURS), S = KIT.sculpt(makeSculpt(B)), m = (o) => ({ ...o, r: o.r.map((c) => c + AT.town), g: [30, 31, 32].map((c) => c + AT.town) });
  Object.assign(S, { sun: [0.2, 0.96, 0.2], sunK: 0, amb: 0.17, sky: 0.12, shSteps: 24 });
  // pale light that falls down the shaft, and a little of it at the bench and by the mouth
  for (const [x, y, z, r, s] of [[-27, -8.5, -9, 6, 1.9], [-38.2, -10.2, -8.4, 4.6, 1.2], [-50, -10, 7.5, 4.8, 1.2], [-47, -10.6, -3, 2.4, 0.5]]) S.lights.push({ p: [x, y, z], r, s });
  const lump = (x, y, z) => layers(x * 1.6, y * 1.5, z * 1.6) * 0.42;
  if (part === 'floor') {
    const p = S.terrain(m({ r: [0, 1, 2, 3], mod: (x, y, z) => (rough(x * 0.8, z * 0.8) - 0.5) * 0.5 }), { h: G.cave, x0: 0, x1: 0, z0: 0, z1: 0, res: 0.15 });
    p.sample = (f) => { for (let z = box.z0; z < 8.6; z += 0.13) for (let x = box.x0; x < box.x1; x += 0.15) if (rim(x, z) > -0.35) f(x, G.cave(x, z), z); }; S.bake();
    const own = shift(S, AT.town); for (let i = 0; i < 8; i++) { const a = i * 0.95 - 0.6; own.box([G.SHAFT.x + Math.cos(a) * 1.9, -11.2 + i * 1.42, G.SHAFT.z + Math.sin(a) * 1.9], [0.62, 0.09, 0.42], { r: [2, 3, 4, 5], g: [30, 31, 32] }, { res: 0.08, ax: [[Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]] }); }   // ledges up the shaft
    S.bake();
  } else if (part === 'dark') {   // solid rock all around: plain dark
    const flat = S.terrain({ r: [AT.town] }, { h: () => -12.14, x0: box.x0 - 14, x1: box.x1 + 14, z0: box.z0 - 12, z1: 8.2, res: 0.42, keep: (x, z) => rim(Math.max(box.x0, Math.min(box.x1, x)), Math.max(box.z0, Math.min(box.z1, z))) < 0.1 }); flat.res = 0.42;
    // and coarser, so far out that its edge isn't seen from the top of the shaft either. Not where the shelf is
    const out = S.terrain({ r: [AT.town] }, { h: () => -12.4, x0: box.x0 - 46, x1: box.x1 + 46, z0: box.z0 - 46, z1: box.z1 + 40, res: 1.1, keep: (x, z) => !(x > box.x0 - 13 && x < box.x1 + 13 && z > box.z0 - 11 && z < 8) && (z < 8 || G.rimShelf(x, z) < -1.5) }); out.res = 1.1; S.bake();
  } else {
    const face = SIDES[part], p = S.terrain(m({ r: [0, 1, 2, 3, 4], mod: (x, y, z) => layers(x * 1.6, y * 1.5, z * 1.6) * 0.3 - Math.max(0, y + 10) * 0.05 }), { h: G.cave, x0: 0, x1: 0, z0: 0, z1: 0, res: 0.16 });
    p.sd = (x, y, z) => (rim(x, z) - lump(x, y, z)) * 0.8;
    p.sample = (f) => { for (let z = box.z0; z < 8.3; z += 0.14) for (let x = box.x0; x < box.x1; x += 0.16) {
      const r = rim(x, z); if (Math.abs(r) > 0.1) continue; const e = 0.15, gx = (rim(x + e, z) - rim(x - e, z)) / (2 * e), gz = (rim(x, z + e) - rim(x, z - e)) / (2 * e), g = gx * gx + gz * gz; if (g < 0.05) continue;
      const l = Math.sqrt(g), nx = gx / l, nz = gz / l, best = Object.entries(SIDES).reduce((a, b) => (b[1][0] * nx + b[1][1] * nz > a[1][0] * nx + a[1][1] * nz ? b : a)); if (best[1] !== face) continue;
      const px = x - (r * gx) / g, pz = z - (r * gz) / g, shaft = Math.hypot(px - G.SHAFT.x, pz - G.SHAFT.z) < G.SHAFT.r + 0.7, high = shaft ? -0.4 : -8.9 + (smooth(px * 0.7, pz * 0.7) - 0.5) * 1.6;
      for (let y = -12.1; y < high; y += 0.15) { const b = lump(px, y, pz); f(px + nx * b, y, pz + nz * b); }
    } };
    S.bake();
  }
  return B.finish({ cam: { target: [0, 0, 0], dist: 24, pitch: 0.4, yaw: 0 }, detail: 14, radius: 30 });
}
