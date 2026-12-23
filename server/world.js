// The world on the mini: Rapier physics for everything that moves, and the world's own rules: a light wind,
// the fruit tree, the pond's mysterious drops, things that fall off the island coming back into the pond about 30
// minutes later, and books that turn up on the stump. It runs whether or not anyone is watching. Pages only draw
// what it sends them.
//
// Physics steps 60 times a second. The rules go by the real clock (world.now()), so after the mini restarts,
// whatever came due while it was off happens then. Tests give it a pretend clock that runs faster; the real
// island always runs in real time.

import RAPIER from '@dimforge/rapier3d-compat';
import * as I from '../shared/island.js';
import { outlinePoints, rockRadius, bigRockRadius, yawTiltQuat } from '../shared/shapes.js';
import { hulls, metres, sizeOf } from '../shared/clay.js';
import { clamp } from '../shared/rng.js';
import { windAt } from '../shared/wind.js';
import { PROPS, density, has } from '../shared/catalog.js';
import { nameOf, placeName } from './places.js';
import { Edits } from './edits.js';
import { Hornet } from './hornet.js';
import { Joins, rocking } from './joins.js';
import { Clay } from './clay.js';
import { Planks } from './planks.js';
import { Soft, FEET, HARD } from './soft.js';
import { Water } from './water.js';
import { localTime } from './save.js';

export { windAt };
export const STEP = 1 / 60;
const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN;
const GRAVITY = 9.81;
const TAU = Math.PI * 2;
const SAVE_FORMAT = 1;

// the world's rules, in one place so they're easy to change
export const RULES = {
  awayFor: [27 * MIN, 33 * MIN],   // a thing that falls off drops into the pond about 30 minutes later
  returnGap: 20 * SEC,             // when several are due at once, they come back one at a time
  skyHeight: 14,                   // how far above the pond lost things and drops appear
  lostBelow: -4,                   // a thing lower than this has fallen off the island
  apples: {
    most: 6,                       // apples anywhere on the island, the tree's included; more grow as some go
    budEvery: [1.5 * HOUR, 4 * HOUR],
    watered: 0.5,                  // how much of the wait for the next one is left after someone waters the tree
    growFor: 6 * HOUR,             // from a new bud to a ripe apple
    ripeFor: 4 * HOUR,             // on average, how long a ripe apple hangs before it falls. Gusts shake some sooner
  },
  drops: { every: [3 * MIN, 18 * MIN], fall: 2.8 * SEC },
  shake: 1 / 500,                  // the chance each second that a strong gust shakes a ripe apple off
  aground: 5,                      // how long something that floats lies still in the wind before it counts as run aground (s)
  ledge: { stay: 2 * HOUR, gust: 1 / 3, push: 3 },   // what Hornet threw onto the ledge lies there this long at least. After that a strong gust rolls it along (m/s), with this chance each second
  books: { lookEvery: 20 * SEC, away: 6 },   // how often it looks for a new book, and how far (m) from the stump Hornet must be before one turns up: as far as it sees
};

const THIN = 0.07;   // m: things thinner than this float more gently (a note, a book)

// how much grass holds back what rolls, like a rolling-resistance coefficient
const ROLLING = { apple: 0.4, pebble: 0.4, shell: 0.5, ball: 0.14, clay: 0.5 };

// how each kind of thing behaves. half: its height above its middle (for floating); area: what the wind pushes
const MATERIAL = {
  apple:  { friction: 0.6, bounce: 0.1, linear: 0.05, angular: 3.0, half: 0.1, area: 0.03 },
  rock:   { friction: 0.85, bounce: 0.05, linear: 0.05, angular: 0.6, half: 0.22, area: 0.18 },
  pebble: { friction: 0.85, bounce: 0.1, linear: 0.05, angular: 0.8, half: 0.065, area: 0.02 },
  plank:  { friction: 0.8, bounce: 0.05, linear: 0.05, angular: 0.3, half: 0.035, area: 0 },   // area: length × 0.08
  book:   { friction: 0.85, bounce: 0.02, linear: 0.05, angular: 0.6, half: 0.023, area: 0.02 },
  shell:  { friction: 0.8, bounce: 0.05, linear: 0.05, angular: 1.2, half: 0.06, area: 0.02 },
  ball:   { friction: 0.6, bounce: 0.75, linear: 0.03, angular: 0.6, half: 0.105, area: 0.035, springs: true },   // springs: it keeps its bounce, whatever it lands on
  gift:   { friction: 0.8, bounce: 0.03, linear: 0.05, angular: 0.8, half: 0.11, area: 0.05 },
  note:   { friction: 0.85, bounce: 0.02, linear: 0.4, angular: 1.5, half: 0.01, area: 0.02 },
  clay:   { friction: 0.85, bounce: 0, linear: 0.05, angular: 1.5, half: 0.1, area: 0.03 },    // half: it has a shape of its own, so see half() below
  cord:   { half: 0.02 }, blanket: { half: 0.02 },                                              // how these behave is in soft.js
  hornet: { friction: 0.8, bounce: 0, linear: 0, angular: 0, half: 0.5, area: 0 },
};

// the ground as a mesh of triangles: rings from the middle of each piece of land out to its coast, so the
// edge follows the coastline exactly, and a short wall down from the rim
function landMesh(land, spacing = 0.12) {
  const verts = [], index = [];
  const vertex = (x, y, z) => { verts.push(x, y, z); return verts.length / 3 - 1; };
  const K = Math.ceil(land.radius / spacing);
  const rings = [[vertex(land.x, I.heightAt(land.x, land.z), land.z)]];
  for (let k = 1; k <= K; k++) {
    const e = (k / K) * 0.999;
    const n = Math.max(6, Math.round((TAU * e * land.radius) / spacing));
    const ring = [];
    for (let m = 0; m < n; m++) {
      const a = (m / n) * TAU, r = e * I.coastRadius(land, a);
      const x = land.x + Math.cos(a) * r, z = land.z + Math.sin(a) * r;
      ring.push(vertex(x, I.heightAt(x, z), z));
    }
    rings.push(ring);
  }
  const first = rings[1];
  for (let j = 0; j < first.length; j++) index.push(rings[0][0], first[(j + 1) % first.length], first[j]);
  for (let k = 1; k < K; k++) {   // zip each ring to the next, facing up
    const A = rings[k], B = rings[k + 1], nA = A.length, nB = B.length;
    let i = 0, j = 0;
    while (i < nA || j < nB) {
      if (j >= nB || (i < nA && (i + 1) / nA <= (j + 1) / nB)) { index.push(A[i % nA], A[(i + 1) % nA], B[j % nB]); i++; }
      else { index.push(A[i % nA], B[(j + 1) % nB], B[j % nB]); j++; }
    }
  }
  const rim = rings[K], wall = rim.map((v) => vertex(verts[v * 3], verts[v * 3 + 1] - 1, verts[v * 3 + 2]));
  for (let m = 0; m < rim.length; m++) {   // the wall faces out
    const m1 = (m + 1) % rim.length;
    index.push(rim[m], rim[m1], wall[m], rim[m1], wall[m1], wall[m]);
  }
  return { verts: new Float32Array(verts), index: new Uint32Array(index) };
}

const CLAY_SIZE = new WeakMap();   // a piece of clay's props → how big that shape is
const round = (v, k = 1000) => Math.round(v * k) / k;
const vec = (v, k = 1000) => [round(v.x, k), round(v.y, k), round(v.z, k)];
const quat = (q, k = 1e4) => [round(q.x, k), round(q.y, k), round(q.z, k), round(q.w, k)];

