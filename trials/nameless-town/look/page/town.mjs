// Everything that stands still, as copies of what the mini has baked: the land in squares, the houses, the clouds below. This
// decides what's drawn: only what's in view, fine from close by and light from far away, and nothing that hides her.
/* global KIT, makeBuilder, makeSculpt */
import { createSplatInstances } from '/ink/src/webgl/instances.mjs';
import { COLOURS, AT, STAR, rig, character, town, shift } from '/page/slots.mjs';
import * as G from '/page/geo.mjs';
import { SUN } from '/page/bake.mjs';

const M = (deg, lean = 0) => { const a = (deg * Math.PI) / 180, b = (lean * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), d = Math.cos(b), e = Math.sin(b); return [c, s * e, s * d, 0, d, -e, -s, c * e, c * d]; };
const turned = (m, [x, y, z]) => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
export const models = {};   // what has arrived so far, by name: { data, count, pal, lo, hi }

export async function fetchModels(look, done, only = () => true) {   // look: '.far', or what a name has to match
  const got = await fetch('/baked/index.json'); if (!got.ok) throw new Error('nothing is baked yet');
  const { models: all, made } = await got.json(), want = all.filter((m) => (look.test ? look.test(m.name) : m.name.endsWith(look)) && only(m.name)); let left = want.length;
  await Promise.all(want.map(async (m) => { const got = await fetch(`/baked/${m.name}.bin?${made}`); if (!got.ok) throw new Error(`${m.name} did not arrive`); const data = new Float32Array(await got.arrayBuffer()); models[m.name] = { ...m, data, pal: COLOURS }; done?.(--left); }));
}

// she, and the stars. They're the only things that aren't copies. (Ink Studio draws nothing that's lower than -30: what's put
// away goes there. So the stars are just above that, under the clouds)
export function base({ fine = 0.016 } = {}) {
  const B = makeBuilder(2, COLOURS), S = KIT.sculpt(makeSculpt(B)), { chance } = G;
  S.sun = SUN; const ids = KIT.deform.tags(S); character.sculpt(shift(S, AT.character), { res: fine }); S.bake();
  const world = B.finish({ cam: { target: [0, 0.6, 0], dist: 16, pitch: 0.55, yaw: 0.6 }, detail: 14, dither: 0.2, radius: 48, atmosphere: [] });
  // and room at the end for things that change their shape while it runs: splats that are there already, and hidden
  const sky = world.count, from = Math.ceil((sky + STARS) / 512) * 512, meadow = from + ROOM, count = meadow + ROWS * 512, data = new Float32Array(count * 16); data.set(world.data.subarray(0, world.count * 16));
  for (let i = sky + STARS; i < count; i++) data[i * 16 + 1] = -36;
  for (let i = 0; i < STARS; i++) { const a = chance(i, 1) * Math.PI * 2, r = 125 + Math.pow(chance(i, 2), 0.8) * 90; data.set([-40 + Math.cos(a) * r, -29.9 + chance(i, 3) * 0.1, 5 + Math.sin(a) * r, 0, 1e-4, 0, 0, COLOURS[STAR], 1e-4, 0, 1e-4, 32], (sky + i) * 16); }
  return { ids, sky, from, meadow, used: new Array(ROWS).fill(null), world: { ...world, data, count, renderMetadata: undefined } };
}
const STARS = 520, ROOM = 512 * 24, ROWS = 300, EMPTY = new Float32Array(512 * 16); for (let i = 0; i < 512; i++) EMPTY[i * 16 + 1] = -36;
// grass that sways can't be a copy, so the squares in view have theirs in the base world, in rows of 512 splats that are written
// over as she goes along. want: the names of the squares. Says which rows changed
export function mow({ world, meadow, used }, want, most = 4) {
  const rows = new Set(), put = (r, data) => { const at = (meadow + r * 512) * 16; world.data.set(EMPTY, at); if (data) world.data.set(data, at); rows.add(meadow / 512 + r); };
  used.forEach((name, r) => { if (name && !want.has(name)) { used[r] = null; put(r, null); } });
  for (const name of want) {
    const m = models[name]; if (!m || used.includes(name)) continue; if (most-- <= 0) break;
    const need = Math.ceil(m.count / 512); let at = 0, run = 0; while (at + run < ROWS && run < need) { if (used[at + run]) { at += run + 1; run = 0; } else run++; }
    if (run < need) continue;   // no room left: this square's grass is left out
    for (let i = 0; i < need; i++) { used[at + i] = name; put(at + i, m.data.subarray(i * 512 * 16, Math.min(m.count, (i + 1) * 512) * 16)); }
  }
  return [...rows];
}
// puts a baked thing into that room, over what was there. Says which rows of 512 splats that changed
export function putIn({ world, from }, made, at) {
  const n = Math.min(made.count, ROOM), { data } = world, was = world.used || 0; data.set(made.data.subarray(0, n * 16), from * 16);
  for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) data[(from + i) * 16 + a] += at[a];
  for (let i = n; i < was; i++) data[(from + i) * 16 + 3] = 0;
  world.used = n; return Array.from({ length: Math.ceil(Math.max(n, was) / 512) }, (_, i) => from / 512 + i);
}
export const puppet = (world, ids, now) => rig.animate(KIT, world, ids, now, character);

