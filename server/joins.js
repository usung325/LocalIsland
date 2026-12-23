// What's fastened to what: wet clay that stuck to something, and planks tied together with a cord. A join ends when one of
// the two is picked up, taken, or falls off the island, when stuck clay dries with nothing under it, or when Hornet unties
// it. A tied cord then falls down where it was.
//
// In the physics, everything that hangs together is one body with all their shapes (a Bundle), so it can't shake or drift
// apart. (Two bodies with a joint between them never came to rest, and sometimes it threw them about.) For everyone else
// each of them is still a thing of its own: a Part of the bundle answers whatever a body is asked. What's fastened to the
// island itself, like clay on the tree, doesn't move at all.

import RAPIER from '@dimforge/rapier3d-compat';

// Some things never find their balance: planks tied in a ring, say, or a long one across the hill. The longer one rocks on
// the spot, the more it's held back, until the physics lets it sleep
const ROCKS = { within: 0.05, turned: 0.1, after: 3, grows: 3, most: 25 };   // m, rad, s, and how much it's held back: more by that every s, up to that
const STEP = 1 / 60;

const r4 = (v) => Math.round(v * 1e4) / 1e4, no = { x: 0, y: 0, z: 0 };
export const turnBack = (q) => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w });
export const times = (a, b) => ({
  x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
  z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w, w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
});
// a rotation of length 1. Each time two are put together it's a tiny bit off, and that would double every time things are fastened anew
const unit = (q) => { const n = Math.hypot(q.x, q.y, q.z, q.w) || 1; return { x: q.x / n, y: q.y / n, z: q.z / n, w: q.w / n }; };
export function turned(q, [x, y, z]) {
  const tx = 2 * (q.y * z - q.z * y), ty = 2 * (q.z * x - q.x * z), tz = 2 * (q.x * y - q.y * x);
  return [x + q.w * tx + (q.y * tz - q.z * ty), y + q.w * ty + (q.z * tx - q.x * tz), z + q.w * tz + (q.x * ty - q.y * tx)];
}

// how much a body is held back by now, for rocking on the spot. was: what this gave the last time. moves: it's free to rock
export function rocking(was, body, steps, moves = false) {
  const t = body.translation(), q = body.rotation();
  if (moves || !was || Math.hypot(t.x - was.t.x, t.y - was.t.y, t.z - was.t.z) > ROCKS.within || Math.abs(q.x * was.q.x + q.y * was.q.y + q.z * was.q.z + q.w * was.q.w) < Math.cos(ROCKS.turned / 2)) return { t, q, since: steps, held: 0 };
  return { ...was, held: Math.min(ROCKS.most, Math.max(0, (steps - was.since) * STEP - ROCKS.after) * ROCKS.grows) };
}

// one of the things in a bundle. It can be asked what a body can, and answers for itself
class Part {
  constructor(bundle, id, at, turn, slow) { Object.assign(this, { bundle, id, at, turn, slow, shapes: [] }); }   // at, turn: where it is in the bundle. slow: how the air or the water slows it down, and its turning
  get body() { return this.bundle.body; }
  translation() { const t = this.body.translation(), p = turned(this.body.rotation(), this.at); return { x: p[0] + t.x, y: p[1] + t.y, z: p[2] + t.z }; }
  rotation() { return unit(times(this.body.rotation(), this.turn)); }
  worldCom() { return this.translation(); }
  linvel() { return this.bundle.still ? no : this.body.velocityAtPoint(this.translation()); }
  angvel() { return this.body.angvel(); }
  mass() { return this.shapes.reduce((m, c) => m + c.mass(), 0); }
  isDynamic() { return !this.bundle.still; }
  isSleeping() { return this.bundle.still || this.body.isSleeping(); }
  wakeUp() { this.body.wakeUp(); }
  numColliders() { return this.shapes.length; }
  collider(i) { return this.shapes[i]; }
  applyImpulse(j, wake) { this.applyImpulseAtPoint(j, this.translation(), wake); }
  applyImpulseAtPoint(j, at, wake) { this.bundle.spot = null; this.body.applyImpulseAtPoint(j, at, wake); }
  applyTorqueImpulse(j, wake) { this.bundle.spot = null; this.body.applyTorqueImpulse(j, wake); }
  addForce(f, wake) { this.body.addForceAtPoint(f, this.translation(), wake); }
  resetForces(wake) { this.bundle.unpushed(wake); }
  linearDamping() { return this.slow[0]; }
  angularDamping() { return this.slow[1]; }
  setLinearDamping(k) { this.slow[0] = k; this.bundle.slows(); }
  setAngularDamping(k) { this.slow[1] = k; this.bundle.slows(); }
  // these move all of it
  setLinvel(v, wake) { this.body.setLinvel(v, wake); }
  setAngvel(v, wake) { this.body.setAngvel(v, wake); }
  setTranslation(p, wake) { const b = this.body.translation(), t = this.translation(); this.body.setTranslation({ x: b.x + p.x - t.x, y: b.y + p.y - t.y, z: b.z + p.z - t.z }, wake); }
}

