// What bends: cords and blankets. While one moves, the physics moves its points, so it hangs, trails, and drapes over
// whatever is under it. Once it has lain nearly still for a moment it's laid: its points stay just where they are, it costs
// nothing any more, and things can lie on a blanket. When something moves under it or into it, or someone takes hold of it,
// it's soft again.
//
// The rest of the island sees each one as a body like any other: it's in world.bodies too (SoftBody below).

import RAPIER from '@dimforge/rapier3d-compat';
import * as I from '../shared/island.js';
import { ACROSS, POINTS, laidOut, middleOf, triangles } from '../shared/cloth.js';
import { clamp } from '../shared/rng.js';

const STEP = 1 / 60, G = 9.81;
export const SOFT_RULES = {
  // mass in tonnes. stiff and bend: how fast it goes back to its length, and to being flat (Hz). damping: how the air slows it
  cord:    { mass: 0.0006, thick: 0.02, stiff: 60, bend: 4, damping: 0.6 },
  blanket: { mass: 0.0012, thick: 0.02, stiff: 40, bend: 3, damping: 0.8 },
  settles: 75,                 // steps it has to lie nearly still before it's laid
  near: 0.025,                 // m: nearly still. A little more is fine the longer it goes on
  handSpeed: 2.2,              // m/s: how fast a hand that takes hold of it can pull it along
  knock: 0.5,                  // m/s: something this fast against a laid blanket makes it soft again
  skyDamping: 3,               // how slowly it comes down out of the sky
};
const R = SOFT_RULES;
// whom it meets: everything but Hornet's feet. He walks over it, and never treads it into the ground
export const FEET = (0x0004 << 16) | 0xffff;
const MEETS = (0x0002 << 16) | 0xfffb, ALL = 0xffffffff;
export const HARD = ((0xffff << 16) | 0xfffd) >>> 0;   // for a ray that looks past all of these
const SKIN = new Uint32Array(triangles());
// pulled up to his chin: how far from his middle and how high its first rows are, in m. The rest lies on the grass
const TUCK = [[0.335, 0.27], [0.375, 0.16], [0.43, 0.06]];
// and what never moves that one can lie over: how high it has to be there, and how near its middle
const TOPS = I.startingThings().filter((t) => t.id === 'stump' || t.id === 'bigrock').map(({ id, x, y, z }) => ({ id, x, z, y: y + (id === 'stump' ? I.KINDS.stump.height - 0.04 : 0.24), r: I.KINDS[id].radius * 0.8 }));
const v3 = ([x, y, z]) => ({ x, y, z });

// one of them, for everything that asks a body where it is, how fast it goes and whether it sleeps
class SoftBody {
  constructor(soft, rec, pts) { this.soft = soft; this.id = rec.id; this.kind = rec.kind; this.pts = pts; this.body = null; this.laid = null; this.grip = null; this.led = null; this.tucked = null; this.over = []; this.past = []; this.sent = null; this.since = 0; this.still = null; }
  translation() { const [x, y, z] = middleOf(this.pts); return { x, y, z }; }
  worldCom() { return this.translation(); }
  rotation() { return { x: 0, y: 0, z: 0, w: 1 }; }
  linvel() { return this.body ? this.body.rootBody().linvel() : { x: 0, y: 0, z: 0 }; }
  angvel() { return { x: 0, y: 0, z: 0 }; }
  mass() { return R[this.kind].mass; }
  isSleeping() { return !this.body; }
  isDynamic() { return true; }
  wakeUp() { this.soft.free(this.id); }
  numColliders() { return this.body || this.laid ? 1 : 0; }
  collider() { return this.body ? this.body.meshCollider(0) : this.laid; }
  applyImpulse(j) { this.soft.free(this.id); this.body?.applyImpulse(j, true); }
  applyImpulseAtPoint(j, at) { this.soft.free(this.id); this.body?.applyImpulseAtPoint(j, at, 0.25, true); }
}

export class Soft {
  constructor(world) { this.world = world; this.all = new Map(); }   // id → SoftBody