export class World {
  // the physics engine has to load before the first world
  static async create(options) {
    await RAPIER.init();
    return new World(options);
  }

  // saved: what loadWorld() found, or null for a fresh island. say(text): a line for chat-log.txt.
  // record(event): an event for the event log. books: the books folder (books.js), or null. now and random can be
  // replaced in tests
  constructor({ saved = null, say = () => {}, record = () => {}, books = null, now = () => Date.now(), random = Math.random } = {}) {
    this.books = books;
    this.lastShelf = -Infinity;
    this.say = say;
    this.record = record;
    this.now = now;
    this.random = random;
    this.physics = new RAPIER.World({ x: 0, y: -GRAVITY, z: 0 });
    this.physics.timestep = STEP;
    // How far ahead the physics looks for what's about to touch. Its usual 2 cm made a long plank touch dozens of
    // bits of ground at once, and they shook it about so much that it never fell asleep. With half a millimetre
    // everything comes to rest and falls asleep by itself. (Not setSoftCcdPrediction as well: then nothing bounces.)
    // Never put anything to sleep by hand (body.sleep()): the ground lets go of it for a moment, and it sinks in
    this.physics.integrationParameters.normalizedPredictionDistance = 0.0005;
    this.leftover = 0;
    this.things = new Map();    // id → what the world knows about it (what's saved)
    this.bodies = new Map();    // id → its physics body, while it's on the island
    this.byHandle = new Map();  // a physics body's handle → the id of the thing it is
    this.partIds = new Map();   // a collider's handle → the id of the thing it belongs to, where several things are one body (joins.js)
    this.track = new Map();     // id → bookkeeping: where it last came to rest, awake, in the water...
    this.moving = new Set();    // ids to send to pages: they moved since the last send
    this.changed = new Set();   // ids whose state changed (appeared, gone, grown)
    this.events = [];           // drops and splashes, for pages to draw
    this.pending = [];          // drops on their way down
    this.lastRules = -Infinity;
    this.lastReturn = -Infinity;
    this.lastGrowth = 0;
    this.steps = 0;
    this.wind = windAt(this.now());
    this.edits = new Edits(this, saved?.edits);   // what people move, leave and take away (god mode)
    this.joins = new Joins(this);                 // what's stuck or tied together
    this.clay = new Clay(this);                   // clay: its shape, drying, breaking
    this.planks = new Planks(this, saved?.broken);   // planks that broke, and when they do
    this.soft = new Soft(this);                   // cords and blankets
    this.water = new Water(this);                 // drops that run
    this.ground();
    if (saved) this.restore(saved);
    else this.fresh();
    this.hornet = new Hornet(this, saved ? saved.hornet : null);
  }

  // ---- the island itself: ground, the tree's trunk, the stump, the lantern, the big rock ----
  ground() {
    const fixed = this.fixed = this.physics.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    this.fixedIds = new Map();   // a collider's handle → what it is: 'ground', 'ledge', or a fixed thing's id
    let owner = null;
    const add = (desc, at, q = [0, 0, 0, 1]) => {
      const c = this.physics.createCollider(
        desc.setTranslation(at[0], at[1], at[2]).setRotation({ x: q[0], y: q[1], z: q[2], w: q[3] }).setFriction(0.9), fixed);
      this.fixedIds.set(c.handle, owner);
    };
    for (const land of I.LANDS) {
      const { verts, index } = landMesh(land);
      const c = this.physics.createCollider(RAPIER.ColliderDesc.trimesh(verts, index, RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(0.9), fixed);
      this.fixedIds.set(c.handle, land === I.LEDGE ? 'ledge' : 'ground');
    }
    for (const t of I.startingThings()) {
      const k = I.KINDS[t.kind];
      owner = t.id;
      if (t.kind === 'tree') add(RAPIER.ColliderDesc.cylinder(1.1, 0.2), [t.x, t.y + 0.95, t.z]);
      if (t.kind === 'stump') add(RAPIER.ColliderDesc.cylinder(k.height / 2 + 0.06, k.radius), [t.x, t.y + k.height / 2 - 0.06, t.z]);
      if (t.kind === 'lantern') {
        add(RAPIER.ColliderDesc.cylinder(0.08, 0.11), [t.x, t.y + 0.03, t.z]);
        add(RAPIER.ColliderDesc.cylinder(k.height / 2, 0.032), [t.x, t.y + k.height / 2, t.z]);
        add(RAPIER.ColliderDesc.cuboid(0.08, 0.12, 0.08), [t.x + 0.3, t.y + k.height - 0.22, t.z]);
      }
      if (t.kind === 'bigrock') {
        const hull = RAPIER.ColliderDesc.convexHull(new Float32Array(outlinePoints(bigRockRadius(), k.squash)));
        add(hull, [t.x, t.y + k.radius * k.squash * 0.3, t.z], yawTiltQuat(t.yaw));
      }
      if (t.kind === 'seed') add(RAPIER.ColliderDesc.ball(k.radius), [t.x, t.y, t.z]);   // what's thrown at the glowing thing can hit it
    }
  }

  // ---- things that move ----
  shapes(rec) {
    const k = I.KINDS[rec.kind];
    if (rec.kind === 'apple') return [RAPIER.ColliderDesc.ball(k.radius * 0.95)];
    if (rec.kind === 'rock' || rec.kind === 'pebble') {
      return [RAPIER.ColliderDesc.convexHull(new Float32Array(outlinePoints(rockRadius(rec.id, rec.kind), k.squash)))];
    }
    if (rec.kind === 'plank') return [RAPIER.ColliderDesc.cuboid(rec.props.length / 2, k.thick / 2, k.wide / 2)];
    if (rec.kind === 'book' || rec.kind === 'note') return [RAPIER.ColliderDesc.cuboid(k.wide / 2, k.thick / 2, k.tall / 2)];
    if (rec.kind === 'gift') return [RAPIER.ColliderDesc.cuboid(k.size / 2, k.size / 2, k.size / 2)];
    if (rec.kind === 'ball') return [RAPIER.ColliderDesc.ball(k.radius)];
    if (rec.kind === 'shell') return [RAPIER.ColliderDesc.convexHull(new Float32Array(outlinePoints(() => k.radius, k.squash)))];
    if (rec.kind === 'clay') {
      const all = hulls(rec.props).map((p) => RAPIER.ColliderDesc.convexHull(new Float32Array(p))).filter(Boolean);
      return all.length ? all : [RAPIER.ColliderDesc.ball(k.radius * 0.6)];
    }
    if (rec.kind === 'cord') return [RAPIER.ColliderDesc.cuboid(k.long / 2, 0.02, 0.02)];        // lying straight: to see whether there's room
    if (rec.kind === 'blanket') return [RAPIER.ColliderDesc.cuboid(k.wide / 2, 0.015, k.wide / 2)];
    if (rec.kind === 'hornet') {
      return [RAPIER.ColliderDesc.ball(0.3).setTranslation(0, 0.47, 0), RAPIER.ColliderDesc.ball(0.14).setTranslation(0, 0.14, 0).setCollisionGroups(FEET)];
    }
    throw new Error(`no shape for ${rec.kind}`);
  }

  makeBody(rec, v = null, w = null) {
    if (I.SOFT.has(rec.kind)) return this.soft.make(rec, { pts: rec.pts?.map((x) => x / 1000), laid: !!rec.laid, yaw: rec.q ? 2 * Math.atan2(rec.q[1], rec.q[3]) : 0, v });
    const m = MATERIAL[rec.kind];
    const desc = rec.kind === 'hornet' ? RAPIER.RigidBodyDesc.kinematicPositionBased() : RAPIER.RigidBodyDesc.dynamic().setCcdEnabled(true);
    desc.setTranslation(rec.p[0], rec.p[1], rec.p[2]).setRotation({ x: rec.q[0], y: rec.q[1], z: rec.q[2], w: rec.q[3] });
    desc.setLinearDamping(m.linear).setAngularDamping(m.angular);
    if (v) desc.setLinvel(v[0], v[1], v[2]);
    if (w) desc.setAngvel({ x: w[0], y: w[1], z: w[2] });
    const body = this.physics.createRigidBody(desc);
    this.byHandle.set(body.handle, rec.id);
    this.track.set(rec.id, { rest: rec.p.slice(), awake: true, wet: false, drag: 'air', sent: null });
    delete rec.p; delete rec.q;   // the body has them now
    return this.embody(rec, body);
  }

  // that's its body from now on
  embody(rec, body) {
    this.clothe(rec, body);
    this.bodies.set(rec.id, body);
    return body;
  }

  // a thing that was part of a bundle has a body of its own again: right where it was, going on as it went (joins.js)
  ownBody(rec, was) {
    const { x, y, z } = was.translation(), body = this.physics.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setCcdEnabled(true).setTranslation(x, y, z).setRotation(was.rotation()).setLinearDamping(was.linearDamping()).setAngularDamping(was.angularDamping()));
    this.byHandle.set(body.handle, rec.id);
    this.embody(rec, body);
    if (!was.isDynamic()) return;
    body.recomputeMassPropertiesFromColliders();
    body.setLinvel(was.body.velocityAtPoint(body.worldCom()), true);
    body.setAngvel(was.angvel(), true);
  }