class Bundle {
  // still: it's fastened to the island itself
  constructor(world, ids, still) {
    const was = ids.map((id) => world.bodies.get(id)), t = was[0].translation(), q = unit(was[0].rotation()), back = turnBack(q);
    this.world = world; this.still = still; this.parts = new Map(); this.held = 0; this.spot = null; this.pushed = -1;
    this.go = still ? null : going(new Set(was.map((b) => (b instanceof Part ? b.body : b))));
    const desc = still ? RAPIER.RigidBodyDesc.fixed() : RAPIER.RigidBodyDesc.dynamic().setCcdEnabled(true);
    this.body = world.physics.createRigidBody(desc.setTranslation(t.x, t.y, t.z).setRotation(q));
    for (const [i, id] of ids.entries()) {
      const b = was[i], p = b.translation();
      this.parts.set(id, new Part(this, id, turned(back, [p.x - t.x, p.y - t.y, p.z - t.z]), unit(times(back, b.rotation())), [b.linearDamping(), b.angularDamping()]));
    }
  }

  // all the shapes are on it: it goes on with the speed and the swing they had
  starts() {
    this.slows();
    if (!this.go) return;
    this.body.recomputeMassPropertiesFromColliders();
    const { v, swing: [x, y, z] } = this.go, { m11, m12, m13, m22, m23, m33 } = this.body.effectiveWorldInvInertia();
    this.body.setLinvel({ x: v[0], y: v[1], z: v[2] }, true);
    this.body.setAngvel({ x: m11 * x + m12 * y + m13 * z, y: m12 * x + m22 * y + m23 * z, z: m13 * x + m23 * y + m33 * z }, true);
  }

  // forces are worked out thing by thing, before each step: the first one clears what was there from the last
  unpushed(wake) {
    if (this.pushed === this.world.steps) return;
    this.pushed = this.world.steps;
    this.body.resetForces(wake); this.body.resetTorques(wake);
  }

  // how much it's slowed down: what each of them is, by weight, and what holds it back when it rocks
  slows() {
    if (this.still) return;
    let M = 0, a = 0, b = 0;
    for (const p of this.parts.values()) { const m = p.mass(); M += m; a += m * p.slow[0]; b += m * p.slow[1]; }
    if (!(M > 0)) return;
    this.body.setLinearDamping(a / M + this.held); this.body.setAngularDamping(b / M + this.held);
  }

  calms() {
    if (this.still || this.body.isSleeping()) return;
    this.spot = rocking(this.spot, this.body, this.world.steps, [...this.parts.keys()].some((id) => this.world.track.get(id)?.wet));
    if (this.spot.held !== this.held) { this.held = this.spot.held; this.slows(); }
  }
}

// how several bodies go on as one: how fast the middle of them all goes, and how much they swing around it
function going(bodies) {
  const parts = [...bodies].filter((b) => b.isDynamic()).map((b) => ({ b, m: b.mass(), c: b.worldCom(), v: b.linvel(), w: b.angvel(), I: b.effectiveAngularInertia() }));
  const M = parts.reduce((n, p) => n + p.m, 0), sum = (f) => (M ? parts.reduce((n, p) => n + p.m * f(p), 0) / M : 0);
  const X = [sum((p) => p.c.x), sum((p) => p.c.y), sum((p) => p.c.z)], v = [sum((p) => p.v.x), sum((p) => p.v.y), sum((p) => p.v.z)], swing = [0, 0, 0];
  for (const { m, c, v: u, w, I } of parts) {
    const r = [c.x - X[0], c.y - X[1], c.z - X[2]], d = [u.x - v[0], u.y - v[1], u.z - v[2]].map((k) => k * m);
    swing[0] += r[1] * d[2] - r[2] * d[1] + I.m11 * w.x + I.m12 * w.y + I.m13 * w.z;
    swing[1] += r[2] * d[0] - r[0] * d[2] + I.m12 * w.x + I.m22 * w.y + I.m23 * w.z;
    swing[2] += r[0] * d[1] - r[1] * d[0] + I.m13 * w.x + I.m23 * w.y + I.m33 * w.z;
  }
  return { v, swing };
}

export class Joins {
  constructor(world) {
    this.world = world;
    this.suspended = false;   // a thing is only on its way somewhere else in the physics: its joins stay (edits.js, planks.js)
    this.list = [];   // { a, b, how: 'stuck' or 'tied', cord?, pa, pb, q }: b may be part of the island (the tree). pa, pb: where they're fastened, seen from each. q: how a is turned, seen from b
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
    if (!this.body(j.a) || !this.body(j.b)) return null;
    this.list.push(j);
    this.sort(this.whole(j.a));
    this.world.changed.add(j.a);
    if (j.cord) this.world.changed.add(j.cord);
    return j;
  }