  of(id) { return this.all.get(id) || null; }

  // puts one in the world: with these points (m, in the world), or lying straight around rec.p. laid: it was lying still
  make(rec, { pts = null, yaw = 0, laid = false, v = null } = {}) {
    const ok = Array.isArray(pts) && pts.length === POINTS[rec.kind] * 3 && pts.every(Number.isFinite);
    const s = new SoftBody(this, rec, ok ? pts.slice() : laidOut(rec.kind, yaw, rec.p));
    this.all.set(rec.id, s);
    this.world.bodies.set(rec.id, s);
    delete rec.p; delete rec.q; delete rec.pts; delete rec.laid;
    if (laid && ok) this.lay(s); else this.build(s, v);
    this.world.moving.add(rec.id);
    return s;
  }

  remove(id) {
    const s = this.all.get(id);
    if (!s) return;
    this.unbuild(s);
    this.all.delete(id);
    this.world.bodies.delete(id);
  }

  // ---- soft, or laid ----
  build(s, v = null) {
    const k = R[s.kind], K = I.KINDS[s.kind], returning = this.world.things.get(s.id)?.returning;
    const material = Object.assign(RAPIER.SoftBodyMaterial.uniform(k.stiff, 1), { bendSoftness: { naturalFrequency: k.bend, dampingRatio: 1 } });
    const w = (K.wide || 0) / 2, l = (K.long || 0) / 2, gap = K.wide / (ACROSS - 1);
    const desc = s.kind === 'cord' ? RAPIER.SoftBodyDesc.rope({ x: -l, y: 0, z: 0 }, { x: l, y: 0, z: 0 }, POINTS.cord)
      : RAPIER.SoftBodyDesc.cloth({ x: -w, y: 0, z: -w }, { x: gap, y: 0, z: 0 }, { x: 0, y: 0, z: gap }, ACROSS, ACROSS);
    s.body = this.world.physics.createSoftBody(desc.setMass(k.mass).setParticleRadius(k.thick).setMaterial(material).setLinearDamping(returning ? R.skyDamping : k.damping));
    for (let i = 0; i < POINTS[s.kind]; i++) {
      s.body.setParticlePosition(i, { x: s.pts[i * 3], y: s.pts[i * 3 + 1], z: s.pts[i * 3 + 2] });
      s.body.setParticleVelocity(i, v ? v3(v) : { x: 0, y: 0, z: 0 });
    }
    this.meets(s);
    for (const i of s.tucked || []) s.body.setParticlePinned(i, true);
    this.world.byHandle.set(s.body.rootBody().handle, s.id);
    s.still = null;
    s.since = 0;
  }

  // while his hands lead every point of it, it goes past things: it would push them along with a strength nothing can stop
  meets(s) { s.body?.meshCollider(0)?.setCollisionGroups(s.led ? 0 : MEETS); }

  unbuild(s) {
    if (s.body) { this.world.byHandle.delete(s.body.rootBody().handle); this.world.physics.removeSoftBody(s.body); s.body = null; }
    if (s.laid) { this.world.fixedIds.delete(s.laid.handle); this.world.physics.removeCollider(s.laid, true); s.laid = null; }
    const past = s.past;
    s.over = [];
    s.past = [];
    for (const id of past) if (![...this.all.values()].some((o) => o.past.includes(id))) this.meet(id, ALL);
  }

