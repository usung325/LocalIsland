// Bakes the land (geo.mjs) into splats, a square of it at a time: the ground, the cliffs, the rock underneath, and the grass.
/* global KIT, makeBuilder, makeSculpt */
import * as G from './geo.mjs';
import { COLOURS, SUN, bakePiece, footprint, covers, placesOf } from './pieces.mjs';
import W from '../models/palette.cjs';

const { chance, rough, smooth, rise } = G, CAM = { cam: { target: [0, 0, 0], dist: 24, pitch: 0.4, yaw: 0 }, detail: 14, radius: 30 };
const local = (s, x, z) => { const c = Math.cos(s.way * G.DEG), q = Math.sin(s.way * G.DEG), a = x - s.x, b = z - s.z; return [(a * c - b * q) / s.size, (a * q + b * c) / s.size]; };   // a spot, seen from a thing that stands somewhere
const STANDING = G.STUFF.filter((s) => s.solid && !s.lean), LYING = G.STUFF.filter((s) => s.lean);

// what the pieces cover: no grass grows there, and further in there's no ground either, because they bring their own floor. Not under what goes away one day (closed ways 1, 3 and 7)
const prints = new Map(), print = (s, grow) => { const key = `${s.piece} ${grow}`; if (!prints.has(key)) prints.set(key, footprint(s.piece, { shut: s.open ? 0 : 0.9, grow, with: s.with })); return prints.get(key); };
const by = (set, x, z, far, f) => set.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + far && f(s));
const under = (x, z) => by(STANDING, x, z, 3, (s) => !/^(mouth|closed_[137]|steps_cover)$/.test(s.id) && covers(print(s, -0.4), ...local(s, x, z)));
const taken = (x, z) => by(STANDING, x, z, 3, (s) => covers(print(s, 0), ...local(s, x, z))) || by(LYING, x, z, 0, (s) => Math.hypot(s.x - x, s.z - z) < s.r * 0.6);