  // makes the bodies of these things what their joins say: what hangs together is one, and the others have one each. alone:
  // one that leaves the rest, whatever holds it to them
  sort(ids, alone = null) {
    const w = this.world, left = new Set(ids), old = new Set();
    const groups = [];
    for (const id of left) {
      const all = id === alone ? [id] : this.whole(id, alone), still = id !== alone && all.some((one) => this.others(one).some((o) => !w.bodies.has(o) && w.isFixed(o)));
      for (const o of all) { left.delete(o); const b = w.bodies.get(o).bundle; if (b) old.add(b); }
      const now = w.bodies.get(id).bundle;
      if (now ? now.still === still && now.parts.size === all.length && all.every((o) => now.parts.has(o)) : all.length === 1 && !still) { if (now) old.delete(now); continue; }   // it's like that already
      groups.push({ all, bundle: all.length > 1 || still ? new Bundle(w, all, still) : null });
    }
    // the new ones know how everything moved: now they take the shapes over
    for (const { all, bundle } of groups) {
      for (const id of all) {
        const was = w.bodies.get(id), meets = Array.from({ length: was.numColliders() }, (_, i) => was.collider(i).collisionGroups())[0];
        if (bundle) w.embody(w.things.get(id), bundle.parts.get(id)); else w.ownBody(w.things.get(id), was);
        if (meets !== undefined) { const b = w.bodies.get(id); for (let i = 0; i < b.numColliders(); i++) b.collider(i).setCollisionGroups(meets); }
        if (!was.bundle) { w.byHandle.delete(was.handle); w.physics.removeRigidBody(was); }
      }
      bundle?.starts();
    }
    for (const b of old) this.drop(b);
  }

  drop(bundle) {
    for (const p of bundle.parts.values()) for (const c of p.shapes) this.world.partIds.delete(c.handle);
    this.world.physics.removeRigidBody(bundle.body);
  }

  // before each step: what rocks on the spot calms down
  calm() { for (const b of this.bundles()) b.calms(); }
  bundles() { const all = new Set(); for (const j of this.list) { const b = this.world.bodies.get(j.a)?.bundle; if (b) all.add(b); } return all; }

  of(id) { return this.list.filter((j) => j.a === id || j.b === id); }
  between(a, b) { return this.list.find((j) => (j.a === a && j.b === b) || (j.a === b && j.b === a)) || null; }
  others(id) { return this.of(id).map((j) => (j.a === id ? j.b : j.a)); }

  // what a thing is stuck on top of
  under(id) {
    const t = this.body(id)?.translation();
    return this.of(id).filter((j) => { const p = j.how === 'stuck' && this.where(j); return p && t.y - p[1] > 0.2 * Math.hypot(t.x - p[0], t.y - p[1], t.z - p[2]); }).map((j) => (j.a === id ? j.b : j.a));
  }

  // everything that hangs together with a thing, itself included. without: as if that one weren't there
  whole(id, without = null) {
    const all = new Set([id]);
    for (const one of all) for (const o of this.others(one)) if (o !== without && this.world.bodies.has(o)) all.add(o);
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
    this.sort([...new Set([j.a, j.b].filter((id) => this.world.bodies.has(id)).flatMap((id) => [id, ...(this.world.bodies.get(id).bundle?.parts.keys() || [])]))]);
    for (const id of [j.a, j.b]) { this.world.bodies.get(id)?.wakeUp(); if (this.world.things.has(id)) this.world.changed.add(id); }
    if (j.cord) this.world.soft.untied(j.cord, at, j);
  }

  // things came back into the physics that never stopped being joined: they're one body again
  again() { for (const j of this.list) if (this.world.bodies.has(j.a) && this.body(j.b)) this.sort(this.whole(j.a)); }

  // a thing is leaving the physics. Nothing holds on to it, and when it's only on its way somewhere else, it has a body of
  // its own for that
  loose(id) {
    const { bundle } = this.world.bodies.get(id) || {};
    if (!this.suspended) for (const j of this.of(id)) this.end(j);
    else if (bundle) this.sort([...bundle.parts.keys()], id);
  }

  toSave() { return this.list.map((j) => ({ ...j })); }
  // all: everything is there now, so what can't be fastened never will be. Otherwise it gives back what has to wait
  restore(saved, all = true) {
    const later = [];
    for (const j of Array.isArray(saved) ? saved : []) {
      const ok = [j.pa, j.pb, j.q].every((v) => Array.isArray(v) && v.every(Number.isFinite)) && this.body(j.a) && this.body(j.b);
      if (ok) this.fasten({ ...j }); else if (!all) later.push(j); else if (j.cord) this.world.soft.untied(j.cord, null, j);
    }
    return later;
  }
}
