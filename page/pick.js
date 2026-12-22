// What's under a finger or the mouse: a ray from the camera through that point of the screen, against a few balls for each
// thing. Small things are hard to hit, so something small that's nearly hit wins over something big right behind it.

import * as I from '../shared/island.js';

const things = I.startingThings();
const treeY = I.heightAt(I.TREE.x, I.TREE.z);
const BALLS = {};   // still things: id → [[x, y, z, r], ...]
for (const t of things) {
  if (t.id === 'tree') BALLS.tree = [...[0.1, 0.5, 0.9, 1.3].map((h) => [t.x, treeY + h, t.z, 0.24]), ...I.CROWN.map(([dx, dy, dz, r]) => [t.x + dx, treeY + dy, t.z + dz, r])];
  if (t.id === 'stump') BALLS.stump = [[t.x, t.y + 0.05, t.z, 0.46], [t.x, t.y + 0.2, t.z, 0.4]];
  if (t.id === 'lantern') BALLS.lantern = [...[0.05, 0.3, 0.55, 0.8, 1.05, 1.3].map((h) => [t.x, t.y + h, t.z, 0.08]), [t.x + 0.3, t.y + 1.13, t.z, 0.17]];
  if (t.id === 'bigrock') BALLS.bigrock = [[t.x, t.y + 0.1, t.z, 0.58]];
  if (t.id === 'seed') BALLS.seed = [[t.x, t.y, t.z, 0.14]];
}

// the point of the world in the middle of a view, moved to where (x, y) is on the screen, and the way the camera looks.
// rect: the view's box on the page. scale: how many metres one CSS pixel is
export function ray(rig, rect, scale, x, y) {
  const { R, U, D } = rig.basis();
  const o = rig.eye.clone().addScaledVector(R, (x - rect.left - rect.width / 2) * scale).addScaledVector(U, -(y - rect.top - rect.height / 2) * scale).addScaledVector(D, 60);
  return { o, d: D.negate() };
}

// where a ray first meets the ground (or the pond's water): { x, y, z, far }, or null when it goes past the island. top(x, z):
// how high the island is there, when that isn't only the ground
const ground = (x, z) => { const h = I.heightAt(x, z); return h !== null && I.inPond(x, z) ? Math.max(h, I.POND.level) : h; };
export function groundAt({ o, d }, top = ground) {
  const under = (far) => { const h = top(o.x + d.x * far, o.z + d.z * far); return h !== null && o.y + d.y * far < h; };
  const from = Math.max(0, (o.y - 1.6) / -d.y), to = from + 12 / Math.max(0.15, -d.y);   // nothing to stand on is higher than 1.6
  let a = from;
  for (let far = from; far < to; far += 0.05) {
    if (!under(far)) { a = far; continue; }
    let b = far;
    for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (under(m)) b = m; else a = m; }
    return { x: o.x + d.x * b, y: o.y + d.y * b, z: o.z + d.z * b, far: b };
  }
  return null;
}

function ballsOf({ rec, group }) {
  const p = group.position, k = I.KINDS[rec.kind];
  if (rec.kind === 'hornet') return [0.2, 0.45, 0.7, 0.95].map((h, i) => [p.x, p.y + h, p.z, [0.28, 0.34, 0.28, 0.16][i]]);
  if (rec.kind === 'plank') {
    const L = rec.props.length, n = Math.max(2, Math.round(L / 0.2)), q = group.quaternion;
    const ax = 1 - 2 * (q.y * q.y + q.z * q.z), ay = 2 * (q.x * q.y + q.w * q.z), az = 2 * (q.x * q.z - q.w * q.y);   // its length's direction
    return Array.from({ length: n }, (_, i) => { const u = ((i + 0.5) / n - 0.5) * L; return [p.x + ax * u, p.y + ay * u, p.z + az * u, 0.13]; });
  }
  return [[p.x, p.y, p.z, k?.radius || 0.1]];
}

// what's at a point of the view: { id, name?, at? }, or null. live: main.js's things. touch: a finger needs more room.
// The island's own parts that aren't things (a bush, a floating rock) say where they are, and what
export function pick({ rig, rect, scale, plan, things: live, x, y, touch }) {
  const r = ray(rig, rect, scale, x, y), slack = (touch ? 20 : 8) * scale, ground = groundAt(r);
  const found = [];
  const test = (id, balls, more = {}) => {
    let best = null, size = 0;
    for (const [bx, by, bz, br] of balls) {
      const vx = bx - r.o.x, vy = by - r.o.y, vz = bz - r.o.z, along = vx * r.d.x + vy * r.d.y + vz * r.d.z;
      const off = Math.sqrt(Math.max(0, vx * vx + vy * vy + vz * vz - along * along)), miss = Math.max(0, off - br);
      size = Math.max(size, br);
      if (miss > slack) continue;
      const far = along - Math.sqrt(Math.max(0, br * br - off * off));
      if (!best || miss < best.miss || (miss === best.miss && far < best.far)) best = { id, miss, far, ...more };
    }
    if (best) found.push({ ...best, size });
  };
  for (const [id, balls] of Object.entries(BALLS)) test(id, balls);
  for (const [id, t] of live) if (t.group.visible) test(id, ballsOf(t));
  for (const b of plan.bushes) test('island', b.balls.map(([dx, dy, dz, br]) => [b.x + dx, b.y + dy, b.z + dz, br]), { name: 'a bush', at: [b.x, b.y + 0.2, b.z], detail: 'bushes' });
  for (const b of plan.rubble) test('island', [[b.x, b.y, b.z, b.r]], { name: 'a floating rock', at: [b.x, b.y, b.z], detail: 'rubble' });
  // nothing hides behind the ground, or far behind something that's hit for certain
  const wall = Math.min((ground?.far ?? Infinity) + 0.35, ...found.filter((f) => !f.miss).map((f) => f.far + 0.6));
  const cost = (f) => f.miss / slack + (f.size > 0.4 ? 0.8 : 0) + f.far * 1e-3;
  const best = found.filter((f) => f.far <= wall).sort((a, b) => cost(a) - cost(b))[0];
  if (best) return { id: best.id, name: best.name, at: best.at, detail: best.detail };
  return ground && I.inPond(ground.x, ground.z) ? { id: 'pond' } : null;
}