// ---- shadows on the ground: from whatever stands there, as high as it really is at each spot, and from the ridge and the cliffs ----
const CELL = 0.25, tops = new Map(), rocks = new Map(), done = new Set(), spot = (x, z) => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL);
function raise(s) {   // puts a thing's heights into the map of the whole land
  done.add(s.id); const p = placesOf(s.piece, s.with), c = Math.cos(s.way * G.DEG), q = Math.sin(s.way * G.DEG), b = ((s.lean || 0) * Math.PI) / 180, d = Math.cos(b), e = Math.sin(b);
  for (let i = 0; i < p.length; i += 3) { const x = p[i] * s.size, y0 = p[i + 1] * s.size, z0 = p[i + 2] * s.size, y = d * y0 - e * z0, z = e * y0 + d * z0, k = spot(s.x + c * x + q * z, s.z - q * x + c * z), h = s.y + y; if (!(tops.get(k) >= h)) tops.set(k, h); }
}
const coarse = (x, z) => { const i = Math.round(x / 1.2), j = Math.round(z / 1.2), k = i * 8192 + j; let v = rocks.get(k); if (v === undefined) rocks.set(k, (v = G.rimBody(i * 1.2, j * 1.2) > 0 ? G.surface(i * 1.2, j * 1.2) : -99)); return v; };
function sunlit(x, y, z) {
  let light = 1; const near = y < 3;
  if (near) for (const s of [...STANDING, ...LYING]) if (!done.has(s.id) && Math.hypot(s.x - x, s.z - z) < 22) raise(s);
  if (near) for (let t = 0.3; t < 12.5 && light > 0; t += 0.22) { const h = tops.get(spot(x + t * SUN[0], z + t * SUN[2])); if (h !== undefined) light = Math.min(light, rise(-0.05, 0.12 + t * 0.03, y + t * SUN[1] - h + 0.06)); }
  for (let t = 1.6; t < 34 && light > 0; t += 1.1) light = Math.min(light, rise(-0.1, 0.9, y + 0.35 + t * SUN[1] - coarse(x + t * SUN[0], z + t * SUN[2])));
  return light;
}
const glow = (x, z) => { let sum = 0; for (const [a, b, r, s] of G.POOLS) { const d = Math.hypot(x - a, z - b) / r; if (d < 1) sum += (1 - d) * s; } return sum; };
const lamplit = (x, z) => glow(x, z) > 0.14 + 0.24 * chance(Math.round(x * 9), Math.round(z * 9), 9);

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
  return b - a > 0.16 && own > 0.16 + 0.5 * rise(8, 20, Math.hypot(x - 1, z - 1)) * (1 - 0.9 * rise(57, 63, x)) ? own : 0;   // fewer of them further out of the town, but the road down is still whole
};
const ROCK = { r: [3, 4, 5, 6], g: W.LIT, mod: (x, y, z) => layers(x, y, z) * 0.24 - 0.04 + Math.min(0, y + 6) * 0.012 };
const lean = (x, z) => (G.surface(x + 0.7, z - 0.35) - G.surface(x - 0.7, z + 0.35)) / 1.56;   // how much the ground leans towards the low sun
const DUNE = { r: [10, 11, 12, 7], mod: (x, y, z) => Math.sin((x * 0.9 + z * 0.35 + rough(x * 0.12, z * 0.12) * 7) * 4.2) * 0.07 + (rough(x * 0.4, z * 0.4) - 0.5) * 0.22 + (x < -40 ? Math.max(-0.3, Math.min(0.34, lean(x, z) * 1.5)) : 0) };
const GRASS = { r: [13, 14, 15, 16], mod: (x, y, z) => (rough(x * 0.3, z * 0.3) - 0.5) * 0.34 + 0.2 }, GOLD = { r: [14, 15, 16, 18], mod: (x, y, z) => (rough(x * 0.5, z * 0.5) - 0.5) * 0.7 + 0.04 };   // light enough for the dark feet of the grass to show
const STONES = { r: [5, 6, 7, 8], mod: (x, y, z) => (paving(x, z) - 0.6) * 0.35 - 0.05 }, EARTH = { r: [9, 10, 10, 11], mod: (x, y, z) => (rough(x * 1.7, z * 1.7) - 0.5) * 0.3 };
const gold = (x, z) => rough(x * 0.14 + 31, z * 0.14 + 5) > 0.565 + (chance(Math.round(x * 3), Math.round(z * 3)) - 0.5) * 0.09, golden = (x, z) => rough(x * 0.14 + 31, z * 0.14 + 5) > 0.55;
const ragged = (x, z) => 0.5 + (chance(Math.round(x * 5), Math.round(z * 5), 2) - 0.5) * 0.3 + (rough(x * 0.35, z * 0.35) - 0.5) * 0.3;
const SUNK = 0.5;
// where a lamp or a fire shines: takes the moonlight back off, and puts its own light there
const LIT = { r: [26, 27, 28], mod: (x, y, z) => glow(x, z) * 0.95 + (G.onPath(x, z) > 0 ? (paving(x, z) ? paving(x, z) * 0.25 : -0.2) : (rough(x * 1.3, z * 1.3) - 0.5) * 0.4) - 0.4 - SUNK * SUN[1] * sunlit(x, y, z) };
const what = (x, y, z, nx, ny) => (ny < 0.66 ? ROCK : lamplit(x, z) ? LIT : G.onPath(x, z) > 0 ? (paving(x, z) ? STONES : EARTH) : G.green(x, z) > ragged(x, z) ? (gold(x, z) ? GOLD : GRASS) : DUNE);

