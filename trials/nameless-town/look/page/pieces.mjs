// The real pieces, out of models/assets/, and how each is turned into splats: on the mini, once (prebake.mjs), or on the page for the
// few small things that move. They have absolute colour numbers, out of the one list of 64 (models/palette.cjs).
/* global KIT, makeBuilder, makeSculpt */
import W from '../models/palette.cjs';
import houses from '../models/assets/houses.cjs';
import home from '../models/assets/home.cjs';
import decaying from '../models/assets/decaying.cjs';
import caves from '../models/assets/caves.cjs';
import closed from '../models/assets/closed.cjs';
import spring from '../models/assets/spring.cjs';
import props from '../models/assets/props.cjs';
import garden from '../models/assets/garden.cjs';
import writing from '../models/assets/writing.cjs';
import glow from '../models/assets/glow.cjs';
import way2 from '../models/assets/way2.cjs';
import way3 from '../models/assets/way3.cjs';
import way4 from '../models/assets/way4.cjs';
import way5 from '../models/assets/way5.cjs';
import way6 from '../models/assets/way6.cjs';
import way7 from '../models/assets/way7.cjs';

export const PIECES = { ...houses, ...home, ...decaying, ...caves, ...closed, ...spring, ...props, ...garden, ...writing, ...glow, ...way2, ...way3, ...way4, ...way5, ...way6, ...way7 }, COLOURS = W.COLOURS, SUN = W.SUN, light = W.light;
export const LOOKS = { near: {}, mid: { res: 0.15 }, far: { res: 0.4 }, cut: { below: 0.95 } };   // from close by, from further back, from far away, and cut off low when it's in the way
const CAM = { cam: { target: [0, 2, 0], dist: 24, pitch: 0.4, yaw: 0 }, detail: 14, radius: 7 };

// turn: which way it will stand, in radians. A copy takes its light with it, so each is baked with the sun where it is for that way
export function bakePiece(name, { turn = 0, below, coarse, ...opt } = {}) {
  const B = makeBuilder(4, COLOURS), S = KIT.sculpt(makeSculpt(B)), c = Math.cos(turn), s = Math.sin(turn), piece = PIECES[name], own = S.bake;
  S.sun = [c * SUN[0] - s * SUN[2], SUN[1], s * SUN[0] + c * SUN[2]];
  if (below) S.bake = (...all) => { const was = S.clip; S.clip = (x, y, z) => y < below && (!was || was(x, y, z)); own.apply(S, all); S.clip = was; };   // some pieces have a clip of their own
  piece.sculpt(S, opt); S.bake();
  const made = B.finish(CAM); return coarse ? fewer(made, coarse) : made;
}

// the same thing out of fewer, bigger splats, for far away: one for each cell and side that something faces. For the pieces whose
// small parts don't get coarser by themselves
export function fewer(made, cell) {
  const way = made.renderMetadata?.normals, cells = new Map(), { data, count } = made;
  for (let q = 0; q < count; q++) {
    const k = q * 16, n = way ? [way[q * 3], way[q * 3 + 1], way[q * 3 + 2]] : [0, 1, 0], side = n.map((v) => (v > 0.5 ? 2 : v < -0.5 ? 0 : 1)).join(''), key = `${Math.floor(data[k] / cell)} ${Math.floor(data[k + 1] / cell)} ${Math.floor(data[k + 2] / cell)} ${side}`;
    let c = cells.get(key); if (!c) cells.set(key, (c = { n: 0, at: [0, 0, 0], way: [0, 0, 0], seen: new Map() }));
    c.n++; for (let a = 0; a < 3; a++) { c.at[a] += data[k + a]; c.way[a] += n[a]; }
    const colour = data[k + 7], had = c.seen.get(colour) || { q, n: 0 }; had.n += data[k + 4] + data[k + 8] + data[k + 10]; c.seen.set(colour, had);
  }
  const out = new Float32Array(cells.size * 16), normals = new Float32Array(cells.size * 3); let i = 0;
  for (const c of cells.values()) {
    const l = Math.hypot(...c.way) || 1, [x, y, z] = c.way.map((v) => v / l), q = [...c.seen.values()].reduce((a, b) => (b.n > a.n ? b : a)).q, wide = (cell * 0.46) ** 2, flat = (cell * 0.12) ** 2 - wide, k = i * 16;
    out.set(data.subarray(q * 16, q * 16 + 16), k); for (let a = 0; a < 3; a++) out[k + a] = c.at[a] / c.n;
    out[k + 4] = wide + flat * x * x; out[k + 5] = flat * x * y; out[k + 6] = flat * x * z; out[k + 8] = wide + flat * y * y; out[k + 9] = flat * y * z; out[k + 10] = wide + flat * z * z; normals.set([x, y, z], i * 3); i++;
  }
  return { ...made, data: out, count: cells.size, renderMetadata: { normals } };
}

