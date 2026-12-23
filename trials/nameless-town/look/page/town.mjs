// Everything that stands still, as copies of what the mini has baked: the land in squares, the houses, the clouds below. This
// decides what's drawn: only what's in view, fine from close by and light from far away, and nothing that hides Brim.
/* global KIT, makeBuilder, makeSculpt */
import { createSplatInstances } from '/ink/src/webgl/instances.mjs';
import F from '/models/figures.cjs';
import rig from '/models/rig.cjs';
import W from '/models/palette.cjs';
import * as G from '/page/geo.mjs';

const { COLOURS, SUN, FIGURES } = W, STAR = 1;
const M = (deg, lean = 0) => { const a = (deg * Math.PI) / 180, b = (lean * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), d = Math.cos(b), e = Math.sin(b); return [c, s * e, s * d, 0, d, -e, -s, c * e, c * d]; };
const turned = (m, [x, y, z]) => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
export const models = {}, index = {};   // what has arrived so far, by name: { data, count, pal, lo, hi }

export async function fetchModels(look, done, only = () => true, pal = COLOURS) {   // look: '.far', or what a name has to match
  const got = await fetch('/baked/index.json'); if (!got.ok) throw new Error('nothing is baked yet');
  const { models: all, made, solids } = await got.json(), want = all.filter((m) => (look.test ? look.test(m.name) : m.name.endsWith(look)) && only(m.name)); let left = want.length; index.solids = solids;
  await Promise.all(want.map(async (m) => { const got = await fetch(`/baked/${m.name}.bin?${made}`); if (!got.ok) throw new Error(`${m.name} did not arrive`); const data = new Float32Array(await got.arrayBuffer()); models[m.name] = { ...m, data, pal }; done?.(--left); }));
}

// ---- whoever moves, the stars, and the grass in the wind. They're the only things that aren't copies ----
// (Ink Studio draws nothing that's lower than -30: what's put away goes there. So the stars are just above that, under the clouds)
const STARS = 520, ROWS = 300, EMPTY = new Float32Array(512 * 16); for (let i = 0; i < 512; i++) EMPTY[i * 16 + 1] = -36;
export function base(figures) {
  const { chance } = G, more = {};
  const grow = (world) => {   // room at the end: splats that are there already, and hidden
    const sky = world.count, meadow = Math.ceil((sky + STARS) / 512) * 512, count = meadow + ROWS * 512, data = new Float32Array(count * 16); data.set(world.data.subarray(0, world.count * 16));
    for (let i = sky + STARS; i < count; i++) data[i * 16 + 1] = -36;
    for (let i = 0, k = 0; i < STARS; k++) { const a = chance(k, 1) * Math.PI * 2, r = 60 + Math.pow(chance(k, 2), 0.7) * 165, x = -20 + Math.cos(a) * r, z = -20 + Math.sin(a) * r; if ([0, 1, 2, 3, 4, 5, 6, 7, 8].some((n) => G.puffs(x + (n ? Math.cos(n * 0.785) * 4 : 0), z + (n ? Math.sin(n * 0.785) * 4 : 0)) > 0)) continue;   // where a cloud lies over one, the two colours would blend into a third
      data.set([x, -36, z, 3, 1e-4, 0, 0, COLOURS[STAR], 1e-4, 0, 1e-4, 32], (sky + i++) * 16); }
    Object.assign(more, { sky, meadow }); return { ...world, data, count, renderMetadata: undefined };
  };
  const built = F.build({ makeBuilder, makeSculpt, KIT }, figures, { palette: COLOURS, RIG: rig, pixel: false, sun: SUN, grow, finish: { radius: 48, atmosphere: [], outline: { c: FIGURES, edge: 0.16 } } });
  return { ...built, ...more, used: new Array(ROWS).fill(null) };
}
// grass that sways can't be a copy, so the squares in view have theirs in the base world, in rows of 512 splats that are written
// over as Brim goes along. want: the names of the squares, the nearest first. Says which rows changed
export function mow({ world, meadow, used }, want, most = 4) {
  const rows = new Set(), put = (r, data) => { const at = (meadow + r * 512) * 16; world.data.set(EMPTY, at); if (data) world.data.set(data, at); rows.add(meadow / 512 + r); };
  used.forEach((name, r) => { if (name && !want.has(name)) { used[r] = null; put(r, null); } });
  for (const name of want) {
    const m = models[name]; if (!m || used.includes(name)) continue; if (most-- <= 0) break;
    const need = Math.ceil(m.count / 512), free = []; for (let r = 0; r < ROWS && free.length < need; r++) if (!used[r]) free.push(r);
    if (free.length < need) continue;   // no room left: this square's grass is left out
    free.forEach((r, i) => { used[r] = name; put(r, m.data.subarray(i * 512 * 16, Math.min(m.count, (i + 1) * 512) * 16)); });
  }
  return [...rows];
}

