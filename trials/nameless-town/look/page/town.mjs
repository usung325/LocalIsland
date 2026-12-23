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

export async function fetchModels(look, done) {
  const { models: all, made } = await (await fetch('/baked/index.json')).json(), want = all.filter((m) => m.name.endsWith(look)); let left = want.length;
  await Promise.all(want.map(async (m) => { const got = await fetch(`/baked/${m.name}.bin?${made}`); if (!got.ok) throw new Error(`${m.name} did not arrive`); const data = new Float32Array(await got.arrayBuffer()); models[m.name] = { ...m, data, pal: COLOURS }; done?.(--left); }));
}

// she, and the stars. They're the only things that aren't copies
export function base({ fine = 0.016 } = {}) {
  const B = makeBuilder(2, COLOURS), S = KIT.sculpt(makeSculpt(B)), { chance } = G;
  const star = S.template((T) => T.ball([0, 0, 0], 0.09, { r: [STAR], em: true }, { res: 0.18 }));
  for (let i = 0; i < 520; i++) { const a = chance(i, 1) * Math.PI * 2, r = 125 + Math.pow(chance(i, 2), 0.8) * 90; S.place(star, [-40 + Math.cos(a) * r, -27 + chance(i, 3) * 6, 5 + Math.sin(a) * r], { scale: 0.7 + chance(i, 4) * 2.2 }); }
  S.bake();
  S.sun = SUN; const ids = KIT.deform.tags(S); character.sculpt(shift(S, AT.character), { res: fine }); S.bake();
  return { ids, world: B.finish({ cam: { target: [0, 0.6, 0], dist: 16, pitch: 0.55, yaw: 0.6 }, detail: 14, dither: 0.2, radius: 48, atmosphere: [] }) };
}
export const puppet = (world, ids, now) => rig.animate(KIT, world, ids, now, character);

// low patches of mist that drift over the ground: the tops of big balls that are nearly all under it
export const mists = (t, [x, y, z], density) => Array.from({ length: 8 }, (_, i) => {
  const a = i * 2.4 + t * 0.02, r = 2.5 + ((i * 3.7) % 8), R = 6 + (i % 3), up = 0.32 + 0.1 * (i % 3);
  return KIT.atmosphere.sphere({ at: [x + Math.cos(a) * r + Math.sin(t * 0.11 + i) * 0.8, y + up - R, z + Math.sin(a) * r], radius: R, density, color: AT.town + 4 });
});

// ---- what there is: one entry for each thing, with every way it can be drawn ----
const CLOUDS = Array.from({ length: 54 }, (_, i) => { const a = i * 2.39996, r = 34 + Math.sqrt(i / 54) * 128; return { id: `cloud_${i}`, model: `cloud_${'abc'[i % 3]}`, at: [-42 + Math.cos(a) * r, -27.2 + (i % 4) * 0.4, 6 + Math.sin(a) * r * 0.95], R: M(i * 47), size: 1 + ((i * 7) % 5) * 0.22, on: 'sky' }; });
export function everything() {
  const list = [], T = G.TILE;
  for (const layer of ['surface', 'shelf']) for (let i = Math.floor(G.BOUNDS.x0 / T); i * T < G.BOUNDS.x1; i++) for (let j = Math.floor(G.BOUNDS.z0 / T); j * T < G.BOUNDS.z1; j++) list.push({ id: `${layer}_${i}_${j}`, model: `${layer}_${i}_${j}`, at: [0, 0, 0], R: M(0), size: 1, on: layer, square: [i, j], mid: [(i + 0.5) * T, (j + 0.5) * T] });
  for (const part of ['floor', 'dark', 'n', 'e', 's', 'w']) list.push({ id: `cave_${part}`, model: `cave_${part}`, at: [0, 0, 0], R: M(0), size: 1, on: 'cave', part });
  for (const s of G.STUFF) {   // a copy turns by what its light wasn't baked for
    list.push({ ...s, at: [s.x, s.y, s.z], R: M(s.way, s.lean), mid: [s.x, s.z], house: s.r >= 2 && !s.lean });
  }
  return [...list, ...CLOUDS].filter((t) => ['near', 'far'].some((l) => models[`${t.model}.${l}`])).map((t) => {
    const m = models[`${t.model}.near`] || models[`${t.model}.far`], corners = [];
    for (const x of [m.lo[0], m.hi[0]]) for (const y of [m.lo[1], m.hi[1]]) for (const z of [m.lo[2], m.hi[2]]) corners.push(turned(t.R, [x * t.size, y * t.size, z * t.size]).map((v, i) => v + t.at[i]));
    return { ...t, corners };
  });
}
// one placement for each way a thing can be drawn. At most one of them is ever shown. more: other things, [{ id, prototype, ... }]
export function copies(list, more = [], extra = {}) {
  const rows = [], used = new Set(more.map((m) => m.prototype));
  for (const t of list) for (const look of ['near', 'far', 'cut']) if (models[`${t.model}.${look}`]) { rows.push({ id: `${t.id}.${look}`, prototype: `${t.model}.${look}`, position: t.at, rotation: t.R, scale: t.size, visible: false }); used.add(`${t.model}.${look}`); }
  return { group: createSplatInstances(Object.fromEntries(Object.entries({ ...models, ...extra }).filter(([k]) => used.has(k)).map(([k, m]) => [k, { data: m.data, count: m.count, pal: m.pal }])), [...rows, ...more]), ids: new Set(rows.map((r) => r.id)) };
}

// ---- what's drawn. her: { at, layer }. far: draw everything light. within: only what's this near to the town ----
export function choose(list, there, cam, { width, height }, her, { far, within = 1e9, open = true, all = false }) {
  const w = (width * cam.px) / 2, h = (height * cam.px) / 2, under = her.layer === 'cave' || her.layer === 'shaft', [hx, hy, hz] = her.at, hidden = new Set(), out = [];
  const nearMouth = her.layer === 'shelf' && Math.hypot(hx - G.MOUTH.x, hz - G.MOUTH.z) < 16;
  if (open && !under) for (let t = 0.6; t < 70; t += 0.9) {   // the ground between the camera and her
    const x = hx + cam.back[0] * t, y = hy + 0.7 + cam.back[1] * t, z = hz + cam.back[2] * t; if (y > 19) break;
    if (y < G.surface(x, z) + 0.2 && G.rimBody(x, z) > -0.5 && y > G.underSurface(x, z) - 1) hidden.add(`surface_${Math.floor(x / G.TILE)}_${Math.floor(z / G.TILE)}`);
  }
  for (const t of list) {
    let look = far && there.has(`${t.id}.far`) ? 'far' : there.has(`${t.id}.near`) ? 'near' : 'far', show = true;
    if (t.on === 'cave') show = under ? !t.part || t.part === 'floor' || t.part === 'dark' || G.SIDES_OUT[t.part][0] * cam.back[0] + G.SIDES_OUT[t.part][1] * cam.back[2] > 0.12 : nearMouth && t.part !== 'dark';
    else if (t.on === 'surface') show = !under && !hidden.has(t.id);
    else if (t.on === 'sky') show = far && !under;
    if (show && t.mid && within < 1e8 && Math.hypot(t.mid[0], t.mid[1]) > within) show = false;
    if (show && far && !t.square && t.on !== 'sky' && !there.has(`${t.id}.far`)) show = false;   // small things can't be seen from there
    if (show && !all) {   // is any of it in view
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