  // it has come to rest. A blanket stays as a still skin, a cord is too thin to matter to anything
  lay(s) {
    this.unbuild(s);
    s.grip = s.led = null;
    if (s.kind === 'blanket') {
      s.laid = this.world.physics.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(s.pts), SKIN, RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(0.95).setCollisionGroups(MEETS), this.world.fixed);
      this.world.fixedIds.set(s.laid.handle, s.id);
    }
    this.lies(s);
    this.world.moving.add(s.id);
  }

  // soft again
  free(id) {
    const s = this.all.get(id);
    if (!s || s.body) return;
    this.unbuild(s);
    this.build(s);
    this.world.moving.add(id);
  }

  // it's laid now, and everything else is there: what moves and is right under it or against it, and how that lay: [id, x, y, z,
  // qx, qy, qz, qw, body]. What it lies over doesn't meet its still skin, and neither does what presses it flat on the ground:
  // the skin is thinner than the cloth was, so it cuts into them, and would push them, which would make it soft again, and so on
  lies(s) {
    const w = this.world, ball = new RAPIER.Ball(R[s.kind].thick + 0.03), up = new Map();   // id → above 0: the cloth is over it. Below: under it
    for (let i = 0; i < s.pts.length; i += 3) {
      const p = { x: s.pts[i], y: s.pts[i + 1], z: s.pts[i + 2] }, near = [];
      w.physics.intersectionsWithShape(p, { x: 0, y: 0, z: 0, w: 1 }, ball, (c) => { near.push(c); return true; });
      for (const c of near) {
        const id = w.idOf(c);
        if (!id || id === s.id || !w.bodies.has(id)) continue;
        const on = this.all.has(id) ? null : c.projectPoint(p, false);
        up.set(id, (up.get(id) || 0) + (on ? (p.y - on.point.y) * (on.isInside ? -1 : 1) : 0));
      }
    }
    s.over = [...up.keys()].map((id) => { const b = w.bodies.get(id), t = b.translation(), q = b.rotation(); return [id, t.x, t.y, t.z, q.x, q.y, q.z, q.w, b]; });
    s.past = s.laid ? [...up].filter(([id, n]) => n > 0 || (!this.all.has(id) && [...w.touching(id)].some((o) => o !== 'hornet' && !this.all.has(o)))).map(([id]) => id) : [];
    for (const id of s.past) this.meet(id, HARD);
  }

  // everything is back in its place (out of a save): what lies over what?
  settled() {
    const laid = [...this.all.values()].filter((s) => !s.body);
    for (const s of laid) { for (const id of s.past) this.meet(id, ALL); s.past = []; }
    for (const s of laid) this.lies(s);
  }

  // whom a thing meets: everything, or everything but what's soft. (Hornet's feet never meet that)
  meet(id, groups) { const b = this.world.bodies.get(id); if (b && !this.all.has(id)) for (let i = 0; i < (id === 'hornet' ? 1 : b.numColliders()); i++) b.collider(i).setCollisionGroups(groups); }

  // what a laid blanket lies over, by id, and not what lies on it
  covers(id) {
    const s = this.all.get(id);
    return !s?.laid ? [] : s.over.map((o) => o[0]).filter((o) => { const t = this.world.bodies.get(o)?.translation(); if (!t) return false; for (let i = 0; i < s.pts.length; i += 3) if (s.pts[i + 1] > t.y && Math.hypot(s.pts[i] - t.x, s.pts[i + 2] - t.z) < 0.16) return true; return false; });
  }
  // and the same with the stump and the big rock
  lieson(id) {
    const s = this.all.get(id);
    return !s?.laid ? [] : [...this.covers(id), ...TOPS.filter((o) => { let n = 0; for (let i = 0; i < s.pts.length; i += 3) if (s.pts[i + 1] > o.y && Math.hypot(s.pts[i] - o.x, s.pts[i + 2] - o.z) < o.r) n++; return n > 3; }).map((o) => o.id)];
  }
  // whether a blanket lies over it: a small thing, the stump, or the big rock
  hides(id) { return [...this.all.values()].some((s) => s.kind === 'blanket' && this.lieson(s.id).includes(id)); }
  // whether it lies on the ground, for the most part. With only a corner on a bowl it's in the grass, and not on top of the bowl
  grounded(id) {
    const pts = this.all.get(id)?.pts || [];
    let n = 0;
    for (let i = 0; i < pts.length; i += 3) if (pts[i + 1] < (I.heightAt(pts[i], pts[i + 2]) ?? -Infinity) + 0.07) n++;
    return n > pts.length / 6;
  }
  // the blanket that lies over a thing, or over Hornet's head
  coverOf(id) { for (const s of this.all.values()) if (s.kind === 'blanket' && !s.grip && !s.led && !s.tucked && (id === 'hornet' ? this.onHornet(s) : this.covers(s.id).includes(id))) return s.id; return null; }
  onHornet(s) {
    const b = this.world.bodies.get('hornet'), p = b.translation(), top = b.collider(0).translation().y + 0.14;
    let n = 0;
    for (let i = 0; i < s.pts.length; i += 3) if (s.pts[i + 1] > top && Math.hypot(s.pts[i] - p.x, s.pts[i + 2] - p.z) < 0.34) n++;
    return n >= 6;
  }

  // ---- Hornet's hands ----
  // he takes hold of it where it's nearest to him: a cord by its middle, a blanket by a corner
  hold(id, hand) {
    const s = this.all.get(id);
    if (!s) return false;
    this.free(id);
    let pins = [7, 8];
    if (s.kind === 'blanket') {
      const e = ACROSS - 1, far = ([i]) => Math.hypot(s.pts[i * 3] - hand[0], s.pts[i * 3 + 2] - hand[2]);
      pins = [[0, ACROSS + 1], [e, ACROSS + e - 1], [e * ACROSS, (e - 1) * ACROSS + 1], [e * ACROSS + e, (e - 1) * ACROSS + e - 1]].sort((a, b) => far(a) - far(b))[0];
    }
    const at = [0, 1, 2].map((k) => s.pts[pins[0] * 3 + k]);
    s.grip = { pins, at, from: pins.map((i) => [0, 1, 2].map((k) => s.pts[i * 3 + k] - at[k])) };
    for (const i of pins) s.body.setParticlePinned(i, true);
    return true;
  }

  // the hand opens
  release(id, v = null) {
    const s = this.all.get(id);
    if (!s?.body) return;
    for (const i of s.grip?.pins || []) { s.body.setParticlePinned(i, false); if (v) s.body.setParticleVelocity(i, v3(v)); }
    s.grip = null;
    s.since = 0;
  }

  // he spreads it out: every point goes to its place in a flat sheet around `at`, and there he lets go
  spread(id, at, yaw, secs = 1.1) {
    const s = this.all.get(id);
    if (!s) return false;
    this.free(id);
    for (let i = 0; i < POINTS[s.kind]; i++) s.body.setParticlePinned(i, true);
    s.grip = null;
    s.led = { from: s.pts.slice(), to: laidOut(s.kind, yaw, at), t: 0, secs };
    this.meets(s);
    return true;
  }

  // he pulls a blanket up to his chin: its first edge goes round him from side to side and stays there, and the rest falls
  // over him and the grass. It's laid like that while he sleeps
  tuck(id) {
    const s = this.all.get(id), h = this.world.hornet;
    if (!s) return false;
    this.free(id);
    const gap = I.KINDS.blanket.wide / (ACROSS - 1), to = [];
    for (let j = 0; j < ACROSS; j++) for (let i = 0; i < ACROSS; i++) {
      const [r, y] = j < TUCK.length ? TUCK[j] : [TUCK[TUCK.length - 1][0] + (j - TUCK.length + 1) * gap, 0.04], a = ((i / (ACROSS - 1) - 0.5) * I.KINDS.blanket.wide) / r, [x, , z] = h.beside([Math.sin(a) * r, 0, Math.cos(a) * r]);
      to.push(x, (j < TUCK.length ? h.body().translation().y : I.heightAt(x, z) ?? h.body().translation().y) + y, z);
    }
    for (let i = 0; i < POINTS.blanket; i++) s.body.setParticlePinned(i, true);
    s.grip = null;
    s.led = { from: s.pts.slice(), to, t: 0, secs: 1.8 };
    s.tucked = Array.from({ length: ACROSS }, (_, i) => i);
    this.meets(s);
    return true;
  }

  // he's up again: it falls down where it is
  untuck(id) {
    const s = this.all.get(id);
    if (!s?.tucked) return;
    s.tucked = null;
    s.led = null;
    if (!s.body) return this.free(id);
    this.meets(s);
    for (let i = 0; i < POINTS[s.kind]; i++) s.body.setParticlePinned(i, false);
    s.since = 0;
  }

  // ---- tied round something: it's only drawn then (joins.js) ----
  tie(rec) { this.remove(rec.id); rec.state = 'tied'; this.world.changed.add(rec.id); }
  // it's loose again, and falls where it was, in loops
  untied(id, at) {
    const w = this.world, rec = w.things.get(id);
    if (!rec || rec.state !== 'tied') return;
    if (!at) { Object.assign(rec, { state: 'away', awaySince: w.now(), returnsAt: w.now() }); w.changed.add(id); return; }
    rec.state = 'loose';
    const pts = [];
    for (let i = 0; i < POINTS.cord; i++) { const a = i * 0.62, r = 0.14 + i * 0.006; pts.push(at[0] + Math.cos(a) * r, at[1] + 0.1 + i * 0.008, at[2] + Math.sin(a) * r); }
    this.make(rec, { pts });
    w.changed.add(id);
  }

  // ---- every physics step ----
  before() {
    const w = this.world;
    for (const s of this.all.values()) {
      if (!s.body) continue;
      if (s.led) {
        const l = s.led, k = clamp((l.t += STEP) / l.secs, 0, 1), e = k * k * (3 - 2 * k), up = Math.sin(Math.PI * k) * 0.12;
        for (let i = 0; i < l.to.length; i += 3) s.body.setParticleKinematicTarget(i / 3, { x: l.from[i] + (l.to[i] - l.from[i]) * e, y: l.from[i + 1] + (l.to[i + 1] - l.from[i + 1]) * e + up, z: l.from[i + 2] + (l.to[i + 2] - l.from[i + 2]) * e });
        if (k >= 1) { for (let i = 0; i < POINTS[s.kind]; i++) if (!s.tucked?.includes(i)) { s.body.setParticlePinned(i, false); s.body.setParticleVelocity(i, { x: 0, y: 0, z: 0 }); } s.led = null; s.since = 0; this.meets(s); }
      } else if (s.grip) {
        const g = s.grip, hand = w.hornet.gripAt(s.kind), d = hand.map((h, k) => h - g.at[k]), far = Math.hypot(...d), go = Math.min(1, (R.handSpeed * STEP) / (far || 1));
        for (let k = 0; k < 3; k++) g.at[k] += d[k] * go;
        g.pins.forEach((i, n) => s.body.setParticleKinematicTarget(i, v3(g.at.map((a, k) => a + g.from[n][k] * 0.6))));
      }
      this.water(s);
      if (s.grip || !s.led) {   // the wind plays with what hangs
        const wind = w.wind, push = 0.0006 * (s.kind === 'blanket' ? 0.35 : 0.03) * wind.speed * wind.speed;
        s.body.resetForces(false);
        if (s.grip) s.body.addForce({ x: wind.x * push, y: 0, z: wind.z * push }, false);
      }
    }
  }

  // the pond holds it up: cloth and cord float
  water(s) {
    const each = R[s.kind].mass / POINTS[s.kind];
    for (let i = 0; i < s.pts.length; i += 3) {
      const deep = I.POND.level + 0.01 - s.pts[i + 1];
      if (deep <= 0 || !I.inPond(s.pts[i], s.pts[i + 2])) continue;
      const v = s.body.particleVelocity(i / 3), up = Math.min(1, deep / 0.04) * 2.2 * G * STEP;
      s.body.applyParticleImpulse(i / 3, { x: -v.x * 0.06 * each, y: (up - v.y * 0.12) * each, z: -v.z * 0.06 * each }, true);
    }
  }

  after(now) {
    const w = this.world;
    for (const s of [...this.all.values()]) {
      const rec = w.things.get(s.id);
      if (s.body) {
        const p = s.body.particlePositions();
        if (!this.whole(s, p)) { s.pts = this.good(s); this.unbuild(s); this.build(s); w.happened({ what: 'untangled', thing: s.id }); continue; }
        for (let i = 0; i < p.length; i++) s.pts[i] = p[i];
        w.moving.add(s.id);
        const c = middleOf(s.pts);
        if (c[1] < -4 || Math.hypot(c[0], c[2]) > 40) { if (rec.state === 'held') w.hornet.drops(s.id); w.lose(rec, now); continue; }
        if (rec.returning && c[1] < I.POND.level + 0.6) { delete rec.returning; delete rec.returnedAt; w.changed.add(s.id); }
        this.settle(s, rec);
      } else if (this.disturbed(s)) this.free(s.id);
    }
  }

  // whether its points are all where cloth can be. If not, something went wrong in the physics, and it starts again from
  // the last good ones
  whole(s, p) {
    let sum = 0;
    for (let i = 0; i < p.length; i++) sum += Math.abs(p[i]);
    if (!Number.isFinite(sum)) return false;
    const n = s.kind === 'cord' ? 1 : ACROSS, most = s.kind === 'cord' ? 0.4 : 0.55;
    for (let i = 3; i < p.length; i += 3) if ((n === 1 || (i / 3) % n) && Math.hypot(p[i] - p[i - 3], p[i + 1] - p[i - 2], p[i + 2] - p[i - 1]) > most) return false;
    return true;
  }
  good(s) { const [x, y, z] = middleOf(s.still?.pts || s.pts), at = [x, y, z].every(Number.isFinite) ? [x, y, z] : [I.POND.x, 1, I.POND.z]; return laidOut(s.kind, 0, [at[0], Math.max(at[1], (I.heightAt(at[0], at[2]) ?? at[1]) + 0.1), at[2]]); }

  settle(s, rec) {
    s.since++;
    if (s.grip || s.led || rec.returning) { s.still = null; s.since = 0; return; }
    const near = Math.min(0.07, R.near + (s.since / 60) * 0.004);
    let moved = !s.still;
    for (let i = 0; !moved && i < s.pts.length; i += 3) moved = Math.hypot(s.pts[i] - s.still.pts[i], s.pts[i + 1] - s.still.pts[i + 1], s.pts[i + 2] - s.still.pts[i + 2]) > near;
    if (moved) s.still = { pts: s.pts.slice(), steps: 0 };
    else if (++s.still.steps >= R.settles && !this.restless(s)) this.lay(s);
  }

  // Hornet is moving about under it
  restless(s) { return s.kind === 'blanket' && this.onHornet(s) && this.world.hornet?.move?.stage === 'walk'; }

  // whether what it lies over has moved since, or something hit it
  disturbed(s) {
    const w = this.world;
    for (const [id, x, y, z, qx, qy, qz, qw, was] of s.over) {
      const b = w.bodies.get(id);
      if (b !== was) return true;   // gone, or another shape
      const t = b.translation(), q = b.rotation();
      if (Math.hypot(t.x - x, t.y - y, t.z - z) > 0.03 || Math.abs(q.x * qx + q.y * qy + q.z * qz + q.w * qw) < 0.9994) return true;
    }
    let hit = false;
    if (s.laid) w.physics.contactPairsWith(s.laid, (other) => {
      const b = !hit && other.parent();
      if (!b || !b.isDynamic() || b.isSleeping()) return;
      const v = b.linvel();
      if (Math.hypot(v.x, v.y, v.z) > R.knock) w.physics.contactPair(s.laid, other, (m) => { if (m.numContacts() > 0 && b.mass() > 0.0008) hit = true; });
    });
    return hit;
  }

  // ---- for the save, and the pages ----
  saved(id, out) {
    const s = this.all.get(id);
    if (!s) return;
    out.p = middleOf(s.pts).map((v) => Math.round(v * 1000) / 1000);
    out.q = [0, 0, 0, 1];
    out.pts = s.pts.map((v) => Math.round(v * 1000));
    if (!s.body) out.laid = 1;
  }

  // its points for the pages: whole mm from its middle
  shape(id) {
    const s = this.all.get(id);
    if (!s) return null;
    const c = middleOf(s.pts);
    return { p: c, pts: s.pts.map((v, i) => Math.round((v - c[i % 3]) * 1000)) };
  }
}