// a patch of mist: a few dozen big, soft, see-through splats, low over the ground. Ink Studio has mist of its own, but eight balls
// of it took 10 ms a frame, and this takes nearly nothing
export function patch(n, c = COLOURS[7]) {
  const N = 34, data = new Float32Array(N * 16), colour = (c >> 16) | (c & 0xff00) | ((c & 255) << 16);
  for (let i = 0; i < N; i++) { const a = G.chance(i, n) * 6.283, r = Math.sqrt(G.chance(i, n, 1)), s = 0.5 + 0.55 * G.chance(i, n, 2); data.set([Math.cos(a) * r * 2.5, 0.12 + 0.4 * G.chance(i, n, 3) * (1 - r), Math.sin(a) * r * 1.7, 0.16, s * s, 0, 0, colour, 0.012, 0, s * s * 0.8, 0], i * 16); }
  return { data, count: N, pal: COLOURS };
}
// where mist lies: here and there, away from the lamps (it would turn their light on the ground green), more of it around the decaying house, and only where the ground is level. Each cell of 6 m has one patch or none
const cells = new Map(), CELL = 6;
function cell(i, j) {
  const key = `${i} ${j}`; if (cells.has(key)) return cells.get(key);
  const x = (i + 0.2 + G.chance(i, j, 41) * 0.6) * CELL, z = (j + 0.2 + G.chance(i, j, 42) * 0.6) * CELL, y = G.surface(x, z), often = Math.hypot(x - G.RUIN.x, z - G.RUIN.z) < 13 || G.below(x, z) ? 0.95 : 0.5;
  const dark = G.POOLS.every(([a, b, r]) => Math.hypot(x - a, z - b) > r + 4.2), level = dark && [[2.5, 0], [-2.5, 0], [0, 2], [0, -2]].every(([a, b]) => G.rimSurface(x + a, z + b) > 1.5 && Math.abs(G.surface(x + a, z + b) - y) < 0.4), got = level && G.chance(i, j, 43) < often ? { x, y, z, n: Math.floor(G.chance(i, j, 44) * 3), way: G.chance(i, j, 45) * 6.28 } : null;
  cells.set(key, got); return got;
}
export function mists([x, , z], t, reach = 15) {   // the patches around a spot, each with how thick it is there
  const out = []; for (let i = Math.floor((x - reach) / CELL); i <= (x + reach) / CELL; i++) for (let j = Math.floor((z - reach) / CELL); j <= (z + reach) / CELL; j++) {
    const c = cell(i, j); if (!c) continue; const X = c.x + Math.sin(t * 0.09 + c.way) * 1.3, Z = c.z + Math.sin(t * 0.07 + c.way * 2) * 1.1, d = Math.hypot(X - x, Z - z); if (d < reach) out.push({ key: `${i} ${j}`, n: c.n, at: [X, c.y, Z], way: c.way, thick: Math.min(1, (reach - d) / 4) * (c.y < -8 ? G.rise(1.6, 4.4, d) : 1) * (0.75 + 0.25 * Math.sin(t * 0.3 + c.way * 3)), d });
  }
  return out.sort((a, b) => a.d - b.d);
}
// the stars go in by day, and stay about a pixel (px metres) wide however near the camera is. Says which rows changed
export function stars({ world: { data }, sky }, on, px) {
  const rows = new Set(); for (let i = 0; i < STARS; i++) { const q = (sky + i) * 16; data[q + 1] = on ? -29.9 + G.chance(i, 3) * 0.1 : -36; data[q + 4] = data[q + 8] = data[q + 10] = (px * (0.32 + 0.4 * G.chance(i, 4))) ** 2; rows.add((sky + i) >> 9); }
  return [...rows];
}

// ---- what there is: one entry for each thing, with every way it can be drawn ----
export function everything() {
  const list = [], still = { at: [0, 0, 0], R: M(0), size: 1 };
  for (const name of Object.keys(models)) {
    const m = /^(land|deep|grass)_(-?\d+)_(-?\d+)\.(\w+)$/.exec(name); if (m && m[4] === (m[1] === 'grass' ? 'mid' : 'far')) list.push({ ...still, id: name.slice(0, -m[4].length - 1), model: name.slice(0, -m[4].length - 1), [m[1] === 'grass' ? 'grass' : 'land']: true, i: +m[2], j: +m[3] });
    if (name.startsWith('sea_')) list.push({ ...still, id: name.replace('.far', ''), model: name.replace('.far', ''), sea: true });
  }
  for (const s of [...G.STUFF, ...G.OPENED]) list.push({ ...s, at: [s.x, s.y, s.z], R: M(s.way, s.lean) });   // a copy turns by what its light wasn't baked for
  return list.filter((t) => LOOKS.some((l) => models[`${t.model}.${l}`])).map((t) => {
    const m = LOOKS.map((l) => models[`${t.model}.${l}`]).find(Boolean), corners = [];
    for (const x of [m.lo[0], m.hi[0]]) for (const y of [m.lo[1], m.hi[1]]) for (const z of [m.lo[2], m.hi[2]]) corners.push(turned(t.R, [x * t.size, y * t.size, z * t.size]).map((v, i) => v + t.at[i]));
    return { ...t, corners };
  });
}
const LOOKS = ['near', 'mid', 'far', 'cut'];
// one placement for each way a thing can be drawn. At most one of them is ever shown. more: other things, [{ id, prototype, ... }]
export function copies(list, more = [], extra = {}) {
  const rows = [], used = new Set(more.map((m) => m.prototype));
  for (const t of list) for (const look of LOOKS) if (models[`${t.model}.${look}`]) { rows.push({ id: `${t.id}.${look}`, prototype: `${t.model}.${look}`, position: t.at, rotation: t.R, scale: t.size, visible: false }); used.add(`${t.model}.${look}`); }
  return { group: createSplatInstances(Object.fromEntries(Object.entries({ ...models, ...extra }).filter(([k]) => used.has(k)).map(([k, m]) => [k, { data: m.data, count: m.count, pal: m.pal }])), [...rows, ...more]), ids: new Set(rows.map((r) => r.id)) };
}

