// What's fastened to what: wet clay that stuck to something, and planks tied together with a cord. Two things that are
// joined move as one, and the physics does the rest. A join ends when one of the two is picked up, taken, or falls off the
// island, when stuck clay dries with nothing under it, or when Hornet unties it. A tied cord then falls down where it was.

import RAPIER from '@dimforge/rapier3d-compat';

const unit = { x: 0, y: 0, z: 0, w: 1 }, r4 = (v) => Math.round(v * 1e4) / 1e4;
export const turnBack = (q) => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w });
export const times = (a, b) => ({
  x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
  z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w, w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
});
export function turned(q, [x, y, z]) {
  const tx = 2 * (q.y * z - q.z * y), ty = 2 * (q.z * x - q.x * z), tz = 2 * (q.x * y - q.y * x);
  return [x + q.w * tx + (q.y * tz - q.z * ty), y + q.w * ty + (q.z * tx - q.x * tz), z + q.w * tz + (q.x * ty - q.y * tx)];
}

export class Joins {
  constructor(world) {
    this.world = world;
    this.suspended = false;   // a thing is only on its way somewhere else in the physics: its joins stay (edits.js, planks.js)
    this.list = [];   // { a, b, how: 'stuck' or 'tied', cord?, pa, pb, q, joint }: b may be part of the island (the tree)
  }

  // the body of a thing, or the island's own for what never moves
  body(id) { return this.world.bodies.get(id) || (this.world.isFixed(id) ? this.world.fixed : null); }

  // fastens two things as they are now, at the point `at` between them
  add(a, b, at, how, cord = null) {
    const A = this.body(a), B = this.body(b);
    if (!A || !B || a === b || this.between(a, b)) return null;
    const local = (body) => { const t = body.translation(); return turned(turnBack(body.rotation()), [at[0] - t.x, at[1] - t.y, at[2] - t.z]).map(r4); };
    const q = times(turnBack(B.rotation()), A.rotation());
    return this.fasten({ a, b, how, ...(cord ? { cord } : {}), pa: local(A), pb: local(B), q: [q.x, q.y, q.z, q.w].map(r4) });
  }

  fasten(j) {
    const A = this.body(j.a), B = this.body(j.b);
    if (!A || !B) return null;
    const v = ([x, y, z]) => ({ x, y, z });
    j.joint = this.world.physics.createImpulseJoint(RAPIER.JointData.fixed(v(j.pa), unit, v(j.pb), { x: j.q[0], y: j.q[1], z: j.q[2], w: j.q[3] }), A, B, true);
    j.joint.setContactsEnabled(false);   // the join holds them where they are, and touching would only push them apart
    this.list.push(j);
    this.world.changed.add(j.a);
    if (j.cord) this.world.changed.add(j.cord);
    return j;
  }

  of(id) { return this.list.filter((j) => j.a === id || j.b === id); }
  between(a, b) { return this.list.find((j) => (j.a === a && j.b === b) || (j.a === b && j.b === a)) || null; }
  others(id) { return this.of(id).map((j) => (j.a === id ? j.b : j.a)); }

  // everything that hangs together with a thing, itself included
  whole(id) {
    const all = new Set([id]);
    for (const one of all) for (const o of this.others(one)) if (this.world.bodies.has(o)) all.add(o);
    return [...all];
  }

  // where a join is now, in the world
  where(j) {
    const A = this.body(j.a), t = A.translation(), p = turned(A.rotation(), j.pa);
    return [p[0] + t.x, p[1] + t.y, p[2] + t.z];
  }

  end(j) {
    const at = this.body(j.a) && this.where(j);
    this.list = this.list.filter((x) => x !== j);
    if (j.joint?.isValid()) this.world.physics.removeImpulseJoint(j.joint, true);
    for (const id of [j.a, j.b]) { this.world.bodies.get(id)?.wakeUp(); if (this.world.things.has(id)) this.world.changed.add(id); }
    if (j.cord) this.world.soft.untied(j.cord, at, j);
  }

  // things came back into the physics that never stopped being joined: what holds them together does again
  again() {
    for (const j of this.list.filter((x) => !x.joint?.isValid() && this.body(x.a) && this.body(x.b))) { this.list = this.list.filter((x) => x !== j); this.fasten(j); }
  }

  // a thing is leaving the physics: nothing holds on to it
  loose(id) { if (!this.suspended) for (const j of this.of(id)) this.end(j); }

  toSave() { return this.list.map(({ joint, ...j }) => j); }
  restore(saved) {
    for (const j of Array.isArray(saved) ? saved : []) {
      const ok = [j.pa, j.pb, j.q].every((v) => Array.isArray(v) && v.every(Number.isFinite)) && this.body(j.a) && this.body(j.b);
      if (ok) this.fasten({ ...j }); else if (j.cord) this.world.soft.untied(j.cord, null, j);
    }
  }
}
