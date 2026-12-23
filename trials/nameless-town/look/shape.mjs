// Can the physics have the same shapes that are drawn? Makes a mesh out of the sculpt that the splats come from, gives it to
// Rapier, and checks that the two fit: node shape.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), t0 = performance.now();
Object.assign(globalThis, createRequire(import.meta.url)(path.resolve(process.env.INK_STUDIO || path.join(HERE, 'ink-studio'))).load());
const { COLOURS, AT, town, shift } = await import('./page/slots.mjs'), { bake } = await import('./page/bake.mjs');
// v2's own Rapier: from here once this folder is in v2, and from a worktree out of the main copy, only to read it
const near = [path.join(HERE, '../../..'), path.join(HERE, '../../../../../../v2')].map((d) => path.join(d, 'node_modules/@dimforge/rapier3d-compat')).find((d) => fs.existsSync(d));
if (!near) { console.error("Rapier isn't there: it's in v2's node_modules."); process.exit(1); }
const { default: RAPIER } = await import(pathToFileURL(path.join(near, JSON.parse(fs.readFileSync(path.join(near, 'package.json'), 'utf8')).module || 'rapier.es.js'))); await RAPIER.init();

const ms = (t) => Math.round(performance.now() - t), round = (v, d = 2) => +v.toFixed(d), mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1], late = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length * 0.99)];
export function mesh(name, { resolution, triangles }) {
  const S = KIT.sculpt(makeSculpt(makeBuilder(4, COLOURS))), own = S.bake, all = [], points = [], index = [];
  // baking empties a sculpt, and some models are baked in stages, so each stage's mesh is taken right before that
  const take = () => { try { const m = KIT.model.fromSculpt(S, { palette: COLOURS, resolution, targetTriangles: triangles, maxCells: 1e6, fur: false }); all.push(m, ...(m.attachments || [])); } catch (err) { if (!/unbaked|No zero surface/.test(err.message)) throw err; } };   // nothing there, or too thin for this
  S.bake = (...args) => { take(); return own(...args); };
  town.models[name](shift(S, AT.town), {}); take();
  for (const m of all) { const from = points.length / 3; for (const p of m.points) points.push(...p); for (const f of m.faces) for (let k = 2; k < f.length; k++) index.push(from + f[0], from + f[k - 1], from + f[k]); }
  return { points: new Float32Array(points), index: new Uint32Array(index) };
}
// how far the drawn splats are from the physics shape. above: only what's higher than this, since a house's floor is so thin that the ground does for it
function fit(name, collider, world, above = -9) {
  const w = bake(name), far = []; for (let q = 0; q < w.count * 16; q += 16 * Math.max(1, Math.floor(w.count / 3000))) { const p = { x: w.data[q], y: w.data[q + 1], z: w.data[q + 2] }; if (p.y < above) continue; const hit = world.projectPoint(p, false, undefined, undefined, undefined, undefined, (c) => c.handle === collider.handle); if (hit) far.push(Math.hypot(hit.point.x - p.x, hit.point.y - p.y, hit.point.z - p.z)); }
  return { splats: w.count, usual: round(mid(far) * 100, 1), late: round(late(far) * 100, 1) };
}

const say = (...x) => console.log(...x); let bad = 0; const check = (name, ok, more = '') => { say(`${ok ? 'ok ' : 'NO '} ${name}${more ? `: ${more}` : ''}`); if (!ok) bad++; };
const fresh = () => { const w = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); w.timestep = 1 / 60; w.createCollider(RAPIER.ColliderDesc.cuboid(30, 0.5, 30).setTranslation(0, -0.5, 0)); return w; };