// ---- what a piece takes up on the ground, seen from above, in its own metres. from, to: only what's between these heights counts ----
// inside: a spot in a room that's closed all around, or it would count as filled
// shut: gaps this wide are closed, such as a doorway. grow: how much is added around it, or taken off below 0
const spots = new Map();   // the places of a piece's splats, sculpted once
function placesOf(name, opt) {
  const key = name + JSON.stringify(opt); if (!spots.has(key)) { const m = bakePiece(name, { ...opt, res: PIECES[name].MOVES ? undefined : 0.13 }), p = new Float32Array(m.count * 3); for (let q = 0; q < m.count; q++) p.set(m.data.subarray(q * 16, q * 16 + 3), q * 3); spots.set(key, p); }
  return spots.get(key);
}
export const STEP = 0.1;
export function footprint(name, { from = -0.2, to = 0.5, shut = 0, grow = 0, inside, with: opt = {} } = {}) {
  const p = placesOf(name, opt), pad = 1.2; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < p.length; i += 3) if (p[i + 1] >= from && p[i + 1] <= to) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 2]); z1 = Math.max(z1, p[i + 2]); }
  if (x0 > x1) return null; x0 -= pad; z0 -= pad; const w = Math.ceil((x1 + pad - x0) / STEP), d = Math.ceil((z1 + pad - z0) / STEP); let on = new Uint8Array(w * d);
  for (let i = 0; i < p.length; i += 3) if (p[i + 1] >= from && p[i + 1] <= to) on[Math.floor((p[i + 2] - z0) / STEP) * w + Math.floor((p[i] - x0) / STEP)] = 1;
  const spread = (map, far, what) => { const out = map.slice(), n = Math.ceil(far / STEP), round = []; for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) if (Math.hypot(a, b) * STEP <= far) round.push([a, b]); for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) if (map[j * w + i] === what) for (const [a, b] of round) { const x = i + a, z = j + b; if (x >= 0 && z >= 0 && x < w && z < d) out[z * w + x] = what; } return out; };
  on = spread(on, 0.12 + shut / 2, 1);   // no holes between the splats, and no gaps
  const free = new Uint8Array(w * d), go = [0]; if (inside) go.push(Math.floor((inside[1] - z0) / STEP) * w + Math.floor((inside[0] - x0) / STEP)); for (const k of go) free[k] = 1; while (go.length) { const k = go.pop(), i = k % w, j = (k - i) / w; for (const [x, z] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) if (x >= 0 && z >= 0 && x < w && z < d && !on[z * w + x] && !free[z * w + x]) { free[z * w + x] = 1; go.push(z * w + x); } }
  on = free.map((v) => 1 - v); const by = grow - 0.12 - shut / 2; on = by > 0 ? spread(on, by, 1) : by < 0 ? spread(on, -by, 0) : on;   // nobody gets in where nobody can walk to
  return { x0: +x0.toFixed(3), z0: +z0.toFixed(3), w, d, on };
}
export const covers = (m, x, z) => { const i = Math.floor((x - m.x0) / STEP), j = Math.floor((z - m.z0) / STEP); return i >= 0 && j >= 0 && i < m.w && j < m.d && m.on[j * m.w + i] === 1; };
export { placesOf };