  // gives a body its shape, and what that's like to touch. What is part of a bundle has its shape in its own place there
  clothe(rec, body) {
    // what people changed about it counts for more than what it touches: a sticky plank sticks to ice
    const m = MATERIAL[rec.kind], grip = PROPS.grip[has(rec.props, 'grip')], bounce = PROPS.bounce[has(rec.props, 'bounce')], rule = RAPIER.CoefficientCombineRule;
    for (const shape of this.shapes(rec)) {
      shape.setDensity(density(rec)).setFriction(grip ?? (rec.kind === 'clay' && rec.props.wet ? 1.1 : m.friction)).setRestitution(bounce ?? m.bounce);
      if (grip !== null) shape.setFrictionCombineRule(grip < 0.5 ? rule.Min : rule.Max);
      if (bounce !== null || m.springs) shape.setRestitutionCombineRule(rule.Max);
      if (!body.bundle) { this.physics.createCollider(shape, body); continue; }
      const c = this.physics.createCollider(shape.setTranslation(...body.at).setRotation(body.turn), body.body);
      this.partIds.set(c.handle, rec.id);
      body.shapes.push(c);
    }
  }

  // clay that has changed. shape: whether its shape did, or only how wet it is
  reshape(rec, body, shape = true) {
    if (!shape) { for (let i = 0; i < body.numColliders(); i++) body.collider(i).setFriction(rec.props.wet ? 1.1 : MATERIAL.clay.friction); return; }
    const old = Array.from({ length: body.numColliders() }, (_, i) => body.collider(i));
    this.clothe(rec, body);
    if (body.bundle) { for (const c of old) this.partIds.delete(c.handle); body.shapes = body.shapes.filter((c) => !old.includes(c)); }
    for (const c of old) this.physics.removeCollider(c, true);
  }

  // half of how tall a thing is, lying the way it usually does. Clay has a shape of its own
  half(rec) { return rec.kind === 'clay' ? this.clayHalf(rec)[0] : MATERIAL[rec.kind].half; }
  // and how far it is from its middle to its side
  radius(rec) { return rec.kind === 'clay' ? this.clayHalf(rec)[1] : I.KINDS[rec.kind].radius || 0.1; }
  clayHalf(rec) {
    let m = CLAY_SIZE.get(rec.props);
    if (!m) { const { lo, hi } = sizeOf(metres(rec.props.pts)); CLAY_SIZE.set(rec.props, m = [-lo[1], Math.max(hi[0], hi[2], -lo[0], -lo[2])]); }
    return m;
  }
  // what a thing weighs (t), with everything that's fastened to it
  weight(id) { return this.joins.whole(id).reduce((n, o) => n + this.bodies.get(o).mass(), 0); }
  isFixed(id) { return id !== 'ground' && id !== 'ledge' && !this.things.has(id) && [...this.fixedIds.values()].includes(id); }
  isSoft(id) { return I.SOFT.has(this.things.get(id)?.kind); }

  // where a thing is and how it's turned, on the ground or floating somewhere (edits.js): { p, q }, or null
  poseOf(id) {
    const g = this.edits.going.get(id), body = this.bodies.get(id);
    return g ? { p: g.p, q: g.q } : body ? { p: vec(body.translation()), q: quat(body.rotation()) } : null;
  }

  add(rec, v, w) {
    this.things.set(rec.id, rec);
    if (rec.state === 'loose' || rec.state === 'standing') this.makeBody(rec, v, w);
    this.changed.add(rec.id);
  }

  removeBody(id) {
    this.joins.loose(id);   // nothing holds on to what isn't there
    if (this.soft.of(id)) return this.soft.remove(id);
    const body = this.bodies.get(id);
    if (body) { this.byHandle.delete(body.handle); this.physics.removeRigidBody(body); }
    this.bodies.delete(id);
    this.track.delete(id);
  }

  // ---- a fresh island: everything where island.js puts it, settled before anyone sees it ----
  fresh() {
    const now = this.now();
    for (const t of I.startingThings()) {
      if (I.KINDS[t.kind].fixed) continue;
      const rec = { id: t.id, kind: t.kind, props: { ...t.props } };
      if (t.spot !== undefined) Object.assign(rec, { state: 'tree', spot: t.spot, budAt: now - RULES.apples.growFor, dropAt: now + this.ripeWait() });
      else Object.assign(rec, { state: t.kind === 'hornet' ? 'standing' : 'loose', p: [t.x, t.y, t.z], q: yawTiltQuat(t.yaw, t.tilt) });
      this.add(rec);
    }
    this.tree = { nextBudAt: now + this.between(RULES.apples.budEvery) };
    this.pond = { nextDropAt: now + this.between(RULES.drops.every), drops: 0 };
    this.nextApple = 4;
    this.settle(6);
  }

  // run the physics alone for a while, so things find their rest, then start counting from there
  settle(seconds) {
    for (let i = 0; i < seconds / STEP; i++) { this.forces(); this.physics.step(); this.steps++; }
    this.counted();
  }

  // everything falls asleep right where it is: a moment without gravity, in which nothing moves. (A pile stands
  // because it's asleep: kept awake it creeps, about 2 cm a second, and comes down)
  lull() {
    const { gravity } = this.physics, no = { x: 0, y: 0, z: 0 };
    this.physics.gravity = no;
    for (let i = 0; i < 4 / STEP; i++) {
      this.physics.step();
      const awake = [...this.track.keys()].map((id) => this.bodies.get(id)).filter((b) => !b.isSleeping());   // (what's soft is laid already, or it comes later)
      if (!awake.length) break;
      for (const b of awake) { b.setLinvel(no, false); b.setAngvel(no, false); }
    }
    this.physics.gravity = gravity;
    this.counted();
  }