// a square of the land. fine: with pebbles, for close by
export function bakeSquare(i, j, { fine = true, layer = 'land' } = {}) {   // layer: the upper land, or the hollow below it
  const L = G.LAYERS[layer], T = G.TILE, box = { x0: i * T, x1: (i + 1) * T, z0: j * T, z1: (j + 1) * T }, top = lattice(L.top, box, fine ? (layer === 'land' && box.z1 > 16 && box.z0 < 30 && box.x1 > 10 && box.x0 < 40 ? 0.07 : 0.13) : 0.3), body = lattice(L.rim, box, 0.25), low_ = lattice((x, z) => L.under(x, z, body(x, z)), box, 0.5), rim = (x, z) => Math.min(body(x, z), L.cut(x, z));   // finer where the steps are
  let some = false; for (let x = box.x0 - 0.5; x <= box.x1 + 0.5 && !some; x += 0.5) for (let z = box.z0 - 0.5; z <= box.z1 + 0.5; z += 0.5) if (rim(x, z) > -0.3 && !(layer === 'deep' && G.rimTop(x, z) > 4)) { some = true; break; }
  if (!some) return null;
  const bulge = (x, y, z) => (layer === 'land' && (Math.abs(x - G.MOUTH.x) < 7 && Math.abs(z - G.MOUTH.z) < 5 || G.hatch(x, z) < 1) ? 0 : layers(x, y, z) * 0.62 * rise(0, 0.9, top(x, z) - y)), res = fine ? 0.17 : 0.4, wall = fine ? 0.2 : 0.5, low = fine ? 0.6 : 1.1;
  const B = makeBuilder(2, COLOURS), S = KIT.sculpt(makeSculpt(B)), bare = lattice((x, z) => (under(x, z) ? 1 : 0), box, 0.1, 1);
  Object.assign(S, { sun: SUN, sunK: SUNK, shSteps: 0, mask: sunlit, clip: (x, y, z) => y < L.low || bare(x, z) < 0.5 });
  const each = (step, f) => { const dz = step * 0.87; for (let b = Math.ceil(box.z0 / dz); b * dz < box.z1; b++) { const off = (((b % 2) + 2) % 2) * step * 0.5; for (let a = Math.ceil((box.x0 - off) / step); a * step + off < box.x1; a++) f(a * step + off, b * dz); } };
  const slope = (f, x, z, e = 0.12) => [(f(x + e, z) - f(x - e, z)) / (2 * e), (f(x, z + e) - f(x, z - e)) / (2 * e)];
  // a solid of our own: how far a point is outside of it, and where its surface is
  const solid = (sd, sample, mat, o) => { const p = S.terrain(mat, { h: top, x0: 0, x1: 0, z0: 0, z1: 0, ...o }); p.sd = sd; p.sample = sample; return p; };
  const whole = (x, y, z) => Math.max((y - top(x, z)) * 0.62, (low_(x, z) - y) * 0.6, -(rim(x, z) + bulge(x, y, z)) * 0.8);
  solid(whole, (f) => {
    const steep = (h, x, z, step) => { const [gx, gz] = slope(h, x, z), s = Math.hypot(gx, gz), more = Math.min(9, Math.floor(s + 0.3)); for (let k = 1; k <= more; k++) { const t = (k / (more + 1) - 0.5) * step, px = x + (gx / s) * t, pz = z + (gz / s) * t; if (rim(px, pz) > 0) f(px, h(px, pz), pz); } };
    each(res, (x, z) => { if (rim(x, z) > 0) { f(x, top(x, z), z); steep(top, x, z, res); } });
    each(wall, (x, z) => {
      const r = rim(x, z); if (Math.abs(r) > wall * 3) return;
      const [gx, gz] = slope(rim, x, z, 0.2), g = gx * gx + gz * gz, l = Math.sqrt(g); if (g < 0.02 || Math.abs(r) > wall * 0.62 * l) return;   // rim isn't quite in metres: where it changes fast, the edge is nearer than it says
      const px = x - (r * gx) / g, pz = z - (r * gz) / g, nx = -gx / l, nz = -gz / l, end = low_(px - nx * 0.5, pz - nz * 0.5), start = top(px - nx * 0.4, pz - nz * 0.4) - 0.05;
      for (let y = start - chance(Math.round(x * 9), Math.round(z * 9)) * wall * 0.5; y > end; y -= wall * 0.88) { let b = 0; for (let k = 0; k < 4; k++) b += (rim(px + nx * b, pz + nz * b) + bulge(px + nx * b, y, pz + nz * b)) / Math.max(l, 0.5); f(px + nx * b, y, pz + nz * b); }   // out to where the bumpy surface really is
    });
    each(low, (x, z) => { if (rim(x, z) > 0) { f(x, low_(x, z), z); steep(low_, x, z, low); } });
  }, { r: [0], materialAt: (x, y, z, nx, ny) => what(x, y, z, nx, y < top(x, z) - 0.3 ? Math.min(ny, 0.1) : ny) }, { res });
  S.bake();
  if (fine) {   // pebbles
    const pebble = S.template((t) => t.ball([0, 0.03, 0], [0.09, 0.055, 0.075], { r: [5, 6, 7, 8] }, { res: 0.05 }));
    each(0.62, (x, z) => { const k = chance(Math.round(x * 7), Math.round(z * 7), 21), px = x + (k - 0.5) * 0.5, pz = z + (chance(Math.round(x * 7), Math.round(z * 7), 22) - 0.5) * 0.5; if (k > 0.98 && rim(px, pz) > 0.5 && !taken(px, pz)) S.place(pebble, [px, top(px, pz) - 0.015, pz], { yaw: k * 900, scale: 0.7 + (k - 0.98) * 45, solid: false }); });
    S.bake();
  }
  return B.finish(CAM);
}