// a patch of mist: a few dozen big, soft, see-through splats, low over the ground. Ink Studio has mist of its own, but eight balls
// of it took 10 ms a frame, and this takes nearly nothing
export function patch(n) {
  const N = 34, data = new Float32Array(N * 16), c = COLOURS[AT.town + 4], colour = (c >> 16) | (c & 0xff00) | ((c & 255) << 16);
  for (let i = 0; i < N; i++) { const a = G.chance(i, n) * 6.283, r = Math.sqrt(G.chance(i, n, 1)), s = 0.5 + 0.55 * G.chance(i, n, 2); data.set([Math.cos(a) * r * 2.5, 0.12 + 0.4 * G.chance(i, n, 3) * (1 - r), Math.sin(a) * r * 1.7, 0.16, s * s, 0, 0, colour, 0.012, 0, s * s * 0.8, 0], i * 16); }
  return { data, count: N, pal: COLOURS };
}
// where mist lies: here and there, and only where the ground is level. Each cell of 6 m has one patch or none
const cells = new Map(), CELL = 6;
function cell(i, j, layer) {
  const key = `${layer} ${i} ${j}`; if (cells.has(key)) return cells.get(key);
  const x = (i + 0.2 + G.chance(i, j, 41) * 0.6) * CELL, z = (j + 0.2 + G.chance(i, j, 42) * 0.6) * CELL, L = G.LAYERS[layer], y = L.top(x, z);
  const level = [[2.5, 0], [-2.5, 0], [0, 2], [0, -2]].every(([a, b]) => L.rim(x + a, z + b) > (layer === 'cave' ? 0.2 : 1.5) && Math.abs(L.top(x + a, z + b) - y) < 0.4), got = level && G.chance(i, j, 43) < 0.62 ? { x, y, z, n: Math.floor(G.chance(i, j, 44) * 3), way: G.chance(i, j, 45) * 6.28 } : null;
  cells.set(key, got); return got;
}
export function mists([x, y, z], layer, t, reach = 15) {   // the patches around a spot, each with how thick it is there
  const out = []; for (let i = Math.floor((x - reach) / CELL); i <= (x + reach) / CELL; i++) for (let j = Math.floor((z - reach) / CELL); j <= (z + reach) / CELL; j++) {
    const c = cell(i, j, layer); if (!c) continue; const X = c.x + Math.sin(t * 0.09 + c.way) * 1.3, Z = c.z + Math.sin(t * 0.07 + c.way * 2) * 1.1, d = Math.hypot(X - x, Z - z); if (d < reach) out.push({ key: `${i} ${j}`, n: c.n, at: [X, c.y, Z], way: c.way, thick: Math.min(1, (reach - d) / 4) * (0.75 + 0.25 * Math.sin(t * 0.3 + c.way * 3)), d });
  }
  return out.sort((a, b) => a.d - b.d);
}
// the stars go in by day, and stay about a pixel (px metres) wide however near the camera is. Says which rows changed
export function stars({ world: { data }, sky }, on, px) {
  const rows = new Set(); for (let i = 0; i < STARS; i++) { const q = (sky + i) * 16; data[q + 3] = on ? 3 : 0; data[q + 4] = data[q + 8] = data[q + 10] = (px * (0.32 + 0.4 * G.chance(i, 4))) ** 2; rows.add((sky + i) >> 9); }
  return [...rows];
}