  // from here on, what moves counts as moving
  counted() {
    for (const [id, body] of this.bodies) {
      const p = body.translation(), tr = this.track.get(id);
      if (!tr) continue;   // a cord or a blanket: soft.js knows whether it lies still
      tr.rest = [p.x, p.y, p.z];
      tr.awake = !body.isSleeping();
    }
    this.moving.clear();
  }

  // ---- a saved island, as it was. Anything this version adds that the save doesn't have joins fresh ----
  restore(saved) {
    const now = this.now();
    this.kept = [];   // saved things this version doesn't know: kept in the save, never dropped
    const moving = [];
    for (const t of saved.things) {
      const kind = I.KINDS[t.kind];
      if (!kind || kind.fixed) { this.kept.push(t); continue; }
      const { v, w, ...rec } = t;
      const ok = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite);
      if ((rec.state === 'loose' || rec.state === 'standing') && !(ok(rec.p, 3) && ok(rec.q, 4))) {
        // a save with a broken position: Hornet goes back to its starting place, anything else turns up
        // in the pond, the way lost things do
        const start = I.startingThings().find((s) => s.id === rec.id);
        if (rec.kind === 'hornet' && start) Object.assign(rec, { p: [start.x, start.y, start.z], q: yawTiltQuat(start.yaw) });
        else { Object.assign(rec, { state: 'away', awaySince: now, returnsAt: now }); delete rec.p; delete rec.q; }
        this.happened({ what: 'misplaced', thing: rec.id }, `${nameOf(rec)} had no proper place in the save`);
      }
      if (rec.kind === 'clay' && !(Array.isArray(rec.props?.pts) && rec.props.pts.every(Number.isFinite))) { this.kept.push(t); continue; }
      const lay = rec.state === 'loose' && !rec.returning && (I.SOFT.has(rec.kind) ? !!rec.laid : !ok(v, 3) && !ok(w, 3));   // it was lying still
      if (lay) this.add(rec);
      else moving.push([rec, ok(v, 3) ? v : null, ok(w, 3) ? w : null]);
    }
    // what was resting when saved comes first, tied together and covered as it was, and falls asleep where it was. Then
    // Hornet, and what was on the move
    const joins = this.joins.restore(saved.joins, false);
    this.soft.settled();
    this.lull();
    for (const [rec, v, w] of moving) this.add(rec, v, w);
    this.joins.restore(joins);
    this.soft.settled();
    for (const t of I.startingThings()) {
      if (I.KINDS[t.kind].fixed || this.things.has(t.id) || saved.things.some((s) => s.id === t.id) || this.edits.taken.some((x) => x.rec.id === t.id) || this.planks.whole[t.id]) continue;
      const rec = { id: t.id, kind: t.kind, props: { ...t.props }, state: 'loose', p: [t.x, t.y, t.z], q: yawTiltQuat(t.yaw, t.tilt) };
      if (t.kind === 'hornet') rec.state = 'standing';
      if (t.spot !== undefined) continue;   // apples are the tree's business
      this.add(rec);
      this.happened({ what: 'new', thing: rec.id }, `${nameOf(rec)} is new on the island`);
    }
    this.tree = { nextBudAt: now, ...(saved.tree || {}) };
    this.pond = { drops: 0, ...(saved.pond || {}) };
    const numbers = [...this.things.keys()].filter((id) => id.startsWith('apple-')).map((id) => Number(id.slice(6)) || 0);
    this.nextApple = saved.nextApple || 1 + Math.max(3, ...numbers);
    // drops missed while the island was off aren't made up. Apples whose time came fall one by one
    if (!(this.pond.nextDropAt > now)) this.pond.nextDropAt = now + this.between(RULES.drops.every);
    let k = 0;
    for (const r of this.things.values()) {
      if (r.kind === 'apple' && r.state === 'tree' && r.dropAt < now) r.dropAt = now + 5 * SEC + 40 * SEC * k++;
    }
  }

  toSave() {
    const things = [];
    for (const r of this.things.values()) {
      const rec = this.edits.saved(r);
      if (!rec) continue;
      const out = { ...rec };
      const body = this.bodies.get(rec.id);
      if (this.soft.of(rec.id)) this.soft.saved(rec.id, out);
      else if (body) {
        out.p = vec(body.translation(), 1e6); out.q = quat(body.rotation(), 1e7);   // (finely: a tower that's a millimetre off falls over)
        if (!body.isSleeping() && rec.kind !== 'hornet') { out.v = vec(body.linvel()); out.w = vec(body.angvel()); }
      }
      things.push(out);
    }
    return {
      format: SAVE_FORMAT, savedAt: new Date(this.now()).toISOString(),
      things: things.concat(this.kept || []), tree: this.tree, pond: this.pond, nextApple: this.nextApple, joins: this.joins.toSave(), broken: this.planks.whole,
      edits: this.edits.toSave(), hornet: this.hornet.toSave(),
    };
  }

  // Hornet watered the tree: its next apple starts to grow sooner
  watered(now) { this.tree.nextBudAt = now + Math.max(0, this.tree.nextBudAt - now) * RULES.apples.watered; }

  // whether a thing is in the pond's water
  wet(id) {
    if (!this.isSoft(id)) return !!this.track.get(id)?.wet;
    const p = this.bodies.get(id)?.translation();
    return !!p && I.inPond(p.x, p.z) && p.y < I.POND.level + 0.08;
  }

  // ---- time ----
  advance(seconds) {
    this.leftover += Math.min(seconds, 0.25);   // after a long pause, don't try to catch up all at once
    while (this.leftover >= STEP) {
      this.leftover -= STEP;
      this.step();
    }
  }

  step() {
    const now = this.now();
    if (now - this.lastRules >= SEC) { this.lastRules = now; this.rules(now); }
    while (this.pending.length && now >= this.pending[0].at) this.dropLands(this.pending.shift());
    this.hornet.step(now);
    this.edits.step(now);
    this.water.step(now);
    this.forces();
    this.soft.before();
    this.clay.before();
    this.physics.step();
    this.steps++;
    this.clay.step(now);
    this.planks.step(now);
    this.soft.after(now);
    this.water.after(now);
    this.after(now);
  }

  // the pond holds things up and slows them down, and the wind pushes what it can
  forces() {
    const w = this.wind;
    for (const [id, body] of this.bodies) {
      const rec = this.things.get(id);
      if (rec.kind === 'hornet' || I.SOFT.has(rec.kind)) continue;
      const m = MATERIAL[rec.kind], tr = this.track.get(id), dense = density(rec), half = this.half(rec), tall = 2 * half;
      if (body.isSleeping() && !(tr.wet && dense < 1)) continue;   // it lies there: nothing pushes at it but what wakes it
      const p = body.translation();
      body.resetForces(false);
      let wet = 0;
      if (I.inPond(p.x, p.z)) {
        // how much of it is under water. Something thin would go from dry to wet so fast that it never stopped bouncing, so
        // for a note or a book that's stretched out a little, around the height it floats at
        const deep = I.POND.level - (p.y - half), at = Math.min(1, dense);
        wet = clamp(tall < THIN ? at + (deep - at * tall) / THIN : deep / tall, 0, 1);
      }
      const floating = wet > 0.05 && wet < 1 && dense < 1, wakes = floating && !this.aground(body, tr);
      if (wet > 0) body.addForce({ x: 0, y: (wet * body.mass() * GRAVITY) / dense, z: 0 }, wakes || (dense < 1 && !floating));
      if (ROLLING[rec.kind] && wet === 0 && !body.isSleeping()) {
        // grass (or wood, or stone) holds back a rolling apple or pebble: it slows by ROLLING × g, so it stops
        // on any slope gentler than about 24° (a ball, 8°). Its spin slows with it, or the friction under it would
        // turn the slide back into a roll
        const b = body.bundle ? body.body : body, v = b.linvel(), speed = Math.hypot(v.x, v.y, v.z);
        if (speed > 1e-4 && this.onSomething(body)) {
          const k = Math.max(0, speed - ROLLING[rec.kind] * GRAVITY * STEP) / speed, w = b.angvel();
          b.setLinvel({ x: v.x * k, y: v.y * k, z: v.z * k }, false);
          b.setAngvel({ x: w.x * k, y: w.y * k, z: w.z * k }, false);
        }
      }
      const drag = rec.returning ? 'sky' : wet > 0 ? 'water' : 'air', held = tr.rocks?.held || 0;
      tr.rocks = body.bundle ? null : rocking(tr.rocks, body, this.steps, drag !== 'air');   // (a bundle rocks as a whole: see joins.js)
      const by = tr.rocks?.held || 0;
      if (drag !== tr.drag || by !== held) {
        tr.drag = drag;
        body.setLinearDamping((drag === 'sky' ? 2.4 : drag === 'water' ? 2.5 : m.linear) + by);
        body.setAngularDamping((drag === 'sky' ? 1 : drag === 'water' ? 2.5 : m.angular) + by);
      }
      if (rec.returning) continue;
      // air pushes 0.6 × area × speed² newtons; masses here are in tonnes (water = 1), so that's / 1000
      const area = rec.kind === 'plank' ? rec.props.length * 0.08 : m.area;
      const push = (0.0006 * area * w.speed * w.speed);
      // it moves what floats on the pond, and pushes things already on the move (a falling apple). It
      // doesn't wake things resting on the ground: grass and friction hold them anyway
      if (floating) body.addForce({ x: w.x * push, y: 0, z: w.z * push }, wakes);
      else if (wet === 0 && !body.isSleeping()) body.addForce({ x: w.x * push, y: 0, z: w.z * push }, false);
    }
    this.joins.calm();
  }

  // what floats but lies quite still in this wind (a plank with one end on the bank, say) is left to fall asleep. A
  // stronger wind than it has borne so far, or one from another side, wakes it, and so does anything that bumps into it
  aground(body, tr) {
    if (!body.isSleeping()) {
      const v = body.linvel(), s = body.angvel();
      if (Math.hypot(v.x, v.y, v.z) > 0.001 || Math.hypot(s.x, s.y, s.z) > 0.002) { tr.calm = 0; tr.bore = null; return false; }
      tr.calm = (tr.calm || 0) + 1;
      if (tr.calm < RULES.aground / STEP) return false;
    }
    const w = this.wind, b = tr.bore;
    if (b && w.speed < b.speed * 1.1 + 0.1 && w.x * b.x + w.z * b.z > 0.7) return true;
    tr.bore = { x: w.x, z: w.z, speed: w.speed };
    if (b) tr.calm = 0;   // (this one it has to bear first)
    return !b;
  }

  after(now) {
    for (const [id, body] of this.bodies) {
      const rec = this.things.get(id), tr = this.track.get(id);
      if (!rec || I.SOFT.has(rec.kind)) continue;
      const asleep = body.isSleeping();
      if (asleep && !tr.awake && rec.kind !== 'hornet') continue;   // it lies where it lay
      const p = body.translation();
      if (p.y < RULES.lostBelow || Math.hypot(p.x, p.z) > 40) { this.lose(rec, now); continue; }
      const ground = I.heightAt(p.x, p.z);
      if (ground !== null && rec.kind !== 'hornet') {
        // the ground is a thin skin, and a hard shove can push a thing through it, or something pressing down
        // can sink a resting thing into it. Over land, nothing belongs underneath, so it goes back on top
        // (sunk: its middle under the ground for a sixth of a second, so not something passing through as it
        // lands. Resting things sit with their middle at least 1.6 cm over it)
        const half = this.half(rec), over = p.y < ground - 1;   // (deep under it: it went over the edge, and swings in below. It just falls)
        const through = !over && p.y < ground - 0.2;
        tr.under = !over && !I.inPond(p.x, p.z) && p.y < ground - 0.005 ? (tr.under || 0) + 1 : 0;
        if (through || tr.under > 10) {
          tr.under = 0;
          body.setTranslation({ x: p.x, y: ground + half + 0.05, z: p.z }, true);
          body.setLinvel({ x: 0, y: 0, z: 0 }, true);
          this.happened({ what: 'lifted out of the ground', thing: id, depth: round(ground + half - p.y, 100) });
          continue;
        }
      }
      if (!asleep || tr.awake) this.moving.add(id);
      if (asleep && tr.awake) {   // it just came to rest
        if (rec.kind !== 'hornet' && Math.hypot(p.x - tr.rest[0], p.y - tr.rest[1], p.z - tr.rest[2]) > 0.25) {
          // what holds it up: the land, or (with no land under it) the things it rests on
          const touching = this.touching(id), land = touching.filter((w) => w === 'ground' || w === 'ledge');
          const others = touching.filter((w) => w !== 'ground' && w !== 'ledge');
          const place = land.length === 2 ? 'across the gap' : !land.length && others.length ? `on ${this.nameOfId(others[0])}` : placeName(p.x, p.y, p.z);
          const more = others.length ? (land.length ? { against: others } : { on: others }) : {};
          // worth a line in chat-log.txt only somewhere out of the ordinary. (What floats in the pond drifts about in the wind: that's no news)
          const odd = (place === 'in the pond' && tr.place !== place) || /edge|ledge|gap/.test(place);
          tr.place = place;
          this.happened({ what: 'came to rest', thing: id, at: [round(p.x, 100), round(p.y, 100), round(p.z, 100)], place, ...more },
            odd ? `${nameOf(rec)} came to rest ${place}` : null);
        }
        tr.rest = [p.x, p.y, p.z];
      }
      tr.awake = !asleep;
      if (rec.kind === 'hornet') continue;
      const wet = I.inPond(p.x, p.z) && p.y - this.half(rec) < I.POND.level;
      if (wet && !tr.wet && body.linvel().y < -0.6) this.events.push({ type: 'splash', x: round(p.x), z: round(p.z), at: now, size: rec.kind === 'plank' ? 1 : 0.6 });
      tr.wet = wet;
      if (rec.returning && (p.y < I.POND.level + 0.6 || now - rec.returnedAt > 15 * SEC)) {
        delete rec.returning; delete rec.returnedAt;
        this.changed.add(id);
      }
    }
  }

  // ---- the rules, once a second ----
  rules(now) {
    this.wind = windAt(now);
    this.fruit(now);
    this.clay.rules(now);
    this.sweep(now);
    if (now >= this.pond.nextDropAt) {
      this.dropStarts(now);
      this.pond.nextDropAt = now + this.between(RULES.drops.every);
    }
    if (now - this.lastReturn >= RULES.returnGap) {
      let due = null;
      for (const r of this.things.values()) if (r.state === 'away' && now >= r.returnsAt && (!due || r.returnsAt < due.returnsAt)) due = r;
      if (due) { this.comeBack(due, now); this.lastReturn = now; }
    }
    if (this.books && now - this.lastShelf >= RULES.books.lookEvery) { this.lastShelf = now; this.newBook(now); }
  }

  // a text put in the books folder turns up as a book on the stump, while Hornet is asleep or can't see it from where it
  // is. Where it came from, nobody says
  newBook(now) {
    const have = new Set([...this.things.values(), ...(this.kept || []), ...this.edits.taken.map((t) => t.rec)].filter((t) => t.kind === 'book').map((t) => t.props?.title));
    const title = this.books.titles().find((t) => !have.has(t));
    if (!title) return;
    const stump = I.startingThings().find((t) => t.id === 'stump'), p = this.bodies.get('hornet').translation();
    if (this.hornet.doing.act !== 'sleep' && Math.hypot(p.x - stump.x, p.z - stump.z) < RULES.books.away) return;
    // on top of the stump, near its rim where Hornet can stand and reach it, or in the grass beside it when something
    // is up there already
    const { thick, radius } = I.KINDS.book, up = stump.y + I.KINDS.stump.height, spots = [];
    const around = (r, far) => {
      for (let k = 0; k < 12; k++) {
        const a = 1.1 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (TAU / 12), at = (d) => [stump.x + Math.cos(a) * d, stump.z + Math.sin(a) * d];
        const [x, z] = at(r), y = far ? I.heightAt(x, z) : up;
        if (y !== null && this.hornet.walk.free(...at(far ? r + 0.5 : 1))) spots.push([x, y, z]);
      }
    };
    around(0.24, false);
    const onTop = spots.length;
    around(0.85, true);
    const i = spots.findIndex(([x, y, z]) => this.clearAt([x, y + radius + 0.02, z], radius)), at = spots[i];
    if (!at) return;
    const n = 1 + Math.max(0, ...[...this.things.keys()].filter((id) => id.startsWith('book-')).map((id) => Number(id.slice(5)) || 0));
    const rec = { id: `book-${n}`, kind: 'book', props: { title }, state: 'loose', p: [at[0], at[1] + thick / 2 + 0.01, at[2]], q: yawTiltQuat(0.35 + this.random() * 0.5) };
    this.add(rec);
    this.happened({ what: 'a book turned up', thing: rec.id, title }, `a book turned up ${i < onTop ? 'on' : 'by'} the stump: "${title}"`);
  }

  grown(rec, now) {
    return clamp(0.2 + (0.8 * (now - rec.budAt)) / RULES.apples.growFor, 0.2, 1);
  }

  fruit(now) {
    let apples = 0;
    const taken = new Set();
    for (const r of this.things.values()) {
      if (r.kind !== 'apple') continue;
      apples++;
      if (r.state !== 'tree') continue;
      taken.add(r.spot);
      if (this.grown(r, now) < 1) continue;
      const shaken = this.wind.gust > 0.75 && this.random() < RULES.shake;
      if (now >= r.dropAt || shaken) this.fall(r, now, shaken);
    }
    if (now >= this.tree.nextBudAt) {
      const free = I.FRUIT_SPOTS.map((_, i) => i).filter((i) => !taken.has(i));
      if (apples < RULES.apples.most && free.length) {
        const id = `apple-${this.nextApple++}`;
        const spot = free[Math.floor(this.random() * free.length)];
        this.add({ id, kind: 'apple', props: {}, state: 'tree', spot, budAt: now, dropAt: now + RULES.apples.growFor + this.ripeWait() });
        this.happened({ what: 'bud', thing: id }, 'a new apple started growing on the tree');
        this.tree.nextBudAt = now + this.between(RULES.apples.budEvery);
      } else this.tree.nextBudAt = now + 10 * MIN;   // no room yet: look again later
    }
    if (now - this.lastGrowth >= MIN) {   // growing apples: tell the pages how big they are now
      this.lastGrowth = now;
      for (const r of this.things.values()) if (r.state === 'tree' && this.grown(r, now) < 1) this.changed.add(r.id);
    }
  }

  fall(rec, now, shaken) {
    const [x, y, z] = I.fruitSpot(rec.spot), byHornet = !!rec.shook;
    delete rec.spot; delete rec.budAt; delete rec.dropAt; delete rec.shook;
    Object.assign(rec, { state: 'loose', p: [x, y, z], q: [0, 0, 0, 1] });
    const push = shaken ? 0.6 : 0.15;
    this.makeBody(rec, [this.wind.x * push + (this.random() - 0.5) * 0.2, 0, this.wind.z * push + (this.random() - 0.5) * 0.2]);
    this.changed.add(rec.id);
    if (byHornet) this.happened({ what: 'fell from the tree', thing: rec.id, by: 'hornet' });   // Hornet's line says it
    else this.happened({ what: 'fell from the tree', thing: rec.id, shaken }, shaken ? 'a gust shook an apple off the tree' : 'an apple fell from the tree');
  }

  // Nobody can get at what lies on the ledge, so all the pebbles would end up there. The wind rolls off what Hornet threw
  // over, and it comes back the way lost things do. What people put there stays
  sweep(now) {
    if (this.wind.gust <= 0.75) return;
    for (const [id, body] of this.bodies) {
      const rec = this.things.get(id), t = body.translation();
      if (!rec.thrown || now - rec.thrown < RULES.ledge.stay || I.landAt(t.x, t.z) !== I.LEDGE || this.random() >= RULES.ledge.gust) continue;
      const { push } = RULES.ledge;
        body.setLinvel({ x: this.wind.x * push, y: 0.8, z: this.wind.z * push }, true);
      if (rec.swept) continue;   // it's on its way already
      rec.swept = true;
      this.happened({ what: 'blown along', thing: id }, `a strong gust rolled ${nameOf(rec)} along the ledge`);
    }
  }

  // ripe apples still on the tree
  ripeApples(now = this.now()) {
    let n = 0;
    for (const r of this.things.values()) if (r.kind === 'apple' && r.state === 'tree' && this.grown(r, now) >= 1) n++;
    return n;
  }

  // Hornet shakes the tree: each ripe apple may come loose, a moment later. Returns how many will fall
  shake(now) {
    let n = 0;
    for (const r of this.things.values()) {
      if (r.kind !== 'apple' || r.state !== 'tree' || this.grown(r, now) < 1 || this.random() > 0.75) continue;
      Object.assign(r, { dropAt: now + this.between([0.3, 2.2]) * SEC, shook: true });
      n++;
    }
    return n;
  }

  // what really happened, for the event log: every move Hornet makes and how it went, and everything the
  // world does. line: a line for chat-log.txt as well, for the things worth reading
  // an event for the event log, and maybe a line for chat-log.txt: Hornet's own doings say "island:", the
  // world's "world:". Hornet's mind sees what it can of the world's
  happened(e, line = null) {
    this.record({ t: localTime(new Date(this.now())), ...e });
    if (line) this.say(line, e.who === 'hornet' ? 'island' : 'world');
    if (this.hornet && e.who !== 'hornet') this.hornet.heard(e, line);
  }

  // ---- Hornet's hands ----
  // something Hornet picks up leaves the physics while it's held, and pages draw it in Hornet's hand
  hold(id) {
    const rec = this.things.get(id);
    if (!rec || rec.state !== 'loose' || rec.returning || !this.bodies.has(id)) return false;
    if (I.SOFT.has(rec.kind)) this.soft.hold(id, this.hornet.gripAt(rec.kind));   // what bends hangs from his hand, and the physics still has it
    else this.removeBody(id);
    rec.state = 'held';
    delete rec.thrown; delete rec.swept;
    this.changed.add(id);
    return true;
  }

  // lets go of a held thing at p: still (put down), or thrown with velocity v. The physics takes it from there
  letGo(id, p, yaw, v = null, room = null) {
    const rec = this.things.get(id);
    if (!rec || rec.state !== 'held') return false;
    if (I.SOFT.has(rec.kind)) {   // it hangs from his hand already, and falls from there
      if (this.soft.of(id)) this.soft.release(id, v); else this.soft.make(Object.assign(rec, { p: rec.p || p }), { pts: rec.pts?.map((x) => x / 1000) });   // (out of a save)
      rec.state = 'loose';
      this.changed.add(id);
      return true;
    }
    // never into something: a little higher until it's clear, and it drops onto whatever is there
    const r = (room ?? (rec.kind === 'clay' ? Math.min(this.half(rec), this.radius(rec)) : I.KINDS[rec.kind].radius || 0.1)) + 0.005;
    for (let k = 0; k < 25 && !this.clearAt(p, r); k++) p = [p[0], p[1] + 0.02, p[2]];
    Object.assign(rec, { state: 'loose', p, q: yawTiltQuat(yaw) });
    if (v && ROLLING[rec.kind]) rec.thrown = this.now();
    this.makeBody(rec, v);
    this.changed.add(id);
    if (v && rec.water) this.clay.spill(rec, this.now());   // he threw a bowl with water in it
    return true;
  }

  // an apple Hornet ate is gone from the island. The tree grows more
  eaten(id) {
    const rec = this.things.get(id);
    if (!rec || rec.state !== 'held') return false;
    this.things.delete(id);
    this.changed.add(id);   // pages hear it's gone
    return true;
  }

  // Hornet opened a gift: what was in it is there now, where the box was. Returns it
  unwrap(id) {
    const gift = this.things.get(id), at = this.poseOf(id);
    if (!gift?.inside || !this.bodies.has(id)) return null;
    this.removeBody(id);
    this.things.delete(id);
    this.changed.add(id);
    const { kind, props = {} } = gift.inside, rec = { id: this.edits.newId(kind), kind, props, state: 'loose', left: { ...gift.left, gift: true } };
    const g = I.heightAt(at.p[0], at.p[2]) ?? at.p[1];
    const p = [at.p[0], Math.max(at.p[1] - this.half(gift), g) + this.half(rec) + 0.02, at.p[2]], q = yawTiltQuat(this.hornet.yaw);
    for (let k = 0; k < 40 && !this.edits.clear(rec, p, q); k++) p[1] += 0.02;
    this.add(Object.assign(rec, { p, q }));
    return rec;
  }

  // a note Hornet has read is his: it isn't on the island any more. He keeps what it says (brain/people.js)
  keptNote(id) {
    const rec = this.things.get(id);
    if (!rec || rec.state !== 'held') return false;
    this.things.delete(id);
    this.changed.add(id);
    return true;
  }

  lose(rec, now) {
    if (rec.kind === 'hornet') return this.wakeAtPond(rec);
    this.removeBody(rec.id);
    delete rec.returning; delete rec.returnedAt; delete rec.thrown; delete rec.swept;
    Object.assign(rec, { state: 'away', awaySince: now, returnsAt: now + this.between(RULES.awayFor) });
    this.changed.add(rec.id);
    this.happened({ what: 'fell off', thing: rec.id }, `${nameOf(rec)} fell off the island`);
    if (this.hornet && !this.hornet.holdsOn(rec.id)) this.hornet.lost(rec.id, now);   // a push over the edge ends by itself
  }

  // Hornet can't be lost: if it ever goes over the edge, it's back on the pond's bank. Its own record (from
  // milestone 3) gets only the waking up, never the fall
  wakeAtPond(rec) {
    const a = Math.atan2(I.MAIN.z - I.POND.z, I.MAIN.x - I.POND.x);
    const x = I.POND.x + Math.cos(a) * (I.POND.r + 0.5), z = I.POND.z + Math.sin(a) * (I.POND.r + 0.5);
    const body = this.bodies.get(rec.id);
    body.setTranslation({ x, y: I.heightAt(x, z), z }, true);
    body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    this.track.get(rec.id).rest = [x, I.heightAt(x, z), z];
    this.happened({ what: 'woke at the pond', thing: 'hornet' }, 'Hornet went over the edge, and woke up by the pond, not sure how it got there');
    if (this.hornet) this.hornet.dazed(this.now());
  }

  // a lost thing drops out of the sky into the pond, slowly, the way the drops do
  comeBack(rec, now) {
    const a = this.random() * TAU, d = Math.sqrt(this.random()) * I.POND.r * 0.45;
    delete rec.awaySince; delete rec.returnsAt;
    Object.assign(rec, {
      state: 'loose', returning: true, returnedAt: now,
      p: [I.POND.x + Math.cos(a) * d, I.POND.level + RULES.skyHeight, I.POND.z + Math.sin(a) * d], q: yawTiltQuat(this.random() * TAU),
    });
    this.makeBody(rec);
    if (this.track.has(rec.id)) this.track.get(rec.id).drag = 'none';
    this.changed.add(rec.id);
    this.happened({ what: 'came back', thing: rec.id }, `${nameOf(rec)} fell out of the sky, over the pond`);
  }

  dropStarts(now) {
    const a = this.random() * TAU, d = Math.sqrt(this.random()) * I.POND.r * 0.8;
    const drop = { x: round(I.POND.x + Math.cos(a) * d), z: round(I.POND.z + Math.sin(a) * d), at: now + RULES.drops.fall };
    this.pending.push(drop);
    this.events.push({ type: 'drop', ...drop, fall: RULES.drops.fall, height: RULES.skyHeight });
  }

  dropLands(drop) {
    this.pond.drops = (this.pond.drops || 0) + 1;
    for (const [id, body] of this.bodies) {   // it bumps whatever floats where it lands
      const p = body.translation(), tr = this.track.get(id);
      const d = Math.hypot(p.x - drop.x, p.z - drop.z);
      if (!tr?.wet || d > 0.5 || density(this.things.get(id)) >= 1) continue;
      const k = body.mass() * 0.4 * (1 - d / 0.5);
      body.applyImpulse({ x: ((p.x - drop.x) / (d || 1)) * k, y: 0, z: ((p.z - drop.z) / (d || 1)) * k }, true);
    }
    this.happened({ what: 'drop', at: [round(drop.x, 100), round(drop.z, 100)] });   // too many to be worth a line in chat-log.txt
  }

  // ---- for the pages ----
  view(rec, now = this.now()) {
    const out = { id: rec.id, kind: rec.kind, props: rec.props, state: rec.state };
    if (rec.state === 'tree') {
      out.p = I.fruitSpot(rec.spot).map((v) => round(v));
      out.q = [0, 0, 0, 1];
      out.grown = round(this.grown(rec, now));
    }
    const at = this.poseOf(rec.id);
    if (at) { out.p = at.p.map((v) => round(v)); out.q = at.q.map((v) => round(v, 1e4)); }
    const bent = I.SOFT.has(rec.kind) && (this.edits.going.get(rec.id)?.pts || this.soft.shape(rec.id)?.pts);
    if (bent) out.pts = bent;                     // what bends: where its points are, from its middle
    if (rec.water) out.water = 1;                 // a bowl with water in it
    if (rec.state === 'tied') { const j = this.joins.list.find((x) => x.cord === rec.id), long = (id) => this.things.get(id)?.props.length || 1; if (j) out.tie = { a: j.a, b: j.b, pa: j.pa, pb: j.pb, q: j.q, long: [long(j.a), long(j.b)] }; }
    if (rec.returning) out.returning = true;
    if (rec.kind === 'hornet' && this.hornet) out.doing = this.hornet.state();
    return out;
  }

  snapshot() {
    const now = this.now();
    return [...this.things.values()].map((r) => this.view(r, now));
  }

  // what moved since the last call: [id, x, y, z, qx, qy, qz, qw] each
  takeMoves() {
    const out = [];
    for (const id of this.moving) {
      const at = this.poseOf(id), tr = this.track.get(id) || this.edits.going.get(id);
      if (!at || !tr || this.isSoft(id)) continue;
      const pose = [id, ...at.p.map((v) => round(v)), ...at.q.map((v) => round(v, 1e4))];
      if (tr.sent && pose.every((v, i) => i === 0 || Math.abs(v - tr.sent[i]) < 0.0015)) continue;
      tr.sent = pose;
      out.push(pose);
    }
    for (const id of this.moving) if (!this.isSoft(id)) this.moving.delete(id);
    return out;
  }

  // what bends and moved since the last call: [id, x, y, z, and then where each of its points is from there, in mm]
  takeBends() {
    const out = [];
    for (const id of [...this.moving]) {
      if (!this.isSoft(id)) continue;
      this.moving.delete(id);
      const g = this.edits.going.get(id), s = g ? { p: g.p, pts: g.pts } : this.soft.shape(id);
      if (s?.pts) out.push([id, ...s.p.map((v) => round(v)), ...s.pts]);
    }
    return out;
  }

  takeChanges() {
    const now = this.now(), out = [];
    for (const id of this.changed) out.push(this.things.has(id) ? this.view(this.things.get(id), now) : { id, state: 'gone' });
    this.changed.clear();
    return out;
  }

  takeEvents() {
    const out = this.events;
    this.events = [];
    return out;
  }

  awake() {
    let n = 0;
    for (const body of this.bodies.values()) if (!body.isSleeping()) n++;
    return n;
  }

  // ---- what touches what, and Hornet's hands on things ----
  // what a collider belongs to: a thing's id, a fixed thing's ('stump'), or the land ('ground', 'ledge')
  idOf(collider) {
    const own = this.fixedIds.get(collider.handle) || this.partIds.get(collider.handle);
    if (own) return own;
    const body = collider.parent();
    return (body && this.byHandle.get(body.handle)) || null;
  }

  nameOfId(id) {
    const rec = this.things.get(id);
    return nameOf(rec || { id, kind: id });
  }

  // whether a ball of radius r at p would be clear of everything but the land: somewhere to put a thing
  clearAt(p, r) {
    let clear = true;
    this.physics.intersectionsWithShape({ x: p[0], y: p[1], z: p[2] }, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Ball(r), (c) => {
      const who = this.idOf(c);
      if (who === 'ground' || who === 'ledge') return true;
      clear = false;
      return false;
    });
    return clear;
  }

  // whether a body is touching anything just now (the ground, or something it lies on)
  onSomething(body) {
    let on = false;
    for (let i = 0; i < body.numColliders() && !on; i++) {
      const c = body.collider(i);
      this.physics.contactPairsWith(c, (other) => {
        if (!on) this.physics.contactPair(c, other, (manifold) => { if (manifold.numContacts() > 0) on = true; });
      });
    }
    return on;
  }

  // what a thing is resting against just now: the ids of everything it really touches, but for what it's fastened to
  // (joins.js knows that). held: only what it stands or leans on, where the other one is under it, and what it's stuck on top of
  touching(id, held = false) {
    const body = this.bodies.get(id), out = new Set();
    if (!body) return [];
    for (let i = 0; i < body.numColliders(); i++) {
      const c = body.collider(i);
      this.physics.contactPairsWith(c, (other) => {
        let touch = false;
        this.physics.contactPair(c, other, (m, flipped) => { if (m.numContacts() > 0 && (!held || (flipped ? 1 : -1) * m.normal().y > 0.2)) touch = true; });   // (its normal goes from the first of the two to the second)
        const who = touch && this.idOf(other);
        if (who && who !== id) out.add(who);
      });
    }
    if (held) for (const o of this.joins.under(id)) out.add(o);
    return [...out];
  }

  // where a ray from `from` along `dir` first meets thing `id`, and only it: [x, y, z], or null
  rayTo(id, from, dir, far = 4) {
    const body = this.bodies.get(id);
    if (!body) return null;
    const ray = new RAPIER.Ray({ x: from[0], y: from[1], z: from[2] }, { x: dir[0], y: dir[1], z: dir[2] });
    const hit = this.physics.castRay(ray, far, true, undefined, undefined, undefined, undefined, (c) => this.idOf(c) === id);
    if (!hit) return null;
    const t = hit.timeOfImpact;
    return [from[0] + dir[0] * t, from[1] + dir[1] * t, from[2] + dir[2] * t];
  }

  // the top of whatever is under (x, z), looking down from y: [height, what it is], or null. except: a thing to look past,
  // or a Set of them. hard: it looks past what bends too
  topAt(x, z, y = 3, except = null, hard = false) {
    if (this.bodies.get(except)?.bundle) except = new Set([except]);   // (only it: what it's joined to counts)
    const many = except instanceof Set, past = !many && except && !this.isSoft(except) ? this.bodies.get(except) : undefined;
    const hit = this.physics.castRay(new RAPIER.Ray({ x, y, z }, { x: 0, y: -1, z: 0 }), y + 6, true, undefined, hard || (!many && this.isSoft(except)) ? HARD : undefined, undefined, past, many ? (c) => !except.has(this.idOf(c)) : undefined);
    return hit ? [y - hit.timeOfImpact, this.idOf(hit.collider)] : null;
  }

  // Hornet's hands on a thing, pushing, pulling or rolling it: an impulse at a point (tonne·m/s)
  shove(id, at, j) {
    const body = this.bodies.get(id);
    if (!body) return false;
    body.applyImpulseAtPoint({ x: j[0], y: j[1], z: j[2] }, { x: at[0], y: at[1], z: at[2] }, true);
    return true;
  }

  // a nudge, as a change of speed (debug and tests only)
  push(id, dv) {
    const body = this.bodies.get(id);
    const rec = this.things.get(id);
    if (!body || !rec || rec.kind === 'hornet') return false;
    const l = Math.hypot(dv[0], dv[1], dv[2]), k = l > 6 ? 6 / l : 1;
    const m = body.mass();
    body.applyImpulse({ x: dv[0] * k * m, y: dv[1] * k * m, z: dv[2] * k * m }, true);
    return true;
  }

  // ---- small helpers ----
  between([a, b]) { return a + this.random() * (b - a); }
  ripeWait() { return Math.min(3, -Math.log(1 - this.random())) * RULES.apples.ripeFor; }
}