// ---- the grass: the real tufts and flowers (models/assets/spring.cjs), in loose families, up to the walls and along the paths, but not where a lamp shines ----
export const PATCH = 8;   // it comes in smaller squares than the land, because it's drawn from close by only
const small = new Map(), tuft = (kind, res) => { const key = `${kind} ${res}`; if (!small.has(key)) small.set(key, bakePiece(kind, { res })); return small.get(key); };
export function plants(i, j) {   // what grows in a square: [kind, x, y, z, turn, size]
  const out = [], D = 1.05, x0 = i * PATCH, z0 = j * PATCH, x1 = x0 + PATCH, z1 = z0 + PATCH, there = [];
  for (let a = Math.floor(x0 / D) - 1; a <= x1 / D + 1; a++) for (let b = Math.floor(z0 / D) - 1; b <= z1 / D + 1; b++) {
    const cx = (a + 0.15 + chance(a, b, 12) * 0.7) * D, cz = (b + 0.15 + chance(a, b, 13) * 0.7) * D, lush = G.green(cx, cz); if (chance(a, b, 11) > 0.3 + lush * 0.42) continue;
    const many = 1 + Math.floor(chance(a, b, 14) * chance(a, b, 16) * 9), yellow = golden(cx, cz), bloom = chance(a, b, 15) > 0.93 ? (chance(a, b, 17) > 0.5 ? 'flower_a' : 'flower_b') : null;
    for (let k = 0; k < many; k++) {
      const t = k * 2.4 + a + b * 1.7, r = 0.16 * Math.sqrt(k) * (0.85 + chance(a, b, 20 + k) * 0.5), x = cx + Math.sin(t) * r * 1.3, z = cz + Math.cos(t) * r;
      if (x < x0 || x >= x1 || z < z0 || z >= z1 || G.green(x, z) < 0.3 || G.rimSurface(x, z) < 0.25 || G.onPath(x, z) > -0.12 || lamplit(x, z) || taken(x, z) || there.some(([p, q]) => Math.hypot(p - x, q - z) < 0.13)) continue;
      const y = G.surface(x, z); if (Math.abs(G.surface(x + 0.2, z) - y) + Math.abs(G.surface(x, z + 0.2) - y) > 0.2) continue;   // not on a cliff
      there.push([x, z]); const pick = chance(a * 31 + k, b, 18); out.push([bloom && k < 3 ? bloom : yellow && pick < 0.6 ? 'tuft_c' : pick < 0.62 ? 'tuft_b' : 'tuft_a', x, y, z, (chance(a + k, b, 7) - 0.5) * 1.1, 0.85 + chance(a, b + k, 8) * 0.45]);
    }
  }
  return out;
}
// res: how fine. sway: they move in the wind, by themselves, in three groups that don't move together
export function bakeGrass(i, j, { res = 0.024, sway = true } = {}) {
  const list = plants(i, j), parts = list.map(([kind]) => tuft(kind, res)), count = parts.reduce((n, p) => n + p.count, 0); if (!count) return null;
  const data = new Float32Array(count * 16); let at = 0;
  list.forEach(([, x, y, z, turn, size], n) => {
    const m = parts[n], c = Math.cos(turn) * size, s = Math.sin(turn) * size;
    for (let q = 0; q < m.count; q++, at++) {
      const a = q * 16, k = at * 16, d = m.data, [px, py, pz] = [d[a], d[a + 1], d[a + 2]], [xx, xy, xz, , yy, yz, zz] = [d[a + 4], d[a + 5], d[a + 6], 0, d[a + 8], d[a + 9], d[a + 10]]; data.set(d.subarray(a, a + 16), k);
      data[k] = x + c * px + s * pz; data[k + 1] = y + py * size + 0.01; data[k + 2] = z - s * px + c * pz;
      data[k + 4] = c * c * xx + 2 * c * s * xz + s * s * zz; data[k + 5] = size * (c * xy + s * yz); data[k + 6] = -c * s * xx + (c * c - s * s) * xz + c * s * zz; data[k + 8] = size * size * yy; data[k + 9] = size * (-s * xy + c * yz); data[k + 10] = s * s * xx - 2 * c * s * xz + c * c * zz;
      const flags = d[a + 11] - (d[a + 11] % 16); if (sway && py > 0.012) { data[k + 11] = flags + 14; data[k + 12] = (n % 3) * 2.1 + 0.4 + x * 0.35; data[k + 13] = 1.7; data[k + 14] = 0.16; data[k + 15] = y; } else { data[k + 11] = flags; data[k + 12] = data[k + 13] = data[k + 14] = data[k + 15] = 0; }
    }
  });
  return { data, count, plants: list.length };
}