// ---- what's drawn. him: { at }, whoever the camera follows ----
// grass sways up to WIND metres of camera distance. The ground is drawn fine up to FAR, a house up to NEAR, and then in its middle version up to MID
export const WIND = 16, NEAR = 18, FAR = 42, MID = 64;
export function choose(list, there, cam, { width, height }, him, { open = true, gone = new Set() } = {}) {   // gone: what isn't there at the moment
  const far = cam.seen > FAR, looks = cam.seen > MID ? ['far', 'mid', 'near'] : cam.seen > NEAR ? ['mid', 'near', 'far'] : ['near', 'mid', 'far'], plain = far ? ['far', 'near'] : ['near', 'far'];
  const w = (width * cam.px) / 2, h = (height * cam.px) / 2, [hx, hy, hz] = him.at, hidden = new Set(), out = [];
  if (open) for (let t = 0.6; t < 70; t += 0.9) {   // the ground between the camera and him
    const x = hx + cam.back[0] * t, y = hy + 0.7 + cam.back[1] * t, z = hz + cam.back[2] * t; if (y > 20) break;
    if (y < G.surface(x, z) + 0.2 && G.rimBody(x, z) > -0.5) hidden.add(`${G.below(x, z) ? 'deep' : 'land'}_${Math.floor(x / G.TILE)}_${Math.floor(z / G.TILE)}`);
  }
  for (const t of list) {
    let look = t.grass ? (far ? null : cam.seen > WIND || !models[`${t.model}.sway`] ? 'mid' : 'sway') : (t.land || t.sea ? plain : looks).find((l) => there.has(`${t.id}.${l}`)), show = !!look && !hidden.has(t.id) && !gone.has(t.id);
    if (show && far && t.small) show = false;   // small things can't be seen from there
    if (show) {   // is any of it in view
      let l = 1e9, r = -1e9, b = 1e9, a = -1e9;
      for (const c of t.corners) { const x = c[0] - cam.target[0], y = c[1] - cam.target[1], z = c[2] - cam.target[2], u = x * cam.right[0] + z * cam.right[2], v = x * cam.up[0] + y * cam.up[1] + z * cam.up[2]; l = Math.min(l, u); r = Math.max(r, u); b = Math.min(b, v); a = Math.max(a, v); }
      show = l < w && r > -w && b < h && a > -h;
    }
    if (show && open && (t.house || t.cuts) && !far && there.has(`${t.id}.cut`)) {   // a house that hides him is drawn cut off low, and so is the one he's in
      const X = t.x - hx, Z = t.z - hz, side = Math.abs(X * cam.right[0] + Z * cam.right[2]), near = X * cam.back[0] + Z * cam.back[2], was = t.was === 'cut' ? 0.35 : 0;
      if (Math.hypot(X, Z) < t.r * 0.72 + was || (near > 0 && side < t.r * 0.95 + was && near * Math.sin(cam.pitch) < (t.tall + 0.6 + was) * Math.cos(cam.pitch))) look = 'cut';
    }
    if (show && t.grows && t.tall > 0.8 && cam.dist < 7.5) {   // from close by, no stem or flower stands between the camera and whom it looks at
      const X = t.x - cam.target[0], Z = t.z - cam.target[2], near = (X * cam.back[0] + Z * cam.back[2]) / Math.hypot(cam.back[0], cam.back[2]); if (near > 0.8 && near < cam.dist + 1.5 && Math.abs(X * cam.right[0] + Z * cam.right[2]) < 1.35) show = false;
    }
    if (show && open && t.grows && t.tall > 0.8) {   // a plant that would hide him: the crown of a palm is high up, everything else begins at the ground
      const X = t.x - hx, Z = t.z - hz, side = Math.abs(X * cam.right[0] + Z * cam.right[2]), near = (X * cam.back[0] + Z * cam.back[2]) * Math.tan(cam.pitch), was = t.was ? 0 : 0.2, crown = t.tall > 3;
      if (side < (crown ? 1.5 : 0.62) + was && (crown ? near > 2.4 - was && near < t.tall + 0.6 + was : near > -0.25 && near < t.tall + 0.1 + was)) show = false;
    }
    out.push([t, show ? look : null]);
  }
  return out;
}