for (const [name, how] of [['house_a', { resolution: 0.14, triangles: 6000 }], ['home', { resolution: 0.14, triangles: 8000 }], ['broken', { resolution: 0.14, triangles: 6000 }]]) {   // what stands still: all of its triangles
  const t = performance.now(), m = mesh(name, how), took = ms(t), world = fresh(), t1 = performance.now(), c = world.createCollider(RAPIER.ColliderDesc.trimesh(m.points, m.index, RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES)); world.step(); const added = round(performance.now() - t1, 1), f = fit(name, c, world, 0.12);
  say(`${name}: ${m.index.length / 3} triangles made in ${took} ms, put into the physics in ${added} ms. The ${f.splats} splats are usually ${f.usual} cm from it, 99 in 100 under ${f.late} cm`);
  const ray = (x, y, z, dx, dy, dz) => { const h = world.castRay(new RAPIER.Ray({ x, y, z }, { x: dx, y: dy, z: dz }), 20, true, undefined, undefined, undefined, undefined, (o) => o.handle === c.handle); return h ? h.timeOfImpact : null; };
  const from = (t, top) => (t === null ? -99 : top - t), door = from(ray(0, 0.9, 8, 0, 0, -1), 8), wall = from(ray(2.2, 0.9, 8, 0, 0, -1), 8), roof = from(ray(0, 20, 0, 0, -1, 0), 20);
  if (name !== 'broken') check(`${name}: one can walk in at the door, and not through the wall`, door < wall - 2 && wall > 1.5, `straight ahead the first thing in the way is ${round(door)} m from the middle, beside the door ${round(wall)} m, and the roof is ${round(roof)} m high`);
  // someone of her size, pushed in at the door, and stones dropped on the roof
  const her = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(0, 0.52, 5).lockRotations()); world.createCollider(RAPIER.ColliderDesc.capsule(0.28, 0.2), her);
  const stones = Array.from({ length: 24 }, (_, i) => { const b = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(Math.cos(i * 2.4) * (0.4 + i * 0.1), 11 + i * 0.4, Math.sin(i * 2.4) * (0.4 + i * 0.1)).setCcdEnabled(true).setLinearDamping(0.3).setAngularDamping(3)); world.createCollider(RAPIER.ColliderDesc.ball(0.13), b); return b; });
  const times = []; for (let i = 0; i < 600; i++) { if (i < 300) her.setLinvel({ x: 0, y: her.linvel().y, z: -1 }, true); const a = performance.now(); world.step(); times.push(performance.now() - a); }
  check(`${name}: she got in`, her.translation().z < 1.6 && her.translation().y > 0.3, `she stands at ${round(her.translation().z)} m from the middle`);
  const inside = stones.filter((b) => Math.hypot(b.translation().x, b.translation().z) < 2.2 && b.translation().y < 1.5).length;
  check(`${name}: ${name === 'broken' ? 'stones fall in where the roof is gone' : 'no stone fell through'}`, stones.every((b) => b.translation().y > 0.05) && (name === 'broken' ? inside > 0 : !inside), `${inside} of 24 ended up inside, ${stones.filter((b) => b.translation().y > 1.5).length} on the house. A step took ${round(mid(times), 2)} ms, the longest ${round(Math.max(...times), 1)}`);
}
for (const [name, resolution] of [['stone', 0.03], ['crate', 0.05]]) {   // what moves: the smallest outline without dents
  const t = performance.now(), m = mesh(name, { resolution, triangles: 300 }), took = ms(t), world = fresh(), desc = RAPIER.ColliderDesc.convexHull(m.points), low = Math.min(...m.points.filter((_, i) => i % 3 === 1));
  const all = Array.from({ length: 60 }, (_, i) => { const b = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation((i % 8) * 0.9 - 3, 0.6 + i * 0.12, Math.floor(i / 8) * 0.9 - 3)); world.createCollider(RAPIER.ColliderDesc.convexHull(m.points).setDensity(1500), b); return b; });
  const still = world.createCollider(RAPIER.ColliderDesc.convexHull(m.points).setTranslation(20, 0, 20).setSensor(true)); void still;
  const times = []; for (let i = 0; i < 480; i++) { const a = performance.now(); world.step(); times.push(performance.now() - a); }
  const other = fresh(), c = other.createCollider(RAPIER.ColliderDesc.convexHull(m.points)); other.step(); const f = fit(name, c, other);
  say(`${name}: made in ${took} ms, ${desc.shape.vertices.length / 3} corners. The ${f.splats} splats are usually ${f.usual} cm from it, 99 in 100 under ${f.late} cm`);
  check(`${name}: 60 of them lie still on the ground`, all.every((b) => b.isSleeping() || Math.hypot(...Object.values(b.linvel())) < 0.02) && all.every((b) => b.translation().y > low - 0.3 && b.translation().y < 1.6), `a step took ${round(mid(times), 2)} ms, the longest ${round(Math.max(...times), 1)}`);
}
say(bad ? `${bad} didn't hold.` : 'All of it holds.', `${((performance.now() - t0) / 1000).toFixed(1)} s`); process.exit(bad ? 1 : 0);