// ---- the clouds below, in banks with gaps between them, a square at a time ----
export const { SEA } = G;
export function bakeSea(i, j) {
  const T = SEA.size, x0 = i * T, z0 = j * T, B = makeBuilder(5, COLOURS), S = KIT.sculpt(makeSculpt(B));
  const tall = lattice(G.puffs, { x0, x1: x0 + T, z0, z1: z0 + T }, 0.5);
  Object.assign(S, { sun: SUN, sunK: 0.62, shSteps: 0 });
  S.terrain({ r: [37, 38, 39], fl: { nd: true }, mod: (x, y, z) => (y + 27.6) * 0.1 }, { h: (x, z) => -29.7 + Math.max(0, tall(x, z)), x0, x1: x0 + T, z0, z1: z0 + T, keep: (x, z) => tall(x, z) > 0.2, res: 1.2 });
  S.bake(); return B.finish(CAM);
}

// ---- where nobody can walk: what each thing takes up, a little wider, because one walks with the middle of the body ----
export function solids() {
  const out = {}; for (const s of [...G.STUFF, ...G.OPENED]) { const key = s.model.split('--')[0]; if (!s.solid || out[key]) continue; const m = footprint(s.piece, { from: s.id === 'mouth' ? G.MOUTH.deep + 0.14 : 0.14, to: s.id === 'mouth' ? 3.6 : 1.1, shut: s.open ? 0 : 0.9, grow: 0.2, inside: s.inside, with: s.with }); const keep = (k, m) => { if (m) out[k] = { x0: m.x0, z0: m.z0, w: m.w, d: m.d, on: Buffer.from(m.on).toString('base64') }; }; keep(key, m); if (s.gap) keep(`${key}:gap`, footprint(s.piece, { ...s.gap, with: s.with })); }
  return out;
}