// ---- what there is: one entry for each thing, with every way it can be drawn ----
export function everything() {
  const list = [], T = G.TILE;
  for (const layer of ['surface', 'shelf']) for (let i = Math.floor(G.BOUNDS.x0 / T); i * T < G.BOUNDS.x1; i++) for (let j = Math.floor(G.BOUNDS.z0 / T); j * T < G.BOUNDS.z1; j++) list.push({ id: `${layer}_${i}_${j}`, model: `${layer}_${i}_${j}`, at: [0, 0, 0], R: M(0), size: 1, on: layer, square: [i, j], mid: [(i + 0.5) * T, (j + 0.5) * T] });
  for (const part of ['floor', 'dark', 'n', 'e', 's', 'w']) list.push({ id: `cave_${part}`, model: `cave_${part}`, at: [0, 0, 0], R: M(0), size: 1, on: 'cave', part });
  for (const s of G.STUFF) {   // a copy turns by what its light wasn't baked for
    list.push({ ...s, at: [s.x, s.y, s.z], R: M(s.way, s.lean), mid: [s.x, s.z], house: s.r >= 2 && !s.lean });
  }
  for (const name of Object.keys(models)) if (name.startsWith('sea_')) list.push({ id: name.replace('.far', ''), model: name.replace('.far', ''), at: [0, 0, 0], R: M(0), size: 1, on: 'sky' });
  return list.filter((t) => ['near', 'far'].some((l) => models[`${t.model}.${l}`])).map((t) => {
    const m = models[`${t.model}.near`] || models[`${t.model}.far`], corners = [];
    for (const x of [m.lo[0], m.hi[0]]) for (const y of [m.lo[1], m.hi[1]]) for (const z of [m.lo[2], m.hi[2]]) corners.push(turned(t.R, [x * t.size, y * t.size, z * t.size]).map((v, i) => v + t.at[i]));
    return { ...t, corners };
  });
}
// one placement for each way a thing can be drawn. At most one of them is ever shown. more: other things, [{ id, prototype, ... }]
export function copies(list, more = [], extra = {}) {
  const rows = [], used = new Set(more.map((m) => m.prototype));
  for (const t of list) for (const look of ['near', 'mid', 'far', 'cut']) if (models[`${t.model}.${look}`]) { rows.push({ id: `${t.id}.${look}`, prototype: `${t.model}.${look}`, position: t.at, rotation: t.R, scale: t.size, visible: false }); used.add(`${t.model}.${look}`); }
  return { group: createSplatInstances(Object.fromEntries(Object.entries({ ...models, ...extra }).filter(([k]) => used.has(k)).map(([k, m]) => [k, { data: m.data, count: m.count, pal: m.pal }])), [...rows, ...more]), ids: new Set(rows.map((r) => r.id)) };
}

// ---- what's drawn. her: { at, layer }. within: only what's this near to the town ----
// the ground is drawn fine up to FAR metres of camera distance, a house up to NEAR, and then in its middle version up to MID
export const NEAR = 18, FAR = 42, MID = 64;
export function choose(list, there, cam, { width, height }, her, { within = 1e9, open = true }) {
  const far = cam.seen > FAR, looks = cam.seen > MID ? ['far', 'mid', 'near'] : cam.seen > NEAR ? ['mid', 'near', 'far'] : ['near', 'mid', 'far'], plain = far ? ['far', 'near'] : ['near', 'far'];
  const w = (width * cam.px) / 2, h = (height * cam.px) / 2, under = her.layer === 'cave' || her.layer === 'shaft', [hx, hy, hz] = her.at, hidden = new Set(), out = [];
  const nearMouth = her.layer === 'shelf' && Math.hypot(hx - G.MOUTH.x, hz - G.MOUTH.z) < 16;
  if (open && !under) for (let t = 0.6; t < 70; t += 0.9) {   // the ground between the camera and her
    const x = hx + cam.back[0] * t, y = hy + 0.7 + cam.back[1] * t, z = hz + cam.back[2] * t; if (y > 19) break;
    if (y < G.surface(x, z) + 0.2 && G.rimBody(x, z) > -0.5 && y > G.underSurface(x, z) - 1) hidden.add(`surface_${Math.floor(x / G.TILE)}_${Math.floor(z / G.TILE)}`);
  }
  for (const t of list) {
    const at = t.land ? null : t.mid; let look = (t.square || t.on === 'cave' || t.on === 'sky' ? plain : looks).find((l) => there.has(`${t.id}.${l}`)), show = !!look;
    if (t.on === 'cave') show = under ? !t.part || t.part === 'floor' || t.part === 'dark' || G.SIDES_OUT[t.part][0] * cam.back[0] + G.SIDES_OUT[t.part][1] * cam.back[2] > 0.12 : nearMouth && t.part !== 'dark';
    else if (t.on === 'surface') show = !under && !hidden.has(t.id);
    else if (t.on === 'sky') show = !under;
    if (show && at && within < 1e8 && Math.hypot(at[0], at[1]) > within) show = false;
    if (show && far && !t.square && t.on !== 'sky' && !there.has(`${t.id}.far`)) show = false;   // small things can't be seen from there
    if (show) {   // is any of it in view
      let l = 1e9, r = -1e9, b = 1e9, a = -1e9;
      for (const c of t.corners) { const x = c[0] - cam.target[0], y = c[1] - cam.target[1], z = c[2] - cam.target[2], u = x * cam.right[0] + z * cam.right[2], v = x * cam.up[0] + y * cam.up[1] + z * cam.up[2]; l = Math.min(l, u); r = Math.max(r, u); b = Math.min(b, v); a = Math.max(a, v); }
      show = l < w && r > -w && b < h && a > -h;
    }
    if (show && open && t.house && !far && there.has(`${t.id}.cut`) && her.layer === 'surface') {   // a house that hides her is drawn cut off low
      const X = t.x - hx, Z = t.z - hz, side = Math.abs(X * cam.right[0] + Z * cam.right[2]), near = X * cam.back[0] + Z * cam.back[2], was = t.was === 'cut' ? 0.35 : 0;
      if (near > 0 && side < 2.9 * t.size + was && near * Math.sin(cam.pitch) < (t.tall + 0.6 + was) * Math.cos(cam.pitch)) look = 'cut';
    }
    out.push([t, show ? look : null]);
  }
  return out;
}
